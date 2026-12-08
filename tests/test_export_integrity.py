import pathlib, sys, tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from export_frames import verify_encoded_frames, ffmpeg_error_tail
import unittest
from unittest.mock import patch

class DiagnosticTailTests(unittest.TestCase):
    def test_text_and_unicode(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = pathlib.Path(tmp) / 'ошибка.log'
            for raw in (b'', b'error\r\nnext\rline', ('Жаңалық 🎵' * 2000).encode('utf-8'), b'\xffbad\n'):
                with self.subTest(length=len(raw)):
                    log.write_bytes(raw)
                    expected = raw.decode('utf-8', errors='replace').replace('\r\n', '\n').replace('\r', '\n')[-1200:]
                    self.assertEqual(ffmpeg_error_tail(log), expected)

    def test_large_sparse_log(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = pathlib.Path(tmp) / 'huge.log'
            tail = 'ошибка 🎵' * 200
            with log.open('wb') as stream:
                stream.seek(256 * 1024 * 1024)
                stream.write(tail.encode('utf-8'))
            self.assertEqual(ffmpeg_error_tail(log), tail[-1200:])
            self.assertGreater(log.stat().st_size, 256 * 1024 * 1024)

    def test_missing_or_unreadable(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(ffmpeg_error_tail(pathlib.Path(tmp) / 'missing.log'), '')
            with patch.object(pathlib.Path, 'open', side_effect=PermissionError('denied')):
                self.assertEqual(ffmpeg_error_tail(pathlib.Path(tmp) / 'error.log'), '')

assert unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(DiagnosticTailTests)).wasSuccessful()

with tempfile.TemporaryDirectory() as temp:
    path=pathlib.Path(temp)/'progress.txt'
    good=b'frame=12\nprogress=continue\nframe=24\nprogress=end\n'
    path.write_bytes(good)
    verify_encoded_frames(path,24)
    path.write_bytes(b'frame=1\nprogress=continue\n'*4000+good)
    verify_encoded_frames(path,24)
    for data in [b'',b'frame=24\nprogress=continue\n',b'frame=24\nprogress=end\nframe=25\nprogress=continue\n',b'frame=23\nprogress=end\n',b'frame=24\nprogress=end\nframe=25\n',b'frame=bad\nprogress=end\n']:
        path.write_bytes(data)
        try: verify_encoded_frames(path,24)
        except ValueError: pass
        else: raise AssertionError('Invalid encoder record accepted')
    for data in [
        b'frame=24\nprogress=end', b'frame=24\nprogress=end\ntruncated',
        b'frame=24\nprogress=end\ncorrupt\n', b'frame=23\nframe=24\nprogress=end\n',
        b'frame=24\nbroken\nprogress=end\n', b'frame=24\nfoo=\xff\nprogress=end\n',
        b'frame=+24\nprogress=end\n', b'frame=24\nprogress=end\nframe=24\nprogress=end\n',
    ]:
        path.write_bytes(data)
        try: verify_encoded_frames(path,24)
        except ValueError: pass
        else: raise AssertionError('Corrupted final encoder record accepted')
    for data in (good.replace(b'\n',b'\r\n'), b'frame=  24\nprogress=end\n'):
        path.write_bytes(data)
        verify_encoded_frames(path,24)
    path.unlink()
    try: verify_encoded_frames(path,24)
    except ValueError: pass
    else: raise AssertionError('Missing encoder record accepted')
print('Final encoder frame integrity: PASS')

# The real encoder fixture complements the structural progress-record tests.
import subprocess, shutil
from export_frames import verify_mp4
exe=shutil.which('ffmpeg')
assert exe, 'FFmpeg required by CI'
with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp); valid=root/'valid.mp4'; silent=root/'noaudio.mp4'
    subprocess.run([exe,'-v','error','-f','lavfi','-i','color=c=black:s=64x64:r=60:d=0.4','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-t','0.4','-movflags','+faststart','-progress',str(root/'real-progress.txt'),str(valid)],check=True,timeout=30)
    verify_mp4(valid,24,64,64)
    verify_encoded_frames(root/'real-progress.txt',24)
    def reject(path,frames=24,w=64,h=64):
        try: verify_mp4(path,frames,w,h)
        except ValueError: pass
        else: raise AssertionError('Invalid MP4 accepted')
    reject(valid,23); reject(valid,w=32); reject(valid,h=32)
    # Keep all box sizes, codecs and durations valid while corrupting only
    # the real sample storage. Metadata-only validation must not accept it.
    from export_frames import boxes, one, read, number
    import struct
    original=valid.read_bytes()
    track_offsets=[]
    with valid.open('rb') as stream:
        root_area=(0,len(original)); moov=one(stream,root_area,b'moov'); mdat=one(stream,root_area,b'mdat')
        for kind,track in boxes(stream,*moov):
            if kind!=b'trak': continue
            table=one(stream,one(stream,one(stream,track,b'mdia'),b'minf'),b'stbl')
            offset=one(stream,table,b'stco')[0]+8
            track_offsets.append((number(original,offset),offset))
            sizes=one(stream,table,b'stsz'); fixed=number(read(stream,sizes,12),4)
            size_pos=sizes[0]+(4 if fixed else 12)
            mapping=one(stream,table,b'stsc')[0]+8
            for pos,value in [(offset,mdat[1]),(size_pos,0xffffffff if fixed else 0),(mapping,2)]:
                data=bytearray(original); struct.pack_into('>I',data,pos,value)
                corrupt=root/'corrupt-sample-table.mp4'; corrupt.write_bytes(data); reject(corrupt)
    # The later track can point into the earlier track and still be
    # monotonic and inside mdat when inspected by itself.
    (earlier,_),(later,later_pos)=sorted(track_offsets)
    assert earlier<later
    data=bytearray(original);struct.pack_into('>I',data,later_pos,earlier)
    overlap=root/'overlapping-tracks.mp4';overlap.write_bytes(data);reject(overlap)
    # Corrupt only the AAC decode-time table, keeping all track metadata
    # and storage extents intact. Previously these mutations passed.
    with valid.open('rb') as stream:
        for kind,track in boxes(stream,*moov):
            if kind!=b'trak': continue
            media=one(stream,track,b'mdia')
            if read(stream,one(stream,media,b'hdlr'),12)[8:12]!=b'soun': continue
            table=one(stream,one(stream,media,b'minf'),b'stbl')
            timing_area=one(stream,table,b'stts')
            position=timing_area[0]+8
            count,delta=struct.unpack_from('>II',original,position)
            for pos,value in [(position,0),(position,count+1),(position+4,0),(position+4,delta+1)]:
                data=bytearray(original);struct.pack_into('>I',data,pos,value)
                corrupt=root/'corrupt-audio-timing.mp4';corrupt.write_bytes(data);reject(corrupt)
            # Keep AAC storage and timing intact while moving or shortening
            # what the player is instructed to present.
            edits=one(stream,one(stream,track,b'edts'),b'elst')
            edit_header=read(stream,edits,20)
            assert edit_header[:8]==b'\x00\x00\x00\x00\x00\x00\x00\x01'
            start=edits[0]+8
            for pos,value in [(start,1),(start+4,0x7fffffff),(start+4,0xffffffff),(start+8,0)]:
                data=bytearray(original);struct.pack_into('>I',data,pos,value)
                corrupt=root/'corrupt-audio-edit.mp4';corrupt.write_bytes(data);reject(corrupt)
    damaged=root/'truncated.mp4'; damaged.write_bytes(valid.read_bytes()[:-1]); reject(damaged)
    subprocess.run([exe,'-v','error','-f','lavfi','-i','color=c=black:s=64x64:r=60:d=0.4','-c:v','libx264',str(silent)],check=True,timeout=30)
    reject(silent)
print('Real MP4 track metadata, dimensions, frame count, truncation and missing audio: PASS')

import io, struct
from export_frames import verify_video_timing
def timing(entries):
    b=struct.pack('>II',0,len(entries))+b''.join(struct.pack('>II',*x) for x in entries)
    return io.BytesIO(b),(0,len(b))
stream,area=timing([(12,256)])
verify_video_timing(stream,area,12,15360)
for entries in [[(6,255),(6,257)],[(11,256)],[(0,256),(12,256)],[(13,256)]]:
    stream,area=timing(entries)
    try: verify_video_timing(stream,area,12,15360)
    except ValueError: pass
    else: raise AssertionError('Invalid frame timing accepted')
print('Exact constant 60 FPS sample timing: PASS')


from export_frames import verify_audio_timing
stream,area=timing([(18,1024),(1,232)])
verify_audio_timing(stream,area,19,18664)
for entries in [[(18,1024),(1,231)],[(17,1024),(1,1256)],[(19,0)],[(0,1024),(19,1024)],[(20,1024)]]:
    stream,area=timing(entries)
    try: verify_audio_timing(stream,area,19,18664)
    except ValueError: pass
    else: raise AssertionError('Invalid AAC timing accepted')
print('AAC media timing, priming and partial final packet: PASS')

from export_frames import sample_extents

def box(kind,payload):
    return struct.pack('>I4s',len(payload)+8,kind)+payload

large_offset=1<<32
storage=b''.join((
    box(b'stsz',struct.pack('>III',0,4,2)),
    box(b'stsc',struct.pack('>IIIII',0,1,1,1,1)),
    box(b'co64',struct.pack('>IIQQ',0,2,large_offset+9,large_offset+20)),
))
assert list(sample_extents(io.BytesIO(storage),(0,len(storage)),(large_offset,large_offset+100),2))==[
    (large_offset+9,large_offset+13),(large_offset+20,large_offset+24),
]
print('MP4 cross-track storage and offsets beyond 4 GiB: PASS')

from export_frames import verify_audio_edits
edits=struct.pack('>II',0x01000000,2)+struct.pack('>QqI',10,-1,65536)+struct.pack('>QqI',400,1024,65536)
verify_audio_edits(io.BytesIO(edits),(0,len(edits)),1000,410,24000,10624)
print('AAC presentation edit with leading silence and encoder priming: PASS')

# Reproduce real FFmpeg AAC edit rounding at non-integral millisecond frame
# lengths; decode both streams and confirm non-silent audio is retained.
with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp)
    for rate,frames in [(24000,23),(44100,61),(48000,121),(44100,3491)]:
        p=root/f'rounding-{rate}-{frames}.mp4'
        source=root/'source.mp3'
        duration=f'{frames/60:.9f}'
        subprocess.run([exe,'-v','error','-y','-f','lavfi','-i',f'sine=frequency=440:sample_rate={rate}:duration={duration}','-c:a','libmp3lame',str(source)],check=True,timeout=60)
        subprocess.run([exe,'-v','error','-y','-f','lavfi','-i','color=c=black:s=64x64:r=60','-i',str(source),'-map','0:v:0','-map','1:a:0','-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-t',duration,'-movflags','+faststart',str(p)],check=True,timeout=90)
        verify_mp4(p,frames,64,64)
        pcm=subprocess.run([exe,'-v','error','-i',str(p),'-map','0:a:0','-f','s16le','-ac','1','-ar','24000','pipe:1'],check=True,capture_output=True,timeout=60).stdout
        assert abs(len(pcm)/48000-frames/60)<.05 and any(pcm)
    # Synthetic exact boundary: one millisecond allowed, two rejected.
    e=struct.pack('>II',0,1)+struct.pack('>IiI',383,1024,65536)
    verify_audio_edits(io.BytesIO(e),(0,len(e)),1000,384,24000,10224)
    for ticks in [385,386]:
        try: verify_audio_edits(io.BytesIO(e),(0,len(e)),1000,ticks,24000,10224)
        except ValueError: pass
        else: raise AssertionError('Excessive audio presentation gap accepted')
print('AAC edit rounding: four real MP3-to-MP4 exports, decoded audio and strict one-tick limit PASS')

