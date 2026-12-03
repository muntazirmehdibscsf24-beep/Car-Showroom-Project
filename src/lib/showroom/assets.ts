import registry from "./vehicle-assets.json";

export type MechanicalPart = "frontLeftDoor" | "rearLeftDoor" | "frontRightDoor" | "rearRightDoor" | "bonnet" | "boot";
export type PartKey = MechanicalPart | "body" | "wheels" | "interior" | "headlights" | "taillights" | "glass";
export type CameraView = "exterior" | "interior" | "roof" | "underside";
export type EnvironmentName = "studio" | "daylight" | "night";
export type OpenParts = Record<MechanicalPart, boolean>;
export type VehicleAsset = {
  id: string; catalogSlug: string; label: string; manufacturer: string; model: string; year: number | null;
  mode: "native" | "embed" | "unavailable"; url: string | null;
  sourceId: string; sourceUrl: string; license: string; licenseUrl: string; attribution: string;
  limitations: string; interior: string; thumbnail: string; sizeBytes: number | null;
  rotationY?: number; rearLabel?: string; clips?: Partial<Record<MechanicalPart, string>>;
  hinges?: {key: MechanicalPart; node: string; axis: number[]; angle: number}[];
  paintMaterials?: string[]; glassMaterials?: string[]; partNodes?: Record<string, PartKey>;
  steeringNode?: string; eyepointNode?: string;
  sha256?: string;
};

// Sales data remains in Prisma. These records describe geometry, not sale inventory.
export const vehicleAssets = Object.fromEntries(
  registry.assets.map(asset => [asset.catalogSlug, asset as VehicleAsset]),
) as Record<string, VehicleAsset>;
export function modelUrl(asset: VehicleAsset) {
  if (!asset.url || asset.mode !== "native") throw new Error("A native model URL is required");
  return asset.sha256 ? `${asset.url}?v=${asset.sha256.slice(0, 12)}` : asset.url;
}
export const mechanicalParts: MechanicalPart[] = ["frontLeftDoor", "rearLeftDoor", "frontRightDoor", "rearRightDoor", "bonnet", "boot"];
export const closedParts: OpenParts = {frontLeftDoor: false, rearLeftDoor: false, frontRightDoor: false, rearRightDoor: false, bonnet: false, boot: false};
const doorDescription = "Opens this door independently around its inspected source hinge. Cabin trim is limited and differs from the catalog vehicle.";
export const parts: Record<PartKey, {label: string; description: string}> = {
  frontLeftDoor: {label: "Front left door", description: doorDescription},
  rearLeftDoor: {label: "Rear left door", description: doorDescription},
  frontRightDoor: {label: "Front right door", description: doorDescription},
  rearRightDoor: {label: "Rear right door", description: doorDescription},
  bonnet: {label: "Bonnet", description: "Opens the existing bonnet mesh at its source pivot. This asset has limited engine bay detail."},
  boot: {label: "Boot", description: "Opens the source boot mesh at its hinge. Cargo detail is limited."},
  body: {label: "Exterior body", description: "Preview metallic finishes on the reference body. Confirm factory colors with the dealership."},
  wheels: {label: "Wheels", description: "Inspect the source wheel and tyre geometry. Design and dimensions may differ from the catalog trim."},
  interior: {label: "Cabin", description: "Reference cabin with a real steering-wheel camera anchor. Limited detail; equipment and driving position can differ."},
  headlights: {label: "Headlights", description: "Preview emission from the existing front lamp meshes. Beam output is illustrative."},
  taillights: {label: "Taillights", description: "Preview red emission from the existing rear lamp meshes."},
  glass: {label: "Glazing", description: "Transparent reference glazing and reflected studio lighting."},
};
