"""Local compatible playback cache; original music remains unchanged."""
import contextlib
import os
from pathlib import Path
import re
import secrets
import shutil
import subprocess
import tempfile
import threading
import time
from disk_budget import require_space

AUDIO_FORMATS = 'mp3,wav,flac,mov,ogg,aac,matroska,webm'

class PreviewCache:
    def __init__(self):
        self.lock = threading.RLock()
        self.preparing = threading.Lock()
        self.items = {}
        self.closed = False
        self.process = None

    def prepare(self, exe, save_input, duration_limit, *, prepared=False):
        if not self.preparing.acquire(blocking=False):
            raise ValueError('Подготовка воспроизведения уже выполняется')
        tmp = None
        try:
            with self.lock:
                if self.closed:
                    raise ValueError('Приложение закрывается')
                if any(not item['retired'] for item in self.items.values()):
                    raise ValueError('Предыдущая копия воспроизведения ещё используется')
                # A released HTTP reader may still own its old file. Allow
                # one replacement without deleting data under that reader.
                # Bound overlap to two copies, even with slow clients.
                if len(self.items) >= 2:
                    raise ValueError('Предыдущая копия воспроизведения ещё используется')
            tmp = Path(tempfile.mkdtemp(prefix='sonomotion-preview-'))
            source = tmp / 'input'
            output = tmp / 'preview.mp3'
            saved=save_input(source)
            duration=saved if prepared else None
            # Prepared audio has a known duration; reserve space for the complete
            # 192 kbps MP3 plus headers before starting the encoder.
            if duration is not None:
                if not 0<duration<=duration_limit: raise ValueError('Неверная длительность музыки')
                require_space(tmp,int(duration*24000)+1024*1024)
            else: require_space(tmp,0)
            command=[exe, '-hide_banner', '-loglevel', 'error', '-nostdin',
                '-protocol_whitelist', 'file,pipe', '-format_whitelist', AUDIO_FORMATS,
                '-i', str(source), '-map', '0:a:0', '-vn', '-ac', '2', '-ar', '48000',
                '-t', str(duration_limit), '-c:a', 'libmp3lame', '-b:a', '192k',
                '-y', str(output)]
            with self.lock:
                if self.closed: raise ValueError('Приложение закрывается')
                proc=subprocess.Popen(command,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
                self.process=proc
            try:
                try:
                    code=proc.wait(timeout=max(300,min(1800,duration_limit//12)))
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()
                    raise
                if code: raise subprocess.CalledProcessError(code,command)
            finally:
                with self.lock:
                    if self.process is proc: self.process=None
            if not output.is_file() or output.stat().st_size == 0:
                raise ValueError('Не удалось подготовить звук')
            source.unlink()
            require_space(tmp,0)
            key = secrets.token_urlsafe(24)
            with self.lock:
                if self.closed: raise ValueError('Приложение закрывается')
                self.items[key] = {'tmp': tmp, 'path': output, 'last': time.monotonic(), 'readers': 0, 'retired': False}
            tmp = None
            return key
        finally:
            if tmp is not None:
                shutil.rmtree(tmp, ignore_errors=True)
            self.preparing.release()

    def _retire(self, key, item):
        item['retired'] = True
        if not item['readers']:
            self.items.pop(key, None)
            shutil.rmtree(item['tmp'], ignore_errors=True)

    def release(self, key):
        with self.lock:
            item = self.items.get(key)
            if item:
                self._retire(key, item)

    def touch(self, key):
        with self.lock:
            item = self.items.get(key)
            if not item or item['retired']:
                return False
            item['last'] = time.monotonic()
            return True

    def prune(self, ttl=1800):
        with self.lock:
            for key, item in list(self.items.items()):
                if not item['readers'] and time.monotonic() - item['last'] > ttl:
                    self._retire(key, item)

    def close(self,wait=0):
        with self.lock:
            self.closed=True
            proc=self.process
            try:
                if proc is not None and proc.poll() is None:
                    try: proc.kill()
                    except OSError:
                        if proc.poll() is None: raise
            finally:
                # A termination error must not leave unrelated cached audio
                # accessible or skip retirement of its existing readers.
                for key, item in list(self.items.items()):
                    self._retire(key, item)
        # Never wait while holding the lock needed by prepare's finally.
        if wait>0 and self.preparing.acquire(timeout=wait):
            self.preparing.release()

    @contextlib.contextmanager
    def open(self, key):
        with self.lock:
            item = self.items.get(key)
            if not item or item['retired']:
                raise FileNotFoundError('Копия воспроизведения недоступна')
            stream = item['path'].open('rb')
            try:
                size = os.fstat(stream.fileno()).st_size
            except BaseException:
                stream.close()
                raise
            item['readers'] += 1
            item['last'] = time.monotonic()
        try:
            yield stream, size
        finally:
            try:
                stream.close()
            finally:
                with self.lock:
                    item['readers'] -= 1
                    item['last'] = time.monotonic()
                    if item['retired']:
                        self._retire(key, item)


def byte_range(value, size):
    """Return inclusive byte range or None for an unsatisfiable request."""
    if not value:
        return 0, size - 1
    match = re.fullmatch(r'bytes=(\d{0,20})-(\d{0,20})', value)
    if not match or not size or not any(match.groups()):
        return None
    first, last = match.groups()
    if first:
        start = int(first)
        end = min(size - 1, int(last)) if last else size - 1
    else:
        start, end = max(0, size - int(last)), size - 1
    return (start, end) if 0 <= start <= end < size else None
