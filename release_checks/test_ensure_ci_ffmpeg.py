"""Test Linux CI preparation without touching host package configuration."""
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch
import ensure_ci_ffmpeg as ci


class PreparationTests(unittest.TestCase):
    def test_existing_tools_skip_install(self):
        with patch.object(ci, 'tools_ready', return_value=True), patch.object(ci, 'install') as install:
            ci.main()
            install.assert_not_called()

    def test_missing_probe_is_not_ready(self):
        with patch.object(ci.subprocess, 'run', side_effect=[None, FileNotFoundError]) as run:
            self.assertFalse(ci.tools_ready())
            self.assertEqual(run.call_args.args[0], ['ffprobe', '-version'])

    def test_default_install(self):
        with patch.object(ci, 'tools_ready', return_value=False), patch.object(ci, 'install', return_value=True) as install:
            ci.main()
            install.assert_called_once_with([])

    def test_failed_update_never_installs(self):
        with patch.object(ci.subprocess, 'run', side_effect=subprocess.CalledProcessError(100, 'apt-get')) as run:
            self.assertFalse(ci.install([]))
            self.assertEqual(run.call_count, 1)
            self.assertIn('APT::Update::Error-Mode=any', run.call_args.args[0])

    def test_install_is_bounded_and_checks_tools(self):
        with patch.object(ci.subprocess, 'run') as run, patch.object(ci, 'tools_ready', return_value=False):
            self.assertFalse(ci.install([]))
            self.assertEqual(run.call_count, 3)
            for call, seconds in zip(run.call_args_list, (180, 300, 300)):
                self.assertEqual(call.args[0][:4], ['timeout', '--kill-after=10s', f'{seconds}s', 'sudo'])
                self.assertTrue(call.kwargs['check'])
            update, download, install = [call.args[0] for call in run.call_args_list]
            self.assertIn('update', update)
            self.assertIn('--download-only', download)
            self.assertNotIn('--no-download', download)
            self.assertIn('--no-download', install)
            self.assertNotIn('--download-only', install)
            for command in (download, install):
                self.assertIn('--no-install-recommends', command)
                self.assertEqual(command[-1], 'ffmpeg')

    def test_failed_download_never_mutates_dpkg(self):
        with patch.object(ci.subprocess, 'run', side_effect=[None, subprocess.CalledProcessError(100, 'apt-get')]) as run:
            self.assertFalse(ci.install([]))
            self.assertEqual(run.call_count, 2)
            self.assertIn('--download-only', run.call_args.args[0])

    def test_failed_local_install_recovers_dpkg(self):
        with patch.object(ci.subprocess, 'run', side_effect=[None, None, subprocess.CalledProcessError(100, 'apt-get'), None]) as run, patch.object(ci, 'tools_ready', return_value=True):
            self.assertTrue(ci.install([]))
            self.assertEqual(run.call_count, 4)
            self.assertEqual(run.call_args.args[0], ['timeout', '--kill-after=10s', '120s', 'sudo', 'dpkg', '--configure', '-a'])

    def test_signed_official_fallback(self):
        calls = []
        def install(options):
            calls.append(options)
            if not options:
                return False
            path = Path(options[1].split('=', 1)[1])
            data = path.read_text()
            self.assertIn('https://archive.ubuntu.com/ubuntu noble', data)
            self.assertIn('https://security.ubuntu.com/ubuntu noble-security', data)
            self.assertEqual(data.count('signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg'), 3)
            self.assertIn('Dir::Etc::sourceparts=-', options)
            return True
        original = Path.read_text
        def read(path, *args, **kwargs):
            return 'VERSION_CODENAME=noble\n' if path == Path('/etc/os-release') else original(path, *args, **kwargs)
        with patch.object(ci, 'tools_ready', return_value=False), patch.object(ci, 'install', side_effect=install), patch.object(Path, 'read_text', read):
            ci.main()
        self.assertEqual(len(calls), 2)
        self.assertFalse(Path(calls[1][1].split('=', 1)[1]).exists())

    def test_both_fail(self):
        with patch.object(ci, 'tools_ready', return_value=False), patch.object(ci, 'install', return_value=False) as install, patch.object(Path, 'read_text', return_value='VERSION_CODENAME=noble\n'):
            with self.assertRaisesRegex(RuntimeError, 'after both package sources'):
                ci.main()
            self.assertEqual(install.call_count, 2)

    def test_other_os_no_fallback(self):
        with patch.object(ci, 'tools_ready', return_value=False), patch.object(ci, 'install', return_value=False) as install, patch.object(Path, 'read_text', return_value='VERSION_CODENAME=jammy\n'):
            with self.assertRaisesRegex(RuntimeError, 'requires Ubuntu noble'):
                ci.main()
            install.assert_called_once_with([])


if __name__ == '__main__':
    unittest.main(verbosity=2)
