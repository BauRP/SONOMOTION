"""Exercise cancellation lock ordering and no-clobber publication."""
import pathlib, sys, tempfile, threading
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import AUDIO, JOBS, LOCK, cancel_export, publish_no_replace, copy_export_audio, copy_prepared_audio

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
