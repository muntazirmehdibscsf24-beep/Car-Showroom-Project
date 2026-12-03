"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { matchingMedia, type RenderMedia } from "@/lib/showroom/presentation";
import type { EnvironmentName, VehicleAsset } from "@/lib/showroom/assets";
const InteriorPanorama = dynamic(() => import("./interior-panorama"), {ssr: false, loading: () => <p role="status">Preparing cabin panorama…</p>});

export function PresentationGallery({ asset, finish, environment, explore }: {
  asset: VehicleAsset; finish: string; environment: EnvironmentName; explore: () => void;
}) {
  const media = matchingMedia(asset, finish, environment);
  const [selected, setSelected] = useState(0);
  const item = media[selected] ?? media[0];
  return <section className="presentation-gallery" aria-label="Vehicle gallery">
    {item ? <GalleryMedia key={item.id} item={item} /> : <div className="presentation-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset.thumbnail} alt={`${asset.label} reference photograph; catalog year and trim may differ`} />
      <p>Reference image · rendered gallery unavailable for this configuration</p>
    </div>}
    <div className="presentation-caption">
      <div><span className="eyebrow">{item ? `${item.width >= 3840 ? "4K" : item.kind === "video" ? `${item.height}p` : `${item.width}px`} · ${item.kind === "panorama" ? "Cabin panorama" : item.kind === "video" ? "Cinematic film" : "Rendered collection"}` : "The collection"}</span>
        <h2>{item?.label ?? asset.label}</h2>
        <p>{item ? `${asset.label} · ${item.renderer} · ${item.credit}` : "Explore the reference model with supported interactive controls."}</p>
        {item && item.kind !== "video" && <a className="text-link gallery-original" href={item.src} target="_blank" rel="noreferrer">Open full-resolution image ↗</a>}
      </div>
      {asset.mode !== "unavailable" && <button className="button button-primary" onClick={explore}>Explore in 3D <span aria-hidden="true">↗</span></button>}
    </div>
    {media.length > 1 && <nav className="presentation-thumbnails" aria-label="Gallery views">
      {media.map((entry, index) => <button key={entry.id} aria-pressed={entry.id === item?.id} onClick={() => setSelected(index)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={entry.preview} alt="" loading="lazy" /><span>{entry.label}</span>
      </button>)}
    </nav>}
  </section>;
}

function GalleryMedia({ item }: {item: RenderMedia}) {
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { const element = video.current; return () => element?.pause(); }, []);
  if (failed) return <div className="presentation-photo" role="status"><p>This gallery asset could not load. Try another view or explore in 3D.</p></div>;
  if (item.kind === "video") return <video ref={video} className="presentation-media" controls playsInline preload="none" poster={item.preview} onError={() => setFailed(true)} aria-label={item.label}><source src={item.src} type="video/mp4" />Your browser cannot play this film.</video>;
  if (item.kind === "panorama") return <Panorama item={item} />;
  return <picture className="presentation-media">
    <img src={item.preview} srcSet={`${item.preview} 1600w, ${item.src} ${item.width}w`} sizes="(max-width: 760px) 100vw, 75vw" alt={`${item.label} · ${item.credit}`} onError={() => setFailed(true)} />
  </picture>;
}

function Panorama({ item }: {item: RenderMedia}) {
  const [yaw, setYaw] = useState(0);
  const [interactive, setInteractive] = useState(false);
  return <div className="panorama-view">
    {interactive ? <div className="panorama-webgl"><InteriorPanorama src={item.src} label={item.label} /></div> : <div className="panorama-strip" role="img" aria-label={`${item.label}; panoramic image preview`} style={{ backgroundImage: `url("${item.preview}")`, backgroundPosition: `${yaw}% center` }} />}
    <button className="text-link" onClick={() => setInteractive(!interactive)}>{interactive ? "Return to image preview" : "Open 360° cabin panorama"}</button>
    {!interactive && <>
    <label>Look around the cabin <input type="range" min="0" max="100" value={yaw} onChange={event => setYaw(Number(event.target.value))} /></label>
    </>}
    <p>Pre-rendered panorama · use live 3D for spatial inspection</p>
  </div>;
}
