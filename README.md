# Muntazir Motors

**An interactive Toyota showroom concept for Pakistan, with real-time 3D exploration, vehicle comparison, and simulated reservations.**

[Showroom screenshots](#showroom-screenshots) · [Features](#features) · [Run locally](#run-locally) · [4K studio renders](#studio-gallery) · [Asset credits](#asset-credits)

[![Muntazir Motors homepage with a Toyota Fortuner against the bronze-lit showroom](docs/screenshots/homepage.png)](docs/screenshots/homepage.png)

*The storefront pairs an espresso backdrop with bronze accents and ivory typography.*

## Showroom screenshots

| Fortuner in Interactive 3D | Vehicle catalog | Mobile storefront |
| :---: | :---: | :---: |
| [![Silver 2015 Toyota Fortuner in the live 3D showroom, viewed from the front three-quarter angle](docs/screenshots/fortuner-3d.png)](docs/screenshots/fortuner-3d.png) | [![Desktop Toyota catalog with filters and vehicle cards](docs/screenshots/vehicle-catalog.png)](docs/screenshots/vehicle-catalog.png) | [<img src="docs/screenshots/mobile-homepage.png" width="210" alt="Responsive homepage with a compact navigation menu">](docs/screenshots/mobile-homepage.png) |
| Orbit the 2015 Fortuner and zoom in on its exterior. | Filter the collection by body style or search by model. | The hero and primary actions adapt to a narrow screen. |

The Fortuner reference is hosted on Sketchfab. Model and textures by emperator biker, with export and edits by BHP3D. [Model source](https://sketchfab.com/3d-models/663a6ab1ca4248acb3d0468cb23ad52b) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

[See the Corolla’s native 3D controls](docs/screenshots/corolla-interactive.png) for paint, lighting, and movable panels.

## Features

| Experience | What you can do |
| --- | --- |
| **Vehicle catalog** | Search and compare the Corolla Grande, Yaris, Fortuner, Hilux Revo, and Corolla Cross Hybrid. |
| **Interactive showroom** | Orbit and zoom around the native Corolla model, switch paint and lighting, and open the doors, bonnet, or boot independently. Fortuner, Yaris, and Hilux use opt-in Sketchfab viewers. The Cross uses a photo fallback. |
| **Customer workflows** | Create an account, reserve a vehicle with a simulated 5% deposit, track orders, and book a test drive or appointment. |
| **Admin console** | Manage variants, prices, inventory, orders, simulated refunds, and appointments. |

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

1. Open the [showroom](http://localhost:3000/showroom?view=toyota), select the Corolla, and switch to **Interactive 3D**. Try a different paint finish and open the bonnet.
2. Browse the [vehicle catalog](http://localhost:3000/vehicles), open a vehicle, and choose **Compare with the collection** to compare it with another model.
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

## Project layout

| Path | Contents |
| --- | --- |
| [`src/app`](src/app) | Storefront, customer and admin routes, and API handlers |
| [`src/components`](src/components) | Shared UI and interactive showroom components |
| [`src/lib`](src/lib) | Server data access, business logic, and asset configuration |
| [`prisma`](prisma) | Database schema, migrations, and seed script |
| [`public/renders`](public/renders) and [`scripts`](scripts) | Studio media, rendering tools, and verification |

## Studio gallery

| Front three-quarter | Rear exterior | Cabin panorama |
| :---: | :---: | :---: |
| [![Platinum Pearl Corolla front studio render](public/renders/corolla-2014/hero-preview.jpg)](public/renders/corolla-2014/hero-4k.jpg) | [![Corolla rear exterior studio render](public/renders/corolla-2014/rear-preview.jpg)](public/renders/corolla-2014/rear-4k.jpg) | [![Equirectangular Corolla cabin panorama](public/renders/corolla-2014/cabin-preview.jpg)](public/renders/corolla-2014/cabin-4k.jpg) |

Select any preview to open its full-size 4K Blender Cycles render. The [720p camera film](public/renders/corolla-2014/cinematic.mp4) and [hybrid rendering workflow](docs/assets/HYBRID-RENDERING.md) show how the studio media complements the real-time viewer.

## Asset credits

Muntazir Motors is an independent educational project. Catalog prices, specifications, and finishes are illustrative. Payments and refunds are simulated. The interactive Corolla is a 2014 reference model with different trim details from the advertised Grande.

See the [model credits](public/models/LICENSE.md), [render credits](public/renders/CREDITS.md), and [asset inventory](docs/assets/vehicle-inventory.csv) for provenance and licensing. Catalog reference photos are attributed to [Toyota Indus](https://toyota-indus.com/).
