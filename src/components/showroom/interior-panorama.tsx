"use client";
import { Component, Suspense, useEffect, useMemo, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useTexture } from "@react-three/drei";
import { SphereGeometry, SRGBColorSpace } from "three";

function InteriorSphere({ src }: {src: string}) {
  const source = useTexture(src);
  const geometry = useMemo(() => new SphereGeometry(5, 64, 32).scale(-1, 1, 1), []);
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = SRGBColorSpace;
    copy.needsUpdate = true;
    return copy;
  }, [source]);
  useEffect(() => () => texture.dispose(), [texture]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}><meshBasicMaterial map={texture} toneMapped={false} /></mesh>;
}

class PanoramaBoundary extends Component<{children: ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  render() { return this.state.failed ? <p role="status">Panorama WebGL is unavailable. Use the image preview or live vehicle controls.</p> : this.props.children; }
}

export default function InteriorPanorama({ src, label }: {src: string; label: string}) {
  return <PanoramaBoundary><Canvas frameloop="demand" dpr={[1, 1.5]} camera={{position: [0, 0, .01], fov: 75, near: .001, far: 10}} role="img" aria-label={label} fallback={<p>WebGL is unavailable. The panorama image preview remains available.</p>}>
    <Suspense fallback={null}><InteriorSphere src={src} /></Suspense>
    <OrbitControls enablePan={false} enableZoom={false} rotateSpeed={-.4} enableDamping />
  </Canvas></PanoramaBoundary>;
}
