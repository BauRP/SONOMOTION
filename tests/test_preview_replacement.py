"""Regression: switching songs while the old HTTP audio reader is closing."""
import math
import pathlib
import shutil
import struct
import sys
import tempfile
import unittest
import wave
from unittest.mock import Mock, patch

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from audio_preview import PreviewCache


class PreviewReplacementTests(unittest.TestCase):
    def setUp(self):
        self.root = tempfile.TemporaryDirectory()
        self.addCleanup(self.root.cleanup)
        self.cache = PreviewCache()
        self.addCleanup(self.cache.close)
        self.sources = []
        for frequency in (220, 440, 880):
            path = pathlib.Path(self.root.name) / f'{frequency}.wav'
            with wave.open(str(path), 'wb') as out:
                out.setparams((1, 2, 24000, 0, 'NONE', 'not compressed'))
                out.writeframes(b''.join(struct.pack('<h', int(8000 * math.sin(i * math.tau * frequency / 24000))) for i in range(12000)))
            self.sources.append(path)
        self.originals = [p.read_bytes() for p in self.sources]

    def prepare(self, index=0):
        return self.cache.prepare(shutil.which('ffmpeg'), lambda dest: shutil.copyfile(self.sources[index], dest), 7200)

    def test_replace_retired_reader_and_bound_overlap(self):
        first = self.prepare()
        with self.cache.open(first) as (old, _):
            old_path = pathlib.Path(old.name)
            old_bytes = old.read()
            self.cache.release(first)
            self.assertFalse(self.cache.touch(first))
            with self.assertRaises(FileNotFoundError):
                with self.cache.open(first): pass
            second = self.prepare(1)
            with self.cache.open(second) as (new, _):
                new_path = pathlib.Path(new.name)
                self.assertNotEqual(new.read(), old_bytes)
                self.assertTrue(self.cache.touch(second))
                old.seek(0)
                self.assertEqual(old.read(), old_bytes)
                with self.assertRaises(ValueError): self.prepare(2)
                self.cache.release(second)
                # Two still-open retired files must not permit unlimited growth.
                with self.assertRaises(ValueError): self.prepare(2)
                self.assertEqual(len(self.cache.items), 2)
            self.assertFalse(new_path.exists())
            third = self.prepare(2)
            self.assertTrue(self.cache.touch(third))
            self.cache.release(third)
            self.assertTrue(old_path.exists())
        self.assertFalse(old_path.exists())
        self.assertFalse(self.cache.items)
        self.assertEqual([p.read_bytes() for p in self.sources], self.originals)

    def test_close_failure_still_retires_existing_files(self):
        key = self.prepare()
        with self.cache.open(key) as (stream, _):
            path = pathlib.Path(stream.name)
            proc = Mock()
            proc.poll.return_value = None
            proc.kill.side_effect = PermissionError('kill refused')
            self.cache.process = proc
            try:
                with self.assertRaisesRegex(PermissionError, 'kill refused'):
                    self.cache.close()
                self.assertFalse(self.cache.touch(key))
                self.assertTrue(path.exists())
                with self.assertRaises(FileNotFoundError):
                    with self.cache.open(key): pass
            finally:
                self.cache.process = None
        self.assertFalse(path.exists())
        self.assertFalse(self.cache.items)

    def test_stat_failure_closes_stream_without_reader_leak(self):
        key = self.prepare()
        path = self.cache.items[key]['path']
        stream = path.open('rb')
        with patch('audio_preview.Path.open', return_value=stream), patch('audio_preview.os.fstat', side_effect=OSError('stat failed')):
            with self.assertRaisesRegex(OSError, 'stat failed'):
                with self.cache.open(key): pass
        self.assertTrue(stream.closed)
        self.assertEqual(self.cache.items[key]['readers'], 0)
        self.cache.release(key)
        self.assertFalse(path.exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
