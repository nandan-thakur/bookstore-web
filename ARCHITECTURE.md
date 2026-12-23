# Bookstore Web Architecture

## Overview

The frontend is a React TypeScript application built with Vite, Tailwind CSS v4, shadcn/ui (Base UI `nova` preset) and React Router. It connects to the separate Spring Boot Bookstore API through Vite's development proxy. The application provides the responsive book catalog, registration, sign-in, same-tab session restoration, client-side sign-out, authenticated shopping cart management, checkout review and saved order confirmations.

## Frontend design

Application code is grouped by feature, with shared layout and UI primitives under `components/` and shared utilities under `lib/`. Each feature owns its API calls, TypeScript types, pages, components and tests.

```text
src/
├── components/
│   ├── layout/          # Header and AppLayout
│   └── ui/              # Generated shadcn/ui primitives (Base UI)
├── features/
│   ├── auth/            # Auth API, types, validation, Context/Provider, useAuth, Login/Register pages, tests
│   ├── cart/            # Cart API, types, Context/Provider, useCart, CartItemRow, CartPage, tests
│   ├── catalog/         # Book catalog API, types, BookCard, CatalogPage, tests
│   └── checkout/        # Order API, types, CheckoutPage, OrderConfirmation, tests
├── lib/                 # Shared fetch client, currency formatter, cn utility
├── test/                # Vitest and Testing Library setup
├── App.tsx              # Router, AuthProvider, CartProvider and layout composition
├── index.css            # Tailwind v4 and semantic theme tokens
└── main.tsx             # React entry point
```

Path alias `@/*` resolves to `./src/*` in both TypeScript and Vite.

## API integration

Vite proxies `/api` requests to `http://localhost:8080` during development. `src/lib/api.ts` provides a typed `apiRequest` helper built on native `fetch` that:

- Sends `Accept: application/json` and serializes JSON bodies when provided.
- Attaches `Authorization: Bearer <token>` when a token is passed.
- Notifies the registered unauthorized handler when a request carrying a bearer token receives `401`.
- Returns `undefined` for `204 No Content` responses.
- Parses Spring Boot `ProblemDetail` error payloads into `ApiError` instances carrying HTTP status, detail message and optional field errors.
- Propagates `AbortError` cleanly when requests are cancelled and wraps network failures in `ApiError`.

Currency values are formatted in Indian Rupees (`en-IN`, `INR`, `₹`) with `Intl.NumberFormat` in `src/lib/currency.ts`.

### Catalog API

`src/features/catalog/catalog.api.ts` calls `GET /api/books?page=<page>&size=<size>` (default page size `9`) via `apiRequest` and returns a typed `BookPage` containing `items` (`Book[]`), `page`, `size`, `totalItems`, `totalPages`, `hasNext` and `hasPrevious`. `CatalogPage` cancels in-flight requests on unmount and renders skeleton loading, empty, retryable error, responsive grid and pagination controls. When a book is already in the cart, `BookCard` shows its quantity badge (`N in cart`) and switches the **Add to cart** button to an inline `- qty +` stepper synced with `CartProvider` (decrementing from `1` removes the item). When an anonymous visitor selects **Add to cart**, the route prompts them to sign in and links directly to `/login`.

### Authentication and session management

`AuthProvider` manages the current user and JWT access token in `AuthContext`, exposed through `useAuth`. The token is stored in `sessionStorage` under `bookstore.accessToken` so same-tab reloads restore the session via `GET /api/users/me`.

- Registration calls `POST /api/auth/register` with inline validation matching the API constraints (`email`, password 8–128 chars, matching confirmation) and redirects to `/login` with the registered email prefilled.
- Sign-in calls `POST /api/auth/login`, stores the returned `accessToken`, updates user state and navigates back to the requested route or catalog.
- Sign-out clears `sessionStorage` and resets auth state client-side.
- A `401` response on session restoration or any authenticated API request invokes the unauthorized handler to clear the stored token and user state.

Navigation links in the header style React Router `<Link>` elements with `buttonVariants` so anchor link semantics are preserved.

### Cart API

`CartProvider` manages the authenticated user's cart in `CartContext`, exposed through `useCart`, scoping cached cart data to the active bearer token so signing out or switching accounts never leaks stale state.

- Retrieves the cart on sign-in with `GET /api/cart`.
- Replaces shared cart state directly with the response from `POST /api/cart/items` and `PUT /api/cart/items/{bookId}`.
- Calls `DELETE /api/cart/items/{bookId}` (`204 No Content`) and retrieves the authoritative cart again with `GET /api/cart`.
- Displays server-calculated unit prices, quantities, subtotals and total, along with loading, empty, anonymous and recoverable error states.
- Exposes `clearCart()` for clearing shared cart state after order completion, and shows the total item count badge in the header when signed in.

### Checkout and order API

`CheckoutPage` (`/checkout`) renders an order review from the shared cart and submits `POST /api/orders` with the bearer token.

- On success, shared cart state is cleared via `clearCart()` and the user is navigated to `/orders/:orderId`.
- On failure, the cart is retained and a recoverable error alert allows retrying.
- `OrderConfirmation` (`/orders/:orderId`) retrieves the saved order via `GET /api/orders/{orderId}` (using the freshly created order from route state when available for immediate display) and renders its ID, formatted creation time, immutable item snapshots and server-calculated total.

## Testing

Vitest, jsdom, React Testing Library, `@testing-library/jest-dom` and `@testing-library/user-event` are configured in `vite.config.ts` and `src/test/setup.ts`.

- `npm test` runs the test suite once (`vitest run`).
- `npm run test:watch` runs tests in watch mode.
- `npm run lint` runs ESLint (`react-refresh/only-export-components` is disabled only for generated files under `src/components/ui/**`).
- `npm run build` runs TypeScript project references and the Vite production build.
