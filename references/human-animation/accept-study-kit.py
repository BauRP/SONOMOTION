"""D05 offline reference acceptance. No runtime or installer changes."""
import hashlib
import json
import subprocess
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))

def require(condition, message):
    if not condition:
        raise ValueError(message)

def git_blob(path):
    data = path.read_bytes()
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()

def decode(path, expected):
    probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_streams', '-of', 'json', str(path)], text=True, timeout=60))
    streams = probe['streams']
    if len(streams) != 1 or streams[0]['codec_type'] != 'video':
        raise ValueError(f'{path}: expected exactly one video stream, no audio')
    stream = streams[0]
    if Fraction(stream['avg_frame_rate']) != expected['fps'] or min(stream['width'], stream['height']) <= 0:
        raise ValueError(f'{path}: unexpected frame rate or dimensions')
    output = subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-err_detect', 'explode', '-i', str(path), '-map', '0:v:0', '-an', '-fps_mode', 'passthrough', '-f', 'framemd5', '-'], text=True, timeout=120)
    rows = [line.split(',') for line in output.splitlines() if line.strip() and not line.startswith('#')]
    if len(rows) != expected['frames'] or any(len(row) != 6 for row in rows):
        raise ValueError(f'{path}: wrong decoded frame count {len(rows)}')
    hashes = [row[-1].strip() for row in rows]
    if len(set(hashes)) <= 1 or any(len(value) != 32 for value in hashes):
        raise ValueError(f'{path}: no distinct decoded frames or invalid hashes')
    return {'frames': len(rows), 'distinctFrames': len(set(hashes)), 'width': stream['width'], 'height': stream['height'], 'fps': expected['fps'], 'audioTracks': 0}

def main():
    scripts = ['verify-study-body.mjs', 'verify-study-detail.mjs', 'dfki/verify-full-capture.mjs', 'livelink-face/verify-capture.mjs', 'pose2sim/verify-views.mjs', 'pose2sim/multi-person/verify-views.mjs']
    for script in scripts:
        subprocess.run(['node', str(ROOT / script)], check=True, timeout=120)
    body = read_json(ROOT / 'study-body.json')['records']
    detail = read_json(ROOT / 'study-detail.json')['records']
    source = read_json(ROOT / 'manifest.json')
    by_path = {a['path']: a for a in source['assets'] if a['format'] == 'BVH'}
    require(len(body) == len(by_path) == 13 and {r['path'] for r in body} == set(by_path), 'body coverage')
    expected_categories = {'walk-run': 7, 'poses': 2, 'dance': 4, 'hands': 1, 'face': 2}
    all_records = body + detail
    require(len({r['path'] for r in all_records}) == len(all_records), 'duplicate record')
    require({category: sum(r['category'] == category for r in all_records) for category in expected_categories} == expected_categories, 'study category counts')
    for r in body:
        a = by_path[r['path']]
        require(a['upstream'].startswith('https://') and source['sources'][a['source']]['license'], 'body provenance')
    require('Mixamo' in source['excluded'], 'excluded source policy')
    require(sum(r['stats']['frames'] for r in body) == 4463, 'body total')
    require(sum(r['stats']['values'] for r in body) == 412761, 'body values')
    hand = next(r for r in detail if r['category'] == 'hands')['stats']
    require(hand['usable'] == sum(b-a+1 for a,b in hand['segments']) == 5473 and hand['missing'] == 527 and len(hand['segments']) == 18, 'hand intervals')
    faces = [r['stats'] for r in detail if r['category'] == 'face']
    require(sum(f['frames'] for f in faces) == 7839 and sum(len(f['segments']) for f in faces) == 7 and sum(f['outOfRange'] for f in faces) == 92, 'face intervals')
    for f in faces:
        require(f['segments'][0][0] == 1 and f['segments'][-1][1] == f['frames'] and sum(b-a+1 for a,b in f['segments']) == f['frames'], 'face coverage')
    require((ROOT / 'dfki/LICENSE.txt').stat().st_size > 0, 'hand license')
    videos = []
    for directory, count in [('pose2sim', 3), ('pose2sim/multi-person', 4)]:
        folder = ROOT / directory
        manifest = read_json(folder / 'manifest.json')
        require(len(manifest['clips']) == count and (folder / manifest['license']).stat().st_size > 0, 'view coverage/license')
        for clip in manifest['clips']:
            p = folder / clip['path']
            require(p.stat().st_size == clip['bytes'] and git_blob(p) == clip['gitBlob'], 'video provenance')
            result = decode(p, clip)
            videos.append({'path': p.relative_to(ROOT).as_posix(), 'gitBlob': clip['gitBlob'], **result})
            print('D05 decoded', videos[-1], flush=True)
    require(len(videos) == 7 and sum(v['frames'] for v in videos) == 700, 'video frame total')
    require(len({v['gitBlob'] for v in videos}) == 7, 'distinct camera sources')
    print(json.dumps({'status': 'PASS', 'categories': 6, 'nodeScripts': len(scripts), 'bodyFrames': 4463, 'handUsableFrames': 5473, 'faceFrames': 7839, 'decodedVideoFrames': 700, 'videos': videos}, ensure_ascii=False), flush=True)

if __name__ == '__main__':
    main()
