"""Exercise cancellation lock ordering and no-clobber publication."""
import pathlib, sys, tempfile, threading
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import AUDIO, JOBS, LOCK, cancel_export, publish_no_replace, copy_export_audio, copy_prepared_audio, copy_audio_fallback, release_audio, write_export_batch, stop_stalled_writers, close_export_input

class Process:
    def __init__(self): self.stopped=threading.Event(); self.stdin=None
    def poll(self): return -9 if self.stopped.is_set() else None
    def kill(self): self.stopped.set()
    def wait(self,timeout): assert self.stopped.wait(timeout); return -9

with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp)
    source=root/'source.pending'; target=root/'target.mvpreset'
    source.write_bytes(b'new'); target.write_bytes(b'original')
    try: publish_no_replace(source,target)
    except FileExistsError: pass
    else: raise AssertionError('Existing destination overwritten')
    assert target.read_bytes()==b'original' and source.read_bytes()==b'new'
    target.unlink()
    publish_no_replace(source,target)
    assert target.read_bytes()==b'new'
    session=root/'audio'; session.mkdir()
    (session/'input').write_bytes(b'original audio bytes')
    AUDIO['audio-test']={'tmp':session,'samples':800,'last':0,'normalized_written':2}
    destination=root/'cached-audio'
    try:
        copy_export_audio('audio-test',destination,1)
    except ValueError: pass
    else: raise AssertionError('Mismatched export length accepted')
    assert not destination.exists()
    copy_export_audio('audio-test',destination,2)
    assert destination.read_bytes()==(session/'input').read_bytes()
    destination.unlink()
    assert copy_prepared_audio('audio-test',destination)==800/24000
    assert destination.read_bytes()==b'original audio bytes'
    destination.unlink()
    AUDIO['audio-test']['normalized_written']=1
    try: copy_prepared_audio('audio-test',destination)
    except ValueError: pass
    else: raise AssertionError('Incomplete prepared audio accepted')
    AUDIO['audio-test']['normalized_written']=2
    copy_export_audio('audio-test',destination,2)
    AUDIO.pop('audio-test')
    (session/'input').unlink()
    assert destination.read_bytes()==b'original audio bytes'
    tmp=root/'job'; tmp.mkdir()
    proc=Process(); lock=threading.Lock()
    j={'proc':proc,'tmp':tmp,'log':(tmp/'ffmpeg.log').open('wb'),'lock':lock}
    with LOCK: JOBS['test']=j
    errors=[]
    def cancel():
        try: cancel_export('test',j)
        except Exception as e: errors.append(e)
    lock.acquire()
    thread=threading.Thread(target=cancel,daemon=True); thread.start()
    try:
        assert proc.stopped.wait(3),'Cancel waited for blocked writer before killing FFmpeg'
        assert j['cancelled']
        assert tmp.exists()
    finally: lock.release()
    thread.join(5)
    assert not thread.is_alive() and not errors
    assert 'test' not in JOBS and not tmp.exists()
print('Export cancellation unlocks blocked writer; publication preserves existing files: PASS')

# A write watchdog must ignore healthy writes and stop a blocked encoder
# even while the client heartbeat is fresh and the per-job lock is held.
import time
class StalledPipe:
    def __init__(self,proc): self.proc=proc; self.entered=threading.Event()
    def write(self,data):
        self.entered.set()
        assert self.proc.stopped.wait(5),'watchdog did not stop the encoder'
        raise BrokenPipeError('encoder stopped')
    def flush(self): raise AssertionError('unreachable')
proc=Process();proc.stdin=StalledPipe(proc)
j={'proc':proc,'lock':threading.Lock(),'last':time.monotonic()}
errors=[]
def writer():
    with j['lock']:
        try: write_export_batch(j,b'frames')
        except Exception as e: errors.append(e)
with LOCK: JOBS['stalled']=j
thread=threading.Thread(target=writer,daemon=True);thread.start()
try:
    assert proc.stdin.entered.wait(2)
    start=j['write_started']
    stop_stalled_writers(start+179)
    assert not proc.stopped.is_set()
    # A rounded absolute deadline must expire at equality even when
    # floating-point subtraction would yield 179.99999999999997.
    j['write_started']=start=1024.0000000000002
    assert (start+180)-start<=180
    stop_stalled_writers(start+179.999)
    assert not proc.stopped.is_set()
    j['last']=start+180
    stop_stalled_writers(start+180)
    thread.join(5)
    assert not thread.is_alive() and len(errors)==1 and isinstance(errors[0],TimeoutError)
    assert j['stalled'] and 'write_started' not in j
finally:
    proc.kill();thread.join(5)
    with LOCK: JOBS.pop('stalled',None)
class NormalPipe:
    def write(self,data): return len(data)
    def flush(self): pass
proc=Process();proc.stdin=NormalPipe();j={'proc':proc}
with LOCK: JOBS['healthy']=j
try:
    write_export_batch(j,b'frames')
    stop_stalled_writers(time.monotonic()+1000)
    assert not proc.stopped.is_set() and 'write_started' not in j
finally:
    with LOCK: JOBS.pop('healthy',None)
print('Encoder write timeout is independent of heartbeat and preserves healthy jobs: PASS')

class StalledClose:
    def __init__(self,proc): self.proc=proc; self.entered=threading.Event()
    def close(self):
        self.entered.set()
        assert self.proc.stopped.wait(5)
        raise BrokenPipeError('encoder stopped')
proc=Process();proc.stdin=StalledClose(proc);j={'proc':proc};errors=[]
def closer():
    try: close_export_input(j)
    except Exception as e: errors.append(e)
with LOCK: JOBS['closing']=j
thread=threading.Thread(target=closer,daemon=True);thread.start()
try:
    assert proc.stdin.entered.wait(2)
    stop_stalled_writers(j['write_started']+180)
    thread.join(5)
    assert not thread.is_alive() and len(errors)==1 and isinstance(errors[0],TimeoutError)
    assert 'write_started' not in j
finally:
    proc.kill();thread.join(5)
    with LOCK: JOBS.pop('closing',None)
print('Encoder close watchdog: PASS')


# Cross-volume copying can be slow on a real Windows HDD. The source
# remains pinned without blocking all unrelated requests on LOCK.
from unittest.mock import patch
import shutil
with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp)
    for fail in (False,True):
        folder=root/('session-fail' if fail else 'session-ok')
        folder.mkdir(); (folder/'input').write_bytes(b'music')
        AUDIO['copy-test']={'tmp':folder,'samples':800,'normalized_written':2,'last':0}
        entered=threading.Event(); proceed=threading.Event(); errors=[]; results=[]
        original=copy_audio_fallback
        def slow(src,dst):
            entered.set(); assert proceed.wait(5)
            if fail: raise OSError('simulated copy failure')
            return original(src,dst)
        def work():
            try: results.append(copy_prepared_audio('copy-test',root/('fail' if fail else 'ok'),2))
            except Exception as exc: errors.append(exc)
        with patch('server.os.link',side_effect=OSError('different volume')),patch('server.copy_audio_fallback',side_effect=slow):
            thread=threading.Thread(target=work,daemon=True);thread.start()
            try:
                assert entered.wait(2)
                assert LOCK.acquire(timeout=1); LOCK.release()
                release_audio('copy-test'); assert 'copy-test' not in AUDIO and folder.exists()
                try: copy_prepared_audio('copy-test',root/'rejected',2)
                except ValueError: pass
                else: raise AssertionError('Retired session accepted')
            finally: proceed.set();thread.join(5)
        assert not thread.is_alive() and not folder.exists()
        if fail: assert len(errors)==1 and not results
        else: assert not errors and results==[800/24000] and (root/'ok').read_bytes()==b'music'
print('Cross-volume source copying: nonblocking lock, deferred cleanup, failed copy PASS')

# A failed or interrupted cross-volume copy must leave no partial input
# and must never erase a pre-existing destination.
with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp)
    src=root/'музыка'; dst=root/'copy'
    data=bytes(range(256))*10000
    src.write_bytes(data)
    copy_audio_fallback(src,dst)
    assert dst.read_bytes()==data
    try: copy_audio_fallback(src,dst)
    except FileExistsError: pass
    else: raise AssertionError('Existing audio destination overwritten')
    assert dst.read_bytes()==data
    dst.unlink()
    with patch('server.require_running',side_effect=[None,None,ValueError('shutdown')]):
        try: copy_audio_fallback(src,dst)
        except ValueError: pass
        else: raise AssertionError('Interrupted copy completed')
    assert not dst.exists() and src.read_bytes()==data
    copy_audio_fallback(src,dst)
    assert dst.read_bytes()==data
    dst.unlink()
    def changed_size(parent,size):
        src.write_bytes(b'changed size')
    with patch('server.require_space',side_effect=changed_size):
        try: copy_audio_fallback(src,dst)
        except ValueError: pass
        else: raise AssertionError('Changed source size accepted')
    assert not dst.exists() and src.read_bytes()==b'changed size'
print('Bounded cross-volume copy: exact bytes, no overwrite, interruption, retry and size change PASS')

from server import Handler, EXPORT_WRITE_TIMEOUT

# Use the production HTTP reader with an actual socket and buffered stream.
# On Windows, SHUT_RD does not reliably wake a pending timed receive. No
# socket shutdown by the cancellation thread is needed for this regression.
import socket
import server
def upload_handler(connection,length):
    upload=object.__new__(Handler)
    upload.connection=connection
    upload.rfile=connection.makefile('rb')
    upload.headers={'Content-Length':str(length)}
    upload._body_received=0
    upload._body_read_failed=False
    return upload

# The actual file and JSON readers must restore timeout, count exact bytes
# and stop promptly when the application closes, not only the frame reader.
with tempfile.TemporaryDirectory() as temp:
    dest=pathlib.Path(temp)/'upload'
    for kind in ('file','body'):
        for mode in ('complete','eof','deadline','shutdown'):
            left,right=socket.socketpair()
            closing=None
            try:
                left.settimeout(.25 if mode=='deadline' else 15)
                initial=left.gettimeout()
                upload=upload_handler(left,5)
                if mode=='complete': right.sendall(b'music')
                elif mode=='eof':
                    right.sendall(b'mu');right.shutdown(socket.SHUT_WR)
                elif mode=='shutdown':
                    right.sendall(b'mu')
                    closing=threading.Timer(.05,server.SHUTTING_DOWN.set)
                    closing.start()
                started=time.monotonic()
                with patch.object(server,'EXPORT_WRITE_TIMEOUT',.25 if mode=='deadline' else 180):
                    try:
                        if kind=='file': upload.save_body(dest,1024); result=dest.read_bytes()
                        else: result=upload.get_body(1024)
                    except ValueError as exc:
                        assert mode!='complete',exc
                        expected={'eof':'Неполные данные','deadline':'Передача','shutdown':'Приложение закрывается'}[mode]
                        assert expected in str(exc),exc
                        assert upload._body_read_failed
                    else:
                        assert mode=='complete' and result==b'music'
                        assert not upload._body_read_failed
                assert upload._body_received=={'complete':5,'eof':2,'deadline':0,'shutdown':2}[mode]
                assert left.gettimeout()==initial
                if mode=='shutdown': assert time.monotonic()-started<2
            finally:
                if closing: closing.cancel();closing.join()
                server.SHUTTING_DOWN.clear()
                upload.rfile.close()
                left.close();right.close()
print('Actual file and JSON uploads: exact bytes, EOF, deadline, shutdown and timeout restoration PASS')

with tempfile.TemporaryDirectory() as temp:
    tmp=pathlib.Path(temp)/'stalled-receiver'; tmp.mkdir()
    proc=Process(); entered=threading.Event(); errors=[]
    left,right=socket.socketpair()
    upload=None
    try:
        left.settimeout(15)
        job={'proc':proc,'tmp':tmp,'log':(tmp/'ffmpeg.log').open('wb'),'lock':threading.Lock()}
        with LOCK: JOBS['stalled-receiver']=job
        upload=upload_handler(left,8)
        right.sendall(b'abc')
        assert upload.rfile.peek(1).startswith(b'abc')
        original=upload.rfile
        class ObservedReader:
            def read1(self,n):
                data=original.read1(n)
                if data: entered.set()
                return data
        upload.rfile=ObservedReader()
        def receive():
            with job['lock']:
                try: upload.read_export_upload(job)
                except (OSError,ValueError) as exc: errors.append(exc)
        reader=threading.Thread(target=receive,daemon=True); reader.start()
        try:
            assert entered.wait(3)
            canceller=threading.Thread(target=cancel_export,args=('stalled-receiver',job),daemon=True)
            canceller.start(); canceller.join(5); reader.join(5)
            assert not canceller.is_alive() and not reader.is_alive()
            assert errors and job['cancelled'] and proc.stopped.is_set()
            assert upload._body_received==3 and upload._body_read_failed
            assert 'upload_socket' not in job and 'stalled-receiver' not in JOBS
            assert left.gettimeout()==15 and not tmp.exists()
        finally:
            right.close(); reader.join(5); original.close()
    finally:
        left.close(); right.close()
print('Cancel interrupts a stalled real buffered frame upload before waiting for cleanup: PASS')

for mode in ('complete','eof','deadline'):
    left,right=socket.socketpair()
    try:
        left.settimeout(15)
        upload=upload_handler(left,5)
        job={}
        try:
            if mode=='complete':
                right.sendall(b'music')
                assert upload.rfile.peek(1).startswith(b'music')
                assert upload.read_export_upload(job)==b'music'
                assert upload._body_received==5 and not upload._body_read_failed
            else:
                if mode=='eof':
                    right.sendall(b'mu'); right.shutdown(socket.SHUT_WR)
                with patch.object(server,'EXPORT_WRITE_TIMEOUT',.2):
                    try: upload.read_export_upload(job)
                    except (ValueError,TimeoutError) as exc:
                        assert isinstance(exc,ValueError if mode=='eof' else TimeoutError)
                    else: raise AssertionError('Incomplete frame upload accepted: '+mode)
                assert upload._body_read_failed
                assert upload._body_received==(2 if mode=='eof' else 0)
            assert left.gettimeout()==15 and 'upload_socket' not in job
        finally: upload.rfile.close()
    finally: left.close(); right.close()
print('Buffered complete upload, early EOF, bounded deadline and timeout restoration: PASS')

# Shutdown cannot miss an encoder registered before closure, publish after
# the stop boundary or remove a directory still held by a request.
import server
with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp)
    tmp=root/'shutdown-job';tmp.mkdir()
    proc=Process();decoder=Process()
    job={'proc':proc,'tmp':tmp,'log':(tmp/'ffmpeg.log').open('wb'),'lock':threading.Lock()}
    job['lock'].acquire()
    with LOCK:
        JOBS['shutdown']=job
        server.DECODERS.add(decoder)
    errors=[]
    def closing():
        try: server.shutdown_runtime(timeout=3)
        except Exception as e: errors.append(e)
    with patch.object(server,'PLAYBACK',server.PreviewCache()):
        thread=threading.Thread(target=closing);thread.start()
        try:
            assert proc.stopped.wait(2) and decoder.stopped.wait(2)
            assert job['cancelled'] and server.SHUTTING_DOWN.is_set() and tmp.exists()
            with patch('server.subprocess.Popen',side_effect=AssertionError('Spawn after shutdown')):
                try: server.run_audio_decoder(['fake'],1)
                except ValueError: pass
                else: raise AssertionError('Decoder accepted after shutdown')
        finally:
            job['lock'].release()
            thread.join(5)
            with LOCK: server.DECODERS.discard(decoder)
            server.SHUTTING_DOWN.clear()
        assert not thread.is_alive() and not errors
        assert 'shutdown' not in JOBS and not tmp.exists()
    # Real registration path: cancellation kills a registered decoder and
    # its wait completes before its identity is removed.
    decoder=Process();entered=threading.Event();errors=[]
    def decode():
        try: server.run_audio_decoder(['fake'],5)
        except Exception as e: errors.append(e)
    def spawn(*args,**kwargs):
        entered.set();return decoder
    with patch('server.subprocess.Popen',side_effect=spawn),patch.object(server,'PLAYBACK',server.PreviewCache()):
        thread=threading.Thread(target=decode);thread.start()
        try:
            assert entered.wait(2)
            server.shutdown_runtime(timeout=3)
            thread.join(5)
            assert decoder.stopped.is_set() and not thread.is_alive()
            assert len(errors)==1 and isinstance(errors[0],ValueError)
            assert decoder not in server.DECODERS
        finally:
            decoder.kill();thread.join(5)
            server.SHUTTING_DOWN.clear()
print('Shutdown registration, decoder cancellation and export lock ordering: PASS')

# An OS error stopping playback must not leak unrelated export and audio files.
with tempfile.TemporaryDirectory() as temp:
    root = pathlib.Path(temp)
    export_dir = root / 'export'
    audio_dir = root / 'audio'
    export_dir.mkdir()
    audio_dir.mkdir()
    export = Process()
    playback = server.PreviewCache()
    playback.process = Process()
    with (export_dir / 'ffmpeg.log').open('wb') as log:
        JOBS['shutdown-export'] = {
            'proc': export, 'tmp': export_dir, 'log': log, 'lock': threading.Lock()
        }
        AUDIO['shutdown-audio'] = {'tmp': audio_dir}
        try:
            with patch.object(server, 'PLAYBACK', playback), patch.object(
                    playback.process, 'kill', side_effect=PermissionError('playback termination refused')):
                try:
                    server.shutdown_runtime(timeout=3)
                except PermissionError as exc:
                    assert str(exc) == 'playback termination refused'
                else:
                    raise AssertionError('Playback shutdown error was lost')
            assert export.stopped.is_set() and playback.closed
            assert 'shutdown-export' not in JOBS and not export_dir.exists()
            assert 'shutdown-audio' not in AUDIO and not audio_dir.exists()
        finally:
            JOBS.pop('shutdown-export', None)
            AUDIO.pop('shutdown-audio', None)
            server.SHUTTING_DOWN.clear()
print('Playback termination error preserves export and audio cleanup: PASS')

# Private work, persistent destination and cross-volume publication.
with tempfile.TemporaryDirectory() as temp:
    root=pathlib.Path(temp).resolve(); home=root/'profile'; home.mkdir()
    out=home/'Готовые видео'; out.mkdir(); work=home/'.export-work'; work.mkdir()
    chosen=root/'Рабочий стол'; chosen.mkdir()
    old=out/'.sonomotion-export-abcd1234'; old.mkdir()
    (old/'output.mp4').write_bytes(b'recoverable')
    (old/'audio').write_bytes(b'audio')
    unrelated=out/'.sonomotion-export-12345678'; unrelated.mkdir()
    (unrelated/'personal.txt').write_bytes(b'keep')
    original=out/'existing.mp4'; original.write_bytes(b'keep')
    with patch.multiple(server,HOME=home,OUT=out,EXPORT_WORK=work,LIB=home/'Визуализации'):
        assert server.load_output_folder()==out
        assert server.save_output_folder(str(chosen))==chosen
        assert server.load_output_folder()==chosen
        server.migrate_legacy_exports()
        recovered=list(work.glob('legacy-*'))
        assert len(recovered)==1 and (recovered[0]/'output.mp4').read_bytes()==b'recoverable'
        assert not old.exists() and original.read_bytes()==b'keep' and unrelated.exists()
        source=work/'movie.mp4'; source.write_bytes(b'video and audio'*1000)
        target=chosen/'movie.mp4'
        with patch('server.same_volume',return_value=False):
            pending=server.prepare_export_publication(source,target,{})
            assert pending.parent==chosen and pending.read_bytes()==source.read_bytes() and not target.exists()
            server.publish_no_replace(pending,target)
            pending.unlink(missing_ok=True)
            assert target.read_bytes()==source.read_bytes() and list(chosen.iterdir())==[target]
            try: server.prepare_export_publication(source,chosen/'cancel.mp4',{'cancelled':True})
            except ValueError: pass
            else: raise AssertionError('Cancelled cross-drive copy succeeded')
            assert list(chosen.iterdir())==[target]
print('Persistent folder, safe legacy recovery, cross-volume publication and cancellation PASS')
