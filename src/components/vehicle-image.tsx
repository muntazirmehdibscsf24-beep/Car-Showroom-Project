import Image from "next/image";
import type { DemoVehicle } from "@/lib/demo";
export function VehicleImage({
  vehicle,
  className = "",
  priority = false,
}: {
  vehicle: DemoVehicle;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={`vehicle-photo ${className} ${vehicle.slug === "fortuner" ? "scene-photo" : ""}`}
    >
      <Image
        src={vehicle.image}
        alt={`Toyota ${vehicle.name}`}
        fill
        sizes="(max-width: 760px) 100vw, 60vw"
        priority={priority}
        style={{ objectFit: vehicle.slug === "fortuner" ? "cover" : "contain" }}
      />
    </div>
  );
}
