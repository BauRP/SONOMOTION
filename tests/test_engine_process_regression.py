"""Real subprocess regressions for the Python engine test harness."""
import os
import pathlib
import sys
import tempfile
import unittest
from test_engine_process import engine_process


class EngineTests(unittest.TestCase):
    def run_engine(self, script, **options):
        return engine_process([sys.executable, '-u', '-c', script],
                              **{'startup_timeout': 2, 'stop_timeout': 1, **options})

    def test_fragmented(self):
        with self.run_engine("import sys,time;print('http://127.0.',end='',flush=True);time.sleep(.03);print('0.1:12345/');sys.stdin.read()") as base:
            self.assertEqual(base, 'http://127.0.0.1:12345')

    def test_diagnostics_drained(self):
        with self.run_engine("import sys;print('http://127.0.0.1:12345/');print('x'*262144);sys.stdin.read()") as base:
            self.assertEqual(base, 'http://127.0.0.1:12345')

    def test_relocated_working_directory_and_environment(self):
        with tempfile.TemporaryDirectory(prefix='sono-engine-') as directory:
            cwd = pathlib.Path(directory) / 'Рабочая папка'
            cwd.mkdir()
            env = {**os.environ, 'SONO_TEST_PROFILE': 'profile-fixture'}
            script = ("import os,sys;from pathlib import Path;"
                      "assert Path.cwd().name == 'Рабочая папка';"
                      "assert os.environ['SONO_TEST_PROFILE'] == 'profile-fixture';"
                      "print('http://127.0.0.1:12345/');sys.stdin.read()")
            with self.run_engine(script, cwd=cwd, env=env) as base:
                self.assertEqual(base, 'http://127.0.0.1:12345')

    def test_invalid_addresses(self):
        for line in ('http://example.com:123/', 'http://127.0.0.1:0/', 'http://127.0.0.1:65536/', 'http://127.0.0.1:123/a'):
            with self.subTest(line=line), self.assertRaisesRegex(RuntimeError, 'Invalid engine startup address'):
                with self.run_engine('import sys;print('+repr(line)+');sys.stdin.read()'):
                    self.fail('accepted invalid address')

    def test_overlong(self):
        with self.assertRaisesRegex(RuntimeError, 'startup line too long'):
            with self.run_engine("import sys;print(' '*4097+'http://127.0.0.1:123/');sys.stdin.read()"):
                self.fail('accepted overlong address')

    def test_no_output(self):
        with self.assertRaisesRegex(RuntimeError, 'startup timed out'):
            with self.run_engine('import sys;sys.stdin.read()', startup_timeout=.2):
                self.fail('accepted missing address')

    def test_early_exit(self):
        with self.assertRaisesRegex(RuntimeError, 'Invalid engine startup address'):
            with self.run_engine('raise SystemExit(7)'):
                self.fail('accepted exited engine')

    def test_hung_shutdown(self):
        with self.assertRaisesRegex(RuntimeError, 'ignored closed launcher pipe'):
            with self.run_engine("import time;print('http://127.0.0.1:123/');time.sleep(60)", stop_timeout=.2):
                pass

    def test_nonzero_shutdown(self):
        with self.assertRaisesRegex(RuntimeError, 'shutdown failed: 7'):
            with self.run_engine("import sys;print('http://127.0.0.1:123/');sys.stdin.read();raise SystemExit(7)"):
                pass

    def test_body_error_preserved(self):
        with self.assertRaisesRegex(ValueError, 'fixture failure'):
            with self.run_engine("import sys;print('http://127.0.0.1:123/');sys.stdin.read()"):
                raise ValueError('fixture failure')


if __name__ == '__main__':
    unittest.main(verbosity=2)
