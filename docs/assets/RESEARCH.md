# Automotive assets — 3 December 2026

## Implemented decision

Native glTF remains the preferred integration. The bundled OpenX Corolla is a 44,676-triangle, 1,286,064-byte simulation reference, **not a photorealistic Grande model**. Its geometry, materials, six hinge origins and cabin anchors were inspected. It has no embedded animations: runtime tracks operate existing pivots. The source GLB remains unchanged, and the registry records its SHA-256. No texture images are embedded, so texture compression is inapplicable to this file.

Three Toyota selections now offer official, opt-in Sketchfab embeds. Their published licenses and metadata are preserved in this directory. No viewer geometry was extracted. External player availability, camera constraints, download size and cabin detail are not under this application's control. Published CC attribution does not independently establish the uploader's underlying trademark or source rights. In particular, the Fortuner publisher identifies a GTA SA mod origin; Hilux identifies a Toyota India website origin. These are hosted visual references, not verified production assets.

Corolla Cross uses the catalog photograph until a suitable commercial asset is acquired. The discovered [2021 Cross](https://sketchfab.com/3d-models/2021-toyota-corolla-cross-6412b1bba68848af88169be2c75e10a6) has CC BY-NC-SA terms and was rejected. No exact, independently verified Pakistan Grande asset was found in the reviewed results. Year, market and trim are disclosed independently of the sales catalog.

## Platform review

| Platform | Supported route and findings | Decision |
| --- | --- | --- |
| [Sketchfab Download API](https://sketchfab.com/developers/download-api) | Authenticated end-user API for GLB/glTF/USDZ; FBX/OBJ source formats are not exposed through this API. Signed archive URLs expire. | No credentials supplied; use official embeds and retain credits. Never scrape viewer buffers. |
| [Sketchfab Viewer API](https://sketchfab.com/developers/viewer/functions) | Official SDK exposes camera, scene, materials and animation controls. These depend on actual mesh hierarchy and model permissions. | Embed built-in navigation now. No speculative custom hinges for remotely uninspected models. |
| [CGTrader API](https://www.cgtrader.com/developers) | Authorized API access exists. [Cross 2026 by SQUIR](https://www.cgtrader.com/3d-models/car/suv/toyota-corolla-cross-2026) lists FBX, OBJ and Blender among its formats. | Paid candidate only; original download size, interior and web delivery rights require acquisition review. No purchase made. |
| [TurboSquid Hilux](https://www.turbosquid.com/3d-models/toyota-hilux-3d-model-1929127) | Listing explicitly identifies editorial restrictions. | Excluded from dealership promotion without additional rights. No verified public download API used. |
| [Fab license](https://www.fab.com/eula) | Standard license permits incorporating assets into projects but prohibits standalone redistribution; reference-only tier does not grant source access. CC BY is a separate license option. | No acquired Toyota file or documented general download API established in this review. Use official acquisition, not undocumented endpoints. |
| [BlenderKit / Blendkit](https://www.blendkit.com/docs/licenses/) | CC0 and Royalty Free offerings; [official client](https://github.com/BlenderKit/bk_client) supports the service integration. | Blender source needs licensed export to glTF; no approved exact Toyota download acquired. Not a drop-in browser showroom SDK. |
| [GitHub OpenX Assets](https://github.com/vevalabs/openx-assets) | Public releases include GLB and source Blender assets; licenses vary by source. Existing Corolla is MPL-2.0 AND CC-BY-4.0. | Retained with source, license texts and attribution. GitHub availability alone is never proof of model rights. |

## Alternative demonstration vehicles

The [Mercedes-Benz CLKGTR 1998 listing](https://www.turbosquid.com/FullPreview/2653213) advertises GLB/FBX/Blender, interior geometry, PBR textures and 195,264 triangles. Publisher says no rig or animation, with panels closed. It is an acquisition candidate, not downloaded, priced, or relabeled as Toyota. The [Three.js Ferrari example](https://threejs.org/examples/webgl_materials_car.html) attributes its 458 to vicent091036; the original source license could not be verified during this review, so the inspected download was removed and never activated. Quality was prioritized over filling every catalog slot.

## Acquiring the final production collection

Request commercially authorized GLB/glTF for the correct year, Pakistan trim and driving position, including cabin, engine bay, underside and separated panels. Require a rights receipt, pivot hierarchy, PBR texture set and animation manifest. Reject editorial-only, noncommercial and unverified game-extracted assets. No payment, login bypass or license bypass was performed.

After authorized FBX/OBJ acquisition, export through Blender with metre units and Y-up glTF; preserve source and notices. OBJ has no animation rig. Inspect panel separation, hinge origins and clearances before defining tracks. Configure explicit node mappings, paint material names, camera anchors and hinges. Only expose supported controls.

For detailed new assets, target mobile-friendly geometry and 1K/2K textures, KTX2/Basis texture compression and Meshopt/Draco geometry after visual review. These optimizations are future ingestion requirements, not claimed transformations of the current Corolla. Keep required decoders locally versioned; use cached loaders and clone per instance. Never bake signed download URLs into the registry or expose API tokens to the browser.

## Current feature support

| Feature | Native Corolla | Hosted references | Cross |
| --- | --- | --- | --- |
| Orbit / vertical rotation / zoom / pan | Yes | Player controls; author constraints may apply | Photo |
| Independent four doors / bonnet / boot | Existing hinges, runtime tracks | Unverified; custom controls disabled | Unavailable |
| Cabin / underside | Limited source detail; dedicated camera views | Not verified | Unavailable |
| Part selection / highlighting / camera focus | Yes | Publisher controls only | Unavailable |
| Paint / lamps / showroom environments | Yes, illustrative | Custom controls disabled | Unavailable |
| Fullscreen | Yes | Yes | Expanded preview |

The full manufacturer-configurator quality objective remains dependent on acquiring and inspecting professional production assets. Hosted previews and the medium-detail Corolla do not meet that quality bar by themselves.
