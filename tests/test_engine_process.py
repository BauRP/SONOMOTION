"""Bound the Python integration tests to the desktop engine lifecycle."""
import contextlib
import os
import queue
import re
import subprocess
import sys
import threading


@contextlib.contextmanager
def engine_process(command, *, env=None, cwd=None, creationflags=0, startup_timeout=45, stop_timeout=15):
    child = subprocess.Popen(command, env=env, cwd=cwd, creationflags=creationflags,
                             stdin=subprocess.PIPE,
                             stdout=subprocess.PIPE)
    messages = queue.Queue(maxsize=1)
    def read_output():
        try:
            line = child.stdout.readline(4098)
            messages.put(line)
            # Keep draining diagnostics so the child cannot block on stdout.
            while child.stdout.read(8192):
                pass
        except OSError:
            pass
    reader = threading.Thread(target=read_output, daemon=True)
    reader.start()
    started = False
    try:
        try:
            line = messages.get(timeout=startup_timeout)
        except queue.Empty as exc:
            raise RuntimeError('Engine startup timed out') from exc
        if len(line.rstrip(b'\r\n')) > 4096:
            raise RuntimeError('Engine startup line too long')
        match = re.fullmatch(rb'http://127\.0\.0\.1:(\d{1,5})/?\r?\n', line)
        if not match or not 1 <= int(match[1]) <= 65535:
            raise RuntimeError('Invalid engine startup address: '+repr(line[:200]))
        started = True
        yield line.decode('ascii').strip().rstrip('/')
    finally:
        try:
            try:
                child.stdin.close()
            except OSError:
                pass
            try:
                child.wait(timeout=stop_timeout)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
                if started:
                    raise RuntimeError('Engine ignored closed launcher pipe')
            if started and child.returncode != 0:
                raise RuntimeError(f'Engine shutdown failed: {child.returncode}')
        finally:
            reader.join(timeout=5)
            if reader.is_alive():
                raise RuntimeError('Engine stdout did not close')
            child.stdout.close()


def running_test_engine(root, home):
    return engine_process([sys.executable, str(root/'server.py'), '--desktop-child'],
                          env={**os.environ, 'SONOMOTION_HOME': str(home),
                               'PYTHONIOENCODING': 'utf-8'})
