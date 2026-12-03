"""Prevent concurrent writers to the same local SONOMOTION data directory."""
from contextlib import contextmanager
import errno
import os
from pathlib import Path


class ProfileBusy(RuntimeError):
    pass


def report_profile_busy(exc, stream):
    # Redirected Windows stderr may default to an ANSI code page and escape
    # Cyrillic. Use UTF-8 for pipes/files; retain the native console encoding.
    if not stream.isatty() and hasattr(stream, 'reconfigure'):
        stream.reconfigure(encoding='utf-8', errors='backslashreplace')
    print(str(exc), file=stream, flush=True)


@contextmanager
def profile_lock(home):
    home=Path(home)
    home.mkdir(parents=True,exist_ok=True)
    # Keep the lock file in place: unlinking it after release can let a
    # second process lock a different inode while a third owns the old one.
    # The OS releases the actual lock even after a process is killed.
    with (home/'.sonomotion.lock').open('a+b') as stream:
        stream.seek(0)
        try:
            if os.name=='nt':
                import msvcrt
                # Locking a byte beyond EOF is supported by Windows.
                msvcrt.locking(stream.fileno(),msvcrt.LK_NBLCK,1)
            else:
                import fcntl
                fcntl.flock(stream.fileno(),fcntl.LOCK_EX|fcntl.LOCK_NB)
        except OSError as exc:
            if exc.errno in (errno.EACCES,errno.EAGAIN,errno.EDEADLK) or getattr(exc,'winerror',None) in (32,33):
                raise ProfileBusy('SONOMOTION уже запущен с этой папкой данных. Закройте предыдущий экземпляр.') from exc
            raise
        try:
            yield
        finally:
            if os.name=='nt':
                stream.seek(0)
                msvcrt.locking(stream.fileno(),msvcrt.LK_UNLCK,1)
            else:
                fcntl.flock(stream.fileno(),fcntl.LOCK_UN)
