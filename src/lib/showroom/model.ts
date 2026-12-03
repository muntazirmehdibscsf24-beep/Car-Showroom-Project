import {
  AnimationMixer,
  Box3,
  Mesh,
  MeshStandardMaterial,
  MeshPhysicalMaterial,
  DoubleSide,
  Object3D,
  Vector3,
  AnimationClip,
  Quaternion,
  QuaternionKeyframeTrack,
} from "three";
import type { OpenParts, PartKey, VehicleAsset } from "./assets";
import profile from "./render-profile.json";

export function classifyPart(object: Object3D, asset?: VehicleAsset): PartKey {
  let ancestor: Object3D | null = object;
  while (ancestor) {
    const configured = asset?.partNodes?.[ancestor.name];
    if (configured) return configured;
    if (ancestor.name === "bonnet") return "bonnet";
    if (/^(boot|tailgate)(\/|$)/.test(ancestor.name)) return "boot";
    if (ancestor.name.startsWith("wheel-")) return "wheels";
    if (ancestor.name === "Grp_Door_Front_0") return "bonnet";
    if (ancestor.name === "Grp_Door_Rear_0") return "boot";
    if (/Interior|Steering/.test(ancestor.name)) return "interior";
    if (/Wheel/.test(ancestor.name)) return "wheels";
    if (/Light_(Low_Beam|High_Beam|Day)/.test(ancestor.name))
      return "headlights";
    if (/Light_(Tail|Brake)/.test(ancestor.name)) return "taillights";
    if (ancestor.name === "steering") return "interior";
    ancestor = ancestor.parent;
  }
  if (object instanceof Mesh) {
    const material = Array.isArray(object.material)
      ? object.material[0]
      : object.material;
    if (material.name === "lightWhite") return "headlights";
    if (material.name === "lightRed") return "taillights";
    if (material.name === "interior") return "interior";
    if (material.name === "glass" || material.name === "Body_Glass")
      return "glass";
  }
  return "body";
}

export function prepareModel(source: Object3D, asset?: VehicleAsset) {
  const scene = source.clone(true);
  if (asset) {
    if (asset.rotationY !== undefined) scene.rotation.y = asset.rotationY;
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene);
    const center = box.getCenter(new Vector3());
    scene.position.set(-center.x, -box.min.y, -center.z);
    scene.updateMatrixWorld(true);
  }
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.castShadow = true;
    object.receiveShadow = true;
    const clone = (material: MeshStandardMaterial) => {
      // Copy all texture slots and source PBR settings before enhancing paint.
      const copy = asset?.paintMaterials?.includes(material.name)
        ? MeshStandardMaterial.prototype.copy.call(new MeshPhysicalMaterial(), material) as MeshPhysicalMaterial
        : material.clone();
      if (copy instanceof MeshPhysicalMaterial && asset?.paintMaterials?.includes(material.name)) {
        copy.metalness = profile.paint.metalness;
        copy.roughness = profile.paint.roughness;
        copy.clearcoat = profile.paint.clearcoat;
        copy.clearcoatRoughness = profile.paint.clearcoatRoughness;
        copy.envMapIntensity = 1.15;
      }
      if (asset?.glassMaterials?.includes(copy.name)) {
        if ("transmission" in copy) copy.transmission = 0;
        copy.transparent = true;
        copy.color.set("#a2b4b7");
        copy.opacity = copy.name === "Lens_Clear" ? 0.13 : 0.2;
        copy.roughness = 0.08;
        copy.envMapIntensity = 1.5;
        copy.side = DoubleSide;
        copy.depthWrite = false;
      }
      if (copy.name === "interior") {
        copy.color.set("#42392f");
        copy.roughness = 0.92;
      }
      if (copy.name === "alloy" || /Chrome|Rim|Reflector/.test(copy.name)) {
        copy.metalness = 0.85;
        copy.roughness = 0.23;
      }
      return copy;
    };
    object.material = Array.isArray(object.material)
      ? object.material.map(clone)
      : clone(object.material);
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    if (materials.every((material) => /glass|lens/i.test(material.name)))
      object.castShadow = false;
    if (!object.geometry.attributes.normal)
      object.geometry.computeVertexNormals();
  });
  return scene;
}

export function createMechanisms(
  scene: Object3D,
  clips: AnimationClip[],
  asset: VehicleAsset,
) {
  const mixer = new AnimationMixer(scene);
  const clipNames = { ...asset.clips };
  clips = [...clips];
  for (const hinge of asset.hinges ?? []) {
    const node = scene.getObjectByName(hinge.node);
    if (!node) continue; // Missing geometry never receives a fake mechanism.
    const start = node.quaternion.clone();
    const end = new Quaternion().setFromAxisAngle(new Vector3().fromArray(hinge.axis).normalize(), hinge.angle).multiply(start);
    const name = `hinge-${hinge.key}`;
    clips.push(new AnimationClip(name, 1, [new QuaternionKeyframeTrack(node.uuid + ".quaternion", [0, 1], [...start.toArray(), ...end.toArray()])]));
    clipNames[hinge.key] = name;
  }
  const mechanisms = (Object.keys(clipNames) as (keyof OpenParts)[]).flatMap(
    (key) => {
      const clip = clips.find((item) => item.name === clipNames[key]);
      if (!clip) return [];
      const action = mixer.clipAction(clip);
      action.play();
      action.paused = true;
      return [{ key, clip, action }];
    },
  );
  return { mixer, mechanisms };
}

export function partCenter(scene: Object3D, key: PartKey, asset?: VehicleAsset) {
  const bounds = new Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (object instanceof Mesh && classifyPart(object, asset) === key)
      bounds.union(new Box3().setFromObject(object));
  });
  return bounds.isEmpty()
    ? new Vector3(0, 0.9, 0)
    : bounds.getCenter(new Vector3());
}
