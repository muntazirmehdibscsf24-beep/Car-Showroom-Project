# Muntazir Motors

**An interactive Toyota showroom concept for Pakistan.** Explore five vehicles, inspect a Corolla reference in 3D, compare variants, and move from browsing to a simulated reservation or test-drive booking.

[Features](#features) · [Studio gallery](#studio-gallery) · [Run locally](#run-locally) · [Asset credits](#asset-credits)

![Front three-quarter studio render of the Corolla reference in Platinum Pearl](public/renders/corolla-2014/hero-preview.jpg)

*Platinum Pearl studio render of the 2014 Corolla reference. [Open the full-size 4K image](public/renders/corolla-2014/hero-4k.jpg).*

## Features

| Experience | What you can do |
| --- | --- |
| **Vehicle catalog** | Search and compare the Corolla Grande, Yaris, Fortuner, Hilux Revo, and Corolla Cross Hybrid. |
| **Interactive showroom** | Orbit and zoom around the native Corolla model, switch paint and lighting, and open the doors, bonnet, or boot independently. Fortuner, Yaris, and Hilux use opt-in Sketchfab viewers. The Cross uses a photo fallback. |
| **Customer workflows** | Create an account, reserve a vehicle with a simulated 5% deposit, track orders, and book a test drive or appointment. |
| **Admin console** | Manage variants, prices, inventory, orders, simulated refunds, and appointments. |

## Studio gallery

| Rear exterior | Cabin panorama |
| --- | --- |
| [![Rear exterior studio render](public/renders/corolla-2014/rear-preview.jpg)](public/renders/corolla-2014/rear-4k.jpg) | [![Equirectangular cabin panorama preview](public/renders/corolla-2014/cabin-preview.jpg)](public/renders/corolla-2014/cabin-4k.jpg) |

The gallery serves offline Blender Cycles renders, including a 720p [camera film](public/renders/corolla-2014/cinematic.mp4). Interactive mode loads the GLB on demand and renders in the browser using Three.js. See the [hybrid rendering workflow](docs/assets/HYBRID-RENDERING.md) for the media pipeline.

## Stack

| Layer | Tools |
| --- | --- |
| **Application** | Next.js App Router, React, TypeScript, Tailwind CSS, GSAP |
| **3D and media** | Three.js, React Three Fiber, Drei, Blender Cycles |
| **Data and server** | Next.js route handlers, Prisma, SQLite |

## Run locally

Requires Node.js **20.19+** and npm. From the repository root, run the following in PowerShell. On macOS or Linux, use `cp .env.example .env` for the first step.

```powershell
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

### Verification

```sh
npm run lint
npm run typecheck
npm run check:showroom
npm run check:hybrid
npm run build
```

The showroom check writes demo workflow records to the configured database. Use a development database when running it.

## Project layout

| Path | Contents |
| --- | --- |
| [`src/app`](src/app) | Storefront, customer and admin routes, and API handlers |
| [`src/components`](src/components) | Shared UI and interactive showroom components |
| [`src/lib`](src/lib) | Server data access, business logic, and asset configuration |
| [`prisma`](prisma) | Database schema, migrations, and seed script |
| [`public/renders`](public/renders) and [`scripts`](scripts) | Studio media, rendering tools, and verification |

## Asset credits

Muntazir Motors is an independent educational project. Catalog prices, specifications, and finishes are illustrative. Payments and refunds are simulated. The interactive Corolla is a 2014 reference model with different trim details from the advertised Grande.

See the [model credits](public/models/LICENSE.md), [render credits](public/renders/CREDITS.md), and [asset inventory](docs/assets/vehicle-inventory.csv) for provenance and licensing. Catalog reference photos are attributed to [Toyota Indus](https://toyota-indus.com/).
