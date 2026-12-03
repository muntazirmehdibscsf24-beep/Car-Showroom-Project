"use client";
import { useCatalog } from "@/components/catalog-provider";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  ScanLine,
  Rotate3D,
  Lightbulb,
} from "lucide-react";
import { finishes, pkr } from "@/lib/demo";
import {
  closedParts,
  mechanicalParts,
  parts,
  vehicleAssets,
  type CameraView,
  type EnvironmentName,
  type OpenParts,
  type PartKey,
} from "@/lib/showroom/assets";
import type { Capabilities } from "./vehicle-engine";
import type { VehicleAsset } from "@/lib/showroom/assets";
import { PresentationGallery } from "./presentation-gallery";
import { matchingMedia } from "@/lib/showroom/presentation";

function HostedVehicle({ asset }: { asset: VehicleAsset }) {
  const [enabled, setEnabled] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => setSlow(true), 20000);
    return () => window.clearTimeout(timer);
  }, [enabled, attempt]);
  return <div className="hosted-vehicle">
    {enabled ? <>
      <iframe key={attempt} title={`Sketchfab interactive reference: ${asset.label}`} src={`${asset.url}?autostart=1&autospin=0&preload=0&ui_stop=1`} allow="fullscreen; xr-spatial-tracking" allowFullScreen onLoad={() => setLoaded(true)} />
      {!loaded && <p role="status">Loading hosted player…</p>}
      {slow && <p className="small-note">If the player is blocked or unavailable, <a href={asset.sourceUrl} target="_blank" rel="noreferrer">open the source viewer</a> or <button onClick={() => {setAttempt(value => value + 1); setLoaded(false); setSlow(false);}}>retry</button>. Catalog details remain below.</p>}
    </> : <div className="asset-preview">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset.thumbnail} alt={`${asset.label} by ${asset.attribution}`} />
      <button className="button button-primary" onClick={() => setEnabled(true)}>Load interactive reference</button>
      <p className="small-note">Hosted by Sketchfab · external connection required</p>
    </div>}
    <a className="hosted-source" href={asset.sourceUrl} target="_blank" rel="noreferrer">{asset.label} · {asset.attribution} · CC BY 4.0</a>
  </div>;
}

const VehicleEngine = dynamic(() => import("./vehicle-engine"), {
  ssr: false,
  loading: () => (
    <div className="engine-loading" role="status">
      Preparing the 3D engine…
    </div>
  ),
});
const closed: OpenParts = closedParts;

export function Studio() {
  const vehicles = useCatalog();
  const [slug, setSlug] = useState(
    vehicles.find((v) => v.slug === "corolla-grande")?.slug ??
      vehicles[0]?.slug,
  );
  if (!slug || !vehicles.length)
    return <p>No showroom vehicles are available.</p>;
  return <StudioVehicle key={slug} slug={slug} onVehicleChange={setSlug} />;
}

function StudioVehicle({
  slug,
  onVehicleChange,
}: {
  slug: string;
  onVehicleChange: (slug: string) => void;
}) {
  const demoVehicles = useCatalog();
  const vehicle = demoVehicles.find((v) => v.slug === slug)!;
  const asset = vehicleAssets[slug];
  const [finish, setFinish] = useState(finishes[0]);
  const [variant, setVariant] = useState(vehicle.variants[0]);
  const [open, setOpen] = useState<OpenParts>(closed);
  const [environment, setEnvironment] = useState<EnvironmentName>("studio");
  const [view, setView] = useState<CameraView>("exterior");
  const [selected, setSelected] = useState<PartKey | null>(null);
  const [headlights, setHeadlights] = useState(false);
  const [taillights, setTaillights] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [focusVersion, setFocusVersion] = useState(0);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [message, setMessage] = useState("");
  const [started, setStarted] = useState(false);
  const [presentationMode, setPresentationMode] = useState<"gallery" | "interactive">("gallery");
  const container = useRef<HTMLDivElement>(null);
  const onReady = useCallback(
    (value: Capabilities) => setCapabilities(value),
    [],
  );
  const select = useCallback((part: PartKey | null) => {
    setSelected(part);
    setAutoRotate(false);
    setFocusVersion((value) => value + 1);
  }, []);
  useEffect(() => {
    function fullscreenChange() {
      setExpanded(Boolean(document.fullscreenElement));
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    document.addEventListener("fullscreenchange", fullscreenChange);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("fullscreenchange", fullscreenChange);
      window.removeEventListener("keydown", escape);
    };
  }, []);
  async function fullscreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    try {
      await container.current?.requestFullscreen?.();
    } catch {
      setMessage("Expanded showroom view enabled. Press Escape to close.");
    }
  }
  function reset() {
    setView("exterior");
    setSelected(null);
    setAutoRotate(false);
    setFocusVersion((value) => value + 1);
  }
  function togglePart(part: keyof OpenParts) {
    setOpen((value) => ({ ...value, [part]: !value[part] }));
  }
  const booking = new URLSearchParams({
    vehicle: slug,
    variant,
    color: finish.name,
  });
  if (!asset) return <p>No approved 3D asset for this vehicle. <Link href={`/vehicles/${slug}`}>View catalog details</Link></p>;
  const native = asset.mode === "native";
  const collection = matchingMedia(asset, finish.hex, environment);
  return (
    <div
      ref={container}
      className={`studio immersive-studio ${expanded ? "studio-expanded" : ""}`}
    >
      <div className="studio-top">
        <div>
          <p className="eyebrow">
            <span />
            The digital atelier
          </p>
          <h1>{vehicle.name}</h1>
          <p>{vehicle.tagline}</p>
        </div>
        <span className="studio-label">
          <ScanLine size={16} />
          {presentationMode === "gallery" ? collection.length ? "Rendered collection" : "Reference gallery" : native ? "Native 3D reference" : asset.mode === "embed" ? "Hosted 3D reference" : "Catalog preview"}
        </span>
      </div>
      <p className="asset-disclosure">
        {asset.label}{asset.year ? ` · ${asset.year}` : ""} · {asset.limitations}
      </p>
      <div className="hybrid-modebar" role="group" aria-label="Showroom presentation mode">
        <button aria-pressed={presentationMode === "gallery"} onClick={() => setPresentationMode("gallery")}>Gallery</button>
        <button aria-pressed={presentationMode === "interactive"} disabled={asset.mode === "unavailable"} onClick={() => {setPresentationMode("interactive"); setStarted(true);}}>Interactive 3D</button>
        <span>{presentationMode === "gallery" ? "The vehicle, in detail" : "Your perspective. Your configuration."}</span>
      </div>
      <div className="engine-layout">
        <div className="engine-viewport">
          {presentationMode === "gallery" ? <PresentationGallery asset={asset} finish={finish.hex} environment={environment} explore={() => {setPresentationMode("interactive"); setStarted(true);}} /> : native && started ? <VehicleEngine
            asset={asset}
            color={finish.hex}
            open={open}
            headlights={headlights}
            taillights={taillights}
            environment={environment}
            view={view}
            autoRotate={autoRotate}
            selected={selected}
            focusVersion={focusVersion}
            onSelect={select}
            onReady={onReady}
          /> : asset.mode === "embed" ? <HostedVehicle asset={asset} /> : (
            <div className="asset-preview">
              {/* Catalog photos remain available without WebGL. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset.thumbnail} alt={`${vehicle.name} catalog photograph; reference geometry may differ`} />
              {native ? <button className="button button-primary" onClick={() => setStarted(true)}>Explore in 3D · {((asset.sizeBytes ?? 0) / 1048576).toFixed(1)} MB</button> : <p>3D model pending a suitable commercial license.</p>}
            </div>
          )}
          <div className="engine-floating">
            <button
              title="Reset camera"
              aria-label="Reset camera"
              onClick={reset}
              disabled={!native || !started || presentationMode !== "interactive"}
            >
              <RotateCcw size={19} />
            </button>
            <button
              title="Auto-rotation (respects reduced motion)"
              aria-label="Auto-rotate vehicle"
              aria-pressed={autoRotate}
              onClick={() => setAutoRotate(!autoRotate)}
              disabled={!native || !started || presentationMode !== "interactive"}
            >
              <Rotate3D size={19} />
            </button>
            <button
              title="Fullscreen"
              aria-label={expanded ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={fullscreen}
            >
              {expanded ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
            </button>
          </div>
          {presentationMode === "interactive" && <p className="engine-gesture">
            Drag to orbit · Scroll / pinch to zoom · Right-drag / two fingers to
            pan
          </p>}
        </div>
        <aside className="engine-panel" aria-label="Showroom controls">
          {presentationMode === "gallery" ? <div className="gallery-guide">
            <p className="eyebrow">The collection</p>
            <h2>A closer look.</h2>
            <p>{collection.length ? "Explore the exterior gallery, then step into the cabin or play the camera study as those views become available." : "Browse the reference image or open the interactive vehicle to explore its supported features."}</p>
            <dl className="spec-list">
              <div><dt>Finish</dt><dd>{finish.name}</dd></div>
              <div><dt>Environment</dt><dd>{environment[0].toUpperCase() + environment.slice(1)}</dd></div>
              <div><dt>Reference</dt><dd>{asset.year ?? "Pending"}</dd></div>
              <div><dt>Collection</dt><dd>{collection.length ? `${collection.length} views` : "Reference image"}</dd></div>
            </dl>
            <p className="small-note">Switch to Interactive 3D to change paint, inspect components and operate the supported panels. Gallery views match the selected finish and environment.</p>
            <p className="small-note">Gallery panels are closed and lamps are off. Your live 3D adjustments are preserved when switching views.</p>
            <Link href={`/vehicles/${slug}`} className="text-link">Vehicle details ↗</Link>
          </div> : <>
          {!native && <p className="small-note">{asset.mode === "embed" ? "Use the hosted viewer for orbit, zoom and pan. Custom controls require an inspected, licensed download." : "No approved 3D geometry is available yet."}</p>}
          <fieldset disabled={!native || !started || presentationMode !== "interactive"} className="native-controls">
          <label className="field">
            Camera view
            <select
              value={view}
              onChange={(event) => {
                setView(event.target.value as CameraView);
                select(null);
              }}
            >
              {["exterior", "interior", "roof", "underside"].map((item) => (
                <option key={item} value={item} disabled={item === "interior" && asset.interior !== "limited" && asset.interior !== "full"}>
                  {item[0].toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Environment
            <select
              value={environment}
              onChange={(event) =>
                setEnvironment(event.target.value as EnvironmentName)
              }
            >
              {["studio", "daylight", "night"].map((item) => (
                <option value={item} key={item}>
                  {item[0].toUpperCase() + item.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>Exterior paint · {finish.name}</legend>
            <div className="color-picker">
              {finishes.map((color) => (
                <button
                  key={color.name}
                  aria-label={color.name}
                  title={color.name}
                  aria-pressed={color.name === finish.name}
                  onClick={() => setFinish(color)}
                  style={{ background: color.hex }}
                />
              ))}
            </div>
          </fieldset>
          <fieldset className="mechanism-controls">
            <legend>Open the vehicle</legend>
            {mechanicalParts.map((part) => (
              <button
                key={part}
                disabled={!capabilities?.mechanical.includes(part)}
                aria-pressed={open[part]}
                onClick={() => togglePart(part)}
              >
                {part === "boot" ? asset.rearLabel : parts[part].label}
                <span>{capabilities && !capabilities.mechanical.includes(part) ? "Unavailable" : open[part] ? "Close" : "Open"}</span>
              </button>
            ))}
            {native && started && !capabilities && (
              <p className="small-note">Checking model capabilities…</p>
            )}
          </fieldset>
          <fieldset className="lamp-controls">
            <legend>Lighting</legend>
            <button
              disabled={!capabilities?.selectable.includes("headlights")}
              aria-pressed={headlights}
              onClick={() => setHeadlights(!headlights)}
            >
              <Lightbulb size={16} />
              Headlights {headlights ? "on" : "off"}
            </button>
            <button
              disabled={!capabilities?.selectable.includes("taillights")}
              aria-pressed={taillights}
              onClick={() => setTaillights(!taillights)}
            >
              Taillights {taillights ? "on" : "off"}
            </button>
          </fieldset>
          <details>
            <summary>Inspect vehicle parts</summary>
            <div className="part-buttons">
              {capabilities?.selectable.map((part) => (
                <button
                  key={part}
                  aria-pressed={selected === part}
                  onClick={() => select(part)}
                >
                  {part === "boot" ? asset.rearLabel : parts[part].label}
                </button>
              ))}
            </div>
          </details>
          </fieldset>
          </>}
        </aside>
      </div>
      {selected && presentationMode === "interactive" && (
        <div className="part-description" role="status">
          <div>
            <h3>
              {selected === "boot" ? asset.rearLabel : parts[selected].label}
            </h3>
            <p>{parts[selected].description}</p>
          </div>
          {capabilities?.mechanical.includes(selected as keyof OpenParts) && (
            <button
              className="button button-outline"
              onClick={() => togglePart(selected as keyof OpenParts)}
            >
              {open[selected as keyof OpenParts] ? "Close" : "Open"}
            </button>
          )}
          <button
            className="icon-button"
            aria-label="Clear selection"
            onClick={() => select(null)}
          >
            ×
          </button>
        </div>
      )}
      <div className="studio-bottom">
        <div className="studio-selector">
          <label htmlFor="studio-model">Select your Toyota</label>
          <select
            id="studio-model"
            value={slug}
            onChange={(event) => onVehicleChange(event.target.value)}
          >
            {demoVehicles.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div className="studio-selector">
          <label htmlFor="studio-variant">Demo variant</label>
          <select
            id="studio-variant"
            value={variant}
            onChange={(event) => setVariant(event.target.value)}
          >
            {vehicle.variants.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <details className="studio-specs">
          <summary>Specifications · Demo</summary>
          <dl className="spec-list">
            <div>
              <dt>Engine</dt>
              <dd>{vehicle.engine}</dd>
            </div>
            <div>
              <dt>Power</dt>
              <dd>{vehicle.power}</dd>
            </div>
            <div>
              <dt>Transmission</dt>
              <dd>{vehicle.transmission}</dd>
            </div>
            <div>
              <dt>Starting price</dt>
              <dd>{pkr(vehicle.price)}</dd>
            </div>
          </dl>
          <Link href={`/vehicles/${slug}`} className="text-link">
            Full model details
          </Link>
        </details>
        <Link className="button button-primary" href={`/booking?${booking}`}>
          Reserve · {pkr(vehicle.price)}
        </Link>
      </div>
      <div className="engine-footnote">
        <p>
          Illustrative Toyota catalog data · Reference geometry and catalog trim
          may differ.
        </p>
        <a
          href={asset.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          {asset.attribution} · {asset.license}
        </a>
        <a href={asset.licenseUrl} target="_blank" rel="noreferrer">License and credits</a>
      </div>
      <p role="status" className="small-note">
        {message}
      </p>
    </div>
  );
}
