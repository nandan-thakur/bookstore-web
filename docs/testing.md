# Testing

## Frontend (`bookstore-web`)

Run from the `bookstore-web` repository root:

```powershell
npm test          # Vitest single run
npm run test:watch
npm run lint      # ESLint
npm run build     # TypeScript project build (tsc -b) + Vite production build
```

Test environment: Vitest 5 with `jsdom`, React Testing Library, `@testing-library/jest-dom`, and `@testing-library/user-event` (`src/test/setup.ts`).

### Test suites (9 files, 48 tests)

| File | Tests | Covers |
| --- | --- | --- |
| `src/lib/api.test.ts` | 5 | JSON serialization, bearer header, `204`, `ProblemDetail` → `ApiError`, network errors, `401` handler |
| `src/features/auth/AuthProvider.test.tsx` | 4 | Session restore via `/api/users/me`, `401` cleanup, login/logout state |
| `src/features/auth/LoginPage.test.tsx` | 4 | Validation, successful sign-in & navigation, invalid credentials alert |
| `src/features/auth/RegisterPage.test.tsx` | 3 | Field validation, `409` duplicate email error, redirect to `/login` with prefilled email |
| `src/features/cart/CartProvider.test.tsx` | 4 | Token-scoped cart fetch, add/update replacement, remove re-fetch, `clearCart` |
| `src/features/cart/CartPage.test.tsx` | 7 | Anonymous/loading/empty/error states, quantity stepper, max-10 limit, removal |
| `src/features/catalog/CatalogPage.test.tsx` | 10 | Skeleton loading, error retry, empty & out-of-range states, pagination, INR prices, inline stepper |
| `src/features/checkout/CheckoutPage.test.tsx` | 6 | Order review, successful checkout clearing cart, failure retention, confirmation loading/invalid ID |
| `src/App.test.tsx` | 5 | End-to-end route integration across auth prompt, sign-in redirect, catalog and cart |

## Backend (`bookstore-api`)

Run from the `bookstore-api` repository root:

```powershell
.\mvnw.cmd verify
```

On macOS or Linux, use `./mvnw verify`.

### Test classes (6 files)

| File | Covers |
| --- | --- |
| `BookstoreApiApplicationTests.java` | Spring Boot application context startup |
| `controller/BookControllerTest.java` | Public catalog JSON, pagination parameters, empty results, protected route checks |
| `repository/BookRepositoryTest.java` | JPA persistence with H2 |
| `integration/AuthIntegrationTest.java` | Registration, validation, duplicates, login, JWT lifetime/issuer/tampering, stateless sessions |
| `integration/CartIntegrationTest.java` | Empty cart, add/increment/update/delete, totals, validation, isolation, concurrency, max quantity |
| `integration/OrderIntegrationTest.java` | Checkout totals, cart clearing, item snapshots, ownership, empty cart rejection, concurrent checkout |
