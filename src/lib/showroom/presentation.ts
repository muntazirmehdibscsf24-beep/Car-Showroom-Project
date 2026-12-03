import manifest from "./presentation.json";
import type { EnvironmentName, VehicleAsset } from "./assets";
import profile from "./render-profile.json";

export type RenderMedia = {
  id: string;
  assetId: string;
  sourceSha256: string;
  lookVersion: number;
  kind: "still" | "video" | "panorama";
  label: string;
  src: string;
  preview: string;
  width: number;
  height: number;
  finish: string;
  environment: EnvironmentName;
  renderer: string;
  samples: number;
  credit: string;
};

export function matchingMedia(asset: VehicleAsset, finish: string, environment: EnvironmentName): RenderMedia[] {
  // A render must depict the same geometry and finish as the live selection.
  return (manifest.items as RenderMedia[]).filter(item => item.lookVersion === profile.version && item.assetId === asset.id &&
    item.sourceSha256 === asset.sha256 && item.finish.toLowerCase() === finish.toLowerCase() && item.environment === environment);
}
