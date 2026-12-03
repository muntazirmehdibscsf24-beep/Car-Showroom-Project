import fs from "node:fs";
import crypto from "node:crypto";

// JSON is the source of truth. This script refreshes measured native metadata
// and exports an inventory without replacing hand-authored asset configurations.
const registryPath = "src/lib/showroom/vehicle-assets.json";
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
for (const asset of registry.assets) {
  if (asset.mode !== "native") continue;
  if (!asset.url?.startsWith("/models/") || asset.url.includes("..")) throw new Error("Native asset must be under public/models");
  const bytes = fs.readFileSync("public" + asset.url);
  if (bytes.toString("utf8", 0, 4) !== "glTF" || bytes.readUInt32LE(4) !== 2) throw new Error("Expected glTF 2 GLB");
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  asset.sizeBytes = bytes.length;
  asset.sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  asset.materials = (gltf.materials ?? []).map(material => material.name);
  asset.triangles = (gltf.meshes ?? []).reduce((sum, mesh) => sum + mesh.primitives.reduce((n, primitive) => n + (gltf.accessors[primitive.indices]?.count || 0) / 3, 0), 0);
  fs.writeFileSync(`docs/assets/${asset.id}.inspection.json`, JSON.stringify({
    id: asset.id, sizeBytes: asset.sizeBytes, sha256: asset.sha256,
    triangles: asset.triangles, generator: gltf.asset.generator,
    nodes: gltf.nodes, materials: gltf.materials, animations: gltf.animations ?? [],
    extensions: gltf.extensionsUsed ?? [], textures: gltf.images ?? [],
  }, null, 2) + "\n");
}
fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2) + "\n");
const columns = ["id","catalogSlug","manufacturer","model","year","mode","status","sourceUrl","sourceId","license","attribution","attributionRequirements","url","format","sizeBytes","materials","interior","movableComponents","animationSupport","specifications","thumbnail","limitations"];
const cell = value => '"' + (typeof value === "object" && value !== null ? JSON.stringify(value) : String(value ?? "unknown")).replaceAll('"','""') + '"';
fs.writeFileSync("docs/assets/vehicle-inventory.csv", "\uFEFF" + [columns.join(","), ...registry.assets.map(asset => columns.map(key => cell(asset[key])).join(","))].join("\r\n") + "\r\n");
console.log(`Exported ${registry.assets.length} inventory entries and native inspection reports.`);
