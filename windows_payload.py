"""Validate the executable components required by the Windows desktop launcher."""
from pathlib import Path
import struct

DESKTOP_REQUIRED = (
    'SONOMOTION.exe', 'SONOMOTION-engine.exe', 'WebView2Loader.dll',
    'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll',
)


def verify_pe(path, *, dll=False, managed=False):
    path = Path(path)
    size = path.stat().st_size
    with path.open('rb') as stream:
        dos = stream.read(64)
        if len(dos) != 64 or dos[:2] != b'MZ':
            raise ValueError('Invalid Windows PE file: ' + path.name)
        offset = struct.unpack_from('<I', dos, 60)[0]
        if offset < 64 or offset > min(size - 26, 1024 * 1024):
            raise ValueError('Invalid PE header offset: ' + path.name)
        stream.seek(offset)
        pe = stream.read(26)
        if len(pe) != 26 or pe[:4] != b'PE\0\0':
            raise ValueError('Invalid PE signature: ' + path.name)
        machine, sections, _, _, _, optional_size, flags = struct.unpack_from('<HHIIIHH', pe, 4)
        magic = struct.unpack_from('<H', pe, 24)[0]
        # Native binaries must be AMD64. The two managed .NET assemblies
        # can legitimately use the PE32/AnyCPU representation on x64.
        supported = (machine, magic) == (0x8664, 0x20b) or (
            managed and (machine, magic) == (0x14c, 0x10b))
        minimum_optional = 112 if magic == 0x20b else 96
        if (not supported or not 1 <= sections <= 96
                or optional_size < minimum_optional or not flags & 0x0002
                or bool(flags & 0x2000) != dll
                or offset + 24 + optional_size + sections * 40 > size):
            raise ValueError('Invalid Windows PE architecture or type: ' + path.name)


def verify_windows_executable(path):
    verify_pe(path)


def verify_desktop_payload(root):
    root = Path(root)
    for name in DESKTOP_REQUIRED:
        path = root / name
        if path.is_symlink() or not path.is_file() or not path.stat().st_size:
            raise ValueError('Missing or empty desktop component: ' + name)
        verify_pe(path, dll=name.endswith('.dll'), managed=name.startswith('Microsoft.Web.WebView2.'))
