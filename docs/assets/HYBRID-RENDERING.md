# Hybrid showroom rendering

The website serves pre-rendered media as ordinary files and runs interactive GLB rendering on the visitor's GPU. Blender is an offline authoring tool; neither Blender nor a cloud GPU runs for each visitor.

## Delivered layers

- The gallery reads `src/lib/showroom/presentation.json`. Completed Cycles stills, an equirectangular cabin panorama and an MP4 camera film can be registered there. Native resolution is displayed accurately: exterior stills target 3840 × 2160, the panorama targets 4096 × 2048, and the economical camera film targets 1280 × 720. The film is not advertised as 4K.
- Interactive mode lazy-loads the existing React Three Fiber engine and preserves supported camera, paint, lamp, part-selection and independent hinge controls. Returning to the gallery unmounts that engine, releases its rendering context and stops rendering; cached GLTF data can be reused when reopening. Selection and open-panel state remain in the parent component.
- The architectural floor uses a real 1024px Cycles AO bake. Vehicle geometry is explicitly excluded while baking. Movable car panels, metallic paint, HDR reflections, lamps and contact shadows remain dynamic. Full illumination is not baked into vehicle paint.

The first collection depicts the licensed **2014 Corolla reference**, not the Pakistan Grande trim. Rendering at 4K improves image resolution and lighting; it cannot add missing CAD detail, a correct trim interior or missing mechanical geometry. Other catalog vehicles retain their existing hosted references and photo fallbacks until authorized models or rendered collections are supplied.

## Local rendering

Portable Blender 4.5.9 LTS was obtained from the [official Blender download directory](https://download.blender.org/release/Blender4.5/) and its ZIP verified against the official SHA-256 list. It lives under ignored `.tools/`; no system-wide installation is required. The authoring script selects an available local GPU backend automatically, otherwise uses up to eight CPU threads; pass `--device CPU` to force CPU rendering. The delivered stills were rendered on CPU. Source `.blend` and working files live under ignored `render-work/`.

Run from the project root in PowerShell:

```powershell
& '.tools/blender-4.5.9-windows-x64/blender.exe' --background --factory-startup --python-exit-code 1 --python scripts/render-showroom.py -- --smoke --views hero rear cabin --bake-stage --video

& '.tools/blender-4.5.9-windows-x64/blender.exe' --background --factory-startup --python-exit-code 1 --python scripts/render-showroom.py -- --views hero rear cabin --samples 32 --width 3840 --bake-stage --video

npm run check:hybrid
npm run check:showroom
npm run lint
npm run typecheck
npm run build
```

The smoke job writes tiny working images without publishing them. The production job publishes each media entry only after successfully creating its files. Keep the original GLB unchanged. The delivered collection uses Platinum Pearl and the studio environment. To author additional configurations, pass e.g. `--finish '#b58b60' --environment night`; the pipeline creates separate configuration directories and manifest IDs. These require actual new renders, not recoloring a photograph. For a more expensive offline film pass, use `--video-width 3840 --video-samples 64`; these options do not affect runtime hosting costs.

Use `--video-only` to regenerate a film without rerendering its stills. Encoding uses a pending filename; the finished MP4 is activated only after encoding completes.

For a different local native asset, use `--asset its-catalog-slug`. The registry must contain a valid source checksum, material mapping, alignment and optional inspected cabin anchor. Cabin rendering fails explicitly if that anchor is absent. Hosted model buffers are never extracted. Provide properly licensed native assets before rendering those vehicles.

## Consistency and ingestion

`render-profile.json` shares the PBR paint values, HDR path, palette and architectural layout between authoring and live rendering. Blender uses AgX and the web renderer uses Three.js AgX tone mapping. Area-light power conventions and glass/shadow implementations differ between engines, so parity still requires artistic review; this is not a claim of pixel-identical output. Bump `version` whenever changing the art direction and regenerate matching media.

The gallery matches **asset ID + GLB checksum + look version + finish + environment**. If any differ, it shows an honestly labeled reference fallback instead of a stale render. `check:hybrid` checks real JPEG dimensions, MP4 signature, source checksums, preview dimensions, panorama aspect ratio and the static-only bake metadata.

The delivered collection uses closed panels and lamps off. This is disclosed in the gallery; live door and lamp state is preserved independently when switching modes. Those dynamic states are not represented as rendered variants.

For purchased renders or Unreal Movie Render Queue output, provide the source asset identity, finish, environment, native dimensions, renderer and rights/credit information, then add the completed files to the manifest. Video should be browser-compatible MP4/H.264. Panoramas must be 2:1 equirectangular. Do not register pending or upscaled files as native 4K.

For more detailed GLBs, bake self-occlusion separately per movable component in an appropriate pose-independent workflow. Preserve correct UV channels and export AO in glTF occlusion texture slots; the loader retains source PBR texture slots. Do not bake closed-door contact shadows onto the body. Baked lightmaps may be used on fixed architecture, with dynamic objects excluded. Normal/roughness/metalness textures and geometry should be optimized during authorized asset ingestion.

## Delivery and performance

The default gallery uses responsive 1600px previews and full-size stills, no autoplay, no initial video download (`preload="none"`), and on-demand panorama WebGL. Video controls allow pausing; motion never starts automatically. A non-WebGL panorama strip remains available. Interactive rendering uses demand frames and capped device pixel ratio; four-kilopixel offline media does not imply every phone renders 3D at 4K.

Files currently live in `public/renders`. They may be copied to object storage and manifest URLs changed to HTTPS. Panorama textures require CORS access from the website origin. Use versioned object names and long-lived caching at the CDN, rather than overwriting cached filenames. Keep model/license source notices available. No cloud service, upload, recurring render host or paid asset purchase is needed for the local workflow.

## Sources

[Blender command-line rendering](https://docs.blender.org/manual/en/4.5/advanced/command_line/render.html) describes background authoring. [Cycles baking](https://docs.blender.org/manual/en/4.5/render/cycles/baking.html) documents precomputation. [Blender glTF export](https://docs.blender.org/manual/en/4.5/addons/import_export/scene_gltf2.html) explains material and occlusion export. See adjacent `CREDITS.md` for render and model attribution.
