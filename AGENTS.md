# Bookstore Web Development Guidelines

## Project

- This repository contains the React, TypeScript and Vite frontend.
- Read [ARCHITECTURE.md](ARCHITECTURE.md) for the frontend design and [README.md](README.md) for setup and commands.

## Frontend

- Organize application code by feature and shared UI by component responsibility.
- Use Tailwind CSS and shadcn/ui for the interface.
- Use React Context API for shared authentication and cart state. Use local React state for component interactions.
- Keep API calls and TypeScript payload definitions close to the feature that owns them.
- Store the current user and JWT access token in `AuthContext`. Keep the token in `sessionStorage` for same-tab reloads, restore the user through `GET /api/users/me`, and clear it on logout or a rejected bearer token.
- Send `Authorization: Bearer <token>` on protected requests through the shared API client. Keep registration and login public, and obtain a new token by signing in again after expiration.
- Keep backend-calculated cart contents and totals authoritative.
- Use the updated cart returned by add and update requests. After a successful 204 removal, retrieve the cart again. Clear cart state on sign-out.
- Submit checkout using the authenticated cart. Display the saved order returned by the API, clear shared cart state on successful checkout, and allow users to recover from failed requests.
- Use clear loading, empty and error states and accessible forms and controls.

## Workflow

- Follow red, green and refactor for behavior changes, using Vitest and React Testing Library (`npm test`).
- Keep generated shadcn/ui primitives under `src/components/ui` intact when practical. Style React Router `<Link>` navigation items with `buttonVariants` instead of rendering them through Base UI `Button` so native link semantics are preserved.
- Keep changes focused and run relevant tests, lint and builds before committing.
- Keep README.md, ARCHITECTURE.md and AGENTS.md accurate as capabilities and conventions evolve.
- Make small descriptive commits in this repository.
