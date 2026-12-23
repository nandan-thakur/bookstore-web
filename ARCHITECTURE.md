# Bookstore Web Architecture

## Overview

The frontend is a React TypeScript application built with Vite. It will use the separate Spring Boot Bookstore API for catalog data, authentication, cart operations and checkout. The current application contains the Vite starter screen.

## Frontend design

The planned structure groups the application by feature. Shared reusable UI will live under `components/`, with shadcn/ui primitives and Tailwind CSS styles. Each feature owns its API calls, types, pages, components and tests.

```text
src/
├── components/      # Shared layout and UI components
├── features/
│   ├── catalog/
│   ├── auth/
│   ├── cart/
│   └── checkout/
├── lib/             # Shared API and utility functions
└── test/            # Component test setup
```

## State management

React Context API will share authentication and cart state through `AuthProvider` and `CartProvider` with `useAuth` and `useCart` hooks. `AuthContext` will manage the JWT access token and current user. Browser `sessionStorage` will retain the token across reloads of the same tab, allowing `GET /api/auth/me` to restore the current user. Sign-out or a rejected bearer token will clear the stored token and user state. Forms and other local interactions will use component state. The backend will own cart contents and totals.

## API integration

Vite will proxy `/api` requests to the backend on port 8080 during development. A shared typed request helper will use native `fetch` and include `Authorization: Bearer <accessToken>` on protected requests. Login returns an access token and user from `POST /api/auth/login`. Access tokens expire after one hour. A new login obtains another token.

## Testing

ESLint and the Vite production build are available through npm scripts. Vitest and React Testing Library will support component and user interaction tests once configured.
