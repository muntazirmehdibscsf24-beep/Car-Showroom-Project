import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Box3, Mesh, MeshPhysicalMaterial, Vector3 } from "three";
import { vehicleAssets, mechanicalParts } from "../src/lib/showroom/assets";
import registry from "../src/lib/showroom/vehicle-assets.json";
import { classifyPart, createMechanisms, prepareModel } from "../src/lib/showroom/model";

async function verify() {
  assert.equal(Object.keys(vehicleAssets).length, 5);
  for (const asset of Object.values(vehicleAssets)) {
    assert(asset.license && asset.attribution && asset.sourceUrl);
    assert(!asset.url || !/models\/(fortuner|yaris|hilux-revo|corolla-grande|corolla-cross-hybrid)\.glb$/.test(asset.url), "Generic assets must never enter the showroom");
    if (asset.mode === "embed") {
      assert.match(asset.url!, /^https:\/\/sketchfab.com\/models\/[a-f0-9]{32}\/embed$/);
      continue;
    }
    if (asset.mode !== "native") { assert.equal(asset.url, null); continue; }
    const bytes = await readFile(`public${asset.url}`);
    const entry = registry.assets.find(item => item.id === asset.id)!;
    assert.equal(bytes.length, entry.sizeBytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.sha256);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const gltf = await new GLTFLoader().parseAsync(buffer, "");
    const scene = prepareModel(gltf.scene, asset);
    const rig = createMechanisms(scene, gltf.animations, asset);
    assert.equal(gltf.animations.length, 0, "Registry must distinguish authored tracks from embedded clips");
    assert.deepEqual(rig.mechanisms.map(item => item.key).sort(), [...mechanicalParts].sort());
    const supported = new Set<string>();
    scene.traverse(object => { if (object instanceof Mesh) supported.add(classifyPart(object, asset)); });
    for (const key of [...mechanicalParts, "interior", "headlights", "taillights", "wheels", "glass"]) assert(supported.has(key), `Missing real selectable geometry: ${key}`);
    for (const {key, clip, action} of rig.mechanisms) {
      const hinge = asset.hinges!.find(item => item.key === key)!;
      const node = scene.getObjectByName(hinge.node)!;
      const initial = node.quaternion.clone();
      const pivot = node.position.clone();
      action.time = clip.duration;
      rig.mixer.update(0);
      assert(initial.angleTo(node.quaternion) > 0.1, `${key} must move`);
      assert(node.position.equals(pivot), "Hinge origin must remain fixed");
      for (const other of rig.mechanisms.filter(item => item.key !== key)) {
        const otherNode = scene.getObjectByName(asset.hinges!.find(item => item.key === other.key)!.node)!;
        const original = gltf.scene.getObjectByName(otherNode.name)!;
        assert(original.quaternion.angleTo(otherNode.quaternion) < 0.001, `${key} must not move ${other.key}`);
      }
      action.time = 0;
      rig.mixer.update(0);
      assert(initial.angleTo(node.quaternion) < 0.001, `${key} must close exactly`);
    }
    assert(new Box3().setFromObject(scene).getSize(new Vector3()).z > 4);
    assert(scene.getObjectByName(asset.steeringNode!));
    assert(scene.getObjectByName(asset.eyepointNode!));
    let paintCount = 0;
    scene.traverse(object => {
      if (!(object instanceof Mesh)) return;
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (asset.paintMaterials?.includes(material.name)) {
          paintCount++;
          assert(material instanceof MeshPhysicalMaterial);
          assert.equal(material.clearcoat, 0.95);
        }
      }
    });
    assert(paintCount > 0);
    const again = prepareModel(gltf.scene, asset);
    assert(again.getObjectByName(asset.hinges![0].node)!.quaternion.angleTo(gltf.scene.getObjectByName(asset.hinges![0].node)!.quaternion) < 0.001, "Cached source must remain unchanged");
    rig.mixer.stopAllAction();
    console.log(`PASS ${asset.label}: checksum, six independent hinges, real parts, paint and cache isolation`);
  }
  console.log("PASS registry: five catalog mappings; no generic runtime assets; hosted and unavailable modes");
}
verify().catch(error => { console.error(error); process.exitCode = 1; });
