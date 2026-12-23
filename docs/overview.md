# Overview

Online Bookstore is a full-stack web application split into two repositories:

- **`bookstore-web`** — React + TypeScript frontend built with Vite, Tailwind CSS v4, shadcn/ui (Base UI `nova` preset), and React Router.
- **`bookstore-api`** — Java 17 Spring Boot REST API with Spring Security (OAuth2 Resource Server JWT), Spring Data JPA, and an in-memory H2 database.

## Capabilities

- Browse a paginated book catalog (9 books per page, 20 seeded software engineering titles) with URL-synced page numbers (`/?page=2`).
- Register an account, sign in with JWT bearer authentication, restore the session across same-tab reloads, and sign out client-side.
- Manage a per-user shopping cart from both the catalog cards (inline `- qty +` stepper) and the `/cart` page, capped at 10 copies per book.
- Review server-calculated line subtotals and totals at `/checkout`, place an order, and view the saved order confirmation at `/orders/:orderId`.
- Format prices in Indian Rupees (`en-IN`, `INR`, `₹`) using `Intl.NumberFormat`.

## Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8, React Router 7, Tailwind CSS 4, Base UI / shadcn/ui, Lucide icons, Geist Variable font |
| Frontend testing | Vitest 5, jsdom, React Testing Library, `@testing-library/jest-dom`, `@testing-library/user-event` |
| Backend | Java 17, Spring Boot 4.2.1, Spring Web MVC, Spring Data JPA, Spring Security, OAuth2 Resource Server (HS256 JWT), Bean Validation |
| Database | H2 in-memory (`jdbc:h2:mem:bookstore`), Hibernate `create-drop`, `data.sql` seed |
| Backend testing | Spring Boot test starters (WebMvc MockMvc, Data JPA, Security, Validation) |

## Run locally

### 1. Start the API (`bookstore-api`)

Requires Java 17. Uses the included Maven Wrapper.

```powershell
.\mvnw.cmd spring-boot:run
```

On macOS or Linux, run `./mvnw spring-boot:run`. The API listens on `http://localhost:8080`.

### 2. Start the frontend (`bookstore-web`)

Requires Node.js 20.19+ or 22.12+ and npm.

```powershell
npm ci
npm run dev
```

Vite serves the app on `http://localhost:5173` and proxies `/api` requests to `http://localhost:8080`.

## In-memory data notice

`bookstore-api` stores users, carts, and orders in memory only and generates a fresh 256-bit HS256 JWT signing key on every startup. Restarting the backend clears runtime data, invalidates existing access tokens, and reloads only the 20 seeded books from `data.sql`.

## Hosting this documentation on GitHub Pages

1. Commit and push `docs/` to the `main` branch of `nandan-thakur/bookstore-web`.
2. Open the repository **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Select branch `main` and folder `/docs`, then save.

The site uses only static HTML, CSS, inline JavaScript, inline SVG diagrams, Markdown files, and PNG screenshots—no external CDN, npm package, or build step. `docs/.nojekyll` disables Jekyll processing on GitHub Pages.
