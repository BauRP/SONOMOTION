"""Prepare a clean customer copy. Never rewrite source files or ship compiler inputs."""
import ast
import hashlib
import importlib.machinery
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT/'build'/'protected'
RUNTIME = BUILD/'runtime'
PRIVATE = BUILD/'private'
NATIVE = {'server': 'sono_engine', 'store_packs': 'store_packs', 'export_frames': 'export_frames'}


NATIVE.update({name:name for name in ('protected_content','disk_budget','profile_lock',
                                      'audio_preview','upload_stream','candidate_bundle')})


def stage():
    from Cython.Build import cythonize
    from Cython.Compiler import Options
    from setuptools import Extension, setup

    if BUILD.exists():
        raise FileExistsError('Use a fresh build/protected directory')
    PRIVATE.mkdir(parents=True)
    RUNTIME.mkdir()
    shutil.copytree(ROOT/'web', RUNTIME/'web', ignore=shutil.ignore_patterns('*.js'))
    for source in ROOT.glob('*.py'):
        if source.stem not in NATIVE:
            shutil.copyfile(source, RUNTIME/source.name)
    from stock_art import seal_stock
    art_key = os.urandom(32)
    seal_stock(ROOT/'Визуализации', PRIVATE/'stock', art_key)
    subprocess.run(['node', str(ROOT/'release_checks'/'stage_web.mjs')], cwd=ROOT, check=True)
    # Pin the final optimized files, never the readable development copy.
    web_digests = {p.name:hashlib.sha256(p.read_bytes()).digest()
                   for p in (RUNTIME/'web').iterdir()
                   if p.suffix.lower() in {'.js','.css','.html','.json'} or p.name=='sonomotion.png'}
    extensions = []
    deps = set()
    for name, module in NATIVE.items():
        path = ROOT/(name+'.py')
        for node in ast.walk(ast.parse(path.read_bytes())):
            if isinstance(node, ast.Import):
                deps.update(alias.name for alias in node.names)
            elif isinstance(node, ast.ImportFrom) and node.module:
                deps.add(node.module)
        shutil.copyfile(path, PRIVATE/(module+'.py'))
        if name == 'protected_content':
            with (PRIVATE/(module+'.py')).open('a', encoding='utf-8') as f:
                f.write('\n_ART_KEY = '+repr(art_key)+'\n')
                f.write('_WEB_DIGESTS = '+repr(web_digests)+'\n')
        extensions.append(Extension(module, [module+'.py']))
    # Cython extension imports are opaque to PyInstaller. Keep static import
    # hints in the launcher without running build-only imports at startup.
    hints = sorted(deps - {'__future__', 'make_presets', 'imageio_ffmpeg'})
    launcher = ('import sys\nimport sono_engine\n'
                'def _packaging_imports():\n    import ' + ', '.join(hints) + '\n'
                'if __name__ == "__main__":\n    sono_engine.main()\n'
                'else:\n    sys.modules[__name__] = sono_engine\n')
    (RUNTIME/'server.py').write_text(launcher, encoding='utf-8')
    os.chdir(PRIVATE)
    Options.docstrings = False
    setup(name='sono-native', version='1.0', packages=[],
          ext_modules=cythonize(extensions, compiler_directives={
              'language_level': 3, 'annotation_typing': False, 'infer_types': False,
              'embedsignature': False, 'emit_code_comments': False}),
          script_args=['build_ext','--build-lib',str(RUNTIME),'--build-temp','obj'])
    for module in NATIVE.values():
        if not any((RUNTIME/(module+s)).is_file() for s in importlib.machinery.EXTENSION_SUFFIXES):
            raise RuntimeError('Missing native module ' + module)
    subprocess.run([sys.executable, '-c',
        'import server,store_packs,export_frames; assert server.__name__=="sono_engine"'],
        cwd=RUNTIME,check=True)


if __name__ == '__main__':
    stage()
