import pathlib, sys, tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from export_frames import verify_encoded_frames

with tempfile.TemporaryDirectory() as temp:
    path=pathlib.Path(temp)/'progress.txt'
    good=b'frame=12\nprogress=continue\nframe=24\nprogress=end\n'
    path.write_bytes(good)
    verify_encoded_frames(path,24)
    path.write_bytes(b'frame=1\nprogress=continue\n'*4000+good)
    verify_encoded_frames(path,24)
    for data in [b'',b'frame=24\nprogress=continue\n',b'frame=24\nprogress=end\nframe=25\nprogress=continue\n',b'frame=23\nprogress=end\n',b'frame=24\nprogress=end\nframe=25\n',b'frame=bad\nprogress=end\n']:
        path.write_bytes(data)
        try: verify_encoded_frames(path,24)
        except ValueError: pass
        else: raise AssertionError('Invalid encoder record accepted')
    path.unlink()
    try: verify_encoded_frames(path,24)
    except ValueError: pass
    else: raise AssertionError('Missing encoder record accepted')
print('Final encoder frame integrity: PASS')
