# Flows

End-to-end interactions between the browser, `bookstore-web`, and `bookstore-api`.

## 1. Registration and sign-in

```mermaid
sequenceDiagram
    actor User
    participant Web as bookstore-web
    participant API as bookstore-api

    User->>Web: Submit /register (email, password, confirm)
    Web->>Web: validateRegisterForm()
    Web->>API: POST /api/auth/register
    alt Email already exists
        API-->>Web: 409 ProblemDetail
        Web-->>User: Show conflict alert
    else Success
        API-->>Web: 201 UserResponse
        Web-->>User: Navigate /login (prefill email, success alert)
    end

    User->>Web: Submit /login (email, password)
    Web->>Web: validateLoginForm()
    Web->>API: POST /api/auth/login
    API-->>Web: 200 LoginResponse (accessToken, user)
    Web->>Web: Save token in sessionStorage & AuthContext
    Web-->>User: Navigate to state.from or "/"
```

- Registration enforces valid email (max 254 chars), password length 8–128, and matching confirmation before sending the request.
- Server-side field errors (`problem.errors`) are mapped onto the matching form fields.

## 2. Session restoration and 401 expiry

1. On initial mount, `AuthProvider` reads `sessionStorage.getItem('bookstore.accessToken')`.
2. If present, `isRestoring` starts as `true` and `GET /api/users/me` runs with the bearer token.
3. On `200`, `user` is populated and `CartProvider` automatically triggers `GET /api/cart`.
4. On any `401` (during session restore or any later authenticated request carrying a token), `apiRequest` invokes `AuthProvider.clearSession()`, removing the token from `sessionStorage` and clearing both `user` and token-scoped cart state.
5. Clicking **Sign out** calls `logout()` → `clearSession()` and navigates to `/`. No backend call is made because authentication is stateless.

## 3. Catalog browsing and inline cart stepper

1. `CatalogRoute` reads `?page=N` from the URL (1-indexed), converts to 0-indexed `page`, and requests `GET /api/books?page=<page>&size=9`.
2. In-flight requests are aborted via `AbortController` on page change or unmount.
3. Out-of-range page numbers (e.g., `?page=99`) render an empty state with a button to return to page 1.
4. Anonymous **Add to cart** clicks show an inline notice with a **Sign in** action that passes `{ from, notice }` to `/login`.
5. Signed-in **Add to cart** clicks call `POST /api/cart/items` (`{ bookId, quantity: 1 }`). Once present in `CartContext`, the card switches to an inline `- qty +` stepper and shows an `N in cart` badge.
6. Decrementing from `1` calls `DELETE /api/cart/items/{bookId}`; incrementing is disabled at `MAX_ITEM_QUANTITY` (`10`).
7. While a book request is in flight, its ID is added to `busyBookIds` to prevent duplicate submissions.

## 4. Cart management

```mermaid
sequenceDiagram
    actor User
    participant CartUI as CartPage / CartProvider
    participant API as bookstore-api

    User->>CartUI: Click + or - on CartItemRow
    CartUI->>API: PUT /api/cart/items/{bookId} { quantity }
    API-->>CartUI: 200 CartResponse (server totals)
    CartUI->>CartUI: Replace token-scoped cart state

    User->>CartUI: Click Remove (trash icon)
    CartUI->>API: DELETE /api/cart/items/{bookId}
    API-->>CartUI: 204 No Content
    CartUI->>API: GET /api/cart
    API-->>CartUI: 200 CartResponse
    CartUI->>CartUI: Replace token-scoped cart state
```

## 5. Checkout and order confirmation

```mermaid
sequenceDiagram
    actor User
    participant Checkout as CheckoutPage
    participant Confirm as OrderConfirmation
    participant API as bookstore-api

    User->>Checkout: Click "Place order"
    Checkout->>API: POST /api/orders (Bearer JWT)
    alt Cart empty (400)
        API-->>Checkout: 400 ProblemDetail
        Checkout->>API: GET /api/cart (refreshCart)
        Checkout-->>User: Show error alert
    else Failure (network / 5xx)
        API-->>Checkout: Error
        Checkout-->>User: Retain cart & show retryable error
    else Success
        Note over API: Transaction locks owner row,<br/>snapshots OrderItems, clears cart
        API-->>Checkout: 201 OrderResponse + Location
        Checkout->>Checkout: clearCart()
        Checkout-->>Confirm: Navigate /orders/{id} (replace, state: { order })
        Confirm->>Confirm: Display order immediately
        Confirm->>API: GET /api/orders/{id} (verify saved copy)
        API-->>Confirm: 200 OrderResponse
    end
```
