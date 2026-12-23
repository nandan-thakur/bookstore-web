# Architecture

## System overview

`bookstore-web` is a single-page application that communicates with `bookstore-api` over HTTP/JSON. During development and preview, Vite proxies `/api` requests to `http://localhost:8080`. The backend owns all persistence, authentication, authorization, validation, and monetary calculations.

```mermaid
flowchart LR
    Browser["Browser (React SPA)"] -->|"/api/* (JSON, Bearer JWT)"| Proxy["Vite Dev/Preview Proxy"]
    Proxy --> Controllers["REST Controllers"]
    Controllers --> Security["SecurityFilterChain (HS256 JWT)"]
    Security --> Services["Service Layer (@Transactional)"]
    Services --> Repositories["Spring Data JPA"]
    Repositories --> H2[("H2 in-memory DB")]
```

## Responsibilities

| Concern | Owner | Notes |
| --- | --- | --- |
| Routing and UI states | `bookstore-web` | Loading skeletons, empty states, inline validation, retryable error alerts |
| Auth token storage | `bookstore-web` | `sessionStorage` under `bookstore.accessToken` for same-tab reloads |
| Token issuance and verification | `bookstore-api` | HS256 JWT signed with startup-generated 256-bit key, 1-hour expiry |
| Password hashing | `bookstore-api` | `Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8()` |
| Cart and order totals | `bookstore-api` | `BigDecimal` computed from catalog prices; client never sends prices or user IDs |
| Concurrency control | `bookstore-api` | Pessimistic row lock (`findByEmailForUpdate`) on the owner's `user_accounts` row |
| Historical order integrity | `bookstore-api` | `order_items` stores snapshots of title, author, unit price, and book ID |

## Key design decisions

### Stateless bearer authentication
`SecurityConfig` sets `SessionCreationPolicy.STATELESS` and disables HTTP sessions, CSRF protection, request cache, and server-side logout filters. Every protected API call carries `Authorization: Bearer <token>`.

### Token-scoped client cart state
`CartProvider` tags cached cart data and errors with the active bearer token (`{ token, data }`). Signing out or switching accounts immediately exposes `null` cart state without risking stale data leaking between users.

### Authoritative server responses
- `POST /api/cart/items` and `PUT /api/cart/items/{bookId}` return the updated `CartResponse`; the frontend replaces state directly.
- `DELETE /api/cart/items/{bookId}` returns `204 No Content`; the frontend immediately calls `GET /api/cart` to stay synced.
- `POST /api/orders` copies cart items into immutable `OrderItem` rows and clears the cart within one database transaction.

### Centralized 401 handling
`src/lib/api.ts` exposes `setUnauthorizedHandler`. Whenever a request sent with a bearer token receives HTTP `401`, `AuthProvider.clearSession()` removes the stored token and clears user state.

## Known constraints

- **Ephemeral storage:** H2 runs in memory with `ddl-auto: create-drop`.
- **Ephemeral signing key:** A new HMAC-SHA256 key is generated on startup, so issued JWTs expire on API restart.
- **Per-book quantity limit:** Maximum `10` copies per book, enforced in both UI (`MAX_ITEM_QUANTITY`) and backend (`CartService.MAX_ITEM_QUANTITY`).
- **No payment or shipping workflow:** Checkout confirms the cart directly into a saved order.
- **No order history list endpoint:** Orders are retrieved by ID at `GET /api/orders/{orderId}` (owner-only).
- **Proxy-only API routing:** `bookstore-web` sends requests to relative `/api/*` paths; production deployment requires a reverse proxy or explicit API origin + CORS configuration.
- **Display currency mismatch with seed data:** Seed prices in `data.sql` are numeric values (`24.99`–`49.99`); the frontend formats them as INR (`en-IN`, `₹`).
