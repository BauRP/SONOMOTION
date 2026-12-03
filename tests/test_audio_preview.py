import pathlib
import shutil
import subprocess
import sys
import tempfile
import wave
import struct
import math
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from audio_preview import PreviewCache, byte_range

assert byte_range(None, 100) == (0, 99)
assert byte_range('bytes=5-15', 100) == (5, 15)
assert byte_range('bytes=95-', 100) == (95, 99)
assert byte_range('bytes=-7', 100) == (93, 99)
assert byte_range('bytes=-0', 100) is None
assert byte_range('bytes=100-', 100) is None
assert byte_range('bytes=3-2', 100) is None
assert byte_range('bytes=0-1,2-3', 100) is None
cache = PreviewCache()
with tempfile.TemporaryDirectory() as tmp:
    source = pathlib.Path(tmp) / 'source.wav'
    with wave.open(str(source), 'wb') as out:
        out.setnchannels(1); out.setsampwidth(2); out.setframerate(24000)
        out.writeframes(b''.join(struct.pack('<h', int(8000*math.sin(i*math.tau*440/24000))) for i in range(24000)))
    original = source.read_bytes()
    key = cache.prepare(shutil.which('ffmpeg'), lambda dest: shutil.copyfile(source, dest), 7200)
    assert cache.touch(key)
    with cache.open(key) as (stream, size):
        assert size > 1000
        path = pathlib.Path(stream.name)
        subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'null', '-'], check=True)
        cache.release(key)
        assert path.exists() and stream.read(16)
        assert not cache.touch(key)
    assert not path.exists() and not cache.items
    assert source.read_bytes() == original
    key = cache.prepare(shutil.which('ffmpeg'), lambda dest: shutil.copyfile(source, dest), 7200)
    cache.prune(ttl=-1)
    assert not cache.touch(key) and not cache.items
    try:
        cache.prepare(shutil.which('ffmpeg'), lambda dest: dest.write_bytes(b'invalid'), 7200)
    except subprocess.CalledProcessError:
        pass
    else:
        raise AssertionError('Invalid audio accepted')
    assert not cache.items
print('Preview transcoding, original integrity, byte ranges, active-reader cleanup, TTL and invalid input: PASS')

# Deterministic shutdown during an encoder wait, without a real long encode.
import threading
from unittest.mock import patch
with tempfile.TemporaryDirectory() as tmp:
    cache=PreviewCache()
    started=threading.Event();killed=threading.Event();errors=[];dirs=[]
    class FakeProcess:
        def __init__(self,command,**kwargs):
            dirs.append(pathlib.Path(command[-1]).parent)
            started.set()
        def wait(self,timeout=None):
            if not killed.wait(5): raise AssertionError('shutdown did not stop encoder')
            return -9
        def poll(self): return -9 if killed.is_set() else None
        def kill(self): killed.set()
    def prepare():
        try: cache.prepare('fake',lambda dest: dest.write_bytes(b'input'),7200)
        except Exception as exc: errors.append(exc)
    with patch('audio_preview.subprocess.Popen',FakeProcess):
        thread=threading.Thread(target=prepare)
        thread.start()
        assert started.wait(5)
        cache.close()
        thread.join(5)
        assert not thread.is_alive() and killed.is_set()
    assert len(errors)==1 and isinstance(errors[0],subprocess.CalledProcessError)
    assert not cache.items and cache.process is None and all(not d.exists() for d in dirs)
    try: cache.prepare('fake',lambda dest: dest.write_bytes(b'input'),7200)
    except ValueError: pass
    else: raise AssertionError('Closed cache accepted new preparation')
print('Playback shutdown stops active encoder and retires temporary files: PASS')
