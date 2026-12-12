# Muntazir Motors

**Muntazir Motors is a full-stack demo of a Toyota dealership in Pakistan. Browse the lineup, explore the Fortuner in 3D, compare vehicles, and book a test drive or simulate a reservation.**

[About the project](#about-the-project) · [Showroom screenshots](#showroom-screenshots) · [Features](#features) · [Run locally](#run-locally) · [4K studio renders](#studio-gallery) · [Asset credits](#asset-credits)

[![Muntazir Motors homepage with a Toyota Fortuner against the bronze-lit showroom](docs/screenshots/homepage.png)](docs/screenshots/homepage.png)

*The Fortuner welcomes visitors to the showroom, with direct links to the 3D experience and the vehicle collection.*

## About the project

We built Muntazir Motors around the decisions a buyer makes before visiting a showroom. A visitor can inspect the Fortuner from different angles, compare it with a Hilux Revo, and request a test drive. A signed-in customer can pick a variant, complete a simulated 5% deposit, and track the reservation from their dashboard.

The dealership has its own admin console for updating prices and available stock, reviewing reservations, handling simulated refunds, and managing appointments. The seeded catalog uses Pakistani rupees and illustrative vehicle specifications.

## Showroom screenshots

| Fortuner in Interactive 3D | Fortuner model details | Fortuner on mobile |
| :---: | :---: | :---: |
| [![Silver 2015 Toyota Fortuner in the live 3D showroom, viewed from the front three-quarter angle](docs/screenshots/fortuner-3d.png)](docs/screenshots/fortuner-3d.png) | [![Fortuner detail page showing the demo price, variant selector, finish options, and booking buttons](docs/screenshots/fortuner-details.png)](docs/screenshots/fortuner-details.png) | [<img src="docs/screenshots/mobile-homepage.png" width="210" alt="Responsive homepage with a compact navigation menu">](docs/screenshots/mobile-homepage.png) |
| Inspect the Fortuner’s exterior from different angles and zoom in on details. | Choose a variant and finish, then compare, reserve, or arrange a test drive. | Open the showroom or browse the collection from a phone. |

The Fortuner reference is hosted on Sketchfab. Model and textures by emperator biker, with export and edits by BHP3D. [Model source](https://sketchfab.com/3d-models/663a6ab1ca4248acb3d0468cb23ad52b) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Features

| Experience | What you can do |
| --- | --- |
| **Find a vehicle** | Browse five Toyota models, search by name, or filter by sedan, SUV, pickup, and hybrid. Compare vehicles side by side before opening a model’s detail page. |
| **Explore the Fortuner** | Switch to **Interactive 3D** and load the hosted 2015 Fortuner reference. Drag to orbit, zoom in on the exterior, or pan for a closer look. Yaris and Hilux also have hosted viewers. The Corolla has a native viewer with paint, lights, and movable panels. The Cross has a photo view. |
| **Reserve or book a test drive** | Choose a variant, complete the simulated deposit, and follow the order in your customer dashboard. For a test drive, choose a preferred date and check the appointment status in the same dashboard. |
| **Manage the showroom** | Use the admin console to update variants, prices, and stock, review orders and appointments, and process simulated refunds. |

## Tech stack

| Layer | Tools |
| --- | --- |
| **Application** | Next.js App Router, React, TypeScript, Tailwind CSS, GSAP |
| **3D and media** | Three.js, React Three Fiber, Drei, Blender Cycles |
| **Data and server** | Next.js route handlers, Prisma, SQLite |

## Run locally

Requires Node.js **20.19+** and npm. Run the following in PowerShell. On macOS or Linux, use `cp .env.example .env` in place of `Copy-Item .env.example .env`.

```powershell
git clone https://github.com/muntazirmehdibscsf24-beep/Car-Showroom-Project.git
cd Car-Showroom-Project
Copy-Item .env.example .env
npm ci
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Setup applies Prisma migrations and seeds the catalog. SQLite data is stored in `prisma/showroom.db`.

To try the customer or admin workflows, add `SHOWROOM_DEMO_CUSTOMER_PASSWORD` and `SHOWROOM_DEMO_ADMIN_PASSWORD` to your local `.env`, each with a password of at least 12 characters, then rerun `npm run db:seed`. Each account is created only when its password is supplied. Rerunning the seed preserves existing passwords.

| Demo role | Email |
| --- | --- |
| Customer | `customer@muntazirmotors.pk` |
| Admin | `admin@muntazirmotors.pk` |

### Try the demo

1. Open the [showroom](http://localhost:3000/showroom?view=toyota), choose **Fortuner** under **Select your Toyota**, and switch to **Interactive 3D**. Select **Load interactive reference**, then drag to orbit or scroll to zoom.
2. Browse the [vehicle catalog](http://localhost:3000/vehicles), filter by **SUV**, and open the Fortuner. Choose **Compare with the collection** to see how it compares with another model.
3. Sign in as a customer and choose **Reserve this model**. Confirm the simulated deposit, then open your [dashboard](http://localhost:3000/dashboard) to see the order. You can also request a [test drive](http://localhost:3000/test-drive).
4. Sign in with your seeded admin account and open the [admin console](http://localhost:3000/admin) to review orders and appointments.

### Verification

```sh
npm run lint
npm run typecheck
npm run check:showroom
npm run check:hybrid
npm run build
```

## Vercel deployment

Import this repository as a Next.js project and connect a Neon database for the Production environment. Use the integration’s default environment variable names, `DATABASE_URL` for the pooled connection and `DATABASE_URL_UNPOOLED` for the direct connection. Connect a separate database branch for Preview deployments.

The Vercel build derives the PostgreSQL schema from `prisma/schema.prisma`, applies migrations from `prisma/postgres/migrations`, seeds the catalog, and builds the app. When changing the model, add migrations for both databases. To use the hosted admin console, set `SHOWROOM_DEMO_ADMIN_PASSWORD` as a sensitive Production environment variable, redeploy, and sign in as `admin@muntazirmotors.pk`.

## Project layout

| Path | Contents |
| --- | --- |
| [`src/app`](src/app) | Storefront, customer and admin routes, and API handlers |
| [`src/components`](src/components) | Shared UI and interactive showroom components |
| [`src/lib`](src/lib) | Server data access, business logic, and asset configuration |
| [`prisma`](prisma) | Database schema, migrations, and seed script |
| [`public/renders`](public/renders) and [`scripts`](scripts) | Studio media, rendering tools, and verification |

## Studio gallery

<details>
<summary>Open the 4K Corolla studio render archive</summary>

| Front three-quarter | Rear exterior | Cabin panorama |
| :---: | :---: | :---: |
| [![Platinum Pearl Corolla front studio render](public/renders/corolla-2014/hero-preview.jpg)](public/renders/corolla-2014/hero-4k.jpg) | [![Corolla rear exterior studio render](public/renders/corolla-2014/rear-preview.jpg)](public/renders/corolla-2014/rear-4k.jpg) | [![Equirectangular Corolla cabin panorama](public/renders/corolla-2014/cabin-preview.jpg)](public/renders/corolla-2014/cabin-4k.jpg) |

Select any preview to open its full-size 4K Blender Cycles render. The [720p camera film](public/renders/corolla-2014/cinematic.mp4) and [hybrid rendering workflow](docs/assets/HYBRID-RENDERING.md) show how the studio media complements the real-time viewer.

</details>

## Asset credits

Muntazir Motors is an independent educational project. Catalog prices, specifications, and finishes are illustrative. Payments and refunds are simulated. The interactive Corolla is a 2014 reference model with different trim details from the advertised Grande.

See the [model credits](public/models/LICENSE.md), [render credits](public/renders/CREDITS.md), and [asset inventory](docs/assets/vehicle-inventory.csv) for provenance and licensing. Catalog reference photos are attributed to [Toyota Indus](https://toyota-indus.com/).
