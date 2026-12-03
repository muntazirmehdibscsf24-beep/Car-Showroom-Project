import { prisma } from "./prisma";

export function listVehicles() {
  return prisma.vehicle.findMany({
    where: { archived: false },
    orderBy: [{ position: "asc" }, { id: "asc" }],
    select: {
      slug: true,
      name: true,
      category: true,
      powertrain: true,
      description: true,
      silhouette: true,
    },
  });
}
