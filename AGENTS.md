# Muntazir Motors

Build a futuristic luxury Toyota dealership for Pakistan. Keep the two-hour foundation MVP focused on a working showroom, a persistent catalog, reusable architecture and visual quality.

## Project requirements

- Next.js App Router, TypeScript, Tailwind CSS, React Three Fiber, Drei, Three.js, GSAP, Prisma and SQLite.
- Initial catalog: Toyota Corolla Grande, Yaris, Fortuner, Hilux Revo and Corolla Cross Hybrid.
- Global palette: Espresso Black `#1C1511`, Dark Walnut `#382820`, Mocha Brown `#795548`, Metallic Bronze `#B58B60`, Sand Beige `#D8C3A5`, Ivory Cream `#F5EFE6`.

## Development rules

- Keep routes and layouts in `src/app`, reusable UI in `src/components`, server data access in `src/lib`, and migrations and seed data in `prisma`.
- Prefer server components. Keep client code limited to browser interactions and load the 3D scene on demand.
- Read the catalog through the shared Prisma query. Keep the seed rerunnable and track schema changes as migrations.
- Use global design tokens, responsive layouts, visible focus states and reduced-motion support. Keep vehicle details available without WebGL.
- Treat showroom artwork and procedural silhouettes as illustrative. Confirm vehicle specifications, pricing and availability before presenting them as factual.
- Verify with lint, type checking and a build. Smoke-test the homepage and catalog endpoint in the development server. Never commit `.env`, the SQLite database or generated build output.
