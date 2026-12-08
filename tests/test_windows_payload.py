"""Reject missing or wrong-architecture components before installer creation."""
from pathlib import Path
import struct
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from windows_payload import DESKTOP_REQUIRED, verify_desktop_payload, verify_windows_executable


def pe_fixture(machine=0x8664, magic=0x20b, flags=2, optional_size=240, sections=1):
    result = bytearray(512)
    result[:2] = b'MZ'
    struct.pack_into('<I', result, 60, 64)
    result[64:68] = b'PE\0\0'
    struct.pack_into('<HHIIIHH', result, 68, machine, sections, 0, 0, 0, optional_size, flags)
    struct.pack_into('<H', result, 88, magic)
    return bytes(result)


class PayloadTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.files = {}
        for name in DESKTOP_REQUIRED:
            path = self.root / name
            if name.startswith('Microsoft.Web.WebView2.'):
                raw = pe_fixture(0x14c, 0x10b, 0x2002, 224)
            else:
                raw = pe_fixture(flags=0x2002 if name.endswith('.dll') else 2)
            path.write_bytes(raw)
            self.files[name] = raw

    def reject_component(self, name, raw):
        path = self.root / name
        try:
            if raw is None:
                path.unlink()
            else:
                path.write_bytes(raw)
            with self.assertRaisesRegex(ValueError, name.replace('.', r'\.')):
                verify_desktop_payload(self.root)
        finally:
            path.write_bytes(self.files[name])

    def test_valid_desktop(self):
        verify_desktop_payload(self.root)
        (self.root / 'Microsoft.Web.WebView2.Core.dll').write_bytes(pe_fixture(flags=0x2002))
        verify_desktop_payload(self.root)

    def test_each_required_missing(self):
        for name in DESKTOP_REQUIRED:
            with self.subTest(name=name):
                self.reject_component(name, None)

    def test_each_required_empty(self):
        for name in DESKTOP_REQUIRED:
            with self.subTest(name=name):
                self.reject_component(name, b'')

    def test_each_required_corrupt(self):
        for name in DESKTOP_REQUIRED:
            with self.subTest(name=name):
                self.reject_component(name, b'not PE')
                self.reject_component(name, self.files[name][:100])

    def test_native_wrong_architecture(self):
        for name in ('SONOMOTION.exe', 'SONOMOTION-engine.exe', 'WebView2Loader.dll'):
            with self.subTest(name=name):
                self.reject_component(name, pe_fixture(0x14c, 0x10b, 0x2002 if name.endswith('.dll') else 2, 224))
                self.reject_component(name, pe_fixture(0xaa64, 0x20b, 0x2002 if name.endswith('.dll') else 2))

    def test_wrong_binary_type(self):
        for name in DESKTOP_REQUIRED:
            with self.subTest(name=name):
                self.reject_component(name, pe_fixture(flags=2 if name.endswith('.dll') else 0x2002))

    def test_invalid_pe_structure(self):
        name = 'SONOMOTION-engine.exe'
        for raw in (pe_fixture(sections=0), pe_fixture(sections=96), pe_fixture(optional_size=10),
                    pe_fixture(flags=0), pe_fixture(machine=0x8664, magic=0x10b)):
            self.reject_component(name, raw)

    def test_ffmpeg_executable_contract(self):
        path = self.root / 'ffmpeg.exe'
        path.write_bytes(pe_fixture())
        verify_windows_executable(path)
        for raw in (pe_fixture(0x14c, 0x10b), pe_fixture(flags=0x2002), pe_fixture()[:100]):
            path.write_bytes(raw)
            with self.assertRaises(ValueError):
                verify_windows_executable(path)


if __name__ == '__main__':
    unittest.main(verbosity=2)
