"""Read bounded HTTP uploads without trapping shutdown in a socket receive."""
import select
import socket
import time


def receive_upload(connection, reader, size, timeout, check_running, consume, *, idle=False):
    """Consume exactly size bytes, polling shutdown even when no bytes arrive.

    JSON/analysis uses an absolute deadline; files retain their existing idle
    timeout. Always consume the BufferedReader before polling the raw socket.
    The owner must not use this connection concurrently for another read.
    """
    if size < 0 or timeout <= 0:
        raise ValueError('Неверный размер или время передачи')
    previous = connection.gettimeout()
    deadline = time.monotonic() + timeout
    remaining = size
    try:
        connection.setblocking(False)
        while remaining:
            check_running()
            wait = deadline - time.monotonic()
            if wait <= 0:
                raise TimeoutError('Истекло время передачи данных')
            try:
                chunk = reader.read1(min(remaining, 1024 * 1024))
            except BlockingIOError:
                chunk = b''
            if chunk:
                consume(chunk)
                remaining -= len(chunk)
                if idle:
                    deadline = time.monotonic() + timeout
                continue
            # read1 returns an empty value for both EOF and would-block.
            try:
                if not connection.recv(1, socket.MSG_PEEK):
                    raise ValueError('Неполные данные')
            except BlockingIOError:
                pass
            select.select([connection], [], [], min(.2, wait))
        check_running()
    finally:
        connection.settimeout(previous)


def discard_upload(connection, reader, size, check_running, *, idle_timeout=2, total_timeout=10):
    """Best-effort drain of a rejected request, bounded by idle and total time."""
    deadline = time.monotonic() + total_timeout

    def check():
        check_running()
        if time.monotonic() >= deadline:
            raise TimeoutError('Истекло время передачи данных')

    try:
        receive_upload(connection, reader, size, idle_timeout, check,
                       lambda _: None, idle=True)
        return True
    except (OSError, ValueError):
        return False
