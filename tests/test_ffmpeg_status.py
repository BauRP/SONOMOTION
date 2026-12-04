import pathlib, sys, subprocess
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import probe_ffmpeg_binary

def result(stdout='',code=0):
    return subprocess.CompletedProcess([],code,stdout,'')
def probe(version,encoders):
    probe_ffmpeg_binary.cache_clear()
    with patch('server.subprocess.run',side_effect=[version,encoders]):
        return probe_ffmpeg_binary('example',1,1)
version=result('ffmpeg version 7.1')
good=result('Encoders:\n V....D libx264 H.264\n A..... aac AAC\n')
assert probe(version,good)==(True,True,'')
assert probe(version,result(' V....D libx264 H.264\n A..... aac AAC\n S..... srt subtitle'))==(True,True,'')
assert probe(version,result(' V..... libx264rgb H.264\n A..... aac AAC\n'))[:2]==(True,False)
assert probe(version,result(' V..... libx264 H.264\n'))[:2]==(True,False)
assert probe(result('other tool'),good)[:2]==(False,False)
probe_ffmpeg_binary.cache_clear()
with patch('server.subprocess.run',side_effect=OSError('not executable')):
    assert probe_ffmpeg_binary('example',1,1)[:2]==(False,False)
probe_ffmpeg_binary.cache_clear()
with patch('server.subprocess.run',side_effect=[version,good]) as run:
    assert probe_ffmpeg_binary('example',1,1)[1]
    assert probe_ffmpeg_binary('example',1,1)[1]
    assert run.call_count==2
print('FFmpeg readiness, required encoders, failure and cache: PASS')

# Frozen package must not fall back to an arbitrary PATH executable.
import hashlib,json,tempfile
import server
with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp)
    binary=root/'ffmpeg.exe';binary.write_bytes(b'qualified fixture')
    manifest=root/'ffmpeg-binary-manifest.json'
    raw=json.dumps({'ffmpeg.exe':{'bytes':binary.stat().st_size,'sha256':hashlib.sha256(binary.read_bytes()).hexdigest()}}).encode()
    manifest.write_bytes(raw)
    with patch.object(server.sys,'frozen',True,create=True),patch.object(server,'ROOT',root),patch.object(server.candidate_bundle,'BINARY_PIN',hashlib.sha256(raw).hexdigest()),patch.object(server.shutil,'which',side_effect=AssertionError('Unexpected PATH fallback')):
        server.verify_bundled_ffmpeg.cache_clear()
        assert server.ffmpeg()==str(binary)
        assert server.ffmpeg()==str(binary)
        assert server.verify_bundled_ffmpeg.cache_info().hits==1
        binary.write_bytes(b'altered')
        assert server.ffmpeg() is None
        binary.write_bytes(b'qualified fixture')
        manifest.unlink()
        assert server.ffmpeg() is None
        assert not server.ffmpeg_status()[0]
print('Frozen executable identity, cache and no PATH fallback: PASS')

# Hardware capability is fail-closed and CPU-only never probes a GPU.
with tempfile.TemporaryDirectory() as tmp:
    exe=pathlib.Path(tmp)/'ffmpeg.exe';exe.write_bytes(b'fixture')
    with patch.object(server,'listed_hardware_encoders',return_value=('h264_qsv','h264_mf')) as listed,patch.object(server,'probe_hardware_encoder',side_effect=[False,True]) as test:
        assert server.select_video_encoder(str(exe),1080,1350,30,'high','cpu')=='libx264'
        listed.assert_not_called()
        assert server.select_video_encoder(str(exe),1080,1350,30,'high','auto')=='h264_mf'
        assert test.call_count==2
    with patch.object(server,'listed_hardware_encoders',return_value=('h264_qsv',)),patch.object(server,'probe_hardware_encoder',return_value=False):
        assert server.select_video_encoder(str(exe),720,900,60,'maximum','auto')=='libx264'
    for enc in server.HARDWARE_ENCODERS:
        for quality in ('standard','high','maximum'):
            opts=server.video_encoder_options(enc,720,900,30,quality)
            assert opts[:2]==['-c:v',enc] and '-crf' not in opts
    assert server.video_encoder_options('h264_mf',1080,1350,60,'high')[2:4]==['-hw_encoding','1']
print('Hardware selection: actual-probe requirement, CPU mode and fallback PASS')
