"""Verify the exact owner artwork, generated PNG and Windows executable icons."""
import argparse
import hashlib
import io
from pathlib import Path
import struct
import sys

from PIL import Image, ImageChops, ImageStat

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from prepare_branding import SOURCE, PNG, ICO, SOURCE_SHA256, SIZES


def icon_entries(path):
    data = path.read_bytes()
    reserved, kind, count = struct.unpack_from('<HHH', data)
    assert (reserved, kind, count) == (0, 1, len(SIZES))
    entries = {}
    for i in range(count):
        w, h, colors, reserved, planes, bits, length, offset = struct.unpack_from('<BBBBHHII', data, 6 + 16*i)
        n = w or 256
        assert n == (h or 256) and offset >= 6 + 16*count and offset+length <= len(data)
        entries[n] = data[offset:offset+length]
    assert set(entries) == set(SIZES)
    return entries


def verify_exe(path, expected):
    # PyInstaller's Windows build dependency provides pefile. Inspect real
    # PE icon resources rather than trusting file names or registry settings.
    import pefile
    pe = pefile.PE(str(path), fast_load=True)
    try:
        pe.parse_data_directories(directories=[pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_RESOURCE']])
        resources = pe.DIRECTORY_ENTRY_RESOURCE.entries
        icon_type = next(e for e in resources if e.id == 3)
        group_type = next(e for e in resources if e.id == 14)
        payloads = {}
        for e in icon_type.directory.entries:
            if e.id is None:
                continue
            d = e.directory.entries[0].data.struct
            payloads[e.id] = pe.get_data(d.OffsetToData, d.Size)
        matched = set()
        for group in group_type.directory.entries:
            d = group.directory.entries[0].data.struct
            raw = pe.get_data(d.OffsetToData, d.Size)
            _, kind, count = struct.unpack_from('<HHH', raw)
            if kind != 1:
                continue
            for i in range(count):
                w,h,colors,reserved,planes,bits,length,resource_id = struct.unpack_from('<BBBBHHIH', raw, 6+14*i)
                n = w or 256
                payload = payloads.get(resource_id)
                if n not in expected or n != (h or 256) or not payload or len(payload) != length:
                    continue
                if payload == expected[n]:
                    matched.add(n)
                    continue
                # Some resource compilers rewrite the icon payload as a DIB.
                # Decode as a one-entry ICO and compare visible pixels.
                def decode(p):
                    header = struct.pack('<HHHBBBBHHII',0,1,1,w,h,colors,0,planes,bits,len(p),22)
                    with Image.open(io.BytesIO(header+p)) as im:
                        return im.convert('RGBA')
                try:
                    actual, reference = decode(payload), decode(expected[n])
                    if actual.size != reference.size:
                        continue
                    def on_dark(im):
                        bg=Image.new('RGBA',im.size,(18,20,26,255))
                        bg.alpha_composite(im)
                        return bg.convert('RGB')
                    error=max(ImageStat.Stat(ImageChops.difference(on_dark(actual),on_dark(reference))).mean)
                    if error < 4:
                        matched.add(n)
                except (OSError, ValueError):
                    pass
        assert any(n >= 32 for n in matched), (str(path), 'No matching branded PE icon', sorted(matched))
        print(f'{path.name}: matching executable icon sizes {sorted(matched)}')
    finally:
        pe.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--exe', action='append', type=Path, default=[])
    args=parser.parse_args()
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest()==SOURCE_SHA256
    with Image.open(SOURCE) as source, Image.open(PNG) as png:
        assert png.format=='PNG' and png.mode=='RGBA' and png.size==(1024,1024)
        assert source.convert('RGBA').tobytes()==png.tobytes()
        assert png.getchannel('A').getextrema()==(0,255)
    expected=icon_entries(ICO)
    with Image.open(ICO) as icon:
        assert icon.ico.sizes()=={(n,n) for n in SIZES}
        for n in SIZES:
            rgba=icon.ico.getimage((n,n)).convert('RGBA')
            assert rgba.size==(n,n) and rgba.getchannel('A').getextrema()==(0,255)
    for exe in args.exe:
        verify_exe(exe,expected)
    print('Approved PNG pixels, transparency and seven ICO resolutions: PASS')


if __name__=='__main__':
    main()
