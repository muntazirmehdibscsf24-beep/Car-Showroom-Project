"use client";

import { useEffect, useRef, useState } from "react";

const viewerVersion = "1.12.1";
const scriptUrl = `https://static.sketchfab.com/api/sketchfab-viewer-${viewerVersion}.js`;

export type SketchfabModel = {
  uid: string;
  name: string;
  sourceUrl: string;
  creator: string;
  creatorUrl?: string;
  license: string;
  licenseUrl: string;
  thumbnail?: string;
  paintMaterialNames?: readonly string[];
};

type Vector = [number, number, number];
type Camera = { position: Vector; target: Vector };
type Node = { instanceID: number; name?: string };
type Channel = { enable?: boolean; color?: Vector; [key: string]: unknown };
type Material = {
  name?: string;
  stateSetID: number;
  channels: Record<string, Channel>;
};
type Annotation = { name?: string; title?: string };
type Animation = [uid: string, name: string, duration: number];
type Pick = { node: string; material?: Material; position?: Vector };
type Hit = { instanceID?: number; material?: Material; position2D?: [number, number]; position3D?: Vector };
type ViewerEvents = {
  viewerready: () => void;
  click: (hit: Hit) => void;
  annotationSelect: (index: number) => void;
  annotationUnselect: () => void;
  animationPlay: () => void;
  animationStop: () => void;
  animationEnded: () => void;
};
type Done = (error: unknown) => void;
type Reply<T> = (error: unknown, result: T) => void;

type ViewerApi = {
  start: () => void;
  stop: () => void;
  addEventListener: <Event extends keyof ViewerEvents>(event: Event, handler: ViewerEvents[Event], options?: { pick: "fast" | "slow" }) => void;
  removeEventListener: <Event extends keyof ViewerEvents>(event: Event, handler: ViewerEvents[Event]) => void;
  getCameraLookAt: (callback: Reply<Camera>) => void;
  setCameraLookAt: (position: Vector, target: Vector, seconds: number, callback: Done) => void;
  getNodeMap: (callback: Reply<Record<string, Node> | Node[]>) => void;
  pickFromScreen: (position: [number, number], callback: Reply<Hit>) => void;
  getAnnotationList: (callback: Reply<Annotation[]>) => void;
  gotoAnnotation: (index: number, options: { preventCameraAnimation: boolean; preventCameraMove: boolean }, callback: Reply<number>) => void;
  createAnnotationFromWorldPosition: (position: Vector, eye: Vector, target: Vector, title: string, description: string, callback: Reply<number>) => void;
  unselectAnnotation: (callback: Done) => void;
  getAnimations: (callback: Reply<Animation[]>) => void;
  setCurrentAnimationByUID: (uid: string, callback: Done) => void;
  play: (callback: Done) => void;
  pause: (callback: Done) => void;
  getMaterialList: (callback: Reply<Material[]>) => void;
  setMaterial: (material: Material, callback: () => void) => void;
  highlightMaterial: (material: Material) => void;
};

type ViewerConstructor = new (version: string, frame: HTMLIFrameElement) => {
  init: (uid: string, options: {
    animation_autoplay: 0;
    autospin: 0;
    success: (api: ViewerApi) => void;
    error: () => void;
  }) => void;
};

let scriptPromise: Promise<ViewerConstructor> | undefined;

function loadViewerScript() {
  const host = window as Window & { Sketchfab?: ViewerConstructor };
  if (host.Sketchfab) return Promise.resolve(host.Sketchfab);

  scriptPromise ??= new Promise<ViewerConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;

    function finish() {
      window.clearTimeout(timeout);
      script.onload = null;
      script.onerror = null;
      if (host.Sketchfab) {
        resolve(host.Sketchfab);
      } else {
        script.remove();
        reject(new Error("Sketchfab Viewer API failed to load"));
      }
    }

    const timeout = window.setTimeout(finish, 15_000);
    script.onload = finish;
    script.onerror = finish;
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    scriptPromise = undefined;
    throw error;
  });

  return scriptPromise;
}

function cameraDuration() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.35;
}

function annotationLabel(annotation: Annotation, index: number) {
  return annotation.name || annotation.title || `Annotation ${index + 1}`;
}

function paintChannels(material: Material) {
  return ["AlbedoPBR", "DiffusePBR", "DiffuseColor"].filter((name) => {
    const channel = material.channels[name];
    return channel?.enable && Array.isArray(channel.color) && channel.color.length === 3;
  });
}

const actionStyle = "button button-outline disabled:cursor-not-allowed disabled:opacity-50";

export function SketchfabViewer({ model }: { model: SketchfabModel }) {
  const [attempt, setAttempt] = useState(0);
  return <ViewerSession key={`${model.uid}-${attempt}`} model={model} onRetry={() => setAttempt((value) => value + 1)} />;
}

function ViewerSession({ model, onRetry }: { model: SketchfabModel; onRetry: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const api = useRef<ViewerApi | null>(null);
  const homeCamera = useRef<Camera | null>(null);
  const [status, setStatus] = useState<"loading" | "slow" | "ready" | "failed">("loading");
  const [cameraAvailable, setCameraAvailable] = useState(false);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [activeAnnotation, setActiveAnnotation] = useState<number | null>(null);
  const [animations, setAnimations] = useState<Animation[]>([]);
  const [selectedAnimation, setSelectedAnimation] = useState("");
  const [playing, setPlaying] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [originalPaint, setOriginalPaint] = useState<Material[]>([]);
  const [originalMaterials, setOriginalMaterials] = useState<Material[]>([]);
  const [paint, setPaint] = useState("#b58b60");
  const [commandError, setCommandError] = useState("");

  const { uid, paintMaterialNames } = model;
  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;

    let active = true;
    let client: ViewerApi | undefined;
    let nodes: Record<string, Node> = {};
    let pickRequest = 0;
    const cleanup: (() => void)[] = [];
    const timeout = window.setTimeout(() => {
      if (active) setStatus("slow");
    }, 30_000);

    function fail() {
      window.clearTimeout(timeout);
      if (active) setStatus("failed");
    }

    function onSuccess(viewer: ViewerApi) {
      if (!active) return;
      client = viewer;

      function listen<Event extends keyof ViewerEvents>(event: Event, handler: ViewerEvents[Event], options?: { pick: "fast" | "slow" }) {
        viewer.addEventListener(event, handler, options);
        cleanup.push(() => viewer.removeEventListener(event, handler));
      }

      listen("viewerready", () => {
        if (!active || api.current) return;
        window.clearTimeout(timeout);
        api.current = viewer;
        setStatus("ready");

        viewer.getCameraLookAt((error, camera) => {
          if (!active || error || !camera) return;
          homeCamera.current = camera;
          setCameraAvailable(true);
        });
        viewer.getNodeMap((error, items) => {
          if (!active || error || !items) return;
          nodes = Object.fromEntries(Object.values(items).map((node) => [node.instanceID, node]));
        });
        viewer.getAnnotationList((error, items) => {
          if (active && !error && Array.isArray(items)) setAnnotations(items);
        });
        viewer.getAnimations((error, items) => {
          if (!active || error || !Array.isArray(items)) return;
          setAnimations(items);
          setSelectedAnimation((current) => current || items[0]?.[0] || "");
        });

        viewer.getMaterialList((error, materials) => {
          if (!active || error || !Array.isArray(materials)) return;
          const editable = materials.filter((material) => material.channels && paintChannels(material).length);
          setOriginalMaterials(editable);
          // An exact opt-in applies a finish across the whole body only when its paint names are known.
          if (paintMaterialNames?.length) {
            setOriginalPaint(editable.filter((material) => material.name && paintMaterialNames.includes(material.name)));
          }
        });
      });
      listen("click", ({ instanceID, material, position2D }) => {
        if (!active) return;
        const request = ++pickRequest;
        if (typeof instanceID !== "number") {
          setPick(null);
          return;
        }
        const selection = { node: nodes[instanceID]?.name || `Mesh ${instanceID}`, material };
        setPick(selection);
        if (material) viewer.highlightMaterial(material);
        if (position2D) {
          // The public SDK explicitly reports this hit in world coordinates.
          viewer.pickFromScreen(position2D, (error, hit) => {
            if (active && request === pickRequest && !error && hit?.position3D) {
              setPick({ ...selection, position: hit.position3D });
            }
          });
        }
      }, { pick: "slow" });
      listen("annotationSelect", (index) => { if (active) setActiveAnnotation(index); });
      listen("annotationUnselect", () => { if (active) setActiveAnnotation(null); });
      listen("animationPlay", () => { if (active) setPlaying(true); });
      listen("animationStop", () => { if (active) setPlaying(false); });
      listen("animationEnded", () => { if (active) setPlaying(false); });
      viewer.start();
    }

    loadViewerScript().then((Sketchfab) => {
      if (!active) return;
      const viewer = new Sketchfab(viewerVersion, iframe);
      viewer.init(uid, { animation_autoplay: 0, autospin: 0, success: onSuccess, error: fail });
    }).catch(fail);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      cleanup.forEach((remove) => remove());
      client?.stop();
      api.current = null;
    };
  }, [uid, paintMaterialNames]);

  function report(failed: string): Done {
    return (error) => setCommandError(error ? failed : "");
  }

  function moveCamera(action: "left" | "right" | "in" | "out" | "reset") {
    const viewer = api.current;
    const home = homeCamera.current;
    if (!viewer || !home) return;

    const done = report("The viewer could not move the camera.");
    if (action === "reset") {
      viewer.setCameraLookAt(home.position, home.target, cameraDuration(), done);
      return;
    }

    viewer.getCameraLookAt((error, camera) => {
      if (error || !camera) {
        done(error || true);
        return;
      }
      const [tx, ty, tz] = camera.target;
      const [px, py, pz] = camera.position;
      const [x, y, z] = [px - tx, py - ty, pz - tz];
      let next: Vector;
      if (action === "left" || action === "right") {
        // Sketchfab orbit navigation uses the scene Z axis as up.
        const angle = Math.PI / (action === "left" ? 8 : -8);
        next = [tx + x * Math.cos(angle) - y * Math.sin(angle), ty + x * Math.sin(angle) + y * Math.cos(angle), pz];
      } else {
        const scale = action === "in" ? 0.82 : 1.22;
        next = [tx + scale * x, ty + scale * y, tz + scale * z];
      }
      viewer.setCameraLookAt(next, camera.target, cameraDuration(), done);
    });
  }

  function goToAnnotation(index: string) {
    const viewer = api.current;
    if (!viewer) return;
    const done = report("The viewer could not open this annotation.");
    if (index === "") {
      viewer.unselectAnnotation((error) => {
        if (!error) setActiveAnnotation(null);
        done(error);
      });
      return;
    }
    viewer.gotoAnnotation(Number(index), {
      preventCameraAnimation: cameraDuration() === 0,
      preventCameraMove: false,
    }, (error, selected) => {
      if (!error) setActiveAnnotation(selected);
      done(error);
    });
  }

  function changeAnimation(uid: string) {
    const viewer = api.current;
    if (!viewer) return;
    const done = report("The viewer could not switch animation clips.");
    viewer.setCurrentAnimationByUID(uid, (error) => {
      if (!error) setSelectedAnimation(uid);
      done(error);
    });
  }

  function markPickedSurface() {
    const viewer = api.current;
    if (!viewer || !pick?.position) return;
    const { node, position } = pick;
    const done = report("The viewer could not mark this surface.");
    viewer.getCameraLookAt((cameraError, camera) => {
      if (cameraError || !camera) {
        done(cameraError || true);
        return;
      }
      viewer.createAnnotationFromWorldPosition(position, camera.position, position, node, "Session annotation", (error, index) => {
        if (error) {
          done(error);
          return;
        }
        viewer.getAnnotationList((listError, list) => {
          if (!listError && Array.isArray(list)) setAnnotations(list);
          goToAnnotation(String(index));
        });
      });
    });
  }

  const selectedMaterialId = pick?.material?.stateSetID;
  const selectedMaterial = selectedMaterialId == null ? undefined : originalMaterials.find((material) => material.stateSetID === selectedMaterialId);
  const colorTargets = originalPaint.length ? originalPaint : selectedMaterial ? [selectedMaterial] : [];

  function applyPaint() {
    const viewer = api.current;
    if (!viewer) return;
    const rgb = [1, 3, 5].map((offset) => parseInt(paint.slice(offset, offset + 2), 16) / 255) as Vector;
    for (const source of colorTargets) {
      const material = structuredClone(source);
      for (const channel of paintChannels(material)) material.channels[channel].color = rgb;
      viewer.setMaterial(material, () => undefined);
    }
  }

  function restorePaint() {
    const viewer = api.current;
    if (!viewer) return;
    colorTargets.forEach((material) => viewer.setMaterial(structuredClone(material), () => undefined));
  }

  const showPoster = Boolean(model.thumbnail && (status === "loading" || status === "failed"));

  return (
    <section className="sketchfab-viewer" aria-label={`${model.name} interactive model`}>
      <div className="sketchfab-stage relative aspect-[4/3] min-h-64 overflow-hidden border border-bronze/40 bg-espresso md:aspect-video md:min-h-96">
        {showPoster && (
          // The official thumbnail comes from the model's Data API record.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={model.thumbnail} alt={`${model.name} publisher preview`} className="absolute inset-0 h-full w-full object-contain" />
        )}
        <iframe
          ref={frame}
          className={`relative block h-full w-full border-0 ${showPoster ? "pointer-events-none opacity-0" : ""}`}
          title={`${model.name} interactive Sketchfab viewer`}
          tabIndex={showPoster ? -1 : undefined}
          aria-hidden={showPoster || undefined}
          allow="autoplay; fullscreen; xr-spatial-tracking"
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          allowFullScreen
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 border-x border-b border-bronze/40 bg-espresso px-4 py-3 text-sm">
        {status === "loading" && <p role="status">Loading the Sketchfab model…</p>}
        {status === "slow" && <p role="status">Sketchfab is taking longer than expected.</p>}
        {status === "failed" && <p role="status">Sketchfab could not start this model.</p>}
        {status === "ready" && <p role="status">3D model ready. Drag to orbit and scroll to zoom.</p>}
        {(status === "slow" || status === "failed") && <button type="button" className={actionStyle} onClick={onRetry}>Retry 3D viewer</button>}
        <a className="text-sand underline underline-offset-4" href={model.sourceUrl} target="_blank" rel="noreferrer">Open on Sketchfab</a>
      </div>

      {status === "ready" && (
        <div className="sketchfab-controls grid gap-4 border-x border-b border-bronze/40 bg-espresso p-4 sm:grid-cols-2 lg:grid-cols-3">
          {cameraAvailable && <fieldset className="sketchfab-control-group min-w-0 space-y-2">
            <legend className="mb-1 font-semibold">Camera</legend>
            <div className="sketchfab-actions flex flex-wrap gap-2">
              <button type="button" className={actionStyle} onClick={() => moveCamera("left")}>Orbit left</button>
              <button type="button" className={actionStyle} onClick={() => moveCamera("right")}>Orbit right</button>
              <button type="button" className={actionStyle} onClick={() => moveCamera("in")}>Zoom in</button>
              <button type="button" className={actionStyle} onClick={() => moveCamera("out")}>Zoom out</button>
              <button type="button" className={actionStyle} onClick={() => moveCamera("reset")}>Reset view</button>
            </div>
          </fieldset>}

          <div className="sketchfab-control-group min-w-0 space-y-2">
            <p className="font-semibold">Component inspection</p>
            <p className="text-sm text-sand" aria-live="polite">{pick ? `${pick.node}${pick.material?.name ? ` · ${pick.material.name}` : ""}` : "Select a surface on the model to see its mesh and material."}</p>
            {pick?.position && cameraAvailable && (
              <button type="button" className={actionStyle} onClick={markPickedSurface}>Mark selected surface</button>
            )}
          </div>

          {annotations.length > 0 && (
            <label className="field sketchfab-control-group min-w-0 self-start">
              Model annotations
              <select value={activeAnnotation ?? ""} onChange={(event) => goToAnnotation(event.currentTarget.value)}>
                <option value="">Choose a view</option>
                {annotations.map((annotation, index) => <option key={index} value={index}>{annotationLabel(annotation, index)}</option>)}
              </select>
            </label>
          )}

          {animations.length > 0 && (
            <fieldset className="sketchfab-control-group min-w-0 space-y-2">
              <legend className="mb-1 font-semibold">Animation</legend>
              <label className="field">
                Clip
                <select value={selectedAnimation} onChange={(event) => changeAnimation(event.currentTarget.value)}>
                  {animations.map(([uid, name]) => <option key={uid} value={uid}>{name}</option>)}
                </select>
              </label>
              <button type="button" className={actionStyle} onClick={() => {
                const viewer = api.current;
                if (!viewer) return;
                if (playing) viewer.pause(report("The viewer could not pause this clip."));
                else viewer.play(report("The viewer could not play this clip."));
              }}>{playing ? "Pause animation" : "Play animation"}</button>
            </fieldset>
          )}

          {colorTargets.length > 0 && (
            <fieldset className="sketchfab-control-group min-w-0 space-y-2">
              <legend className="mb-1 font-semibold">{originalPaint.length ? "Paint preview" : "Selected material color"}</legend>
              {!originalPaint.length && <p className="text-sm text-sand">Color changes also affect other surfaces that share this material.</p>}
              <label className="field">
                Preview color
                <input type="color" value={paint} onChange={(event) => setPaint(event.currentTarget.value)} />
              </label>
              <div className="sketchfab-actions flex flex-wrap gap-2">
                <button type="button" className={actionStyle} onClick={applyPaint}>Apply color</button>
                <button type="button" className={actionStyle} onClick={restorePaint}>Restore original</button>
              </div>
            </fieldset>
          )}

          {commandError && <p role="status" className="text-sm text-sand sm:col-span-2 lg:col-span-3">{commandError}</p>}
        </div>
      )}

      <p className="sketchfab-attribution mt-3 text-sm text-sand">
        <a className="underline underline-offset-4" href={model.sourceUrl} target="_blank" rel="noreferrer">{model.name}</a>
        {" by "}
        {model.creatorUrl ? <a className="underline underline-offset-4" href={model.creatorUrl} target="_blank" rel="noreferrer">{model.creator}</a> : model.creator}
        {" · "}
        <a className="underline underline-offset-4" href={model.licenseUrl} target="_blank" rel="noreferrer">{model.license}</a>
      </p>
    </section>
  );
}
