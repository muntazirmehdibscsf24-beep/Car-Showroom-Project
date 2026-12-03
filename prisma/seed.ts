import { PrismaClient } from "@prisma/client";
import { demoVehicles, finishes } from "../src/lib/demo";
import { hashPassword } from "../src/lib/auth";
const db = new PrismaClient();
async function seed() {
  for (const [position, v] of demoVehicles.entries()) {
    const vehicle = await db.vehicle.upsert({
      where: { slug: v.slug },
      create: {
        slug: v.slug,
        name: v.name,
        category: v.category,
        powertrain: v.engine,
        description: v.tagline,
        silhouette: "suv",
        position,
        image: v.image,
      },
      update: { image: v.image },
    });
    for (const name of v.variants) {
      const variant = await db.variant.upsert({
        where: { vehicleId_name: { vehicleId: vehicle.id, name } },
        create: { vehicleId: vehicle.id, name, price: v.price },
        update: {},
      });
      await db.inventory.upsert({
        where: { variantId: variant.id },
        create: { variantId: variant.id, available: 5 },
        update: {},
      });
    }
    for (const f of finishes)
      await db.color.upsert({
        where: { vehicleId_name: { vehicleId: vehicle.id, name: f.name } },
        create: { vehicleId: vehicle.id, ...f },
        update: {},
      });
    for (const [key, value] of Object.entries({
      engine: v.engine,
      power: v.power,
      transmission: v.transmission,
      seats: String(v.seats),
    }))
      await db.specification.upsert({
        where: { vehicleId_key: { vehicleId: vehicle.id, key } },
        create: { vehicleId: vehicle.id, key, value },
        update: {},
      });
  }
  const demoAccounts = [
    ["admin@muntazirmotors.pk", "Showroom Admin", "ADMIN", process.env.SHOWROOM_DEMO_ADMIN_PASSWORD],
    ["customer@muntazirmotors.pk", "Demo Customer", "CUSTOMER", process.env.SHOWROOM_DEMO_CUSTOMER_PASSWORD],
  ] as const;
  for (const [email, name, role, password] of demoAccounts) {
    if (!password) continue;
    if (password.length < 12) {
      throw new Error("Set a password of at least 12 characters for " + email);
    }
    await db.user.upsert({
      where: { email },
      create: { email, name, role, passwordHash: hashPassword(password) },
      update: {},
    });
  }
}
seed().finally(() => db.$disconnect());
