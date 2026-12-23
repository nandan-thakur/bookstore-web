# Online Bookstore Web

A React and TypeScript application for browsing books, managing a shopping cart and checking out. The application uses Tailwind CSS, shadcn/ui, React Router, Vitest and React Testing Library, and provides the responsive book catalog, account registration, sign-in, session restoration, client-side sign-out, shopping cart management, checkout review and order confirmations.

The separate `bookstore-api` repository provides the Spring Boot REST API with JWT bearer authentication, the book catalog, shopping cart and checkout operations. See [ARCHITECTURE.md](ARCHITECTURE.md) for the frontend design, [AGENTS.md](AGENTS.md) for development guidelines, and [docs/](docs/README.md) for the tabbed GitHub Pages documentation ([docs/index.html](docs/index.html)) and application screenshots.

## Prerequisites

- Node.js 20.19+ or 22.12+ and npm.
- A running Bookstore API on port 8080 so the development proxy can serve `/api/books` and subsequent API endpoints.

## Run locally

From the `bookstore-web` repository root:

```powershell
npm ci
npm run dev
```

Open the URL printed by Vite. Vite proxies `/api` requests to `http://localhost:8080`.

> **Important (in-memory database):** The backend uses an in-memory H2 database. Every time `bookstore-api` restarts, registered accounts, carts and completed orders are lost and only the 20 sample books are reloaded. The JWT signing key is read from `app.jwt.secret` (override `JWT_SECRET` in production). Interactive API docs run at `http://localhost:8080/swagger-ui.html`.

## Run checks

```powershell
npm test
npm run lint
npm run build
```

Use `npm run test:watch` to run Vitest in watch mode during development.
