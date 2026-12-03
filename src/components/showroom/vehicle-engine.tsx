"use client";

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  ContactShadows,
  Lightformer,
  OrbitControls,
  useGLTF,
  useProgress,
  useTexture,
} from "@react-three/drei";
import {
  Box3,
  AgXToneMapping,
  Color,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  PlaneGeometry,
} from "three";
import profile from "@/lib/showroom/render-profile.json";
import type { OrbitControls as OrbitControlsType } from "three-stdlib";
import gsap from "gsap";
import {
  classifyPart,
  createMechanisms,
  partCenter,
  prepareModel,
} from "@/lib/showroom/model";
import {
  modelUrl,
  type CameraView,
  type EnvironmentName,
  type OpenParts,
  type PartKey,
  type VehicleAsset,
} from "@/lib/showroom/assets";

export type Capabilities = {
  mechanical: (keyof OpenParts)[];
  selectable: PartKey[];
};
export type EngineProps = {
  asset: VehicleAsset;
  color: string;
  open: OpenParts;
  headlights: boolean;
  taillights: boolean;
  environment: EnvironmentName;
  view: CameraView;
  autoRotate: boolean;
  selected: PartKey | null;
  focusVersion: number;
  onSelect: (part: PartKey | null) => void;
  onReady: (capabilities: Capabilities) => void;
};

function LoadedVehicle(
  props: EngineProps & { controls: React.RefObject<OrbitControlsType | null> },
) {
  const { onReady } = props;
  const gltf = useGLTF(modelUrl(props.asset));
  const scene = useMemo(
    () => prepareModel(gltf.scene, props.asset),
    [gltf.scene, props.asset],
  );
  const rig = useMemo(
    () => createMechanisms(scene, gltf.animations, props.asset),
    [scene, gltf.animations, props.asset],
  );
  const { camera, invalidate } = useThree();
  const duration = useRef(0.75);
  const cameraTween = useRef<gsap.core.Timeline | null>(null);
  const bounds = useMemo(() => {
    const box = new Box3().setFromObject(scene);
    return box.getSize(new Vector3());
  }, [scene]);
  const materials = useMemo(() => {
    const entries: {
      material: MeshStandardMaterial;
      part: PartKey;
      emission: Color;
      strength: number;
    }[] = [];
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const list = Array.isArray(object.material)
        ? object.material
        : [object.material];
      list.forEach((material) => {
        if (material instanceof MeshStandardMaterial)
          entries.push({
            material,
            part: classifyPart(object, props.asset),
            emission: material.emissive.clone(),
            strength: material.emissiveIntensity,
          });
      });
    });
    return entries;
  }, [scene, props.asset]);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      duration.current = reduce.matches ? 0 : 0.75;
    };
    update();
    reduce.addEventListener("change", update);
    rig.mechanisms.forEach(({ action }) => {
      action.play();
      action.paused = true;
    });
    onReady({
      mechanical: rig.mechanisms.map((item) => item.key),
      selectable: [...new Set(materials.map((item) => item.part))],
    });
    return () => {
      reduce.removeEventListener("change", update);
      rig.mixer.stopAllAction();
    };
  }, [rig, materials, scene, onReady]);

  useEffect(() => {
    const controls = props.controls.current;
    const stop = () => cameraTween.current?.kill();
    controls?.addEventListener("start", stop);
    return () => {
      controls?.removeEventListener("start", stop);
      cameraTween.current?.kill();
    };
  }, [props.controls]);

  useEffect(
    () => () => {
      materials.forEach(({ material }) => material.dispose());
    },
    [materials],
  );

  useEffect(() => {
    materials.forEach(({ material, part, emission, strength }) => {
      if (props.asset.paintMaterials?.includes(material.name)) {
        material.color.set(props.color);
        material.metalness = profile.paint.metalness;
        material.roughness = profile.paint.roughness;
      }
      material.emissive.copy(emission);
      material.emissiveIntensity = strength;
      if (material.name === "lightWhite")
        material.emissiveIntensity = props.headlights ? 4 : 0;
      if (material.name === "lightRed")
        material.emissiveIntensity = props.taillights ? 3 : 0;
      if (
        props.asset.mode === "native" &&
        part === "headlights" &&
        material.name !== "Lens_Clear"
      ) {
        material.emissive.set("#fff1da");
        material.emissiveIntensity = props.headlights ? 2.5 : 0;
      }
      if (
        props.asset.mode === "native" &&
        part === "taillights" &&
        material.name !== "Lens_Clear"
      ) {
        material.emissive.set("#ff2012");
        material.emissiveIntensity = props.taillights ? 2 : 0;
      }
      if (part === props.selected) {
        material.emissive.set("#b58b60");
        material.emissiveIntensity = 0.55;
      }
    });
    invalidate();
  }, [
    materials,
    props.color,
    props.headlights,
    props.taillights,
    props.selected,
    props.asset,
    invalidate,
  ]);

  useEffect(() => {
    const controls = props.controls.current;
    if (!controls) return;
    cameraTween.current?.kill();
    const height = bounds.y;
    const length = bounds.z;
    let target = new Vector3(0, height * 0.48, 0);
    let position = new Vector3(length * 1.1, height * 1.5, length * 1.25);
    let fov = 38;
    if (props.selected) {
      target = partCenter(scene, props.selected, props.asset);
      const side = target.x < -0.1 ? -1 : 1;
      position = target
        .clone()
        .add(new Vector3(side * 2.8, 1.4, target.z < -0.3 ? -3 : 3));
    } else if (props.view === "interior") {
      const wheel =
        (
          scene.getObjectByName(props.asset.steeringNode ?? "steering")
        )?.getWorldPosition(new Vector3()) ??
        new Vector3(0.35, height * 0.5, 0.3);
      position = wheel.clone().add(new Vector3(0, 0.5, -0.95));
      target = wheel.clone().add(new Vector3(0, -0.12, 0.08));
      fov = 82;
      const eyepoint = scene.getObjectByName(props.asset.eyepointNode ?? "");
      if (eyepoint) {
        position = eyepoint.getWorldPosition(new Vector3());
        target = wheel.clone().add(new Vector3(0, 0.1, 0.5));
        fov = 75;
      }
    } else if (props.view === "roof") {
      position = new Vector3(0.01, length * 1.55, 0.01);
    } else if (props.view === "underside") {
      target = new Vector3(0, 0.35, 0);
      position = new Vector3(length * 0.4, -length, length * 0.5);
    }
    const perspective = camera as import("three").PerspectiveCamera;
    const timeline = gsap.timeline({
      defaults: { duration: duration.current, ease: "power2.inOut" },
      onUpdate: () => {
        perspective.updateProjectionMatrix();
        controls.update();
        invalidate();
      },
    });
    timeline.to(
      camera.position,
      { x: position.x, y: position.y, z: position.z },
      0,
    );
    timeline.to(controls.target, { x: target.x, y: target.y, z: target.z }, 0);
    timeline.to(perspective, { fov }, 0);
    cameraTween.current = timeline;
    return () => {
      timeline.kill();
    };
  }, [
    bounds,
    camera,
    invalidate,
    scene,
    props.controls,
    props.view,
    props.focusVersion,
    props.selected,
    props.asset,
  ]);

  useFrame((_, delta) => {
    let moving = false;
    rig.mechanisms.forEach(({ key, action, clip }) => {
      const destination = props.open[key] ? clip.duration : 0;
      const next =
        duration.current === 0
          ? destination
          : MathUtils.damp(action.time, destination, 7, Math.min(delta, 0.06));
      moving ||= Math.abs(next - destination) > 0.0005;
      action.time = Math.abs(next - destination) < 0.0005 ? destination : next;
    });
    rig.mixer.update(0);
    if (moving || props.autoRotate) invalidate();
  });
  useEffect(() => {
    invalidate();
  }, [props.open, props.autoRotate, invalidate]);

  return (
    <group>
      <primitive
        object={scene}
        dispose={null}
        onClick={(
          event: import("@react-three/fiber").ThreeEvent<MouseEvent>,
        ) => {
          if (event.delta > 4) return;
          event.stopPropagation();
          props.onSelect(classifyPart(event.object, props.asset));
        }}
      />
      {props.headlights &&
        [-1, 1].map((side) => (
          <Headlight key={side} side={side} size={bounds} />
        ))}
      {props.taillights && (
        <pointLight
          position={[0, bounds.y * 0.45, -bounds.z * 0.52]}
          color="#ff3428"
          intensity={1.5}
          distance={2.5}
        />
      )}
    </group>
  );
}

function Headlight({ side, size }: { side: number; size: Vector3 }) {
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(side * 0.8, 0, size.z * 2);
    return object;
  }, [side, size]);
  return (
    <>
      <primitive object={target} />
      <spotLight
        position={[side * size.x * 0.3, size.y * 0.45, size.z * 0.45]}
        target={target}
        color="#fff1da"
        intensity={12}
        angle={0.42}
        penumbra={0.65}
        distance={14}
      />
    </>
  );
}

type StageBake = { aoMap: string; size: number; excludesVehicle: boolean };
const stageBake = profile.bakedStage as StageBake | null;

function StudioFloor({ daylight }: { daylight: boolean }) {
  if (stageBake) return <BakedFloor bake={stageBake} daylight={daylight} />;
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.035, 0]} receiveShadow>
    <planeGeometry args={[profile.stage.floorSize, profile.stage.floorSize]} />
    <meshStandardMaterial color={daylight ? "#8b7b66" : profile.stage.floorColor} roughness={profile.stage.floorRoughness} metalness={profile.stage.floorMetalness} />
  </mesh>;
}

function BakedFloor({ bake, daylight }: { bake: StageBake; daylight: boolean }) {
  const ao = useTexture(bake.aoMap);
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(bake.size, bake.size);
    plane.setAttribute("uv1", plane.attributes.uv.clone());
    return plane;
  }, [bake.size]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} rotation={[-Math.PI / 2, 0, 0]} position={[0, -.035, 0]} receiveShadow>
    <meshStandardMaterial color={daylight ? "#8b7b66" : profile.stage.floorColor} roughness={profile.stage.floorRoughness} metalness={profile.stage.floorMetalness} aoMap={ao} aoMapIntensity={.65} />
  </mesh>;
}

function StageArchitecture() {
  return <group>
    <mesh position={[0, 3.5, -7]} receiveShadow><boxGeometry args={[18, 7, .25]} /><meshStandardMaterial color={profile.stage.wallColor} roughness={.65} /></mesh>
    {[-6, 6].map(x => <group key={x}>
      <mesh position={[x, 2.8, -4]} castShadow receiveShadow><boxGeometry args={[.5, 5.6, .5]} /><meshStandardMaterial color={profile.stage.wallColor} roughness={.65} /></mesh>
      <mesh position={[x - .27, 2.8, -3.72]}><boxGeometry args={[.035, 5.2, .035]} /><meshStandardMaterial color={profile.stage.bronze} roughness={.32} metalness={.7} /></mesh>
    </group>)}
  </group>;
}

function Scene(props: EngineProps) {
  const controls = useRef<OrbitControlsType>(null);
  const { invalidate } = useThree();
  const night = props.environment === "night";
  const daylight = props.environment === "daylight";
  return (
    <>
      <color
        attach="background"
        args={[daylight ? "#a99882" : night ? "#0c0b0a" : "#241a14"]}
      />
      <ambientLight intensity={daylight ? 0.8 : night ? 0.12 : 0.35} />
      <directionalLight
        position={[4, 7, 5]}
        intensity={daylight ? 3 : night ? 0.6 : 2.2}
        color={daylight ? "#fff4e5" : "#edcba4"}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-normalBias={0.04}
      />
      <directionalLight
        position={[-4, 3, -5]}
        intensity={night ? 0.4 : 1}
        color="#f5efe6"
      />
      <Environment
        files={profile.hdri}
        environmentIntensity={profile.environment[props.environment]}
        resolution={256}
        frames={1}
        key={props.environment}
      >
        <Lightformer
          position={[0, 5, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[4, 10, 1]}
          intensity={night ? 1 : 4}
          color="#fff0d9"
        />
        <Lightformer
          position={[-5, 2, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[6, 2, 1]}
          intensity={night ? 0.6 : 2}
          color="#b58b60"
        />
        <Lightformer
          position={[5, 3, -3]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[8, 1, 1]}
          intensity={night ? 1 : 3}
          color="#ffffff"
        />
      </Environment>
      {props.view !== "underside" && (
        <group>
          <ContactShadows
            position={[0, 0.005, 0]}
            opacity={0.55}
            scale={14}
            blur={2.2}
            far={4}
            resolution={256}
            color="#130c08"
          />
          <StudioFloor daylight={daylight} />
        </group>
      )}
      <StageArchitecture />
      <OrbitControls
        ref={controls}
        makeDefault
        target={[0, 0.9, 0]}
        minDistance={props.view === "interior" && !props.selected ? 0.15 : 1}
        maxDistance={18}
        minPolarAngle={0.01}
        maxPolarAngle={Math.PI - 0.01}
        enablePan
        enableDamping
        dampingFactor={0.08}
        autoRotate={props.autoRotate}
        autoRotateSpeed={0.65}
        onChange={() => invalidate()}
      />
      <Suspense fallback={null}>
        <LoadedVehicle {...props} controls={controls} />
      </Suspense>
    </>
  );
}

function Failure({ retry }: { retry: () => void }) {
  return (
    <div className="engine-failure" role="alert">
      <h3>The 3D view could not start.</h3>
      <p>
        WebGL or the model download may be unavailable. Vehicle details and
        booking remain available below.
      </p>
      <button className="button button-outline" onClick={retry}>
        Retry 3D view
      </button>
    </div>
  );
}

class EngineBoundary extends Component<
  { children: ReactNode; retry: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <Failure retry={this.props.retry} />
    ) : (
      this.props.children
    );
  }
}

export default function VehicleEngine(props: EngineProps) {
  const { onReady } = props;
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lost, setLost] = useState(false);
  const [reduced, setReduced] = useState(true);
  const { progress, active } = useProgress();
  const ready = useCallback(
    (capabilities: Capabilities) => {
      setLoading(false);
      onReady(capabilities);
    },
    [onReady],
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  function retry() {
    useGLTF.clear(modelUrl(props.asset));
    setLost(false);
    setLoading(true);
    setAttempt((value) => value + 1);
  }
  return (
    <EngineBoundary key={attempt} retry={retry}>
      {lost ? (
        <Failure retry={retry} />
      ) : (
        <>
          {loading && (
            <div className="engine-loading" role="status">
              <span className="loading-ring" />
              {active ? `Loading vehicle assets · ${Math.round(progress)}%` : "Preparing vehicle…"}
            </div>
          )}
          <Canvas
            shadows
            dpr={[1, 1.5]}
            frameloop="demand"
            camera={{ position: [6, 3.2, 7], fov: 38, near: 0.05, far: 100 }}
            role="img"
            aria-label={`Interactive 3D ${props.asset.label}`}
            fallback={<Failure retry={retry} />}
            onPointerMissed={() => props.onSelect(null)}
            onCreated={({ gl }) => {
              gl.toneMapping = AgXToneMapping;
              gl.toneMappingExposure = 1;
              gl.domElement.addEventListener(
                "webglcontextlost",
                (event) => {
                  event.preventDefault();
                  setLost(true);
                },
                { once: true },
              );
            }}
          >
            <Scene
              {...props}
              onReady={ready}
              autoRotate={props.autoRotate && !reduced}
            />
          </Canvas>
        </>
      )}
    </EngineBoundary>
  );
}
