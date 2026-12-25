# Pinned offline font catalog

All 29 fonts from the official [Google Fonts repository](https://github.com/google/fonts/tree/ea38d571f5afd617cab890d5e86377c75ced3e99), revision `ea38d571f5afd617cab890d5e86377c75ced3e99`, are stored here with their exact upstream SIL OFL notices. `manifest.json` records the original repository path, verified upstream Git blob SHA, SHA-256, local filename, and whether the bytes are stored as base64. Oswald retains the previously tracked unmodified plain-text OFL notice.

`prepare_fonts.py` decodes the bytes, checks SHA-256, verifies every required English, Russian, and Kazakh glyph, checks the SIL OFL notice, then writes the unchanged font and notice to `web/fonts/`. All 58 pinned resources are mandatory; a missing or corrupt vendor resource fails closed without a CDN fallback. No network is required for either the full font catalog or individual font selection. A future change to the upstream revision must update this manifest and the corresponding resources together.

Every font and copyright/license notice is distributed together, unmodified, under the SIL Open Font License. The original copyright statements and text are preserved in the corresponding notice files and are materialized by the build.
