# Sixth independent walk character — preparation draft

This offline source prepares a distinct gray-clothed male vector rig with original shapes for hair, face, jacket, hands, trousers and shoes. It does not reuse the existing male atlas. It is a preliminary editable drawing, not approved anime raster art. The existing production sweater-male WebP remains unchanged.

Run `node references/human-animation/walk-sixth/prepare.mjs` from the repository. It reads the saved CMU 07_01 BVH and reconstructs the joint hierarchy in the listed rotation order, samples frames 55–186, projects side-view joints relative to the horizontal root, retains vertical motion and records 24 display poses plus the measured endpoint. `poses.json` and `draft-atlas.svg` are reproducible outputs. Foot and hand shapes are prototype geometry, not manually painted final art. Source attribution: CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, NSF EIA-0196217; the source BVH is already in the reference library. No new dependency or runtime resource.

Measured endpoint discrepancy: 5.887 px (largest projected joint difference); do not loop this draft unchanged. Before production integration: original anime raster artwork matching the existing identity, verified foot contact and seamless loop, then remeasure all atlas anchors, masks and safe poses, check layer order and performance, replace only the sixth asset and update its hash. No claim of visual or native rendering validation.

## Corrected cycle

`cycle.json` stores the separately retargeted 24 poses plus exact endpoint; `poses.json` remains the measured source. The two projected leg lengths and ankle-to-toe length are fixed using measured median lengths. Flat-stance toe markers are locked in root-travel compensated coordinates for samples 3–10 and 15–22, feathered into swing. This is a point-contact correction, not verified contact of the whole painted shoe. Endpoint discrepancy: 5.887 → 0 px; measured flat-stance marker error after drift correction: left 1.3444 → 0 px, right 1.6743 → 0 px before serialization. The vector draft now uses corrected poses; raster artwork and integration remain pending. Run `node references/human-animation/walk-sixth/verify.mjs` to verify reproducibility and recorded constraints.

## Continuous motion reference

Run `node references/human-animation/walk-sixth/build-continuous.mjs` (or append `--write` to regenerate). The 96 intermediate samples plus endpoint preserve the source 24-key cycle in cycle.json separately. Fixed forward knee bending prevents projection-induced branch flips. The modeled rigid shoe heel and toe are locked together in flat stance, with a shared floor at y=247 and bounded shared pelvis correction. This is a continuous mathematical reference, not painted footwear or finished native rendering. The old draft SVG and production WebP remain unchanged.

## Offline raster prototype

`node references/human-animation/walk-sixth/build-raster-prototype.mjs` verifies byte-identical SVG, PNG and metadata, including a Node zlib roundtrip. Add `--write` to regenerate. The offline generator creates 24 unique 160×260 cells from every fourth sample of the continuous cycle. Original grayscale layered polygons, three-times supersampling, transparent 960×1040 PNG, rigid shoe pitch and floor-safe raster contours. The PNG was generated and decoded in the preparation environment; the separate Node invocation remains unconfirmed. The atlas is a technical stylized prototype (angular contours), not final anime artwork; do not use it in the scene yet. Final character art, remeasurement of contacts and face/limb regions, source rights confirmation and production integration remain separate. The old production WebP is unchanged.

## Second art pass

`node references/human-animation/walk-sixth/build-art-pass2.mjs` verifies the reproducible separate art-pass2 files; use `--write` to regenerate. The rounded silhouette, segmented clothing shapes, original head/profile and constrained neck/head orientation improve the first raster prototype while preserving exact rigid shoe contours. 24 distinct cells were generated and decoded in the preparation environment; the standalone Node run is unconfirmed. This remains a stylized offline work-in-progress, not final production art. Preserve the existing production atlas until final art, rights, raster calibration and integration are ready.

## Third art pass

Run `node references/human-animation/walk-sixth/build-art-pass3.mjs` to check the generated files; append `--write` to regenerate. Delayed, bounded acceleration responses drive hair tips, jacket hem and distal finger flex across 96 phases. Three independent eyelid states are rendered for 24 gait poses each. The 96×128 compact blink atlas stores two rows of 6×4 tiles; each 16×16 tile replaces the exact source rectangle specified in the metadata (not source-over). Full alternate sheets are offline diagnostics. The checks compare all pixels outside the patch and the exact replacement pixels inside it. The preparation environment generated and checked the raster data; standalone Node execution and production integration remain unconfirmed. Keep all these files outside runtime until final art, recalibration, source rights and integration are ready.
