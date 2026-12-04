"""Qualify the exact candidate on the available Windows host; no GPU claims by name."""
import json
import pathlib
import sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
import server
from verify_ffmpeg_candidate import verify

candidate=pathlib.Path(sys.argv[1]).resolve()
verify(candidate)
exe=candidate/'ffmpeg.exe'
stat=exe.stat()
encoders=server.listed_hardware_encoders(str(exe),stat.st_mtime_ns,stat.st_size)
assert 'h264_mf' in encoders, 'Media Foundation encoder missing'
results=[]
for w,h in [(1280,720),(1920,1080),(720,1280),(1080,1920),(720,720),(1080,1080),(720,900),(1080,1350)]:
    for fps in (30,60):
        for quality in ('standard','high','maximum'):
            selected=server.select_video_encoder(str(exe),w,h,fps,quality,'auto')
            assert selected in (*encoders,'libx264')
            assert server.select_video_encoder(str(exe),w,h,fps,quality,'cpu')=='libx264'
            results.append({'width':w,'height':h,'fps':fps,'quality':quality,'selected':selected,'hardware_pass':selected!='libx264'})
            print(json.dumps(results[-1]),flush=True)
report={'listed':encoders,'results':results,'hardware_passes':sum(x['hardware_pass'] for x in results),
        'public_release_cleared':False,'target_pc_performance_confirmed':False}
pathlib.Path('hardware-candidate-probes.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print('Actual hardware probe passes:',report['hardware_passes'],'of',len(results))
if not report['hardware_passes']:
    print('No hardware path qualified on this host; CPU fallback only. Not proof of failure or success on Intel UHD 630.')
