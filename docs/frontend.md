# Frontend (`bookstore-web`)

Code is grouped by feature under `src/features/`, with shared layout and generated shadcn/ui primitives under `src/components/` and shared utilities under `src/lib/`. TypeScript and Vite both resolve `@/*` to `./src/*`.

## Directory structure

```text
src/
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx        # Header, main container, footer shell
│   │   └── Header.tsx           # Brand link, nav links, cart badge, user email, sign out
│   └── ui/                      # shadcn/ui primitives (Base UI, base-nova style)
│       ├── alert.tsx
│       ├── badge.tsx
│       ├── button.tsx
│       ├── card.tsx
│       ├── empty.tsx
│       ├── field.tsx
│       ├── input.tsx
│       ├── label.tsx
│       ├── separator.tsx
│       └── skeleton.tsx
├── features/
│   ├── auth/
│   │   ├── auth.api.ts          # registerUser, loginUser, getCurrentUser
│   │   ├── auth.types.ts        # User, AuthCredentials, LoginResponse
│   │   ├── auth.validation.ts   # Client-side email/password validators
│   │   ├── AuthContext.ts       # Context + TOKEN_STORAGE_KEY ('bookstore.accessToken')
│   │   ├── AuthProvider.tsx     # Session restore, login, register, logout, 401 handler
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── useAuth.ts
│   ├── cart/
│   │   ├── cart.api.ts          # getCart, addCartItem, updateCartItem, removeCartItem
│   │   ├── cart.types.ts        # MAX_ITEM_QUANTITY (10), CartItem, Cart
│   │   ├── CartContext.ts
│   │   ├── CartItemRow.tsx      # Quantity stepper, max label, subtotal, remove button
│   │   ├── CartPage.tsx
│   │   ├── CartProvider.tsx     # Token-scoped cart state, itemCount, clearCart
│   │   └── useCart.ts
│   ├── catalog/
│   │   ├── BookCard.tsx         # Card with price, "N in cart" badge, Add or - qty + stepper
│   │   ├── catalog.api.ts       # DEFAULT_PAGE_SIZE (9), getBooks
│   │   ├── catalog.types.ts     # Book, BookPage, GetBooksParams
│   │   └── CatalogPage.tsx      # Loading skeleton, empty/out-of-range, error retry, pagination
│   └── checkout/
│       ├── CheckoutPage.tsx     # Order review and Place order submission
│       ├── order.api.ts         # placeOrder, getOrders, getOrder
│       ├── order.types.ts       # Order, OrderItem
│       ├── OrderConfirmation.tsx# Saved order view with route-state fast path + GET refetch
│       └── OrdersPage.tsx       # Past orders list linking to /orders/:orderId
├── lib/
│   ├── api.ts                   # apiRequest, ApiError, ProblemDetail, setUnauthorizedHandler
│   ├── currency.ts              # formatCurrency (en-IN, INR)
│   └── utils.ts                 # cn class-merging helper
├── test/
│   └── setup.ts                 # @testing-library/jest-dom + cleanup afterEach
├── App.tsx                      # BrowserRouter, AuthProvider, CartProvider, Routes
├── index.css                    # Tailwind v4 theme tokens (light warm ground, forest primary)
└── main.tsx                     # React root mount
```

## Routes

| Path | Component | Access | Behavior |
| --- | --- | --- | --- |
| `/` | `CatalogRoute` → `CatalogPage` | Public | Reads `?page=N` (1-indexed in URL, 0-indexed in API). Anonymous clicks on **Add to cart** show a notice linking to `/login` with return state. |
| `/login` | `LoginPage` | Public | Prefills `registeredEmail` from registration state and navigates back to `state.from` or `/` after sign-in. |
| `/register` | `RegisterPage` | Public | Inline validation matching API rules (valid email up to 254 chars, password 8–128 chars, matching confirmation). Redirects to `/login` on success. |
| `/cart` | `CartPage` | Signed-in | Prompts anonymous visitors to sign in. Shows skeleton, empty, error retry, item list with steppers, and order summary. |
| `/checkout` | `CheckoutPage` | Signed-in | Reviews shared cart items, submits `POST /api/orders`, clears cart on success, replaces route to `/orders/:orderId`. On HTTP `400`, refreshes cart. |
| `/orders` | `OrdersPage` | Signed-in | Lists authenticated user's orders newest-first via `GET /api/orders` and links each row to `/orders/:orderId`. |
| `/orders/:orderId` | `OrderConfirmation` | Signed-in | Validates positive integer ID, displays route-state order immediately if matching, and fetches authoritative record via `GET /api/orders/:orderId`. |
| `*` | `<Navigate to="/" replace />` | Public | Redirects unknown paths to the catalog. |

## Shared API client (`src/lib/api.ts`)

`apiRequest<T>(path, options)` wraps native `fetch`:

- Always sets `Accept: application/json`.
- Serializes `body` as JSON and sets `Content-Type: application/json` when provided.
- Attaches `Authorization: Bearer <token>` when `token` is supplied.
- Calls the registered `unauthorizedHandler` when a request carrying a bearer token returns `401`.
- Parses Spring Boot `ProblemDetail` payloads (`title`, `detail`, `status`, `errors`) into `ApiError`.
- Returns `undefined` for `204 No Content`.
- Re-throws `DOMException` (`AbortError`) untouched for cancelled effects and wraps network failures in `ApiError` with status `0`.

## State management

- **`AuthProvider`** — Holds `user`, `accessToken`, `isAuthenticated`, and `isRestoring`. Initializes `accessToken` from `sessionStorage.getItem('bookstore.accessToken')` (wrapped in `try/catch`). On mount with a stored token and no user, calls `GET /api/users/me` with an `AbortController`.
- **`CartProvider`** — Watches `isAuthenticated && accessToken`. Fetches `GET /api/cart` when signed in, exposes `itemCount`, `isLoading`, `error`, `refreshCart`, `addItem`, `updateItem`, `removeItem`, and `clearCart`. State entries are keyed by token so stale data cannot render after logout or account switch.
- **Local component state** — Per-book busy flags (`busyBookIds: Set<number>`), page notices, form values, and field validation errors stay local to the component or route.

## UI and accessibility conventions

- Navigation links use React Router `<Link>` styled with `buttonVariants(...)` instead of wrapping links in Base UI `Button`, preserving native anchor semantics.
- Prices use `tabular-nums` and `formatCurrency()` (`en-IN`, `INR`).
- Form inputs associate labels via `htmlFor` and errors via `aria-invalid` / `aria-describedby`.
- Quantity steppers group `-`, live count (`aria-live="polite"`), and `+` in `role="group"` with descriptive `aria-label` attributes.
- Theme tokens live in `src/index.css` using OKLCH values (warm off-white background, dark forest-green primary, Geist Variable font).
