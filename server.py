"""Offline loopback host and bounded, frame-by-frame FFmpeg export."""
from __future__ import annotations
import functools, hashlib, http.server, json, os, re, secrets, shutil, subprocess, sys, tempfile, threading, time, urllib.parse, webbrowser, zipfile, pathlib, signal, math, socket, select
from pathlib import Path
from array import array
from audio_preview import PreviewCache, byte_range, AUDIO_FORMATS
from export_frames import validate_frames, verify_encoded_frames, verify_mp4, ffmpeg_error_tail
from disk_budget import require_space, decode_limit, analysis_size
import candidate_bundle
import store_packs
import protected_content
import io
from profile_lock import profile_lock, ProfileBusy, report_profile_busy
from upload_stream import receive_upload, discard_upload
ROOT = Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parent))
FONT_SPEC=json.loads(protected_content.verified_web(ROOT/'web'/'fonts.json')) if (ROOT/'web'/'fonts.json').is_file() else {'fonts':[]}
FONT_FILES={f['id']:f for f in FONT_SPEC['fonts']}
def font_catalog():
    return [{'id':'bad-script','name':'Bad Script'}]+[{'id':f['id'],'name':f['name']} for f in FONT_FILES.values() if (ROOT/'web'/'fonts'/(f['id']+'.ttf')).is_file()]
HOME = Path(os.environ.get('SONOMOTION_HOME') or (Path(os.environ.get('LOCALAPPDATA', str(Path.home()))) / 'SONOMOTION' if getattr(sys, 'frozen', False) else Path(__file__).resolve().parent))
LIB = HOME / 'Визуализации'
OUT = HOME / 'Готовые видео'
TOKEN = secrets.token_urlsafe(24)
# The desktop host provides a fresh value. Never pass it on to media subprocesses.
WEB_SESSION = os.environ.pop('SONOMOTION_WEB_SESSION', '')
if WEB_SESSION and not re.fullmatch(r'[0-9A-F]{64}', WEB_SESSION):
    raise ValueError('Invalid desktop session')
MAX_UPLOAD=512*1024*1024
MAX_ASSET=128*1024*1024
SAFE_ID=re.compile(r'[a-zA-Z0-9_-]{1,40}')
RESERVED_IDS={'__proto__','constructor','prototype'}
PRESETS={}; JOBS={}; LOCK=threading.RLock(); START_LOCK=threading.Lock(); PRESET_LOCK=threading.RLock()
AUDIO={}; AUDIO_LOCK=threading.Lock(); AUDIO_RATE=24000; AUDIO_LIMIT=21600
PLAYBACK=PreviewCache()
SHUTTING_DOWN=threading.Event()
DECODERS=set()
OUTPUT_SETTINGS_LOCK=threading.Lock()
UI_PREFERENCES_LOCK=threading.Lock()
ADVANCED_PREFERENCES_LOCK=threading.Lock()
OUTPUT_FOLDER_LOCK=threading.Lock()
EXPORT_WORK=HOME/'.export-work'
# Stable browser MIME types independent of Windows registry associations.
STATIC_TYPES={'index.html':'text/html; charset=utf-8','style.css':'text/css; charset=utf-8','sonomotion.png':'image/png',
              **dict.fromkeys(('app.js','engine.js','beam_title.js','landscape.js','animals.js','animal_data.js','storm_wave.js','storm_beacon.js','poly_peak.js','terra_sound.js','paper_autumn.js','neon_oasis.js','firefly_grove.js','vector_canyon.js','rainbow_pasture.js','paper_winter.js','starlit_fir.js','midnight_castle.js','ice_fireworks.js','luminous_stag.js','snow_hamlet.js','prism_bauble.js','spectrum_fir.js','ginger_cottage.js','winter_woofer.js','frost_pines.js','snow_globe.js','neon_noel.js','neon_summit.js','hot_spring.js','glow_meadow.js','sakura_lake.js','bamboo_zen.js','neon_cove.js','jungle_glow.js','aurora_beats.js','neon_canyon.js','neon_woods.js','terra_gold.js','flora_beat.js','lava_sound.js','misty_valley.js','echo_woods.js','violet_tree.js','new_scenes.js','expansion_scenes.js','expansion_tiles.js','walk_sixth.js','walk_men.js','walk_rig.js','walk-rig-data.js','walk-motion-data.js','walk-gait-data.js','audio-worker.js','stage-atlas-worker.js','export-pipeline.js','audio-mix.js','three.core.min.js','three.module.min.js','GLTFLoader.js','BufferGeometryUtils.js','model3d.js'),'text/javascript; charset=utf-8')}
ASSET_TYPES={'.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
             '.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf'}


def pcm_values(block):
    if len(block)%4: raise ValueError('Повреждённые аудиоданные')
    values=array('f'); values.frombytes(block)
    if sys.byteorder!='little': values.byteswap()
    return values


def pcm_has_peak(path, threshold, start=0, end=None):
    with path.open('rb') as stream:
        stream.seek(start*4)
        remaining=None if end is None else (end-start)*4
        while remaining is None or remaining>0:
            block=stream.read(65536 if remaining is None else min(65536,remaining))
            if not block: return False
            if remaining is not None: remaining-=len(block)
            if not block.strip(b'\x00'): continue
            values=pcm_values(block)
            if max(values)>threshold or min(values)<-threshold: return True
    return False


def quiet_pcm_ranges(path, samples):
    # Sustained cancellation, not individual zero crossings or short gaps.
    window=AUDIO_RATE//10; start=None; ranges=[]
    with path.open('rb') as stream:
        for pos in range(0,samples,window):
            count=min(window,samples-pos); block=stream.read(count*4)
            if len(block)!=count*4: raise ValueError('Неполные аудиоданные')
            values=pcm_values(block)
            quiet=max(values)<=.0001 and min(values)>=-.0001
            if quiet:
                if start is None: start=pos
            elif start is not None:
                if pos-start>=3*window: ranges.append((start,pos))
                start=None
        if start is not None and (start==0 or samples-start>=3*window): ranges.append((start,samples))
    return ranges


def merge_side_passages(pcm, side, ranges, samples, threshold=.001):
    audible=[(a,b) for a,b in ranges if pcm_has_peak(side,threshold,a,b)]
    if not audible: return False
    if audible==[(0,samples)]: return True
    fade=AUDIO_RATE//100
    # Edit only the temporary candidate, leaving the normal PCM intact
    # until every range and the original sample count have been preserved.
    with pcm.open('rb') as normal,side.open('r+b') as candidate:
        def restore(a,b):
            normal.seek(a*4); candidate.seek(a*4)
            remaining=(b-a)*4
            while remaining:
                block=normal.read(min(65536,remaining))
                if not block: raise ValueError('Неполные аудиоданные')
                candidate.write(block); remaining-=len(block)
        def blend(a,b,start,end):
            normal.seek(a*4); candidate.seek(a*4)
            before=pcm_values(normal.read((b-a)*4)); after=pcm_values(candidate.read((b-a)*4))
            if len(before)!=b-a or len(after)!=b-a: raise ValueError('Неполные аудиоданные')
            for i in range(b-a):
                pos=a+i
                weight=min(1,(pos-start)/fade if start else 1,(end-1-pos)/fade if end<samples else 1)
                after[i]=before[i]+weight*(after[i]-before[i])
            if sys.byteorder!='little': after.byteswap()
            candidate.seek(a*4); candidate.write(after.tobytes())
        pos=0
        for a,b in audible:
            restore(pos,a)
            if a: blend(a,min(b,a+fade),a,b)
            if b<samples: blend(max(a,b-fade),b,a,b)
            pos=b
        restore(pos,samples)
    return True


def require_running():
    if SHUTTING_DOWN.is_set(): raise ValueError('Приложение закрывается')


def run_audio_decoder(command,timeout):
    # Register before releasing LOCK so shutdown cannot miss a new process.
    with LOCK:
        require_running()
        proc=subprocess.Popen(command,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        DECODERS.add(proc)
    try:
        try: code=proc.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()
            raise
        require_running()
        if code: raise subprocess.CalledProcessError(code,command)
    finally:
        with LOCK: DECODERS.discard(proc)


def rescue_quiet_downmix(tmp, command, size, timeout):
    pcm=tmp/'pcm'; side=tmp/'pcm-side'
    try:
        ranges=quiet_pcm_ranges(pcm,size//4)
        if not ranges: return False
        require_space(tmp,size+AUDIO_RATE*4+analysis_size(size//4))
        alternate=command.copy()
        i=alternate.index('-ac')
        # FFmpeg's ordinary stereo-to-mono matrix uses 1/sqrt(2) per
        # channel. Match its gain in a recovered passage, otherwise an
        # equal-amplitude note appears quieter after a phase change.
        # Keep the established full-track rescue gain and side threshold.
        # Float samples before pan avoid clipping loud recovered passages.
        whole=ranges==[(0,size//4)]
        side_filter=('aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0-0.5*c1' if whole else
                     'aformat=sample_fmts=flt:channel_layouts=stereo,pan=mono|c0=0.7071067811865476*c0-0.7071067811865476*c1')
        threshold=.001 if whole else .001*math.sqrt(2)
        alternate[i:i]=['-af',side_filter]
        alternate[-1]=str(side)
        run_audio_decoder(alternate,timeout)
        if side.stat().st_size!=size or not merge_side_passages(pcm,side,ranges,size//4,threshold): return False
        os.replace(side,pcm)
        return True
    except (OSError,ValueError,subprocess.SubprocessError):
        # Preserve the already decoded mix if optional rescue fails.
        return False
    finally:
        side.unlink(missing_ok=True)


@functools.lru_cache(maxsize=4)
def verify_bundled_ffmpeg(binary, manifest, binary_identity, manifest_identity):
    # Frozen builds must use the exact audited executable; a PATH fallback
    # would silently bypass the license and integrity contract.
    try:
        entries=candidate_bundle.read_pin(Path(manifest),candidate_bundle.BINARY_PIN)
        candidate_bundle.verify_file(Path(binary),entries['ffmpeg.exe'])
        return str(binary)
    except (OSError,ValueError,TypeError,KeyError):
        return None

def bundled_ffmpeg(root):
    binary=root/'ffmpeg.exe'
    manifest=root/'ffmpeg-binary-manifest.json'
    try:
        if binary.is_symlink() or manifest.is_symlink(): return None
        def identity(path):
            st=path.stat()
            return st.st_size,st.st_mtime_ns,st.st_ctime_ns
        return verify_bundled_ffmpeg(str(binary),str(manifest),identity(binary),identity(manifest))
    except OSError:
        return None

def ffmpeg():
    if getattr(sys,'frozen',False):
        return bundled_ffmpeg(ROOT)
    for p in [ROOT/'ffmpeg.exe', Path(sys.executable).parent/'ffmpeg.exe', HOME/'ffmpeg.exe', ROOT/'ffmpeg', HOME/'ffmpeg']:
        if p.is_file(): return str(p)
    path=shutil.which('ffmpeg')
    if path: return path
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception: return None

@functools.lru_cache(maxsize=4)
def probe_ffmpeg_binary(exe,stamp,size):
    try:
        version=subprocess.run([exe,'-version'],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=8,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if version.returncode or not version.stdout.startswith('ffmpeg version'):
            return False,False,'FFmpeg не запускается или не является совместимым FFmpeg'
        result=subprocess.run([exe,'-hide_banner','-encoders'],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=8,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        encoders=set()
        for line in result.stdout.splitlines():
            parts=line.split()
            if len(parts)>=2 and len(parts[0])==6 and parts[0][0] in 'VAS' and all(c in '.ABCDEFGHIJKLMNOPQRSTUVWXYZ' for c in parts[0]):
                encoders.add(parts[1])
        if result.returncode or not {'libx264','aac'}<=encoders:
            return True,False,'FFmpeg не поддерживает необходимые кодировщики H.264/AAC'
        return True,True,''
    except (OSError,subprocess.SubprocessError):
        return False,False,'Не удалось запустить FFmpeg'

def ffmpeg_status():
    exe=ffmpeg()
    if not exe: return False,False,('Встроенный FFmpeg отсутствует или повреждён. Восстановите полную папку приложения.' if getattr(sys,'frozen',False) else 'FFmpeg не найден')
    try:
        stat=Path(exe).stat()
        return probe_ffmpeg_binary(exe,stat.st_mtime_ns,stat.st_size)
    except OSError: return False,False,'FFmpeg недоступен'

# Hardware capability is established by a real encode at the requested dimensions,
# never merely by the encoder appearing in "-encoders". Keep the qualified binary.
HARDWARE_ENCODERS=('h264_qsv','h264_nvenc','h264_amf','h264_mf')
def logical_cpus():
    return max(1,getattr(os,'process_cpu_count',os.cpu_count)() or 1)

def thread_budgets():
    return {p:[cpu_threads(p),cpu_threads(p,True)] for p in ('auto','quiet','fast')}

def cpu_threads(policy='auto', hardware=False):
    # Leave headroom for WebView, audio and the OS. This is a worker
    # budget, not a process-wide percentage or an affinity mask.
    count=logical_cpus()
    if policy=='quiet': return max(1,min(4,count//4))
    if policy=='fast': return max(1,min(16,count-1))
    return max(1,min(4 if hardware else 8,count//(3 if hardware else 2)))

def video_encoder_options(encoder,w,h,fps,quality,policy='auto'):
    qp={'standard':23,'high':19,'maximum':15}[quality]
    if encoder=='libx264':
        return ['-c:v',encoder,'-preset','veryfast','-crf',str(qp),'-threads',str(cpu_threads(policy))]
    if encoder=='h264_qsv':
        return ['-c:v',encoder,'-global_quality',str(qp),'-look_ahead','0','-bf','0']
    if encoder=='h264_nvenc':
        return ['-c:v',encoder,'-rc','constqp','-qp',str(qp),'-bf','0']
    if encoder=='h264_amf':
        return ['-c:v',encoder,'-rc','cqp','-qp_i',str(qp),'-qp_p',str(qp),'-bf','0']
    if encoder=='h264_mf':
        # Media Foundation's hardware-only MFT can use Intel UHD, AMD or NVIDIA.
        # Quality targets are bitrate-based here; no claim of identical CRF.
        rate=max(1000,round({'standard':6000,'high':12000,'maximum':24000}[quality]*w*h/(1920*1080)*fps/60))
        return ['-c:v',encoder,'-hw_encoding','1','-b:v',str(rate)+'k','-bf','0']
    raise ValueError('Unknown video encoder')

@functools.lru_cache(maxsize=8)
def listed_hardware_encoders(exe,stamp,size):
    try:
        p=subprocess.run([exe,'-hide_banner','-encoders'],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=8,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        if p.returncode:return ()
        return tuple(name for name in HARDWARE_ENCODERS if re.search(r'^\s*V[A-Z.]{5}\s+'+name+r'\s',p.stdout,re.M))
    except (OSError,subprocess.SubprocessError):return ()

@functools.lru_cache(maxsize=72)
def probe_hardware_encoder(exe,stamp,size,encoder,w,h,fps,quality):
    try:
        with tempfile.TemporaryDirectory(prefix='sono-hardware-test-') as tmp:
            root=Path(tmp);output=root/'test.mp4';progress=root/'progress.txt'
            frames=12
            cmd=[exe,'-hide_banner','-loglevel','error','-nostdin','-f','lavfi','-i',f'testsrc2=s={w}x{h}:r={fps}','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-map','0:v:0','-map','1:a:0','-vf','format=nv12',*video_encoder_options(encoder,w,h,fps,quality),'-r',str(fps),'-c:a','aac','-t',f'{frames/fps:.9f}','-progress',str(progress),'-nostats',str(output)]
            subprocess.run(cmd,check=True,timeout=18,capture_output=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            verify_encoded_frames(progress,frames)
            verify_mp4(output,frames,w,h,fps)
            subprocess.run([exe,'-hide_banner','-loglevel','error','-nostdin','-i',str(output),'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True,timeout=12,capture_output=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
            return True
    except (OSError,ValueError,RuntimeError,subprocess.SubprocessError):return False

def select_video_encoder(exe,w,h,fps,quality,mode):
    if mode=='cpu':return 'libx264'
    try:
        stat=Path(exe).stat()
        available=listed_hardware_encoders(exe,stat.st_mtime_ns,stat.st_size)
        if mode!='auto':
            available=tuple(e for e in available if e==mode)
        for encoder in available:
            if probe_hardware_encoder(exe,stat.st_mtime_ns,stat.st_size,encoder,w,h,fps,quality):
                return encoder
    except OSError:pass
    return 'libx264'

def smoke_encode(exe):
    # Test the exact bundled binary, not a PATH substitute or a list of names.
    with tempfile.TemporaryDirectory(prefix='sono-encoder-test-') as tmp:
        root=Path(tmp); output=root/'test.mp4'; progress=root/'progress.txt'
        cmd=[exe,'-hide_banner','-loglevel','error','-nostdin','-f','lavfi','-i','color=c=black:s=64x64:r=60:d=0.1','-f','lavfi','-i','anullsrc=r=24000:cl=mono','-map','0:v:0','-map','1:a:0','-c:v','libx264','-pix_fmt','yuv420p','-threads','2','-c:a','aac','-t','0.1','-progress',str(progress),'-nostats',str(output)]
        subprocess.run(cmd,check=True,timeout=30,capture_output=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        verify_encoded_frames(progress,6)
        verify_mp4(output,6,64,64)
        if not output.is_file() or not output.stat().st_size: raise RuntimeError('FFmpeg не создал тестовый MP4')
        subprocess.run([exe,'-hide_banner','-loglevel','error','-nostdin','-i',str(output),'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True,timeout=30,capture_output=True,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))

def preset_digest(path):
    digest=hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda:stream.read(1024*1024),b''): digest.update(block)
    return digest.hexdigest()

def atomic_copy_preset(source,target,expected_source,expected_old=None):
    fd,tmp=tempfile.mkstemp(prefix='.stock-',suffix='.pending',dir=target.parent)
    os.close(fd)
    tmp=Path(tmp)
    try:
        shutil.copyfile(source,tmp)
        if preset_digest(tmp)!=expected_source:
            raise ValueError('Встроенный пакет изменился при копировании')
        if expected_old is None:
            # A user file created during the copy must never be overwritten.
            publish_no_replace(tmp,target)
        else:
            # Recheck immediately before replacement; a changed or missing
            # user file must not be silently claimed by the stock ledger.
            if target.is_symlink() or not target.is_file() or preset_digest(target)!=expected_old:
                return False
            os.replace(tmp,target)
        return True
    finally: tmp.unlink(missing_ok=True)


RETIRED_SCENES={'23-chrome-dj':'chromeDj','13-skull':'skull','26-moon-drift':'moonDrift','27-midnight-lyrics':'midnightLyrics'}

def sync_stock_presets(built,library,ledger):
    if built.resolve()==library.resolve(): return []
    try:
        saved=json.loads(ledger.read_text(encoding='utf-8'))
        if not isinstance(saved,dict): saved={}
    except (OSError,ValueError): saved={}
    managed={}; warnings=[]
    # Retire only a verified unchanged installed stock package; do not
    # destroy user-edited bytes. Scan excludes the retired scene regardless.
    for key in RETIRED_SCENES:
        retired=library/(key+'.mvpreset')
        old=saved.get(retired.name)
        if isinstance(old,str) and re.fullmatch(r'[0-9a-f]{64}',old):
            try:
                if not retired.is_symlink() and retired.is_file() and preset_digest(retired)==old:
                    retired.unlink()
            except OSError:
                managed[retired.name]=old
                warnings.append({'file':retired.name,'error':'Не удалось удалить устаревший встроенный пакет; повтор при следующем запуске'})
    for source in sorted(built.glob('*.mvpreset')):
        if source.stem in RETIRED_SCENES: continue
        target=library/source.name
        try:
            new_hash=preset_digest(source)
            if target.is_symlink(): continue
            existing=None
            if target.exists():
                if not target.is_file(): continue
                existing=preset_digest(target)
                if existing==new_hash:
                    managed[source.name]=new_hash
                    continue
                if existing!=saved.get(source.name): continue
            if atomic_copy_preset(source,target,new_hash,existing):
                managed[source.name]=new_hash
            else:
                warnings.append({'file':source.name,'error':'Пакет изменился во время обновления; сохранена пользовательская версия'})
        except (OSError,ValueError):
            # A sharing violation or interrupted copy must not prevent the
            # other stock packages or the application itself from loading.
            # Retain only the previous known ownership hash, never claim
            # the new hash for an update that did not succeed.
            previous=saved.get(source.name)
            if isinstance(previous,str) and re.fullmatch(r'[0-9a-f]{64}',previous):
                managed[source.name]=previous
            warnings.append({'file':source.name,'error':'Не удалось обновить встроенный пакет; исходный файл не заменён. Закройте использующие его программы и перезапустите SONOMOTION.'})
    tmp=None
    try:
        fd,name=tempfile.mkstemp(prefix='.stock-index-',suffix='.tmp',dir=ledger.parent)
        tmp=Path(name)
        with os.fdopen(fd,'w',encoding='utf-8') as stream:
            json.dump(managed,stream,ensure_ascii=False,sort_keys=True)
            stream.flush(); os.fsync(stream.fileno())
        os.replace(tmp,ledger)
    except OSError:
        warnings.append({'file':ledger.name,'error':'Не удалось сохранить сведения об обновлении встроенных пакетов; пользовательские файлы сохранены'})
    finally:
        if tmp is not None:
            try: tmp.unlink(missing_ok=True)
            except OSError: pass
    return warnings


STOCK_SYNC_ERRORS=[]

def init():
    LIB.mkdir(parents=True,exist_ok=True); OUT.mkdir(parents=True,exist_ok=True)
    EXPORT_WORK.mkdir(parents=True,exist_ok=True)
    # Keep interrupted legacy jobs out of the visible output directory,
    # without destroying potentially recoverable MP4s.
    migrate_legacy_exports()
    ledger = HOME / '.stock-presets.json'
    if getattr(sys, 'frozen', False):
        STOCK_SYNC_ERRORS[:] = sync_stock_presets(ROOT / 'Визуализации', LIB, ledger)
    else:
        from make_presets import build_presets
        with tempfile.TemporaryDirectory(prefix='sonomotion-stock-') as tmp:
            built = Path(tmp)
            build_presets(built)
            STOCK_SYNC_ERRORS[:] = sync_stock_presets(built, LIB, ledger)

def valid_path(s):
    return isinstance(s,str) and len(s)<240 and not s.startswith(('/', '\\')) and '\\' not in s and ':' not in s and all(x not in ('','.','..') for x in s.split('/'))

def validate_binding(rule, channels):
    if not isinstance(rule,dict):
        raise ValueError('Неверная привязка сигнала')
    gain=rule.get('gain',1)
    if type(gain) not in (int,float) or not math.isfinite(gain) or not 0<=gain<=4:
        raise ValueError('Неверная сила привязки')
    channel=rule.get('channel')
    if channel=='band':
        band=rule.get('band')
        if not isinstance(band,list) or len(band)!=2 or any(type(i) is not int for i in band) or not 0<=band[0]<=band[1]<=63:
            raise ValueError('Неверный диапазон частот привязки')
    elif not isinstance(channel,str) or channel not in channels:
        raise ValueError('Неизвестный канал привязки')
    threshold=rule.get('threshold',0)
    if type(threshold) not in (int,float) or not math.isfinite(threshold) or not 0<=threshold<=.95:
        raise ValueError('Неверный порог привязки')
    if rule.get('curve','linear') not in ('linear','smooth','soft','strong'):
        raise ValueError('Неверная кривая привязки')

def validate_layer(l, fields, declared, channels, *, text_fields=None, image_fields=None):
    kinds={'background','image','video','text','bars','wave','ring','light','particles','model3d'}
    if l.get('type') not in kinds: raise ValueError('Неизвестный тип слоя')
    ranges={'x':(-2,3),'y':(-2,3),'w':(.001,4),'h':(.001,4),'opacity':(0,1),'scaleGain':(-.8,2),'opacityGain':(-2,2),'moveX':(-2,2),'moveY':(-2,2),'rotation':(-100,100),'rotationGain':(-20,20),'spin':(-20,20),'size':(.005,.5),'count':(1,180)}
    for overlay in (l,l.get('portrait',{}),l.get('landscape',{})):
        if not isinstance(overlay,dict): raise ValueError('Неверная раскладка слоя')
        a={**l,**overlay}
        if a.get('type') not in kinds: raise ValueError('Неизвестный тип слоя')
        if 'signal' in a and a['signal'] not in channels: raise ValueError('Неизвестный аудиоканал')
        if 'field' in a and a['field'] not in fields: raise ValueError('Неизвестное поле слоя')
        if a['type']=='model3d':
            if not isinstance(a.get('asset'),str) or not a['asset'].lower().endswith('.glb'):
                raise ValueError('Ожидается 3D-модель GLB')
            for key,lo,hi in [('speed',0,4),('yaw',-360,360),('start',0,86400)]:
                val=a.get(key,0)
                if type(val) not in (int,float) or not lo<=val<=hi: raise ValueError('Неверный параметр 3D-модели')
            if type(a.get('clip',0)) is not int or not 0<=a.get('clip',0)<64:
                raise ValueError('Неверная анимация модели')
        if 'asset' in a and a['asset'] not in declared: raise ValueError('Неизвестный ресурс слоя')
        if 'field' in a and text_fields is not None and a['type']=='text' and a['field'] not in text_fields:
            raise ValueError('Текстовый слой ссылается не на текст')
        if 'field' in a and image_fields is not None and a['type'] in ('image','video') and a['field'] not in image_fields:
            raise ValueError('Графический слой ссылается не на фото')
        if 'asset' in a and a['type'] in ('image','video') and Path(a['asset']).suffix.lower() not in ('.png','.jpg','.jpeg','.webp','.mp4','.webm'):
            raise ValueError('Графический слой ссылается не на изображение или видео')
        for key,(lo,hi) in ranges.items():
            if key in a and (type(a[key]) not in (float,int) or not math.isfinite(a[key]) or not lo<=a[key]<=hi): raise ValueError('Некорректный параметр слоя: '+key)
        if 'blend' in a and a['blend'] not in ('source-over','screen','lighter','multiply','overlay','soft-light'):
            raise ValueError('Неверное наложение слоя')
        if 'gradientAngle' in a and (type(a['gradientAngle']) not in (int,float) or not math.isfinite(a['gradientAngle']) or abs(a['gradientAngle'])>100):
            raise ValueError('Неверный угол градиента')
        if 'gradient' in a:
            stops=a['gradient']
            if a['type']!='background' or not isinstance(stops,list) or not 2<=len(stops)<=8:
                raise ValueError('Неверный градиент')
            last=-1
            for stop in stops:
                if not isinstance(stop,dict) or type(stop.get('at')) not in (float,int) or not math.isfinite(stop['at']) or not last<=stop['at']<=1 or stop['at']<0 or not isinstance(stop.get('color'),str) or not re.fullmatch(r'#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?',stop['color']):
                    raise ValueError('Неверная точка градиента')
                last=stop['at']
        if 'modulations' in a:
            mods=a['modulations']
            limits={'scale':(-.8,2),'opacity':(-2,2),'moveX':(-2,2),'moveY':(-2,2),'rotation':(-20,20)}
            if not isinstance(mods,dict) or any(k not in limits for k in mods):
                raise ValueError('Неверная музыкальная реакция слоя')
            for prop,rule in mods.items():
                if not isinstance(rule,dict) or type(rule.get('gain')) not in (int,float) or not math.isfinite(rule['gain']) or not limits[prop][0]<=rule['gain']<=limits[prop][1]:
                    raise ValueError('Неверная сила музыкальной реакции')
                if 'curve' in rule and rule['curve'] not in ('linear','smooth','soft','strong'):
                    raise ValueError('Неверная кривая реакции')
                if 'threshold' in rule and (type(rule['threshold']) not in (int,float) or not math.isfinite(rule['threshold']) or not 0<=rule['threshold']<=.95):
                    raise ValueError('Неверный порог реакции')
                channel=rule.get('channel')
                if channel=='band':
                    band=rule.get('band')
                    if not isinstance(band,list) or len(band)!=2 or any(type(i) is not int for i in band) or not 0<=band[0]<=band[1]<=63:
                        raise ValueError('Неверный диапазон музыкальных частот')
                elif not isinstance(channel,str) or channel not in channels:
                    raise ValueError('Неизвестный канал реакции слоя')
        if 'animation' in a:
            animations=a['animation']
            limits={'scale':(-.8,2),'opacity':(-1,1),'moveX':(-2,2),'moveY':(-2,2),'rotation':(-20,20)}
            if not isinstance(animations,dict) or any(k not in limits for k in animations):
                raise ValueError('Неверная анимация слоя')
            for prop,rule in animations.items():
                if not isinstance(rule,dict):
                    raise ValueError('Неверная анимация слоя')
                lo,hi=limits[prop]
                for key,minimum,maximum,default in (('amplitude',lo,hi,None),('period',.25,3600,None),('phase',0,1,0)):
                    value=rule.get(key,default)
                    if type(value) not in (int,float) or not math.isfinite(value) or not minimum<=value<=maximum:
                        raise ValueError('Неверный параметр анимации: '+key)
                if rule.get('wave','sine') not in ('sine','triangle','cosine'):
                    raise ValueError('Неверная форма анимации')
        if 'spectrum' in a:
            spec=a['spectrum']
            if a['type'] not in ('bars','ring') or not isinstance(spec,dict):
                raise ValueError('Неверный спектр слоя')
            if any(k not in ('band','gain','threshold','curve','direction','reach','gap','thickness') for k in spec):
                raise ValueError('Неизвестный параметр спектра')
            validate_binding({**spec,'channel':'band','band':spec.get('band',[0,63])},channels)
            if spec.get('direction','forward') not in ('forward','reverse'):
                raise ValueError('Неверное направление спектра')
            for key,lo,hi,kind in (('reach',0,1,None),('gap',0,.9,'bars'),('thickness',.1,12,'ring')):
                if key in spec and ((kind and a['type']!=kind) or type(spec[key]) not in (int,float) or not math.isfinite(spec[key]) or not lo<=spec[key]<=hi):
                    raise ValueError('Неверный параметр спектра: '+key)
        if 'aspectRatio' in a:
            ratio=a['aspectRatio']
            if a['type'] not in ('image','video','ring','light','particles') or type(ratio) not in (int,float) or not math.isfinite(ratio) or not .1<=ratio<=10:
                raise ValueError('Неверные пропорции объекта')
        if 'particleStyle' in a or 'lightStyle' in a:
            for key,kind,limits,extra in (
                ('particleStyle','particles',{'speed':(0,.5),'angle':(-100,100),'spread':(0,6.283186),'size':(.0005,.03),'travel':(0,.2),'sizeGain':(0,3),'opacity':(0,1),'opacityGain':(0,1),'length':(1,12)},('shape','seed')),
                ('lightStyle','light',{'intensity':(0,1),'intensityGain':(0,1),'radiusGain':(0,1),'core':(0,.85)},())):
                if key not in a: continue
                spec=a[key]
                if a['type']!=kind or not isinstance(spec,dict) or any(k not in (*limits,*extra,'response') for k in spec):
                    raise ValueError('Неверные параметры эффекта: '+key)
                for prop,(lo,hi) in limits.items():
                    if prop in spec and (type(spec[prop]) not in (int,float) or not math.isfinite(spec[prop]) or not lo<=spec[prop]<=hi):
                        raise ValueError('Неверный параметр эффекта: '+prop)
                if 'response' in spec: validate_binding(spec['response'],channels)
                if kind=='particles':
                    if spec.get('shape','dot') not in ('dot','streak') or type(spec.get('seed',0)) is not int or not 0<=spec.get('seed',0)<=10000:
                        raise ValueError('Неверная форма или seed частиц')
        if 'gradientMode' in a and (a['type']!='background' or 'gradient' not in a or a['gradientMode'] not in ('linear','radial')):
            raise ValueError('Неверная форма градиента')
        if 'colorReaction' in a:
            rule=a['colorReaction']
            if a['type'] not in ('background','text','bars','wave','ring','light','particles') or (a['type']=='background' and 'gradient' in a) or not isinstance(rule,dict):
                raise ValueError('Неверная цветовая реакция')
            if any(k not in ('from','to','channel','band','gain','threshold','curve') for k in rule):
                raise ValueError('Неизвестный параметр цветовой реакции')
            for key in ('from','to'):
                if not isinstance(rule.get(key),str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',rule[key]):
                    raise ValueError('Неверный цвет музыкальной реакции')
            validate_binding(rule,channels)
        if 'waveform' in a:
            spec=a['waveform']
            if a['type']!='wave' or not isinstance(spec,dict) or any(k not in ('gain','thickness','glow','direction','style','rectified') for k in spec):
                raise ValueError('Неверная форма звуковой волны')
            if spec.get('direction','forward') not in ('forward','reverse') or spec.get('style','line') not in ('line','fill','dots') or type(spec.get('rectified',False)) is not bool:
                raise ValueError('Неверный стиль звуковой волны')
            for key,lo,hi in (('gain',0,4),('thickness',.1,12),('glow',0,32)):
                if key in spec and (type(spec[key]) not in (int,float) or not math.isfinite(spec[key]) or not lo<=spec[key]<=hi):
                    raise ValueError('Неверный параметр волны: '+key)
        if 'textLayout' in a:
            layout=a['textLayout']
            if a['type']!='text' or not isinstance(layout,dict) or any(k not in ('align','wrap','lineHeight') for k in layout):
                raise ValueError('Неверная раскладка текста')
            if layout.get('align','center') not in ('left','center','right') or type(layout.get('wrap',True)) is not bool:
                raise ValueError('Неверное выравнивание текста')
            line_height=layout.get('lineHeight',1.2)
            if type(line_height) not in (int,float) or not math.isfinite(line_height) or not 1<=line_height<=2:
                raise ValueError('Неверный межстрочный интервал')
        if 'fit' in a and (a['type'] not in ('image','video') or a['fit'] not in ('cover','contain')):
            raise ValueError('Неверный способ размещения изображения')
        for key in ('color','glow','font','weight','shape','text'):
            if key in a and (not isinstance(a[key],str) or len(a[key])>500): raise ValueError('Некорректный стиль слоя')

def unique_manifest_object(pairs):
    result={}
    for key,value in pairs:
        if key in result: raise ValueError('Повторяющийся ключ манифеста: '+key)
        result[key]=value
    return result

class RetiredPresetError(ValueError):
    """Owner-retired stock scene: do not advertise or import."""

def read_preset(p,*,check_resources=False):
    with zipfile.ZipFile(p) as z:
        info=z.infolist(); names=[i.filename for i in info if not i.is_dir()]
        if len(info)>200 or len(set(names))!=len(names) or sum(i.file_size for i in info)>512*1024*1024 or any(not valid_path(i.filename) or i.file_size>MAX_ASSET or i.flag_bits&1 for i in info if not i.is_dir()): raise ValueError('Недопустимая структура пакета')
        if z.getinfo('manifest.json').file_size>256*1024: raise ValueError('Манифест слишком большой')
        m=json.loads(z.read('manifest.json'),object_pairs_hook=unique_manifest_object,parse_constant=lambda x: (_ for _ in ()).throw(ValueError('Неверное число')))
        if not isinstance(m,dict): raise ValueError('Неверный манифест')
        if type(m.get('version')) is not int or m['version']!=1 or not re.fullmatch(r'[a-z0-9_-]{1,60}',m.get('id','')) or not isinstance(m.get('name'),str): raise ValueError('Неподдерживаемый формат')
        if m.get('id') in RETIRED_SCENES or (m.get('scene') in RETIRED_SCENES.values() and (m.get('id'),m.get('scene'))!=('23-chrome-dj-3d','chromeDj')): raise RetiredPresetError('Визуализатор удалён из SONOMOTION')
        if len(m['name'])>160: raise ValueError('Слишком длинное название')
        if m.get('scene') not in ('stage','sunset','walk','club','halo','hud','miami','avatar','boombox','cassette','glitch','paper','prism','lake','christmas','snowForest','backstage','electric','darkWaters','whiteRelief','amberTunnel','silverOrbit','chromeDj','turbineCorridor','nightDrive','moonlitResonance','alpineResonance','stormHaze','mysticCandle','blueRock','neonHex','retroLights','sunsetVinyl','crimsonVinyl','cyanCrowd','violetOrbit','santaBeat','digitalFloor','alienChamber','filmDolls','neonDance','thunderLetters','beamTitle','violetTree','inkSakura','filmProjector','moonWolf','iceDragon','shatteredWorld','sakuraKatana','moonMountains','silkEcho','inkSamurai','violetHeadphones','lanternLake','djDeck','neonCoupe','rainWindow','crimsonRose','clayLofi','neonWanderer','sakuraNight','amberTurntable','blueSpeaker','monochromeRain','amberOwl','pigmentTide','smokeCircle','palmSunset','neonPiano','inkDragon','desertResonance','cellularWave','mobiusLoop','balletLight','lightningWave','retroMountains','dashboardPulse','vinylSpectrum','stormWave','echoWoods','mistyValley','lavaSound','floraBeat','stormBeacon','polyPeak','terraSound','paperAutumn','neonOasis','fireflyGrove','vectorCanyon','rainbowPasture','paperWinter','starlitFir','midnightCastle','iceFireworks','luminousStag','snowHamlet','prismBauble','spectrumFir','gingerCottage','winterWoofer','frostPines','snowGlobe','neonNoel','neonSummit','hotSpring','glowMeadow','sakuraLake','bambooZen','neonCove','jungleGlow','auroraBeats','neonCanyon','neonWoods','terraGold','layers'): raise ValueError('Неизвестная сцена')
        for key in ['texts','images']:
            fields=m.get(key,[])
            if not isinstance(fields,list) or len(fields)>12 or any(not isinstance(f,dict) or not isinstance(f.get('id'),str) or not SAFE_ID.fullmatch(f['id']) or f['id'] in RESERVED_IDS or not isinstance(f.get('label'),str) for f in fields): raise ValueError('Некорректные поля')
            if len({f['id'] for f in fields})!=len(fields): raise ValueError('Повторяющиеся поля')
        declared=m.get('assets',[])
        if not isinstance(declared,list) or len(declared)>190 or any(not isinstance(a,str) for a in declared): raise ValueError('Неверный список ресурсов')
        if len(set(declared))!=len(declared): raise ValueError('Повторяющийся ресурс')
        models=[a for a in declared if a.lower().endswith('.glb')]
        actor = {'neonWanderer':'wanderer.glb','monochromeRain':'rain.glb',
                 'alienChamber':'pod.glb','balletLight':'ballet.glb',
                 'christmas':'winter.glb','lake':'lakeside.glb','silkEcho':'silkprofile.glb','violetHeadphones':'violetprofile.glb',
                 'inkSamurai':'ronin.glb','neonHex':'hexdesk.glb',
                 'chromeDj':'mixer.glb','cyanCrowd':'concert.glb',
                 'santaBeat':'santa.glb','neonDance':'dancer.glb',
                 'pigmentTide':'paint.glb'}.get(m.get('scene'))
        costume = actor and models==[actor]
        if m.get('scene')=='walk':
            costume = models==['solo.glb','commuter.glb','coat.glb']
        if m.get('scene')=='avatar':
            costume = models==['fan.glb']
        if m.get('scene')=='filmDolls':
            costume = models==['doll-mid.glb','doll-bass.glb','doll-high.glb']
        if models and ((m.get('scene')!='layers' and not costume) or len(models)>3 or any(
                a not in names or not 20<=z.getinfo(a).file_size<=32*1024*1024 for a in models)):
            raise ValueError('Недопустимый набор 3D-моделей')
        for a in declared:
            if not valid_path(a) or a not in names or Path(a).suffix.lower() not in ASSET_TYPES: raise ValueError('Недопустимый ресурс')
        if m.get('scene')=='layers' or 'layers' in m:
            layers=m.get('layers')
            if not isinstance(layers,list) or len(layers)>100 or any(not isinstance(l,dict) or l.get('type') not in ('background','image','video','text','bars','wave','ring','light','particles','model3d') for l in layers): raise ValueError('Неверные слои')
        channels={'sub','bass','mid','high','energy','onset','beat','rhythm'}
        fields={f['id'] for key in ('texts','images') for f in m.get(key,[])}
        if len(fields)!=sum(len(m.get(key,[])) for key in ('texts','images')): raise ValueError('Повторяющиеся идентификаторы текста и фото')
        for f in m.get('texts',[]):
            if not isinstance(f.get('default',''),str) or len(f.get('default',''))>30000: raise ValueError('Неверный текст по умолчанию')
            if f.get('type','text') not in ('text','lyrics'): raise ValueError('Неизвестный тип текстового поля')
            if 'maxLength' in f and (type(f['maxLength']) is not int or not 1<=f['maxLength']<=30000):
                raise ValueError('Неверная длина текстового поля')
        fonts=m.get('fonts',{})
        if not isinstance(fonts,dict) or any(not isinstance(k,str) or k not in declared or Path(k).suffix.lower() not in ('.ttf','.otf','.woff2') or not isinstance(v,str) or not v.strip() or len(v)>128 for k,v in fonts.items()):
            raise ValueError('Некорректное описание шрифтов')
        text_fields={f['id'] for f in m.get('texts',[])}
        image_fields={f['id'] for f in m.get('images',[])}
        for l in m.get('layers',[]): validate_layer(l,fields,declared,channels,text_fields=text_fields,image_fields=image_fields)
        bindings=m.get('bindings',{}); reactivity=m.get('reactivity',{})
        if not isinstance(bindings,dict) or not isinstance(reactivity,dict): raise ValueError('Неверные правила реакции')
        for v in bindings.values(): validate_binding(v,channels)
        if any(k not in channels or not isinstance(v,(int,float)) or not 0<=v<=4 for k,v in reactivity.items()): raise ValueError('Неверная чувствительность')
        if check_resources:
            bad=z.testzip()
            if bad is not None: raise ValueError('Повреждённый ресурс: '+bad)
        stat=os.fstat(p.fileno()) if hasattr(p,'fileno') else p.stat()
        m['_revision']=f'{stat.st_mtime_ns}:{stat.st_size}'
    return m


def write_video_preset(source, destination, preset_id, title):
    asset = 'video' + source.suffix
    manifest = {
        'version': 1, 'id': preset_id, 'name': title, 'scene': 'layers',
        'assets': [asset],
        'layers': [{'type': 'video', 'asset': asset, 'w': 1, 'h': 1, 'fit': 'contain'}],
    }
    with zipfile.ZipFile(destination, 'w') as archive:
        archive.writestr('manifest.json', json.dumps(manifest, ensure_ascii=False))
        archive.write(source, asset)


PRESET_CACHE={}; PRESET_FAILURES={}
def preset_identity(stat):
    return (stat.st_dev,stat.st_ino,stat.st_size,stat.st_mtime_ns,stat.st_ctime_ns)

def load_preset_preferences(path):
    try:
        if path.stat().st_size>1024*1024: return {}
        saved=json.loads(path.read_text(encoding='utf-8'))
        if not isinstance(saved,dict): return {}
        # Values are compared to discovered filenames, never used to open a path.
        return {k:v for k,v in saved.items() if re.fullmatch(r'[a-z0-9_-]{1,60}',k) and isinstance(v,str) and v.endswith('.mvpreset') and valid_path(v) and '/' not in v}
    except (OSError,ValueError): return {}

def save_preset_preferences(path,values):
    fd,name=tempfile.mkstemp(prefix='.preset-index-',suffix='.tmp',dir=path.parent)
    tmp=Path(name)
    try:
        with os.fdopen(fd,'w',encoding='utf-8') as stream:
            json.dump(values,stream,ensure_ascii=False,sort_keys=True)
            stream.flush(); os.fsync(stream.fileno())
        os.replace(tmp,path)
    finally: tmp.unlink(missing_ok=True)

def validated_output_settings(values):
    if not isinstance(values,dict) or not {'aspect','resolution'}<=set(values)<= {'aspect','resolution','fps','quality'}:
        raise ValueError('Неверные настройки видео')
    if values['aspect'] not in ('landscape','portrait','square','social') or values['resolution'] not in ('720','1080'):
        raise ValueError('Неверный формат или разрешение видео')
    if values.get('fps','60') not in ('30','60') or values.get('quality','high') not in ('standard','high','maximum'):
        raise ValueError('Неверная частота кадров или качество')
    return dict(values)


def load_output_settings():
    path=HOME/'.output-settings.json'
    with OUTPUT_SETTINGS_LOCK:
        try:
            if path.stat().st_size<=1024:
                return validated_output_settings(json.loads(path.read_text(encoding='utf-8')))
        except (OSError,ValueError):
            pass
        return {'aspect':'landscape','resolution':'1080'}


def save_output_settings(values):
    values=validated_output_settings(values)
    with OUTPUT_SETTINGS_LOCK:
        save_preset_preferences(HOME/'.output-settings.json',values)
    return values


def validated_ui_preferences(values):
    if not isinstance(values,dict) or set(values)!={'language','theme'}:
        raise ValueError('Неверные настройки интерфейса')
    if values['language'] not in ('ru','en','kk') or values['theme'] not in ('dark','light'):
        raise ValueError('Неверные настройки интерфейса')
    return {'language':values['language'],'theme':values['theme']}


def load_ui_preferences():
    with UI_PREFERENCES_LOCK:
        try:
            path=HOME/'.ui-preferences.json'
            if path.stat().st_size<=1024:
                return validated_ui_preferences(json.loads(path.read_text(encoding='utf-8')))
        except (OSError,ValueError,TypeError):
            pass
        return {'language':'ru','theme':'dark'}


def save_ui_preferences(values):
    values=validated_ui_preferences(values)
    with UI_PREFERENCES_LOCK:
        save_preset_preferences(HOME/'.ui-preferences.json',values)
    return values


# The preview slider is a device-local preference, independent of export PCM.
def load_preview_volume():
    with UI_PREFERENCES_LOCK:
        try:
            path=HOME/'.preview-volume.json'
            if path.stat().st_size<=1024:
                value=json.loads(path.read_text(encoding='utf-8'))
                if type(value) is int and 0<=value<=100:
                    return value
        except (OSError,ValueError,TypeError):
            pass
        return 50

def save_preview_volume(value):
    if type(value) is not int or not 0<=value<=100:
        raise ValueError('Неверная громкость предпросмотра')
    with UI_PREFERENCES_LOCK:
        save_preset_preferences(HOME/'.preview-volume.json',value)
    return value


DEFAULT_SHORTCUTS={"play":"Space","back":"ArrowLeft","forward":"ArrowRight","volumeUp":"ArrowUp","volumeDown":"ArrowDown","mute":"KeyM","fullscreen":"F11","exitFullscreen":"Escape","music":"Ctrl+KeyM","export":"Ctrl+KeyE","undo":"Ctrl+KeyZ","redo":"Ctrl+Shift+KeyZ","save":"Ctrl+KeyS","open":"Ctrl+KeyO","new":"Ctrl+KeyN"}
SHORTCUT_PATTERN=re.compile(r'(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2])|Space|Arrow(?:Up|Down|Left|Right)|Escape|Home|End|PageUp|PageDown|Insert|Delete|Backspace)')
RESERVED_SHORTCUTS={'Alt+F4','Ctrl+Alt+Delete','Ctrl+Shift+Escape','Ctrl+KeyW','Ctrl+KeyR','Ctrl+F4','F5'}
def validated_advanced_preferences(value):
    required={'hardware','sound','shortcuts'}
    if (not isinstance(value,dict) or not required<=value.keys()<=required|{'webgl','threads','encoder'}
        or value['hardware'] not in ('auto','cpu') or type(value['sound']) is not bool
        or type(value.get('webgl',False)) is not bool
        or value.get('threads','auto') not in ('auto','quiet','fast')
        or value.get('encoder','auto') not in ('cpu','auto',*HARDWARE_ENCODERS)):
        raise ValueError('Неверные дополнительные настройки')
    keys=value['shortcuts']
    if not isinstance(keys,dict) or set(keys)!=set(DEFAULT_SHORTCUTS) or any(not isinstance(v,str) or not SHORTCUT_PATTERN.fullmatch(v) or v in RESERVED_SHORTCUTS for v in keys.values()) or len(set(keys.values()))!=len(keys):
        raise ValueError('Неверные горячие клавиши')
    return value

def load_advanced_preferences():
    with ADVANCED_PREFERENCES_LOCK:
        try:
            path=HOME/'.advanced-preferences.json'
            if path.stat().st_size<=8192:
                return validated_advanced_preferences(json.loads(path.read_text(encoding='utf-8')))
        except (OSError,ValueError,TypeError):
            pass
        return {'hardware':'auto','sound':False,'shortcuts':dict(DEFAULT_SHORTCUTS)}

def save_advanced_preferences(value):
    value=validated_advanced_preferences(value)
    with ADVANCED_PREFERENCES_LOCK:
        save_preset_preferences(HOME/'.advanced-preferences.json',value)
    return value

def checked_output_folder(value,*,require_exists=True):
    if not isinstance(value,str) or not value or len(value)>32767 or '\x00' in value:
        raise ValueError('Неверная папка сохранения')
    path=Path(value)
    if not path.is_absolute(): raise ValueError('Выберите полный путь к папке')
    path=path.resolve()
    for private in (EXPORT_WORK,LIB,HOME/'WebView2'):
        private=private.resolve()
        if path==private or private in path.parents:
            raise ValueError('Выберите папку вне служебных данных SONOMOTION')
    if require_exists and not path.is_dir():
        raise ValueError('Папка сохранения недоступна. Выберите другую папку.')
    return path


def load_output_folder():
    with OUTPUT_FOLDER_LOCK:
        try:
            path=HOME/'.output-folder.json'
            if path.stat().st_size<=128*1024:
                return checked_output_folder(json.loads(path.read_text(encoding='utf-8'))['path'],require_exists=False)
        except (OSError,ValueError,TypeError,KeyError,RuntimeError):
            pass
        return OUT.resolve()


def save_output_folder(value):
    path=checked_output_folder(value)
    # Probe actual write access before remembering the destination.
    with tempfile.NamedTemporaryFile(prefix='.sonomotion-check-',dir=path):
        pass
    with OUTPUT_FOLDER_LOCK:
        save_preset_preferences(HOME/'.output-folder.json',{'path':str(path)})
    return path


STORE_SNAPSHOT = {'channel': None, 'packs': []}
STORE_PUBLIC = dict(STORE_SNAPSHOT)


def sync_store(line):
    global STORE_SNAPSHOT
    with PRESET_LOCK:
        try:
            STORE_SNAPSHOT = store_packs.decode(line)
        except Exception:
            STORE_SNAPSHOT = {'channel': None, 'packs': []}
            scan()
            raise
        scan()


RETIRED_PREVIEWS=frozenset({
    '03-walk-3d',
    '08-avatar-3d',
    '14-lake-3d',
    '15-christmas-3d',
    '23-chrome-dj-3d',
    '33-neon-hex-3d',
    '37-cyan-crowd-3d',
    '39-santa-beat-3d',
    '41-alien-chamber-3d',
    '42-film-dolls-3d',
    '43-neon-dance-3d',
    '54-silk-echo-3d',
    '55-ink-samurai-3d',
    '56-violet-headphones-3d',
    '63-neon-wanderer-3d',
    '67-monochrome-rain-3d',
    '69-pigment-tide-3d',
    '77-ballet-light-3d',
})


def scan():
    global STORE_PUBLIC
    with PRESET_LOCK:
        # Current accepted paths take precedence; a persisted preference restores
        # that choice after restart, only if the package still passes validation.
        preference_path=HOME/'.preset-preferences.json'
        preferences=load_preset_preferences(preference_path)
        with LOCK: previous=dict(PRESETS)
        result=[]; errors=list(STOCK_SYNC_ERRORS); found={}; fresh={}; failures={}; candidates=[]
        # Numeric stock prefixes now cross 99. Keep the original filename as a tie breaker.
        packages=sorted(LIB.glob('*.mvpreset'),key=lambda path: (
            re.sub(r'^[0-9]+',lambda m:m.group().zfill(12),path.name),path.name))
        for p in packages:
            identity=None
            try:
                identity=preset_identity(p.stat())
                entry=PRESET_CACHE.get(p)
                rejected=PRESET_FAILURES.get(p)
                if rejected and rejected[0]==identity:
                    raise ValueError(rejected[1])
                if entry and entry[0]==identity: m,handle_identity=entry[1:]
                else:
                    with p.open('rb') as source:
                        handle_identity=preset_identity(os.fstat(source.fileno()))
                        if identity!=preset_identity(p.stat()):
                            raise ValueError('Пакет изменился во время открытия')
                        m=read_preset(source,check_resources=True)
                        if handle_identity!=preset_identity(os.fstat(source.fileno())) or identity!=preset_identity(p.stat()):
                            raise ValueError('Пакет изменился во время чтения')
                    m['_revision']=':'.join(map(str,identity))
                # A renamed copy may still exist in an upgraded user's library.
                if m['id'] in RETIRED_PREVIEWS:
                    fresh[p]=(identity,m,handle_identity)
                    continue
                if m['id'].startswith('dlc-'):
                    raise ValueError('Установите дополнение через магазин')
                fresh[p]=(identity,m,handle_identity)
                candidates.append((p,m))
            except RetiredPresetError:
                # Old or user-modified retired files remain on disk but not in the catalog.
                continue
            except Exception as exc:
                message=str(exc); errors.append({'file':p.name,'error':message})
                # Cache deterministic archive/contract failures only, not transient
                # filesystem errors or a package being written at this moment.
                if identity is not None and isinstance(exc,(ValueError,KeyError,TypeError,zipfile.BadZipFile,NotImplementedError)) and 'изменился во время' not in message:
                    failures[p]=(identity,message)
        STORE_PUBLIC,paid=store_packs.collect(STORE_SNAPSHOT,PRESET_CACHE,read_preset,preset_identity)
        fresh.update(paid)
        candidates.extend((path,entry[1]) for path,entry in paid.items())
        winners={}
        for p,m in candidates:
            pid=m['id']
            preferred=previous[pid].name if pid in previous else preferences.get(pid)
            if pid not in winners or p.name==preferred: winners[pid]=p
        for p,m in candidates:
            pid=m['id']
            if winners[pid]!=p:
                errors.append({'file':p.name,'error':'Повторяющийся ID'}); continue
            found[pid]=p; result.append(m)
        PRESET_CACHE.clear(); PRESET_CACHE.update(fresh)
        PRESET_FAILURES.clear(); PRESET_FAILURES.update(failures)
        with LOCK: PRESETS.clear(); PRESETS.update(found)
        current={pid:p.name for pid,p in found.items()}
        if current!=preferences:
            try: save_preset_preferences(preference_path,current)
            except OSError: errors.append({'file':preference_path.name,'error':'Не удалось сохранить выбор пакетов между запусками'})
        return {'presets':result,'errors':errors}


def retire_audio_locked(session):
    # Invalidate the public session immediately, but keep an in-flight
    # private copy's source until the last copy has finished.
    j=AUDIO.pop(session,None)
    if j is None: return None
    j['retired']=True
    return j['tmp'] if not j.get('copies',0) else None


def release_audio(session):
    with LOCK: cleanup=retire_audio_locked(session)
    if cleanup is not None: shutil.rmtree(cleanup,ignore_errors=True)


def copy_audio_fallback(source,target):
    # Cross-volume fallback: stop on shutdown, preserve the original and
    # never remove an existing destination that we did not create.
    size=source.stat().st_size
    require_space(target.parent,size)
    created=False
    try:
        require_running()
        with source.open('rb') as inp,target.open('xb') as out:
            created=True
            copied=0
            while True:
                require_running()
                block=inp.read(1024*1024)
                if not block: break
                if out.write(block)!=len(block): raise OSError('Неполная запись аудиофайла')
                copied+=len(block)
            if copied!=size: raise ValueError('Исходный аудиофайл изменился при копировании')
        require_running()
    except BaseException:
        if created: target.unlink(missing_ok=True)
        raise


def copy_prepared_audio(session,target,frames=None,fps=60):
    with LOCK:
        require_running()
        j=AUDIO.get(session)
        if not j: raise ValueError('Музыкальный анализ недоступен. Загрузите песню заново.')
        n=(j['samples']+399)//400
        if j.get('normalized_written',0)!=n or (frames is not None and frames!=(n if fps==60 else (n+1)//2)):
            raise ValueError('Музыкальный анализ не завершён или не соответствует экспорту')
        source=j['tmp']/'input'
        if not source.is_file(): raise ValueError('Исходная музыка недоступна')
        j['last']=time.monotonic()
        j['copies']=j.get('copies',0)+1
    try:
        try: os.link(source,target)
        except OSError:
            copy_audio_fallback(source,target)
        return j['samples']/AUDIO_RATE
    finally:
        cleanup=None
        with LOCK:
            j['copies']-=1
            j['last']=time.monotonic()
            if j.get('retired') and not j['copies']: cleanup=j['tmp']
        if cleanup is not None: shutil.rmtree(cleanup,ignore_errors=True)


def copy_export_audio(session,target,frames,fps=60):
    return copy_prepared_audio(session,target,frames,fps)

def publish_no_replace(source,target):
    # Windows rename fails if destination exists; POSIX rename would overwrite.
    if os.name=='nt': os.rename(source,target)
    else: os.link(source,target)

def migrate_legacy_exports():
    for folder in OUT.glob('.sonomotion-export-*'):
        if not re.fullmatch(r'\.sonomotion-export-[a-z0-9_]{8}',folder.name) or folder.is_symlink() or not folder.is_dir(): continue
        try:
            items=list(folder.iterdir())
            if not items or any(p.is_symlink() or not p.is_file() or p.name not in {'audio','ffmpeg.log','progress.txt','output.mp4'} for p in items): continue
            recovery=EXPORT_WORK/('legacy-'+folder.name.removeprefix('.sonomotion-export-')+'-'+secrets.token_hex(4))
            folder.rename(recovery)
        except OSError:
            # An external player may hold the old file open. Do not destroy it.
            pass


def same_volume(source,target):
    return source.stat().st_dev==target.parent.stat().st_dev


def prepare_export_publication(source,target,job):
    # Work is always private. When the user selects another drive, copy
    # into a short-lived staging file on that drive, then publish atomically.
    if same_volume(source,target):
        return source
    size=source.stat().st_size
    require_space(target.parent,size)
    fd,name=tempfile.mkstemp(prefix='.sonomotion-pending-',suffix='.tmp',dir=target.parent)
    pending=Path(name)
    try:
        with os.fdopen(fd,'wb') as out,source.open('rb') as inp:
            if os.name=='nt':
                import ctypes
                if not ctypes.windll.kernel32.SetFileAttributesW(str(pending),2):
                    raise OSError('Не удалось скрыть временный файл')
            while True:
                require_running()
                if job.get('cancelled'): raise ValueError('Экспорт отменён')
                block=inp.read(1024*1024)
                if not block: break
                out.write(block)
            out.flush(); os.fsync(out.fileno())
        if pending.stat().st_size!=size: raise ValueError('Неполное сохранение MP4')
        return pending
    except BaseException:
        pending.unlink(missing_ok=True)
        raise


def remove_export_work(path):
    # Windows antivirus/indexer can briefly retain a closed file handle.
    for delay in (0,.05,.15,.4):
        if delay: time.sleep(delay)
        try: shutil.rmtree(path); return
        except FileNotFoundError: return
        except OSError: pass
    # The work directory is private even if an external handle persists.


def cancel_export(jid,j):
    with LOCK:
        if JOBS.get(jid) is not j: raise ValueError('Экспорт уже завершён')
        j['cancelled']=True
    try:
        if j['proc'].poll() is None: j['proc'].kill()
    except OSError:
        if j['proc'].poll() is None: raise
    with j['lock']:
        with LOCK:
            if JOBS.get(jid) is not j: return
        clean_job(j)
        with LOCK: JOBS.pop(jid,None)

def clean_job(j):
    try:
        if j['proc'].poll() is None: j['proc'].kill(); j['proc'].wait(timeout=5)
    except Exception: pass
    try:
        if j['proc'].stdin: j['proc'].stdin.close()
    except Exception: pass
    try: j['log'].close()
    except Exception: pass
    remove_export_work(j['tmp'])

EXPORT_WRITE_TIMEOUT=180

def write_export_batch(job,data):
    # Watch the actual encoder write, not browser heartbeats. The caller
    # holds the per-job lock; the watchdog uses only the global lock.
    with LOCK:
        if job.get('cancelled'): raise OSError('Экспорт отменён')
        job['write_started']=time.monotonic()
    try:
        if job['proc'].stdin.write(data)!=len(data):
            raise OSError('Неполная запись кадров')
        job['proc'].stdin.flush()
    finally:
        with LOCK:
            job.pop('write_started',None)
            if job.get('stalled'):
                raise TimeoutError('FFmpeg перестал принимать кадры')

def close_export_input(job):
    # Closing a buffered pipe can also wait on its reader. Use the same
    # watchdog as a frame write, but leave the existing muxer wait budget alone.
    with LOCK:
        if job.get('cancelled'): raise OSError('Экспорт отменён')
        job['write_started']=time.monotonic()
    try: job['proc'].stdin.close()
    finally:
        with LOCK:
            job.pop('write_started',None)
            if job.get('stalled'): raise TimeoutError('FFmpeg завис при завершении записи')

def stop_stalled_writers(now,timeout=EXPORT_WRITE_TIMEOUT):
    # Serialize the timeout flag and process kill against the completion of
    # a write, so a late watchdog cannot kill a subsequent batch.
    with LOCK:
        for job in JOBS.values():
            started=job.get('write_started')
            if started is None or now<started+timeout: continue
            job['stalled']=True
            try:
                if job['proc'].poll() is None: job['proc'].kill()
            except OSError:
                # Retry at the next tick if the OS did not stop the process.
                pass

def expire_jobs():
    while True:
        if SHUTTING_DOWN.wait(15): return
        stop_stalled_writers(time.monotonic())
        PLAYBACK.prune()
        with LOCK:
            expired=[]; expired_audio=[]
            for k,v in list(AUDIO.items()):
                if time.monotonic()-v['last']>300 and not v.get('copies',0):
                    cleanup=retire_audio_locked(k)
                    if cleanup is not None: expired_audio.append(cleanup)
            for k,v in list(JOBS.items()):
                if time.monotonic()-v['last']>180 and v['lock'].acquire(blocking=False):
                    JOBS.pop(k,None); expired.append(v)
        for path in expired_audio: shutil.rmtree(path,ignore_errors=True)
        for j in expired:
            try: clean_job(j)
            finally: j['lock'].release()

class HardwareEncodeFailed(ValueError): pass

def validate_finished_export(job,part):
    # An encoder may exit with code zero but produce a truncated or incorrectly
    # timed stream. Treat that as a GPU failure only after the caller has
    # joined the process; its finally block must clean the job before replying.
    # Never retry filesystem/publication errors or ambiguous network failures.
    try:
        verify_encoded_frames(job['tmp']/'progress.txt',job['n'])
        if not part.is_file() or part.stat().st_size<=0:
            raise ValueError('FFmpeg не создал видео')
        verify_mp4(part,job['n'],job['width'],job['height'],job.get('fps',60))
    except ValueError as e:
        if job.get('encoder','libx264')!='libx264':
            raise HardwareEncodeFailed('Аппаратный кодировщик создал некорректное видео') from e
        raise

class Handler(http.server.BaseHTTPRequestHandler):
    # Bounds idle headers and response writes; long upload operations
    # temporarily install their own larger timeout.
    timeout=15
    protocol_version='HTTP/1.0'
    def log_message(self,*args): pass
    def send(self,code,data,typ='application/json; charset=utf-8'):
        if not isinstance(data,bytes): data=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(code); self.send_header('Content-Type',typ); self.send_header('Content-Length',str(len(data))); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('X-Frame-Options','DENY'); self.end_headers(); self.wfile.write(data)
    def body_length(self,limit):
        n=int(self.headers.get('Content-Length','0'))
        if n<0 or n>limit: raise ValueError('Слишком большой файл')
        return n
    def receive_body(self,n,timeout,consume,*,idle=False):
        def accept(chunk):
            self._body_received+=len(chunk)
            consume(chunk)
        try:
            receive_upload(self.connection,self.rfile,n,timeout,require_running,accept,idle=idle)
        except (OSError,ValueError):
            self._body_read_failed=True
            raise
    def discard_rejected_upload(self,path):
        # Authorized, size-bounded uploads only. Drain outside all job locks
        # so the client receives the rejection instead of a reset while writing.
        limits={'/api/audio/prepare':MAX_UPLOAD,'/api/playback/prepare':MAX_UPLOAD,'/api/export/start':MAX_UPLOAD,'/api/import':256*1024*1024,'/api/export/frames':32*1024*1024,'/api/audio/analysis/write':324000}
        if path not in limits or self._body_read_failed or SHUTTING_DOWN.is_set(): return
        try: remaining=self.body_length(limits[path])-self._body_received
        except ValueError: return
        if remaining<=0: return
        if not discard_upload(self.connection,self.rfile,remaining,require_running):
            self.close_connection=True
    def get_body(self,limit):
        n=self.body_length(limit)
        timeout=self.connection.gettimeout()
        body=bytearray()
        try:
            self.receive_body(n,timeout if timeout is not None else 15,body.extend)
            return bytes(body)
        except TimeoutError as exc:
            raise ValueError('Передача данных прервана. Повторите запрос.') from exc
    def read_export_upload(self,job):
        # A timed BufferedReader becomes unusable after a timeout. A nonblocking
        # read1 first consumes already-buffered HTTP bytes; select only waits
        # when the socket and buffer are empty. Cancellation is polled on every
        # iteration, independently of Winsock shutdown behavior.
        n=self.body_length(32*1024*1024)
        old_timeout=self.connection.gettimeout()
        deadline=time.monotonic()+EXPORT_WRITE_TIMEOUT
        body=bytearray()
        with LOCK:
            if job.get('cancelled'): raise ValueError('Экспорт отменён')
            job['upload_socket']=self.connection
        try:
            self.connection.setblocking(False)
            while True:
                require_running()
                with LOCK:
                    if job.get('cancelled'): raise ValueError('Экспорт отменён')
                if len(body)==n: return bytes(body)
                remaining=deadline-time.monotonic()
                if remaining<=0: raise TimeoutError('Истекло время передачи кадров')
                try: chunk=self.rfile.read1(min(n-len(body),1024*1024))
                except BlockingIOError: chunk=b''
                if chunk:
                    self._body_received+=len(chunk)
                    body.extend(chunk)
                    continue
                # read1 returns b'' both at EOF and when no data is available.
                # MSG_PEEK distinguishes those cases without consuming data.
                try:
                    if not self.connection.recv(1,socket.MSG_PEEK): raise ValueError('Неполные данные')
                except BlockingIOError: pass
                select.select([self.connection],[],[],min(.2,remaining))
        except (OSError,ValueError):
            self._body_read_failed=True
            raise
        finally:
            with LOCK:
                if job.get('upload_socket') is self.connection:
                    job.pop('upload_socket',None)
            self.connection.settimeout(old_timeout)

    def save_body(self,path,limit):
        n=self.body_length(limit)
        if not n: raise ValueError('Пустой аудиофайл')
        require_space(path.parent,n)
        try:
            with open(path,'wb') as out:
                def write(chunk):
                    if out.write(chunk)!=len(chunk): raise OSError('Неполная запись файла')
                self.receive_body(n,EXPORT_WRITE_TIMEOUT,write,idle=True)
        except TimeoutError as exc:
            raise ValueError('Передача файла прервана. Повторите загрузку.') from exc
    def send_asset(self,z,asset,stock_id=None):
        info=z.getinfo(asset); size=info.file_size
        if size>MAX_ASSET or info.flag_bits&1 or Path(asset).suffix.lower() not in ASSET_TYPES:
            raise ValueError('Недопустимый ресурс')
        decoded = None
        if stock_id and z.comment == protected_content.ART_MAGIC:
            decoded = protected_content.artwork(z.read(info),stock_id,asset)
            size = len(decoded)
        range_value=self.headers.get('Range')
        bounds=byte_range(range_value,size)
        if bounds is None:
            self.send_response(416); self.send_header('Content-Range',f'bytes */{size}'); self.send_header('Content-Length','0'); self.end_headers(); return
        start,end=bounds
        with (io.BytesIO(decoded) if decoded is not None else z.open(info)) as stream:
            if start: stream.seek(start)
            self.send_response(206 if range_value else 200)
            self.send_header('Content-Type',ASSET_TYPES[Path(asset).suffix.lower()])
            self.send_header('Content-Length',str(end-start+1)); self.send_header('Accept-Ranges','bytes')
            self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff')
            if range_value: self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
            self.end_headers(); remaining=end-start+1
            try:
                while remaining:
                    chunk=stream.read(min(remaining,256*1024))
                    if not chunk: break
                    self.wfile.write(chunk); remaining-=len(chunk)
            except (ConnectionError,TimeoutError): self.close_connection=True
    def authorized(self):
        # HTTP headers can contain Latin-1; compare_digest only accepts ASCII strings.
        token=self.headers.get('X-MVS-Token','')
        return token.isascii() and secrets.compare_digest(token,TOKEN)
    def allowed_host(self):
        return self.headers.get('Host') == f'127.0.0.1:{self.server.server_address[1]}'
    def local_request(self):
        # Browser requests must originate in this exact instance. CLI and
        # desktop health checks do not always send browser metadata.
        if WEB_SESSION:
            expected = f'SonoSession{self.server.server_address[1]}={WEB_SESSION}'
            cookies = self.headers.get_all('Cookie', [])
            if len(cookies)!=1 or not cookies[0].isascii() or not any(
                    secrets.compare_digest(item.strip(),expected) for item in cookies[0].split(';')):
                return False
        return (self.allowed_host() and self.headers.get('Origin') in (None,'http://'+self.headers['Host'])
                and self.headers.get('Sec-Fetch-Site') in (None,'same-origin','none'))

    def do_GET(self):
        if not self.local_request(): return self.send(403,{'error':'Forbidden host'})
        try:
            path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
            if path=='/api/info':
                decode,encode,reason=ffmpeg_status()
                return self.send(200,{'token':TOKEN,'ffmpeg':encode,'audioDecode':decode,'ffmpegError':reason,'folder':str(LIB),'output':str(load_output_folder()),'outputSettings':load_output_settings(),'uiPreferences':load_ui_preferences(),'previewVolume':load_preview_volume(),'advancedPreferences':load_advanced_preferences(),'threadBudgets':thread_budgets(),'version':'0.2','fontCatalog':font_catalog()})
            if path.startswith('/fonts/'):
                name=path.removeprefix('/fonts/')
                if not name.endswith('.ttf') or name[:-4] not in FONT_FILES:return self.send(404,{'error':'Font not found'})
                font=ROOT/'web'/'fonts'/name
                if not font.is_file():return self.send(404,{'error':'Font not installed'})
                return self.send(200,font.read_bytes(),'font/ttf')
            if path.startswith('/playback/'):
                key=path.removeprefix('/playback/')
                try:
                    with PLAYBACK.open(key) as (stream,size):
                        requested=self.headers.get('Range')
                        bounds=byte_range(requested,size)
                        if bounds is None:
                            self.send_response(416); self.send_header('Content-Range',f'bytes */{size}'); self.send_header('Content-Length','0'); self.end_headers(); return
                        start,end=bounds
                        stream.seek(start)
                        self.send_response(206 if requested else 200)
                        self.send_header('Content-Type','audio/mpeg')
                        self.send_header('Content-Length',str(end-start+1))
                        self.send_header('Accept-Ranges','bytes')
                        self.send_header('Cache-Control','no-store')
                        self.send_header('Cross-Origin-Resource-Policy','same-origin')
                        self.send_header('X-Content-Type-Options','nosniff')
                        if requested: self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
                        self.end_headers()
                        remaining=end-start+1
                        try:
                            while remaining:
                                chunk=stream.read(min(remaining,256*1024))
                                if not chunk: break
                                self.wfile.write(chunk); remaining-=len(chunk)
                        except (ConnectionError,TimeoutError): self.close_connection=True
                        return
                except FileNotFoundError: return self.send(404,{'error':'Копия воспроизведения недоступна'})
            if path.startswith('/api/store-preview/'):
                slug=path.removeprefix('/api/store-preview/')
                if not any(p['id']==slug and p['preview'] for p in STORE_PUBLIC['packs']):
                    return self.send(404,{'error':'No preview'})
                folder=Path(sys.executable).parent if getattr(sys,'frozen',False) else ROOT
                try:
                    with zipfile.ZipFile(folder/'store-previews.zip') as z: return self.send_asset(z,slug+'.mp4')
                except (OSError,KeyError,zipfile.BadZipFile):
                    return self.send(404,{'error':'No preview'})
            if path=='/api/store': return self.send(200,STORE_PUBLIC)
            if path=='/api/presets': return self.send(200,scan())
            if path.startswith('/asset/'):
                _,_,pid,asset=path.split('/',3)
                with PRESET_LOCK:
                    with LOCK: p=PRESETS.get(pid)
                    entry=PRESET_CACHE.get(p)
                if not p or not entry or not valid_path(asset): return self.send(404,{'error':'Нет ресурса'})
                identity,m,handle_identity=entry
                revision=urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get('rev',[''])[0]
                if (revision and revision!=m['_revision']) or not p.is_file() or preset_identity(p.stat())!=identity:
                    return self.send(409,{'error':'Пресет изменился. Обновите каталог.'})
                if asset not in m.get('assets',[]): return self.send(404,{'error':'Нет ресурса'})
                # Read the exact opened archive, not a second lookup of its path.
                with p.open('rb') as source:
                    if preset_identity(p.stat())!=identity or preset_identity(os.fstat(source.fileno()))!=handle_identity:
                        return self.send(409,{'error':'Пресет изменился. Обновите каталог.'})
                    with PRESET_LOCK:
                        if pid.startswith('dlc-') and PRESET_CACHE.get(p) is not entry:
                            return self.send(409,{'error':'Обновите каталог'})
                        archive=store_packs.asset_source(STORE_SNAPSHOT,source,pid)
                    with archive, zipfile.ZipFile(archive) as z: return self.send_asset(z,asset,pid if not pid.startswith("dlc-") else None)
            name=path.lstrip('/') or 'index.html'
            if name not in STATIC_TYPES: return self.send(404,{'error':'Не найдено'})
            # Source checkout can run without build-time Pillow; the installed
            # package always contains the generated PNG (checked in packaging).
            asset=ROOT/'web'/name
            if name=='sonomotion.png' and not asset.is_file() and not getattr(sys,'frozen',False):
                return self.send(200,(ROOT/'web'/'sonomotion-source.webp').read_bytes(),'image/webp')
            return self.send(200,protected_content.verified_web(asset),STATIC_TYPES[name])
        except (ConnectionError,TimeoutError):
            self.close_connection=True
        except Exception as e: self.send(400,{'error':str(e)})
    def do_POST(self):
        self._body_received=0; self._body_read_failed=False
        if not self.local_request() or not self.authorized(): return self.send(403,{'error':'Запрещено'})
        try:
            u=urllib.parse.urlsplit(self.path); q=urllib.parse.parse_qs(u.query)
        except ValueError:
            return self.send(400,{'error':'Неверный адрес запроса'})
        try:
            require_running()
            if u.path=='/api/snapshot':
                if q: raise ValueError('Неверные параметры снимка')
                data=self.get_body(20*1024*1024)
                if len(data)<33 or data[:8]!=b'\x89PNG\r\n\x1a\n' or data[12:16]!=b'IHDR' or data[-12:]!=b'\x00\x00\x00\x00IEND\xaeB\x60\x82':
                    raise ValueError('Неверный PNG')
                width=int.from_bytes(data[16:20],'big'); height=int.from_bytes(data[20:24],'big')
                if not (1<=width<=1920 and 1<=height<=1920): raise ValueError('Неверный размер PNG')
                folder=checked_output_folder(str(load_output_folder()))
                name='SONOMOTION_'+time.strftime('%Y%m%d_%H%M%S')+'_'+secrets.token_hex(4)+'.png'
                fd,temp=tempfile.mkstemp(prefix='.sonomotion-snapshot-',suffix='.tmp',dir=folder)
                pending=Path(temp)
                try:
                    with os.fdopen(fd,'wb') as stream: stream.write(data); stream.flush(); os.fsync(stream.fileno())
                    publish_no_replace(pending,folder/name)
                finally: pending.unlink(missing_ok=True)
                return self.send(200,{'file':name})
            if u.path=='/api/output-folder':
                if q: raise ValueError('Неверные параметры папки')
                values=json.loads(self.get_body(128*1024).decode('utf-8'))
                if not isinstance(values,dict) or set(values)!={'path'}: raise ValueError('Неверные параметры папки')
                with START_LOCK:
                    with LOCK:
                        if JOBS: raise ValueError('Нельзя менять папку во время экспорта')
                    output=str(save_output_folder(values['path']))
                return self.send(200,{'output':output})
            if u.path=='/api/advanced-preferences':
                if q: raise ValueError('Неверные параметры настроек')
                return self.send(200,save_advanced_preferences(json.loads(self.get_body(8192).decode('utf-8'))))
            if u.path=='/api/preview-volume':
                if self.body_length(0) or set(q)!={'volume'} or len(q['volume'])!=1 or not re.fullmatch(r'(?:[0-9]|[1-9][0-9]|100)',q['volume'][0]):
                    raise ValueError('Неверная громкость предпросмотра')
                return self.send(200,{'volume':save_preview_volume(int(q['volume'][0]))})
            if u.path=='/api/ui-preferences':
                if self.body_length(0) or set(q)!={'language','theme'} or any(len(v)!=1 for v in q.values()):
                    raise ValueError('Неверные настройки интерфейса')
                return self.send(200,save_ui_preferences({k:v[0] for k,v in q.items()}))
            if u.path=='/api/output-settings':
                if self.body_length(0) or not {'aspect','resolution'}<=set(q)<= {'aspect','resolution','fps','quality'} or any(len(v)!=1 for v in q.values()):
                    raise ValueError('Неверные настройки видео')
                return self.send(200,save_output_settings({k:v[0] for k,v in q.items()}))
            if u.path=='/api/playback/prepare':
                exe=ffmpeg()
                if not exe: raise ValueError('FFmpeg не найден')
                session=q.get('audio_session',[''])[0]
                if session:
                    if self.body_length(MAX_UPLOAD): raise ValueError('Нельзя одновременно передавать файл и ID анализа')
                    save=lambda path:copy_prepared_audio(session,path)
                else:
                    save=lambda path:self.save_body(path,MAX_UPLOAD)
                key=PLAYBACK.prepare(exe,save,AUDIO_LIMIT,prepared=bool(session))
                try: return self.send(200,{'id':key,'url':'/playback/'+key})
                except Exception:
                    PLAYBACK.release(key)
                    raise
            if u.path in ('/api/playback/release','/api/playback/touch'):
                key=q.get('id',[''])[0]
                if u.path.endswith('/release'):
                    PLAYBACK.release(key)
                    return self.send(200,{'ok':True})
                return self.send(200,{'ok':PLAYBACK.touch(key)})
            if u.path=='/api/audio/prepare':
                exe=ffmpeg()
                if not exe: raise ValueError('FFmpeg не найден')
                if not AUDIO_LOCK.acquire(blocking=False): raise ValueError('Подготовка другой песни ещё выполняется')
                tmp=None; aid=None
                try:
                    replace=q.get('replace',[''])[0]
                    with LOCK:
                        if replace:
                            previous=AUDIO.get(replace)
                            if len(AUDIO)!=1 or not previous or previous.get('normalized_written',0)!=(previous['samples']+399)//400:
                                raise ValueError('Предыдущая песня недоступна или другая замена уже выполняется')
                            previous['last']=time.monotonic()
                        elif AUDIO: raise ValueError('Предыдущий анализ ещё не завершён')
                    tmp=Path(tempfile.mkdtemp(prefix='sonomotion-audio-'))
                    self.save_body(tmp/'input',MAX_UPLOAD)
                    limit=decode_limit(tmp,AUDIO_LIMIT)
                    cmd=[exe,'-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','file,pipe','-format_whitelist',AUDIO_FORMATS,'-i',str(tmp/'input'),'-map','0:a:0','-vn','-ac','1','-ar',str(AUDIO_RATE),'-t',str(limit+1),'-f','f32le','-y',str(tmp/'pcm')]
                    timeout=max(300,min(1800,limit//12))
                    run_audio_decoder(cmd,timeout)
                    size=(tmp/'pcm').stat().st_size
                    if not size or size%4: raise ValueError('Пустая или повреждённая песня')
                    if size>limit*AUDIO_RATE*4:
                        raise ValueError('Длительность превышает 6 часов' if limit==AUDIO_LIMIT else f'Для этой песни недостаточно свободного места (доступно около {limit//60} мин)')
                    rescue_quiet_downmix(tmp,cmd,size,timeout)
                    # Retain the bounded original upload for repeated exports in this session.
                    require_space(tmp,analysis_size(size//4))
                    with LOCK:
                        require_running()
                        aid=secrets.token_hex(16)
                        AUDIO[aid]={'tmp':tmp,'samples':size//4,'last':time.monotonic()}
                    self.send(200,{'id':aid,'samples':size//4,'rate':AUDIO_RATE,'duration':size/4/AUDIO_RATE})
                except Exception:
                    if aid: release_audio(aid)
                    elif tmp: shutil.rmtree(tmp,ignore_errors=True)
                    raise
                finally: AUDIO_LOCK.release()
                return
            if u.path in ('/api/audio/analysis/write','/api/audio/analysis/read','/api/audio/touch'):
                aid=q.get('id',[''])[0]
                # Validate before receiving the body; never hold the global lock
                # across a potentially stalled socket read.
                with LOCK:
                    j=AUDIO.get(aid)
                    if not j: raise ValueError('Анализ недоступен')
                    j['last']=time.monotonic()
                    if u.path.endswith('/touch'): operation='touch'
                    else:
                        operation='write' if u.path.endswith('/write') else 'read'
                        n=(j['samples']+399)//400
                        start,count=int(q['start'][0]),int(q['count'][0])
                        phase=q.get('phase',[''])[0]
                        if phase not in ('raw','normalized') or start<0 or start>=n or start%600 or count!=min(600,n-start):
                            raise ValueError('Неверный диапазон анализа')
                        length=count*135*4
                if operation=='touch': return self.send(200,{'ok':True})
                if operation=='write':
                    old_timeout=self.connection.gettimeout()
                    self.connection.settimeout(EXPORT_WRITE_TIMEOUT)
                    try: data=self.get_body(length)
                    finally: self.connection.settimeout(old_timeout)
                    if len(data)!=length: raise ValueError('Неполные данные анализа')
                    with LOCK:
                        if AUDIO.get(aid) is not j: raise ValueError('Анализ недоступен')
                        field='raw_written' if phase=='raw' else 'normalized_written'
                        if start!=j.get(field,0) or (phase=='normalized' and j.get('raw_written',0)!=n):
                            raise ValueError('Неверная последовательность анализа')
                        path=j['tmp']/'analysis'
                        if phase=='raw': require_space(j['tmp'],length)
                        with path.open('r+b' if path.exists() else 'wb') as out:
                            out.seek(start*135*4)
                            if out.write(data)!=length: raise OSError('Неполная запись анализа')
                        j[field]=start+count
                        j['last']=time.monotonic()
                        if phase=='normalized' and start+count==n:
                            (j['tmp']/'pcm').unlink(missing_ok=True)
                    return self.send(200,{'written':start+count})
                with LOCK:
                    if AUDIO.get(aid) is not j: raise ValueError('Анализ недоступен')
                    if phase=='raw':
                        if j.get('raw_written',0)!=n or start!=j.get('normalized_written',0):
                            raise ValueError('Исходный блок анализа недоступен')
                    elif j.get('normalized_written',0)!=n:
                        raise ValueError('Анализ ещё не готов')
                    with (j['tmp']/'analysis').open('rb') as inp:
                        inp.seek(start*135*4); data=inp.read(length)
                    j['last']=time.monotonic()
                    if len(data)!=length: raise ValueError('Неполный блок анализа')
                return self.send(200,data,'application/octet-stream')
            if u.path in ('/api/audio/chunk','/api/audio/release'):
                aid=q.get('id',[''])[0]
                if u.path.endswith('/release'):
                    release_audio(aid)
                    return self.send(200,{'ok':True})
                with LOCK:
                    j=AUDIO.get(aid)
                    if not j: raise ValueError('Аудиоданные недоступны')
                    start,count=int(q['start'][0]),int(q['count'][0])
                    if start<0 or count<1 or count>240000 or start+count>j['samples']: raise ValueError('Неверный диапазон аудио')
                    j['last']=time.monotonic()
                    with open(j['tmp']/'pcm','rb') as f:
                        f.seek(start*4); chunk=f.read(count*4)
                if len(chunk)!=count*4: raise ValueError('Неполные аудиоданные')
                return self.send(200,chunk,'application/octet-stream')
            if u.path=='/api/open-folder':
                is_output=q.get('kind',[''])[0]=='output'
                folder=checked_output_folder(str(load_output_folder())) if is_output else LIB
                if sys.platform=='win32': os.startfile(str(folder))
                else: subprocess.Popen(['xdg-open',str(folder)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
                return self.send(200,{'ok':True,'output':str(folder)} if is_output else {'ok':True})
            if u.path=='/api/import':
                name=q.get('name',['new.mvpreset'])[0]
                if (Path(name).name != name or any(char in name for char in '/\\:')
                        or any(ord(char) < 32 for char in name)):
                    raise ValueError('Неверное имя файла')
                extension = Path(name).suffix.lower()
                video = extension in ('.mp4', '.webm')
                if not video and not name.endswith('.mvpreset'):
                    raise ValueError('Выберите пакет .mvpreset, видео MP4 или WebM')
                preset_id = 'video-' + secrets.token_hex(8) if video else None
                p = LIB / (preset_id + '.mvpreset' if video else name)
                if p.exists() or p.is_symlink(): raise ValueError('Файл с таким именем уже существует')
                fd,temporary=tempfile.mkstemp(prefix='.import-',suffix='.pending',dir=LIB)
                os.close(fd); pending=Path(temporary)
                try:
                    if video:
                        size = self.body_length(MAX_ASSET)
                        if not size:
                            raise ValueError('Пустой видеофайл')
                        require_space(LIB, size * 2 + 64 * 1024)
                        with tempfile.TemporaryDirectory(prefix='.video-import-', dir=LIB) as space:
                            source = Path(space) / ('source' + extension)
                            self.save_body(source, MAX_ASSET)
                            title = Path(name).stem.strip()[:160] or 'Видеофон'
                            write_video_preset(source, pending, preset_id, title)
                    else:
                        self.save_body(pending,256*1024*1024)
                    manifest=read_preset(pending,check_resources=True)
                    if manifest['id'].startswith('dlc-'):
                        raise ValueError('Установите дополнение через магазин')
                    with PRESET_LOCK:
                        current=scan()
                        if any(x['id']==manifest['id'] for x in current['presets']):
                            raise ValueError('Пресет с таким ID уже существует')
                        # Atomic no-clobber publication on the same filesystem.
                        try: publish_no_replace(pending,p)
                        except FileExistsError: raise ValueError('Файл с таким именем уже существует')
                        r=scan()
                    if video:
                        r['imported_video'] = manifest['id']
                    return self.send(200,r)
                finally: pending.unlink(missing_ok=True)
            if u.path=='/api/export/start':
                pid=q.get('preset',[''])[0]
                if pid.startswith('dlc-'):
                    with PRESET_LOCK:
                        scan()
                        if pid not in PRESETS: raise ValueError('Дополнение недоступно')
                exe=ffmpeg()
                _,encode,reason=ffmpeg_status()
                if not exe or not encode: raise ValueError(reason or 'FFmpeg недоступен')
                w,h=int(q['w'][0]),int(q['h'][0]); n=int(q['frames'][0]); title=q.get('title',['Видео'])[0]
                fps=int(q.get('fps',['60'])[0]); quality=q.get('quality',['high'])[0]
                if fps not in (30,60) or quality not in ('standard','high','maximum') or (w,h) not in [(1280,720),(1920,1080),(720,1280),(1080,1920),(720,720),(1080,1080),(720,900),(1080,1350)] or not 1<=n<=fps*60*60*6: raise ValueError('Неверные параметры экспорта')
                if not START_LOCK.acquire(blocking=False): raise ValueError('Другой экспорт уже выполняется')
                tmp=None; log=None; proc=None
                try:
                    with LOCK:
                        require_running()
                        if JOBS: raise ValueError('Другой экспорт уже выполняется')
                    destination=checked_output_folder(str(load_output_folder()))
                    # Detect unavailable/read-only destination before encoding.
                    with tempfile.NamedTemporaryFile(prefix='.sonomotion-check-',dir=destination): pass
                    tmp=Path(tempfile.mkdtemp(prefix='job-',dir=EXPORT_WORK))
                    session=q.get('audio_session',[''])[0]
                    if session:
                        if self.body_length(MAX_UPLOAD): raise ValueError('Нельзя одновременно передавать файл и ID анализа')
                        copy_export_audio(session,tmp/'audio',n,fps)
                    else: self.save_body(tmp/'audio',MAX_UPLOAD)
                    require_space(tmp,8*1024*1024)
                    safe=re.sub(r'[<>:"/\\|?*\x00-\x1f]','_',title).strip(' .')[:70] or 'Видео'
                    target=destination/(safe+'_'+time.strftime('%Y%m%d_%H%M%S')+'_'+secrets.token_hex(2)+'.mp4'); log=open(tmp/'ffmpeg.log','wb')
                    requested=q.get('encoder',['auto'])[0]
                    prefs=load_advanced_preferences()
                    policy=q.get('threads',[prefs.get('threads','auto')])[0]
                    if requested not in ('auto','cpu',*HARDWARE_ENCODERS) or policy not in ('auto','quiet','fast'):
                        raise ValueError('Неверный режим кодирования')
                    mode=requested if 'encoder' in q else prefs.get('encoder','auto')
                    if prefs['hardware']=='cpu': mode='cpu'
                    encoder=select_video_encoder(exe,w,h,fps,quality,mode)
                    workers=cpu_threads(policy,encoder!='libx264')
                    pixel='yuv420p' if encoder=='libx264' else 'nv12'
                    cmd=[exe,'-hide_banner','-loglevel','error','-nostdin','-progress',str(tmp/'progress.txt'),'-nostats','-filter_threads',str(workers),'-threads','1','-f','image2pipe','-framerate',str(fps),'-vcodec','mjpeg','-i','pipe:0','-protocol_whitelist','file,pipe','-format_whitelist',AUDIO_FORMATS,'-i',str(tmp/'audio'),'-map','0:v:0','-map','1:a:0','-vf',f'scale={w}:{h}:flags=fast_bilinear,format={pixel}',*video_encoder_options(encoder,w,h,fps,quality,policy),'-r',str(fps),'-c:a','aac','-b:a','192k','-movflags','+faststart','-t',f'{n/fps:.9f}','-y',str(tmp/'output.mp4')]
                    with LOCK:
                        require_running()
                        proc=subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=log,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
                        jid=secrets.token_hex(16)
                        job={'proc':proc,'tmp':tmp,'log':log,'target':target,'n':n,'width':w,'height':h,'fps':fps,'encoder':encoder,'written':0,'last':time.monotonic(),'lock':threading.Lock()}
                        JOBS[jid]=job
                except Exception:
                    if proc is not None: clean_job({'proc':proc,'tmp':tmp,'log':log})
                    else:
                        if log: log.close()
                        if tmp: remove_export_work(tmp)
                    raise
                finally: START_LOCK.release()
                try: return self.send(200,{'id':jid,'encoder':encoder,'workers':workers})
                except Exception:
                    # No client received the job identifier; do not retain the encoder.
                    try: cancel_export(jid,job)
                    except (ValueError,OSError): pass
                    raise
            if u.path.startswith('/api/export/'):
                action=u.path.rsplit('/',1)[1]; jid=q.get('id',[''])[0]
                with LOCK:
                    j=JOBS.get(jid)
                    if j and action=='touch': j['last']=time.monotonic()
                if j and action=='touch': return self.send(200,{'ok':True})
                if not j: raise ValueError('Экспорт не найден')
                if action=='cancel':
                    cancel_export(jid,j)
                    return self.send(200,{'ok':True})
                with j['lock']:
                    with LOCK:
                        if JOBS.get(jid) is not j: raise ValueError('Экспорт уже завершён')
                        if j.get('cancelled'): raise ValueError('Экспорт отменён')
                    j['last']=time.monotonic()
                    if action=='frames':
                        # A disconnected or stalled sender must not hold the
                        # per-job lock forever while supplying a frame batch.
                        self.body_length(32*1024*1024)
                        try: data=self.read_export_upload(j)
                        except (OSError,ValueError):
                            clean_job(j)
                            with LOCK: JOBS.pop(jid,None)
                            if j.get('cancelled'): raise ValueError('Экспорт отменён')
                            raise ValueError('Передача кадров прервана. Запустите экспорт заново.')
                        count=int(q['count'][0]); start=int(q['start'][0])
                        if count<1 or count>30 or start!=j['written'] or start+count>j['n']: raise ValueError('Неверная последовательность кадров')
                        validate_frames(data,count,j['width'],j['height'])
                        require_space(j['tmp'],max(8*1024*1024,len(data)*2))
                        try: write_export_batch(j,data)
                        except OSError:
                            msg=ffmpeg_error_tail(j['tmp']/'ffmpeg.log')
                            clean_job(j)
                            with LOCK: JOBS.pop(jid,None)
                            if j.get('cancelled'): raise ValueError('Экспорт отменён')
                            if j.get('stalled'): raise ValueError('FFmpeg перестал принимать кадры. Запустите экспорт заново.')
                            if j.get('encoder','libx264')!='libx264':
                                return self.send(400,{'error':'Аппаратный кодировщик остановился','code':'hardware_encode_failed'})
                            raise ValueError('FFmpeg остановился: '+msg)
                        if j.get('cancelled'): raise ValueError('Экспорт отменён')
                        j['written']+=count; return self.send(200,{'written':j['written']})
                    if action=='finish':
                        if j['written']!=j['n']: raise ValueError('Не все кадры переданы')
                        pending=None
                        try:
                            part=j['tmp']/'output.mp4'
                            size=part.stat().st_size if part.exists() else 0
                            finish_timeout=max(180,min(1800,60+math.ceil(size/(8*1024*1024))))
                            close_export_input(j); rc=j['proc'].wait(timeout=finish_timeout); j['log'].close()
                            if j.get('cancelled'): raise ValueError('Экспорт отменён')
                            if rc:
                                if j.get('encoder','libx264')!='libx264':
                                    raise HardwareEncodeFailed('Аппаратный кодировщик остановился')
                                raise ValueError('FFmpeg: '+ffmpeg_error_tail(j['tmp']/'ffmpeg.log'))
                            validate_finished_export(j,part)
                            pending=prepare_export_publication(part,j['target'],j)
                            with LOCK:
                                require_running()
                                if j.get('cancelled'): raise ValueError('Экспорт отменён')
                                if pending!=part and os.name=='nt':
                                    import ctypes
                                    if not ctypes.windll.kernel32.SetFileAttributesW(str(pending),128):
                                        raise OSError('Не удалось подготовить итоговый файл')
                                try: publish_no_replace(pending,j['target'])
                                except FileExistsError: raise ValueError('Видео с таким именем уже существует')
                                filename=j['target'].name
                                JOBS.pop(jid,None)
                        finally:
                            try:
                                if pending is not None and pending!=part: pending.unlink(missing_ok=True)
                            finally:
                                clean_job(j)
                                with LOCK: JOBS.pop(jid,None)
                        return self.send(200,{'file':filename})
            self.send(404,{'error':'Не найдено'})
        except ConnectionError:
            self.close_connection=True
        except Exception as e:
            self.discard_rejected_upload(u.path)
            try:
                self.send(400,{'error':str(e),'code':'hardware_encode_failed'} if isinstance(e,HardwareEncodeFailed) else {'error':str(e)})
            except (ConnectionError,TimeoutError):
                self.close_connection=True

def shutdown_runtime(timeout=5):
    # Cancel under the same lock as process registration and publication.
    # Kill first, never close a pipe or delete a work folder while its
    # request still owns the per-job lock.
    deadline=time.monotonic()+timeout
    with LOCK:
        SHUTTING_DOWN.set()
        jobs=list(JOBS.items())
        for _,job in jobs:
            job['cancelled']=True
        processes=set(DECODERS)|{job['proc'] for _,job in jobs}
        sessions=list(AUDIO)
    for proc in processes:
        try:
            if proc.poll() is None: proc.kill()
        except OSError: pass
    try:
        PLAYBACK.close(wait=max(0, deadline-time.monotonic()))
    finally:
        # An error stopping playback cannot skip cleanup for other jobs.
        for jid, job in jobs:
            if not job['lock'].acquire(timeout=max(0, deadline-time.monotonic())):
                continue
            try:
                with LOCK:
                    if JOBS.get(jid) is not job:
                        continue
                    JOBS.pop(jid)
                clean_job(job)
            finally:
                job['lock'].release()
        for aid in sessions:
            release_audio(aid)
        # Let a cancelled decoder's finally block remove its private directory.
        if AUDIO_LOCK.acquire(timeout=max(0, deadline-time.monotonic())):
            AUDIO_LOCK.release()


def run_application():
    if getattr(sys,'frozen',False) and '--self-test' not in sys.argv:
        if '--desktop-child' not in sys.argv or not WEB_SESSION:
            raise SystemExit('Запустите SONOMOTION.exe вместо отдельного движка.')
    init(); scan(); s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler); port=s.server_address[1]
    url=f'http://127.0.0.1:{port}/'; print(url,flush=True)
    threading.Thread(target=expire_jobs,daemon=True).start()
    if '--self-test' in sys.argv:
        assert (ROOT/'web'/'index.html').is_file() and len(scan()['presets'])>=15
        decode,encode,reason=ffmpeg_status()
        if not decode or not encode: raise RuntimeError(reason)
        smoke_encode(ffmpeg())
        s.server_close(); return
    if '--desktop-child' in sys.argv:
        # Closing the desktop launcher closes its stdin pipe, including on crash.
        def watch_desktop():
            try:
                if '--store-child' not in sys.argv:
                    sys.stdin.read(1)
                    return
                for line in sys.stdin.buffer:
                    try:
                        sync_store(line)
                        print('store-ok',flush=True)
                    except Exception:
                        print('store-error',flush=True)
            finally: s.shutdown()
        threading.Thread(target=watch_desktop,daemon=True).start()
    elif '--no-browser' not in sys.argv: webbrowser.open(url)
    try: s.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        try: shutdown_runtime()
        finally: s.server_close()
def main():
    try:
        with profile_lock(HOME):
            run_application()
    except ProfileBusy as exc:
        report_profile_busy(exc,sys.stderr)
        raise SystemExit(2) from None


if __name__=='__main__': main()
