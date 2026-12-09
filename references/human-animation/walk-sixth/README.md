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

## High-rate fourth art pass and isolated playback

Run `node references/human-animation/walk-sixth/build-art-pass4.mjs` to verify the generated assets (add `--write` to regenerate) and `node references/human-animation/walk-sixth/verify-candidate-player.mjs` for deterministic playback checks. All 96 poses are rendered, four 960×1040 pages, plus a compact 96×512 patch atlas with 192 eye tiles. `preview-candidate.html` is an engineering preview served over local HTTP, not a production feature. It selects matching sampled displacement and pose, independent blink states, and draws into a reused 160×260 scratch canvas. V8 generation and pure playback/mocked draw tests passed; actual browser preview, standalone Node commands and new Windows CI are not yet confirmed. Final visual polish, production integration and performance remain separate.

CMU source terms checked on 2026-12-09 at https://mocap.cs.cmu.edu/: commercial product use is allowed, but direct resale of the data (including conversions) is not. Attribution: CMU Graphics Lab Motion Capture Database, NSF EIA-0196217. Do not ship the raw BVH or sell motion data as a standalone asset; verify the specific conversion source terms before distribution. Finger motions are procedural, not captured finger motion. The production atlas remains unchanged.

## Fifth art pass

`node references/human-animation/walk-sixth/build-art-pass5.mjs` (add `--write` to regenerate) builds a distinct fifth-pass atlas with refined palm/thumb contour, distal finger detail, clothing seams and folds, face planes and hair strands. All 96 base frame hashes change; recorded markers and contacts are identical to pass4. The preview now loads pass5; `verify-candidate-player.mjs` checks both passes. V8 raster and playback tests passed, but actual browser visual review, Node command and production integration are not confirmed. Do not use a candidate as approved final art or ship raw BVH. The existing runtime remains unchanged.

## Sixth art pass and lane rehearsal

`node references/human-animation/walk-sixth/build-art-pass6.mjs` reproduces the smaller adult profile (0.86 scale about a neck-side pivot), looser sleeves/trousers, matte fabric and brighter footwear. All 96 frames changed; recalibrated eye, brow and mouth landmarks follow the new head transform; the measured joints, root and rigid shoe contacts are unchanged. The first PNG page was decoded and visually compared with the production sweater-male WebP: silhouette and palette improve, but final artwork is still more schematic than the current production art. Do not replace the production atlas yet.

`candidate-lanes.mjs` is an isolated scene-placement adapter using actual `walkTraffic`/`walkLayout` and existing kind 3 lanes (2, 6, 8). The sampled root correction locks the painted stance in world coordinates, direction is mirrored once, and blink uses separate scene time/seed. `preview-lanes.html` shows only those three lanes in four aspect ratios, not the production scene; `verify-candidate-lanes.mjs` covers eight sizes. V8 checks of extracted unchanged scene functions and adapter passed; real browser/Node/Windows execution remains unconfirmed. The production engine, manifest and assets remain untouched.

## Full scene comparison

`preview-full-scene.html` loads all six production WebP assets and the separate pass6 PNGs. The explicit `renderWalkCandidatePreview` entry point uses the actual scene renderer, replaces kind 3 only, and preserves the hero, remaining actors, depth, music-related opacity and text. Toggle old/new at the same time and choose any of the four aspect ratios. The optional demonstration accents are synthetic, not music analysis. The standard render entry point cannot activate this review via preset/project JSON; invalid placement uses the old lane and artwork. No candidate asset is included in the production manifest. `tests/walk_candidate_scene.mjs` is called by `tests/test_render.mjs` and is intended to exercise real native Canvas pixels, fallback and seek; the new CI result is still pending. V8 instrumented control-flow checks passed, but do not substitute them for native or visual approval.

## Seventh art pass

Run `node references/human-animation/walk-sixth/build-art-pass7.mjs` (append `--write` to regenerate). Five PNGs are prepared using the same measured contact and facial tile positions as pass6, with shape-local tonal modeling and added anchored clothing/face detail. `art-pass7.json` is raster metrics, not a replacement for source metadata or the old blink-only atlas. The full-scene engineering preview selects pass7 by default; `?art=6` restores the previous candidate. The production scene still uses the previous WebP. The first new page was inspected, but native rendering, FPS and final artwork approval remain unconfirmed.

## Eighth art pass

Run `node references/human-animation/walk-sixth/build-art-pass8.mjs` (append `--write` to regenerate). Each hand has four authored tapered two-segment digits and a separate thumb; their movement is derived from the existing bounded wrist-relative secondary response, not recorded finger MoCap. The face has a coordinated cheek and eyelid response. The 96 body frames and all facial states are regenerated; original measured contacts, floor bounds and facial tile positions are preserved. The engineering full-scene preview defaults to pass8, with pass6 and pass7 still available. The production atlas is not replaced pending final art approval. Standalone native Node/Canvas execution and actual FPS remain unconfirmed.

### Pass 9
Additional distal digit highlights, garment seams and head-attached hair detail. Run `node build-art-pass9.mjs --write` to regenerate. Full-scene preview defaults to pass 9; `?art=8` retains the previous variant. Production art unchanged.

### Pass 10
Three fixed-length segments per long digit, two independently oriented thumb segments, separate iris/pupil/highlight and local face planes. Run `node build-art-pass10.mjs --write` to regenerate. Full scene engineering preview defaults to pass 10; `?art=9` retains the previous variant. Source pose and floor contacts remain unchanged; production art not yet switched.

### Pass 11
Joint-relative continuous volume shading for sleeves, trousers and jacket; head-relative facial lighting. Prepared all 96 phases and facial states; unchanged measured contacts. Run `node build-art-pass11.mjs --write` to regenerate. Full scene preview defaults to pass 11. Production art not yet switched.

Pass 11 playback uses the regular render entry point in the full-scene engineering preview, mapping the five selected candidate images to runtime names without installing them. Added independently timed gaze with opaque eye-window validation, preserved alpha and blink attenuation. Native scene regression now uses pass 11; no default installed preset activation.
