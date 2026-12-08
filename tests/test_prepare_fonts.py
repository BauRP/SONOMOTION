"""Exercise bounded and validated downloads without an external network."""
import io
import pathlib
import sys
import unittest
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
