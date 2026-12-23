# Online Bookstore Web

A React and TypeScript application for browsing books, managing a shopping cart and checking out. The repository currently contains the Vite starter application.

The separate `bookstore-api` repository provides the Spring Boot REST API with JWT bearer authentication, the book catalog, shopping cart and checkout operations. See [ARCHITECTURE.md](ARCHITECTURE.md) for the frontend design and [AGENTS.md](AGENTS.md) for development guidelines.

## Prerequisites

- Node.js 20.19+ or 22.12+ and npm.
- A running Bookstore API is required when API-connected features are available. The API uses port 8080 by default.

## Run locally

From the `bookstore-web` repository root:

```powershell
npm ci
npm run dev
```

Open the URL printed by Vite.

## Run checks

```powershell
npm run lint
npm run build
```

The frontend will use Tailwind CSS, shadcn/ui, React Context API and component tests as bookstore features are introduced.
