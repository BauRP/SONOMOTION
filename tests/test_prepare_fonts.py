"""Exercise bounded and validated downloads without an external network."""
import io
import pathlib
import sys
import unittest
from urllib.error import HTTPError
from http.client import IncompleteRead
from unittest.mock import patch

sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import prepare_fonts as fonts


class Response(io.BytesIO):
    def __init__(self,data,length=None):
        super().__init__(data)
        self.headers={} if length is None else {'Content-Length':str(length)}


class FontDownloadTests(unittest.TestCase):
    def check(self,responses,validator=fonts.verify_license):
        with patch.object(fonts.urllib.request,'urlopen',side_effect=responses) as fetch, patch.object(fonts.time,'sleep') as sleep:
            result=fonts.get('ofl/test/OFL.txt',validator)
            return result,fetch.call_count,sleep.call_count

    def test_pinned_oswald_is_offline_and_exact(self):
        f=next(f for f in fonts.SPEC['fonts'] if f['id']=='oswald')
        with patch.object(fonts.urllib.request,'urlopen',side_effect=AssertionError('No CDN request for Oswald')) as fetch:
            self.assertEqual(fonts.get(f['path'],fonts.verify_glyphs)[:4],b'\x00\x01\x00\x00')
            self.assertIn(b'SIL OPEN FONT LICENSE', fonts.get(f['license'],fonts.verify_license).upper())
            self.assertEqual(fetch.call_count,0)

    def test_all_catalog_fonts_and_licenses_are_offline(self):
        self.assertEqual(fonts.SPEC['revision'],fonts.VENDOR_REVISION)
        self.assertEqual(set(fonts.VENDORED),fonts.CATALOG_PATHS)
        with patch.object(fonts.urllib.request,'urlopen',side_effect=AssertionError('No CDN requests for pinned fonts')) as fetch:
            for f in fonts.SPEC['fonts']:
                with self.subTest(font=f['id']):
                    self.assertEqual(fonts.get(f['path'],fonts.verify_glyphs)[:4],b'\x00\x01\x00\x00')
                    self.assertIn(b'SIL OPEN FONT LICENSE',fonts.get(f['license'],fonts.verify_license).upper())
            fetch.assert_not_called()

    def test_missing_pinned_resource_fails_without_network(self):
        f=fonts.SPEC['fonts'][0]
        other={k:v for k,v in fonts.VENDORED.items() if k!=f['path']}
        with patch.object(fonts,'VENDORED',other),patch.object(fonts.urllib.request,'urlopen') as fetch:
            with self.assertRaisesRegex(ValueError,'missing from the offline vendor manifest'):
                fonts.get(f['path'],fonts.verify_glyphs)
            fetch.assert_not_called()

    def test_corrupt_vendor_fails_closed(self):
        import tempfile
        f=next(f for f in fonts.SPEC['fonts'] if f['id']=='oswald')
        with tempfile.TemporaryDirectory() as tmp:
            pathlib.Path(tmp,'oswald.ttf.b64').write_bytes(b'YmFk')
            with patch.object(fonts,'VENDOR',pathlib.Path(tmp)), patch.object(fonts.urllib.request,'urlopen') as fetch:
                with self.assertRaisesRegex(ValueError,'does not match pinned source'):
                    fonts.get(f['path'],fonts.verify_glyphs)
                fetch.assert_not_called()

    def test_rate_limit_uses_retry_after(self):
        data=b'SIL OPEN FONT LICENSE'
        error=HTTPError('https://example.invalid/font',429,'Too Many Requests',{'Retry-After':'45'},None)
        with patch.object(fonts.urllib.request,'urlopen',side_effect=[error,Response(data)]) as fetch, patch.object(fonts.time,'sleep') as sleep:
            self.assertEqual(fonts.get('ofl/test/OFL.txt',fonts.verify_license),data)
            self.assertEqual(fetch.call_count,2)
            sleep.assert_called_once_with(45)

    def test_long_rate_limit_stops_without_early_retry(self):
        error=HTTPError('https://example.invalid/font',429,'Too Many Requests',{'Retry-After':'600'},None)
        with patch.object(fonts.urllib.request,'urlopen',side_effect=error) as fetch, patch.object(fonts.time,'sleep') as sleep:
            with self.assertRaisesRegex(ValueError,'outside the build time budget'):
                fonts.get('ofl/test/OFL.txt',fonts.verify_license)
            fetch.assert_called_once()
            sleep.assert_not_called()

    def test_valid(self):
        data=b'SIL OPEN FONT LICENSE'
        self.assertEqual(self.check([Response(data,len(data))]),(data,1,0))

    def test_partial_then_valid(self):
        data=b'SIL OPEN FONT LICENSE'
        self.assertEqual(self.check([Response(data,len(data)+5),Response(data,len(data))]),(data,2,1))

    def test_incomplete_read_then_valid(self):
        data=b'SIL OPEN FONT LICENSE'
        self.assertEqual(self.check([IncompleteRead(b'abc',20),Response(data)]),(data,2,1))

    def test_bad_license_then_valid(self):
        data=b'SIL OPEN FONT LICENSE'
        self.assertEqual(self.check([Response(b'bad'),Response(data)]),(data,2,1))

    def test_oversize_and_empty_then_valid(self):
        data=b'SIL OPEN FONT LICENSE'
        with patch.object(fonts,'MAX_DOWNLOAD',32):
            self.assertEqual(self.check([Response(b'x'*33),Response(b''),Response(data)]),(data,3,2))

    def test_bad_font_fails_after_three(self):
        with patch.object(fonts.urllib.request,'urlopen',side_effect=[Response(b'bad') for _ in range(3)]) as fetch, patch.object(fonts.time,'sleep'):
            with self.assertRaisesRegex(ValueError,'Could not prepare font resource'):
                fonts.get('test.ttf',fonts.verify_glyphs)
            self.assertEqual(fetch.call_count,3)

    def test_invalid_declared_length(self):
        data=b'SIL OPEN FONT LICENSE'
        self.assertEqual(self.check([Response(data,-1),Response(data,fonts.MAX_DOWNLOAD+1),Response(data)]),(data,3,2))


if __name__=='__main__':
    unittest.main(verbosity=2)
