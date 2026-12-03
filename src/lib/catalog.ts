import { prisma } from "./prisma";
export async function catalog() {
  const rows = await prisma.vehicle.findMany({
    where: { archived: false },
    include: {
      variants: { include: { inventory: true } },
      specifications: true,
      colors: true,
    },
    orderBy: { position: "asc" },
  });
  return rows.map((v) => {
    const specs = Object.fromEntries(
      v.specifications.map((s) => [s.key, s.value]),
    );
    return {
      slug: v.slug,
      name: v.name,
      category: v.category,
      tagline: v.description,
      price: Math.min(...v.variants.map((x) => x.price)),
      engine: specs.engine ?? v.powertrain,
      power: specs.power ?? "Demo",
      transmission: specs.transmission ?? "Automatic",
      seats: Number(specs.seats ?? 5),
      image: v.image,
      variants: v.variants.map((x) => x.name),
    };
  });
}
