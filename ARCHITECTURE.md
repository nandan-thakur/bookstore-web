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

React Context API will share authentication and cart state through `AuthProvider` and `CartProvider` with `useAuth` and `useCart` hooks. Forms and other local interactions will use component state. The backend will own cart contents and totals.

## API integration

Vite will proxy `/api` requests to the backend on port 8080 during development. A shared typed request helper will use native `fetch`, session cookies and the CSRF token header returned by `GET /api/auth/request-token`. It will refresh the token after successful login or logout and surface HTTP errors to the relevant feature.

## Testing

ESLint and the Vite production build are available through npm scripts. Vitest and React Testing Library will support component and user interaction tests once configured.
