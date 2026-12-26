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


# A hardware encoder can exit successfully yet write invalid frame timing.
# A validation rejection is eligible for exactly one CPU retry, unlike an
# unrelated destination or I/O failure. The caller cleans up before replying.
with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp)
    part=root/'output.mp4';part.write_bytes(b'fixture')
    job={'tmp':root,'n':12,'width':720,'height':900,'fps':30,'encoder':'h264_mf'}
    with patch.object(server,'verify_encoded_frames') as progress,patch.object(server,'verify_mp4') as mp4:
        server.validate_finished_export(job,part)
        progress.assert_called_once_with(root/'progress.txt',12)
        mp4.assert_called_once_with(part,12,720,900,30)
    for encoder in ('h264_mf','libx264'):
        job['encoder']=encoder
        with patch.object(server,'verify_encoded_frames'),patch.object(server,'verify_mp4',side_effect=ValueError('bad timing')):
            try: server.validate_finished_export(job,part)
            except ValueError as error:
                assert isinstance(error,server.HardwareEncodeFailed)==(encoder!='libx264')
            else: raise AssertionError('Corrupt export accepted')
    job['encoder']='h264_mf'
    with patch.object(server,'verify_encoded_frames',side_effect=OSError('disk failure')):
        try: server.validate_finished_export(job,part)
        except OSError: pass
        else: raise AssertionError('Disk failure must not be classified as a GPU failure')
    part.unlink()
    with patch.object(server,'verify_encoded_frames'):
        try: server.validate_finished_export(job,part)
        except server.HardwareEncodeFailed: pass
        else: raise AssertionError('Missing hardware output accepted')
print('Hardware output integrity: CPU retry classification without filesystem retry PASS')

# Limits apply to the codec/filter pools, never to all processes on the PC.
for count,expected in [(1,(1,1)),(4,(2,1)),(8,(4,2)),(64,(8,4))]:
    with patch.object(server.os,'process_cpu_count',return_value=count,create=True):
        assert (server.cpu_threads(),server.cpu_threads(hardware=True))==expected
        assert server.cpu_threads('quiet')<=server.cpu_threads()<=server.cpu_threads('fast')<=count
        assert server.video_encoder_options('libx264',1280,720,60,'high')[-1]==str(expected[0])
with patch.object(server,'listed_hardware_encoders',return_value=server.HARDWARE_ENCODERS),patch.object(server,'probe_hardware_encoder',return_value=True) as probe:
    for codec in server.HARDWARE_ENCODERS:
        assert server.select_video_encoder(__file__,1280,720,60,'standard',codec)==codec
        assert probe.call_args.args[3]==codec
    probe.return_value=False
    assert server.select_video_encoder(__file__,1280,720,60,'standard','h264_amf')=='libx264'
print('Explicit vendor preference, CPU fallback and worker budgets PASS')
