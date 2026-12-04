#!/usr/bin/env bash
# Qualification only: build from retained sources, not a third-party executable.
set -euo pipefail
umask 022
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/ffmpeg-candidate"
evidence="$root/ffmpeg-source-evidence"
test ! -e "$out" && test ! -e "$evidence"
mkdir -p "$out" "$evidence/sources" "$evidence/notices" "$evidence/configuration" "$evidence/toolchain"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
prefix="$work/prefix"
target=x86_64-w64-mingw32
ffrev=b591b1fc0f69af869a2462963b96ef8aeeb456b6
xrev=0480cb05fa188d37ae87e8f4fd8f1aea3711f7ee
lamehash=ddfe36cab873794038ae2c1210557ad34857a4b6bdc515785d1da9e175b1da1e

# Store the precise build inputs and the instructions used, before compiling.
cp "$root/release_checks/build_ffmpeg_candidate.sh" "$evidence/"
cp "$root/release_checks/verify_ffmpeg_candidate.py" "$evidence/"
cp "$root/release_checks/fetch_ubuntu_source.py" "$evidence/"
cp "$root/.github/workflows/ffmpeg-candidate.yml" "$evidence/"
git -C "$root" rev-parse HEAD > "$evidence/sonomotion-revision.txt"
printf '%s\n' "FFmpeg https://github.com/FFmpeg/FFmpeg.git $ffrev" \
  "x264 https://github.com/mirror/x264.git $xrev (VideoLAN mirror; same pinned revision as FFmpeg-Builds)" \
  "LAME 3.100 https://download.videolan.org/pub/contrib/lame/lame-3.100.tar.gz $lamehash" \
  > "$evidence/source-identities.txt"
archive_git() {
    local name="$1" url="$2" rev="$3"
    git init -q "$work/$name-git"
    git -C "$work/$name-git" remote add origin "$url"
    git -C "$work/$name-git" fetch --depth=1 origin "$rev"
    test "$(git -C "$work/$name-git" rev-parse FETCH_HEAD)" = "$rev"
    git -C "$work/$name-git" archive --format=tar.gz --prefix="$name/" "$rev" > "$evidence/sources/$name-$rev.tar.gz"
    tar -xzf "$evidence/sources/$name-$rev.tar.gz" -C "$work"
}
archive_git ffmpeg https://github.com/FFmpeg/FFmpeg.git "$ffrev"
archive_git x264 https://github.com/mirror/x264.git "$xrev"
curl --fail --location --retry 3 --output "$evidence/sources/lame-3.100.tar.gz" \
    https://download.videolan.org/pub/contrib/lame/lame-3.100.tar.gz
printf '%s  %s\n' "$lamehash" "$evidence/sources/lame-3.100.tar.gz" | sha256sum -c -
tar -xzf "$evidence/sources/lame-3.100.tar.gz" -C "$work"
cp "$work/ffmpeg/COPYING.GPLv3" "$evidence/notices/FFmpeg-GPLv3.txt"
cp "$work/ffmpeg/LICENSE.md" "$evidence/notices/FFmpeg-LICENSE.md"
cp "$work/x264/COPYING" "$evidence/notices/x264-COPYING.txt"
cp "$work/lame-3.100/COPYING" "$evidence/notices/LAME-COPYING.txt"

# Keep the source packages corresponding to the actual cross-compiler and
# MinGW runtime. Prefer signed APT metadata; retired uploads use exact
# Canonical Launchpad publication and descriptor hashes, with provenance.
# The full GCC upstream source is separate from its cross-package recipe.
packages=(gcc-mingw-w64-x86-64-win32 gcc-mingw-w64-x86-64-win32-runtime
          mingw-w64-x86-64-dev mingw-w64-common binutils-mingw-w64-x86-64)
dpkg-query -W -f='${Package}\t${Version}\t${source:Package}\t${source:Version}\n' "${packages[@]}" \
    > "$evidence/toolchain/packages.tsv"
dpkg-query -W > "$evidence/toolchain/all-installed-packages.txt"
"$target-gcc-win32" --version > "$evidence/toolchain/gcc-version.txt"
"$target-ld" --version > "$evidence/toolchain/ld-version.txt"
nasm -v > "$evidence/toolchain/nasm-version.txt"
(
    cd "$evidence/toolchain"
    cut -f3,4 packages.tsv | sort -u | while IFS=$'\t' read -r name version; do
        test -n "$name" && test -n "$version"
        python "$root/release_checks/fetch_ubuntu_source.py" "$name" "$version" "$PWD"
    done
    gcc_version="$(dpkg-query -W -f='${Version}' gcc-mingw-w64-x86-64-win32)"
    gcc_source_version="${gcc_version%+*}"
    gcc_source_version="${gcc_source_version#*:}"
    gcc_major="${gcc_source_version%%.*}"
    python "$root/release_checks/fetch_ubuntu_source.py" "gcc-$gcc_major" "$gcc_source_version" "$PWD"
    binutils_version="$(dpkg-query -W -f='${Version}' binutils-mingw-w64-x86-64)"
    binutils_source_version="${binutils_version%+*}"
    python "$root/release_checks/fetch_ubuntu_source.py" binutils "$binutils_source_version" "$PWD"
    find . -maxdepth 1 -name '*.dsc' -print | sort > source-descriptors.txt
    test -s source-descriptors.txt
)
for package in "${packages[@]}"; do
    test -s "/usr/share/doc/$package/copyright"
    cp -L "/usr/share/doc/$package/copyright" "$evidence/notices/$package-copyright.txt"
done

# Compile only the two external codec libraries used by SONOMOTION.
# All other decoders, filters and the AAC encoder come from FFmpeg itself.
mkdir -p "$prefix"
export CC="$target-gcc-win32"
export AR="$target-ar" RANLIB="$target-ranlib"
export PKG_CONFIG_PATH=""
export PKG_CONFIG_LIBDIR="$prefix/lib/pkgconfig"
(
    cd "$work/x264"
    ./configure --host="$target" --cross-prefix="$target-" --prefix="$prefix" \
        --enable-static --enable-pic --disable-cli --disable-lavf \
        --disable-swscale --disable-opencl
    make -j"$(nproc)"
    make install
    cp config.mak x264_config.h "$evidence/configuration/"
) 2>&1 | tee "$evidence/x264-build.log"
(
    cd "$work/lame-3.100"
    CFLAGS="-O2 -DNDEBUG" ./configure --host="$target" --prefix="$prefix" \
        --disable-shared --enable-static --disable-frontend --disable-decoder
    make -j"$(nproc)"
    make install
    cp config.log "$evidence/configuration/lame-config.log"
) 2>&1 | tee "$evidence/lame-build.log"
(
    cd "$work/ffmpeg"
    ./configure --prefix="$prefix" --arch=x86_64 --target-os=mingw32 \
        --cross-prefix="$target-" --cc="$CC" --enable-cross-compile \
        --disable-autodetect --enable-w32threads --enable-mediafoundation --enable-d3d11va \
        --disable-shared --enable-static --enable-gpl --enable-version3 \
        --disable-nonfree --enable-libx264 --enable-libmp3lame \
        --disable-network --disable-ffplay --disable-doc --disable-debug \
        --pkg-config=pkg-config --pkg-config-flags=--static \
        --extra-cflags="-I$prefix/include" \
        --extra-ldflags="-L$prefix/lib -static -Wl,-t" \
        --extra-version=sonomotion-candidate
    cp ffbuild/config.log "$evidence/configuration/ffmpeg-config.log"
    cp ffbuild/config.mak "$evidence/configuration/ffmpeg-config.mak"
    cp config.h config_components.h "$evidence/configuration/"
    for flag in GPL VERSION3 LIBX264 LIBMP3LAME; do
        grep -qx "#define CONFIG_$flag 1" config.h
    done
    grep -qx '#define CONFIG_NONFREE 0' config.h
    grep -qx '#define CONFIG_H264_MF_ENCODER 1' config_components.h
    grep -qx '#define CONFIG_D3D11VA 1' config.h
    make -j"$(nproc)" V=1
    for name in ffmpeg ffprobe; do
        test -s "$name.exe"
        cp "$name.exe" "$out/$name.exe"
        "$target-objdump" -p "$name.exe" > "$evidence/configuration/$name-pe-imports.txt"
    done
) 2>&1 | tee "$evidence/ffmpeg-build.log"
cp "$evidence/notices/FFmpeg-GPLv3.txt" "$out/LICENSE.txt"
# Cross compiler output is not trusted as a release until the independent
# Windows check and the source/license review have both succeeded.
python "$root/release_checks/verify_ffmpeg_candidate.py" seal "$out" "$evidence"
