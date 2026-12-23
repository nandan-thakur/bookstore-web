# Bookstore Web Architecture

## Overview

The frontend is a React TypeScript application built with Vite, Tailwind CSS v4, shadcn/ui (Base UI `nova` preset) and React Router. It connects to the separate Spring Boot Bookstore API through Vite's development proxy. The application currently renders the responsive book catalog with loading, success, empty and error states, plus add-to-cart controls ready for authentication and cart state integration.

## Frontend design

Application code is grouped by feature, with shared layout and UI primitives under `components/` and shared utilities under `lib/`. Each feature owns its API calls, TypeScript types, pages, components and tests.

```text
src/
├── components/
│   ├── layout/          # Header and AppLayout
│   └── ui/              # Generated shadcn/ui primitives (Base UI)
├── features/
│   └── catalog/         # Book catalog API, types, BookCard, CatalogPage, tests
├── lib/                 # Shared fetch client, currency formatter, cn utility
├── test/                # Vitest and Testing Library setup
├── App.tsx              # Router and layout composition
├── index.css            # Tailwind v4 and semantic theme tokens
└── main.tsx             # React entry point
```

Path alias `@/*` resolves to `./src/*` in both TypeScript and Vite.

## API integration

Vite proxies `/api` requests to `http://localhost:8080` during development. `src/lib/api.ts` provides a typed `apiRequest` helper built on native `fetch` that:

- Sends `Accept: application/json` and serializes JSON bodies when provided.
- Attaches `Authorization: Bearer <token>` when a token is passed.
- Returns `undefined` for `204 No Content` responses.
- Parses Spring Boot `ProblemDetail` error payloads into `ApiError` instances carrying HTTP status, detail message and optional field errors.
- Propagates `AbortError` cleanly when requests are cancelled and wraps network failures in `ApiError`.

Currency values are formatted with `Intl.NumberFormat` in `src/lib/currency.ts`.

### Catalog API

`src/features/catalog/catalog.api.ts` calls `GET /api/books` via `apiRequest` and returns typed `Book` records (`id`, `title`, `author`, `price`). `CatalogPage` cancels in-flight requests on unmount and renders distinct skeleton loading, empty, retryable error and responsive grid states. Clicking **Add to cart** delegates to `onAddToCart` when supplied, or displays a dismissible inline status notice prompting the visitor to sign in.

## Planned state management and features

React Context API will share authentication and cart state through `AuthProvider` and `CartProvider` with `useAuth` and `useCart` hooks. `AuthContext` will manage the JWT access token and current user, retaining the token in `sessionStorage` for same-tab reloads and restoring the user via `GET /api/users/me`. Sign-out or a rejected bearer token will clear the stored token and user state.

`CartProvider` will retrieve the signed-in user's cart using `GET /api/cart`, replace state from `POST /api/cart/items` and `PUT /api/cart/items/{bookId}`, re-fetch after `DELETE /api/cart/items/{bookId}` returns `204`, and clear cart state on sign-out. Checkout will submit `POST /api/orders`, display the returned order confirmation, retrieve saved orders with `GET /api/orders/{orderId}`, clear shared cart state on success and retain it on failure.

## Testing

Vitest, jsdom, React Testing Library, `@testing-library/jest-dom` and `@testing-library/user-event` are configured in `vite.config.ts` and `src/test/setup.ts`.

- `npm test` runs the test suite once (`vitest run`).
- `npm run test:watch` runs tests in watch mode.
- `npm run lint` runs ESLint (`react-refresh/only-export-components` is disabled only for generated files under `src/components/ui/**`).
- `npm run build` runs TypeScript project references and the Vite production build.
