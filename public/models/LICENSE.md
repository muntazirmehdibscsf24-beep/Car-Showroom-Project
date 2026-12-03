# Vehicle asset provenance

## Corolla reference replacement

The showroom now uses the Toyota Corolla 2014 GLB from OpenX Assets release 20261015 for the Corolla selection. It replaces the generic saloon geometry. Original model by Armored Wave, adapted by Dogan Ulus / OpenX Assets under MPL 2.0 AND CC BY 4.0. Full license texts, provenance and source links are in [corolla-2014/CREDITS.md](corolla-2014/CREDITS.md). This model's year and trim differ from the catalog Grande.

The studio HDRI is Studio Small 03 by Greg Zaal / Poly Haven, CC0. It is bundled locally in public/environments. See https://polyhaven.com/a/studio_small_03.

## Archived generic assets — inactive

Five original generic vehicle GLBs from **Car Park and Road Vehicle Fleet** by **3D Assets**.

- Source pack https://3dassets.dev/packs/car-park-and-road-vehicle-fleet
- License CC0 1.0 Universal https://creativecommons.org/publicdomain/zero/1.0/
- Contributor https://3dassets.dev/u/3dassets
- Downloaded 2026-12-02. Each adjacent source JSON preserves the publisher metadata, license URL, source URL and original CDN URL.
- These source designs are AI generated. They do not depict Toyota vehicles.
- Source geometry and animation clips are redistributed intact. Runtime changes customize paint, lamp emission, glass transparency and highlighted materials.

| Project file | Source asset | Source ID |
| --- | --- | --- |
| fortuner.glb | Large seven-seat SUV | 32503 |
| corolla-grande.glb | Four-door saloon | 32490 |
| yaris.glb | City car, two doors | 32487 |
| hilux-revo.glb | Double-cab pickup | 32508 |
| corolla-cross-hybrid.glb | Compact crossover | 32501 |

These generic geometries are no longer selected or loaded by the showroom. They remain archived with their source notices. Toyota names, demo prices, specifications and variants refer to the separate catalog selection.

## Hosted Toyota references

Official Sketchfab embeds are used without downloading or redistributing their geometry:

- [2015 Fortuner](https://sketchfab.com/3d-models/663a6ab1ca4248acb3d0468cb23ad52b): emperator biker (model/textures), BHP3D (export/edit).
- [2018 Yaris 1.5 VX CVT](https://sketchfab.com/3d-models/8fa01c20d1204cbd8a39ed77d8f1f7fe): Palma123 JAAT.
- [2021 Hilux Revo Prerunner](https://sketchfab.com/3d-models/04ae6d8e07e84f55a9e1d7e3261be171): Asadawut.Kaewma.

Publishers declare [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Metadata and source lineage are recorded in `docs/assets`; underlying rights are not independently verified. No geometry or textures from those hosted viewers have been modified. Runtime native material and hinge adaptations remain in `src/lib/showroom/model.ts`.
