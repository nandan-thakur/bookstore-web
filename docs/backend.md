# Backend (`bookstore-api`)

Spring Boot 4.2.1 REST API targeting Java 17. Base package: `com.nandanthakur.bookstore`.

## Package layout

| Package | Files | Responsibility |
| --- | --- | --- |
| `config` | `SecurityConfig` | Stateless filter chain, PBKDF2 encoder, 256-bit HMAC key, JWT encoder/decoder |
| `controller` | `BookController`, `AuthController`, `UserController`, `CartController`, `OrderController` | HTTP routing, parameter validation, response status codes |
| `service` | `BookService`, `AuthService`, `CartService`, `OrderService` | Business rules, transactions, DTO mapping |
| `repository` | `BookRepository`, `UserAccountRepository`, `CartRepository`, `OrderRepository` | Spring Data JPA queries and pessimistic lock |
| `entity` | `Book`, `UserAccount`, `Cart`, `CartItem`, `CustomerOrder`, `OrderItem` | JPA domain models and constraints |
| `dto` | `auth/*`, `book/*`, `cart/*`, `order/*` | Typed request and response records |
| `security` | `BookstoreUserDetailsService`, `JwtService` | Spring Security user lookup and HS256 token issuance |
| `exception` | `ApiExceptionHandler` + 4 domain exceptions | `ProblemDetail` error mapping |

## REST API endpoints

| Method | Path | Access | Query / Body | Success |
| --- | --- | --- | --- | --- |
| `GET` | `/api/books` | Public | `page` (default `0`, min `0`), `size` (default `9`, min `1`, max `100`) | `200` — `BookPageResponse` (`items`, `page`, `size`, `totalItems`, `totalPages`, `hasNext`, `hasPrevious`) |
| `POST` | `/api/auth/register` | Public | `{ email, password }` (password 8–128 chars) | `201` — `UserResponse` (`id`, `email`) |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200` — `LoginResponse` (`accessToken`, `user`) |
| `GET` | `/api/users/me` | Bearer | — | `200` — `UserResponse` (`id`, `email`) |
| `GET` | `/api/cart` | Bearer | — | `200` — `CartResponse` (`items`, `total`) |
| `POST` | `/api/cart/items` | Bearer | `{ bookId, quantity }` (max cumulative 10 per book) | `200` — updated `CartResponse` |
| `PUT` | `/api/cart/items/{bookId}` | Bearer | `{ quantity }` (1–10) | `200` — updated `CartResponse` |
| `DELETE` | `/api/cart/items/{bookId}` | Bearer | — | `204` — no body |
| `POST` | `/api/orders` | Bearer | — | `201` — `OrderResponse` + `Location: /api/orders/{id}` |
| `GET` | `/api/orders` | Bearer | — | `200` — `OrderResponse[]` (owner's orders, newest first) |
| `GET` | `/api/orders/{orderId}` | Bearer | — | `200` — `OrderResponse` (owner-only) |
| `GET` | `/swagger-ui.html`, `/v3/api-docs` | Public | — | `200` — Swagger UI and OpenAPI 3 specification (`springdoc-openapi` `3.3.0`) |

## Security and JWT

- Public routes: `GET /api/books`, `POST /api/auth/register`, `POST /api/auth/login`, `/swagger-ui/**`, `/swagger-ui.html`, `/v3/api-docs/**`. Everything else requires authentication.
- Passwords hashed with `Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8()`.
- Emails normalized to lowercase before storage and lookup.
- `JwtService` issues HS256 JWTs with:
  - `iss`: `bookstore-api`
  - `sub`: normalized user email
  - `iat`: issuance instant
  - `exp`: `iat + 1 hour`
- `SecurityConfig` validates HS256 signature, issuer, and expiration via `NimbusJwtDecoder` and `JwtValidators.createDefaultWithIssuer("bookstore-api")`.
- Signing key is loaded from `app.jwt.secret` (env var `JWT_SECRET` with a local-dev Base64 fallback in `application.yaml`), decoded with `java.util.Base64`, validated to be at least 32 bytes, and wrapped in `SecretKeySpec(..., "HmacSHA256")`.

## Persistence model

| Table | Entity | Notable columns & constraints |
| --- | --- | --- |
| `books` | `Book` | `id`, `title`, `author`, `price` (`BigDecimal`) |
| `user_accounts` | `UserAccount` | `id`, unique normalized `email`, `password_hash` |
| `carts` | `Cart` | `id`, unique FK to `user_accounts` (owner) |
| `cart_items` | `CartItem` | `id`, FK to `carts`, FK to `books`, unique `(cart_id, book_id)`, `quantity`, orphan removal |
| `customer_orders` | `CustomerOrder` | `id`, FK to `user_accounts` (owner), `created_at` (ms precision), `total` |
| `order_items` | `OrderItem` | `id`, FK to `customer_orders`, snapshot `book_id`, `title`, `author`, `unit_price`, `quantity`, `subtotal` |

### Concurrency and transactions

- `CartService` (`addItem`, `updateItem`, `removeItem`) and `OrderService` (`placeOrder`) lock the owner's `user_accounts` row with `userAccountRepository.findByEmailForUpdate(email)` before reading or writing the cart.
- Locking the owner row even before a cart exists prevents concurrent first additions from creating duplicate carts, prevents lost quantity updates, and prevents two concurrent checkout requests from creating duplicate orders.
- Empty `GET /api/cart` responses return an empty `CartResponse(List.of(), BigDecimal.ZERO)` without writing a cart row.

## Configuration (`application.yaml`)

- Server port: `8080`.
- Datasource: `jdbc:h2:mem:bookstore;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE`.
- `spring.jpa.defer-datasource-initialization: true` ensures Hibernate creates the schema before `data.sql` seeds the 20 books.
- `spring.jpa.hibernate.ddl-auto: create-drop` and `spring.jpa.open-in-view: false`.
- H2 web console is disabled (`spring.h2.console.enabled: false`).

## Error contract (`ProblemDetail`)

`ApiExceptionHandler` returns Spring `ProblemDetail` JSON responses:

| Status | Cause | Extra fields |
| --- | --- | --- |
| `400 Bad Request` | Bean / method validation failure, cart quantity > 10 (`InvalidCartQuantityException`), empty cart checkout (`EmptyCartException`) | `errors: { field: message }` for validation errors |
| `401 Unauthorized` | Invalid credentials, missing user, or missing/invalid/expired bearer token (filter chain) | — |
| `404 Not Found` | Missing book, missing cart item, missing order, or order owned by another user | — |
| `409 Conflict` | Duplicate email on registration (`EmailAlreadyRegisteredException`) | — |
