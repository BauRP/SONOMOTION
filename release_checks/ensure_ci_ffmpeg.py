"""Prepare Linux CI tools without unbounded package mirror waits."""
import pathlib
import subprocess
import tempfile


APT_OPTIONS = ['-o', 'Acquire::Retries=1', '-o', 'Acquire::http::Timeout=15',
               '-o', 'Acquire::https::Timeout=15']
OFFICIAL_SOURCES = '''deb [signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg] https://archive.ubuntu.com/ubuntu noble main restricted universe multiverse
deb [signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg] https://archive.ubuntu.com/ubuntu noble-updates main restricted universe multiverse
deb [signed-by=/usr/share/keyrings/ubuntu-archive-keyring.gpg] https://security.ubuntu.com/ubuntu noble-security main restricted universe multiverse
'''


def tools_ready():
    for tool in ('ffmpeg', 'ffprobe'):
        try:
            subprocess.run([tool, '-version'], check=True, timeout=15,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except (OSError, subprocess.SubprocessError):
            return False
    return True


def install(options):
    apt = ['sudo', 'apt-get', *APT_OPTIONS, *options]
    def bounded(seconds, command):
        subprocess.run(['timeout', '--kill-after=10s', f'{seconds}s', *command], check=True)
    try:
        bounded(180, [*apt, '-o', 'APT::Update::Error-Mode=any', 'update'])
        # Download before modifying dpkg; skip optional driver packages.
        bounded(300, [*apt, 'install', '-y', '--no-install-recommends', '--download-only', 'ffmpeg'])
    except (OSError, subprocess.SubprocessError) as exc:
        print(f'CI package download failed: {exc}', flush=True)
        return False
    try:
        bounded(300, [*apt, 'install', '-y', '--no-install-recommends', '--no-download', 'ffmpeg'])
    except (OSError, subprocess.SubprocessError) as exc:
        print(f'CI package installation failed: {exc}', flush=True)
        try:
            bounded(120, ['sudo', 'dpkg', '--configure', '-a'])
        except (OSError, subprocess.SubprocessError) as repair:
            print(f'CI dpkg recovery failed: {repair}', flush=True)
        return tools_ready()
    return tools_ready()


def main():
    if tools_ready() or install([]):
        print('FFmpeg and ffprobe ready', flush=True)
        return
    # Only the Ubuntu 24.04 CI runner uses this fallback. Retain normal APT
    # signature verification and leave its configured source files untouched.
    release = pathlib.Path('/etc/os-release').read_text(encoding='utf-8')
    if 'VERSION_CODENAME=noble' not in release.splitlines():
        raise RuntimeError('FFmpeg unavailable; official fallback requires Ubuntu noble')
    with tempfile.TemporaryDirectory(prefix='sono-ci-apt-') as directory:
        root = pathlib.Path(directory)
        root.chmod(0o755)
        source = root/'ubuntu.list'
        source.write_text(OFFICIAL_SOURCES, encoding='ascii')
        options = ['-o', f'Dir::Etc::sourcelist={source}', '-o', 'Dir::Etc::sourceparts=-']
        if not install(options):
            raise RuntimeError('FFmpeg or ffprobe unavailable after both package sources')
    print('FFmpeg and ffprobe ready via official Ubuntu sources', flush=True)


if __name__ == '__main__':
    main()
