# Walk rig asset authoring

The stock 03-walk preset uses eight compact articulated body-part sheets.
From the repository root install Pillow and NumPy, then run:

```
python scripts/build_walk_rig.py
python make_presets.py
```

The script uses the existing eight original character drawings. It creates
the individually calibrated joint pieces, matched shoe pairs, original face
references and metadata. Runtime evaluates every joint at the requested time;
no frame sequence is baked for the new stock preset. Original assets remain
for compatible older/custom packages.

# Earlier motion-atlas compatibility fixtures
From the repository root, install the existing test dependency `skia-canvas` and Python Pillow, NumPy and SciPy. Then:
```
node scripts/bake_walk_motion.mjs
python scripts/pack_walk_motion.py
python scripts/blur_walk_motion.py
```
Temporary RGBA rasters go only to ignored `build/walk-bake`. The first step uses the six original sheets and two original male character images, not external assets. The packer removes only isolated tiny alpha fragments and reports larger connected components. The blur packer retains the original foreground colors using premultiplied alpha. Runtime does not require these authoring dependencies.
