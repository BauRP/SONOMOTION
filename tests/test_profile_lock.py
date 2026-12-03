"""Cross-process profile locking, including forced termination and retry."""
import io
import os
import pathlib
import subprocess
import sys
import tempfile

sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from profile_lock import profile_lock, ProfileBusy, report_profile_busy

ROOT=pathlib.Path(__file__).resolve().parents[1]
CODE="""import sys
from profile_lock import profile_lock,ProfileBusy,report_profile_busy
try:
    with profile_lock(sys.argv[1]):
        print('LOCKED',flush=True)
        if len(sys.argv)>2: sys.stdin.readline()
except ProfileBusy as exc:
    report_profile_busy(exc,sys.stderr)
    print('BUSY',flush=True)
    raise SystemExit(2)
"""

PIPE_ENV=dict(os.environ,PYTHONIOENCODING='ascii:backslashreplace')

def attempt(home):
    return subprocess.run([sys.executable,'-c',CODE,str(home)],cwd=ROOT,
                          capture_output=True,text=True,encoding='utf-8',env=PIPE_ENV,timeout=10)

with tempfile.TemporaryDirectory() as tmp:
    home=pathlib.Path(tmp)/'Данные'
    other=pathlib.Path(tmp)/'Другие данные'
    with profile_lock(home):
        denied=attempt(home)
        assert denied.returncode==2 and denied.stdout.strip()=='BUSY',denied
        assert 'SONOMOTION уже запущен' in denied.stderr and '\\u0443' not in denied.stderr,denied
        allowed=attempt(other)
        assert allowed.returncode==0 and allowed.stdout.strip()=='LOCKED',allowed
    assert attempt(home).returncode==0
    holder=subprocess.Popen([sys.executable,'-c',CODE,str(home),'hold'],cwd=ROOT,
                            stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
    try:
        # The pipe acknowledgement comes from inside the acquired lock.
        import queue, threading
        messages=queue.Queue()
        threading.Thread(target=lambda:messages.put(holder.stdout.readline()),daemon=True).start()
        assert messages.get(timeout=10).strip()=='LOCKED'
        assert attempt(home).returncode==2
        holder.kill()
        holder.wait(timeout=10)
        assert attempt(home).returncode==0
        assert (home/'.sonomotion.lock').is_file()
    finally:
        if holder.poll() is None:
            holder.kill();holder.wait(timeout=10)
        holder.stdin.close();holder.stdout.close();holder.stderr.close()
class Console(io.StringIO):
    def isatty(self): return True
    def reconfigure(self, **kwargs): raise AssertionError('Native console must not be reconfigured')

console=Console()
report_profile_busy(ProfileBusy('SONOMOTION уже запущен'),console)
assert console.getvalue()=='SONOMOTION уже запущен\n'
print('Profile lock: concurrent writer refused, UTF-8 redirected diagnostic, native console, independent profile, normal and forced release PASS')
