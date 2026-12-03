# FFmpeg n8.1.4 — corresponding source evidence for SONOMOTION

This source-only package is prepared for the exact separately executed Windows x64 FFmpeg used by SONOMOTION. It contains no distributed FFmpeg executable and no SONOMOTION portable binary. The binary manifest identifies the qualified executable without distributing it.

## Contents and verification

- `ffmpeg-source-evidence.zip`: unmodified retained source archive, including FFmpeg, x264, LAME, exact cross-toolchain source packages, notices, configuration, build scripts, source identities and build logs.
- `ffmpeg-source-manifest.json`: exact SHA256SUMS.json of the source evidence. SHA-256: `51569f3e8b0f05c29e8abb7182441fd23cf95e49d124f91fa08f24f3ea4cb4c6`.
- `ffmpeg-binary-manifest.json`: exact manifest of the qualified Windows binary package. SHA-256: `2d97c7db7048d6389b0639c9d118c00cf283e194b284d9b5ecece0004bab3572`. The ffmpeg.exe entry identifies the exact file; source-manifest.sha256 binds it to the source manifest.
- `FFmpeg-GPLv3.txt`: GPL v3 text used by the build. Other component notices are inside the evidence ZIP.
- `SHA256SUMS.txt`: checksums of the five accompanying attachments. Verify with `sha256sum -c SHA256SUMS.txt` from the download directory, or the equivalent SHA-256 utility.

The source archive contains the exact FFmpeg revision b591b1fc0f69af869a2462963b96ef8aeeb456b6, x264 revision 0480cb05fa188d37ae87e8f4fd8f1aea3711f7ee, and LAME 3.100. See source-identities.txt, toolchain/packages.tsv, toolchain/source-descriptors.txt, configuration/, and build_ffmpeg_candidate.sh. The retained build recipe documents the exact configure flags, commands and environment. The original build fetches pinned sources; retained copies allow inspection even if the original download location changes. This package does not assert bit-for-bit reproducibility on a different toolchain or runner. The two historical Ubuntu source descriptors fetched via Launchpad HTTPS and descriptor SHA-256 were not independently signature-verified; provenance is included.

Qualification: https://github.com/BauRP/SONOMOTION/actions/runs/47092927403
Technical audit: https://github.com/BauRP/SONOMOTION/actions/runs/47096587256
Internal retention: https://github.com/BauRP/SONOMOTION/actions/runs/47097642812
Windows integration: https://github.com/BauRP/SONOMOTION/actions/runs/47098983071

## Distribution conditions

FFmpeg is built with GPL components and version 3 enabled, nonfree and network disabled. The source and build materials retain their applicable upstream licenses; do not impose additional restrictions on rights granted by those licenses. The application invokes FFmpeg as a separate process using ordinary CLI arguments, files and a frame pipe. This technical fact alone is not a binding legal determination about the whole application.

Before distributing a Windows binary: make the corresponding source freely accessible without authentication, keep a clear source link beside the binary download and within distributed notices, verify a fresh unauthenticated download against the pinned checksums, and retain the source while the binary is offered. Do not publish the internal draft containing the executable as a shortcut. Do not claim patent clearance from GPL compliance. Determine applicable H.264/AAC (and any other applicable codec) patent obligations for actual jurisdictions, distribution channels, commercial model and volumes; obtain the required rights or a qualified legal assessment before public binary distribution. No paid service or license purchase is authorized by this document.

Official references:
- https://www.gnu.org/licenses/gpl-3.0.en.html (sections 1, 5, 6(d), 11)
- https://www.gnu.org/licenses/gpl-faq.html (source access and aggregation)
- https://ffmpeg.org/legal.html
- https://www.via-la.com/licensing-programs/avc-h-264/
- https://www.via-la.com/licensing-programs/aac/

This is a source-delivery preparation document, not a legal clearance certificate. Do not infer that the application is ready for public distribution from the existence of this draft.

## Staging and independent validation

If GitHub rejects creation of a source-only release draft, the existing private evidence archive remains intact. The preparation workflow stages the same source-only files as an expiring Actions artifact; this is not the durable public source location. Repository access may be required for downloading it. After authorized public source placement, download the six files without authentication and run `python release_checks/verify_source_delivery.py <directory>` from the SONOMOTION repository. The verifier checks the exact pinned source ZIP and manifest, corresponding binary manifest, license, outer checksums and source-only file list; it deliberately reports public access and legal clearance as unverified. It does not create or publish a release. Do not publish the binary until the separate conditions above are satisfied.
