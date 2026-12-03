"""Cross-process profile locking, including forced termination and retry."""
import pathlib
import subprocess
import sys
import tempfile

sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from profile_lock import profile_lock

ROOT=pathlib.Path(__file__).resolve().parents[1]
CODE="""import sys
from profile_lock import profile_lock,ProfileBusy
try:
    with profile_lock(sys.argv[1]):
        print('LOCKED',flush=True)
        if len(sys.argv)>2: sys.stdin.readline()
except ProfileBusy:
    print('BUSY',flush=True)
    raise SystemExit(2)
"""

def attempt(home):
    return subprocess.run([sys.executable,'-c',CODE,str(home)],cwd=ROOT,
                          capture_output=True,text=True,timeout=10)

with tempfile.TemporaryDirectory() as tmp:
    home=pathlib.Path(tmp)/'Данные'
    other=pathlib.Path(tmp)/'Другие данные'
    with profile_lock(home):
        denied=attempt(home)
        assert denied.returncode==2 and denied.stdout.strip()=='BUSY',denied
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
print('Profile lock: concurrent writer refused, independent profile allowed, normal and forced release PASS')
