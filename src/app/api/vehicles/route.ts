import { listVehicles } from "@/lib/vehicles";

export const runtime = "nodejs";

export async function GET() {
  return Response.json(await listVehicles());
}
