# Sixth independent walk character — preparation draft

This offline source prepares a distinct gray-clothed male vector rig with original shapes for hair, face, jacket, hands, trousers and shoes. It does not reuse the existing male atlas. It is a preliminary editable drawing, not approved anime raster art. The existing production sweater-male WebP remains unchanged.

Run `node references/human-animation/walk-sixth/prepare.mjs` from the repository. It reads the saved CMU 07_01 BVH and reconstructs the joint hierarchy in the listed rotation order, samples frames 55–186, projects side-view joints relative to the horizontal root, retains vertical motion and records 24 display poses plus the measured endpoint. `poses.json` and `draft-atlas.svg` are reproducible outputs. Foot and hand shapes are prototype geometry, not manually painted final art. Source attribution: CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/, NSF EIA-0196217; the source BVH is already in the reference library. No new dependency or runtime resource.

Measured endpoint discrepancy: 5.887 px (largest projected joint difference); do not loop this draft unchanged. Before production integration: original anime raster artwork matching the existing identity, verified foot contact and seamless loop, then remeasure all atlas anchors, masks and safe poses, check layer order and performance, replace only the sixth asset and update its hash. No claim of visual or native rendering validation.

## Corrected cycle

`cycle.json` stores the separately retargeted 24 poses plus exact endpoint; `poses.json` remains the measured source. The two projected leg lengths and ankle-to-toe length are fixed using measured median lengths. Flat-stance toe markers are locked in root-travel compensated coordinates for samples 3–10 and 15–22, feathered into swing. This is a point-contact correction, not verified contact of the whole painted shoe. Endpoint discrepancy: 5.887 → 0 px; measured flat-stance marker error after drift correction: left 1.3444 → 0 px, right 1.6743 → 0 px before serialization. The vector draft now uses corrected poses; raster artwork and integration remain pending. Run `node references/human-animation/walk-sixth/verify.mjs` to verify reproducibility and recorded constraints.

## Continuous motion reference

Run `node references/human-animation/walk-sixth/build-continuous.mjs` (or append `--write` to regenerate). The 96 intermediate samples plus endpoint preserve the source 24-key cycle in cycle.json separately. Fixed forward knee bending prevents projection-induced branch flips. The modeled rigid shoe heel and toe are locked together in flat stance, with a shared floor at y=247 and bounded shared pelvis correction. This is a continuous mathematical reference, not painted footwear or finished native rendering. The old draft SVG and production WebP remain unchanged.
