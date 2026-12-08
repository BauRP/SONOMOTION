"""Actual sockets: verify complete, fragmented, stalled and cancelled uploads."""
import pathlib
import socket
import sys
import threading
import time
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from upload_stream import receive_upload


class UploadTests(unittest.TestCase):
    def setUp(self):
        self.left, self.right = socket.socketpair()
        self.left.settimeout(15)
        self.reader = self.left.makefile('rb')
        self.output = bytearray()
        self.stopped = threading.Event()
        self.threads = []

    def tearDown(self):
        self.right.close()
        for thread in self.threads:
            thread.join(3)
            self.assertFalse(thread.is_alive())
        self.assertEqual(self.left.gettimeout(), 15)
        self.reader.close()
        self.left.close()

    def check_running(self):
        if self.stopped.is_set():
            raise ValueError('Приложение закрывается')

    def receive(self, size, timeout=2, idle=False, consume=None):
        receive_upload(self.left, self.reader, size, timeout, self.check_running,
                       self.output.extend if consume is None else consume, idle=idle)

    def sender(self, target):
        thread = threading.Thread(target=target, daemon=True)
        self.threads.append(thread)
        thread.start()
        return thread

    def test_buffered_exact_and_trailing_bytes(self):
        self.right.sendall(b'musicNEXT')
        self.assertTrue(self.reader.peek(1).startswith(b'music'))
        self.receive(5)
        self.assertEqual(self.output, b'music')
        self.assertEqual(self.reader.read(4), b'NEXT')

    def test_fragmented(self):
        self.right.sendall(b'mu')
        self.sender(lambda: (time.sleep(.05), self.right.sendall(b'sic')))
        self.receive(5)
        self.assertEqual(self.output, b'music')

    def test_early_eof(self):
        self.right.sendall(b'mu')
        self.right.shutdown(socket.SHUT_WR)
        with self.assertRaisesRegex(ValueError, 'Неполные данные'):
            self.receive(5)
        self.assertEqual(self.output, b'mu')

    def test_idle_timeout(self):
        with self.assertRaises(TimeoutError):
            self.receive(5, .15, idle=True)
        self.assertEqual(self.output, b'')

    def test_absolute_timeout_after_partial(self):
        self.right.sendall(b'mu')
        with self.assertRaises(TimeoutError):
            self.receive(5, .15)
        self.assertEqual(self.output, b'mu')

    def test_shutdown_during_stall(self):
        for idle in (False, True):
            with self.subTest(idle=idle):
                self.stopped.clear()
                self.sender(lambda: (time.sleep(.05), self.stopped.set()))
                started = time.monotonic()
                with self.assertRaisesRegex(ValueError, 'Приложение закрывается'):
                    self.receive(5, 180, idle=idle)
                self.assertLess(time.monotonic() - started, 2)

    def test_consumer_error_restores_timeout(self):
        self.right.sendall(b'music')
        def failed(_):
            raise OSError('disk failure')
        with self.assertRaisesRegex(OSError, 'disk failure'):
            self.receive(5, consume=failed)

    def test_zero_size(self):
        self.receive(0)
        self.assertEqual(self.output, b'')
        self.stopped.set()
        with self.assertRaisesRegex(ValueError, 'Приложение закрывается'):
            self.receive(0)

    def test_idle_deadline_renews_after_progress(self):
        # Send each next byte less than one idle budget apart, but exceed
        # the total budget; a file must still complete without truncation.
        self.right.sendall(b'a')
        def send():
            for byte in (b'b', b'c', b'd'):
                time.sleep(.12)
                self.right.sendall(byte)
        self.sender(send)
        self.receive(4, .3, idle=True)
        self.assertEqual(self.output, b'abcd')


if __name__ == '__main__':
    unittest.main(verbosity=2)
