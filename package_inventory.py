"""Inventory the actual portable payload; not a redistribution clearance."""
import hashlib
import base64
import json
from pathlib import Path, PurePosixPath
import sys
import os
import tempfile
import zipfile
from windows_payload import DESKTOP_REQUIRED, verify_desktop_payload, verify_windows_executable
import candidate_bundle
from release_guard import check_release
from server import read_preset
from make_presets import COLLECTION_ASSETS
from collect_notices import FFMPEG_BUILD_ORIGINS, FFMPEG_LICENSE_NAME, ffmpeg_upstream_identity, REQUIRED_NOTICE_PACKAGES, NOTICE_SCHEMA

MANIFEST = 'PACKAGE-INVENTORY.json'
STOCK = {'01-stage':'stage','02-sunset':'sunset','03-walk':'walk','04-club':'club',
         '05-halo':'halo','06-hud':'hud','07-miami':'miami','08-avatar':'avatar',
         '08b-boombox':'boombox','09-cassette':'cassette','10-glitch':'glitch',
         '11-paper':'paper','12-prism':'prism','14-lake':'lake','15-christmas':'christmas','16-snow-forest':'snowForest','17-backstage':'backstage','18-electric':'electric','19-dark-waters':'darkWaters','20-white-relief':'whiteRelief','21-amber-tunnel':'amberTunnel','22-silver-orbit':'silverOrbit','23-chrome-dj':'chromeDj','24-turbine-corridor':'turbineCorridor','25-night-drive':'nightDrive','28-moonlit-resonance':'moonlitResonance','29-alpine-resonance':'alpineResonance','30-storm-haze':'stormHaze','31-mystic-candle':'mysticCandle','32-blue-rock':'blueRock','33-neon-hex':'neonHex','34-retro-lights':'retroLights','35-sunset-vinyl':'sunsetVinyl','36-crimson-vinyl':'crimsonVinyl','37-cyan-crowd':'cyanCrowd','38-violet-orbit':'violetOrbit','39-santa-beat':'santaBeat','40-digital-floor':'digitalFloor','41-alien-chamber':'alienChamber','42-film-dolls':'filmDolls','43-neon-dance':'neonDance','44-thunder-letters':'thunderLetters','45-beam-title':'beamTitle','46-violet-tree':'violetTree','47-ink-sakura':'inkSakura','48-film-projector':'filmProjector','49-moon-wolf':'moonWolf','50-ice-dragon':'iceDragon','51-shattered-world':'shatteredWorld','52-sakura-katana':'sakuraKatana','53-moon-mountains':'moonMountains','54-silk-echo':'silkEcho','55-ink-samurai':'inkSamurai','56-violet-headphones':'violetHeadphones','57-lantern-lake':'lanternLake','58-dj-deck':'djDeck','59-neon-coupe':'neonCoupe','60-rain-window':'rainWindow','61-crimson-rose':'crimsonRose','62-clay-lofi':'clayLofi','63-neon-wanderer':'neonWanderer','64-sakura-night':'sakuraNight','65-amber-turntable':'amberTurntable','66-blue-speaker':'blueSpeaker','67-monochrome-rain':'monochromeRain','68-amber-owl':'amberOwl','69-pigment-tide':'pigmentTide','70-smoke-circle':'smokeCircle','71-palm-sunset':'palmSunset','72-neon-piano':'neonPiano','73-ink-dragon':'inkDragon','74-desert-resonance':'desertResonance','75-cellular-wave':'cellularWave','76-mobius-loop':'mobiusLoop','77-ballet-light':'balletLight','78-lightning-wave':'lightningWave','79-retro-mountains':'retroMountains','80-dashboard-pulse':'dashboardPulse','81-vinyl-spectrum':'vinylSpectrum','82-storm-wave':'stormWave','83-echo-woods':'echoWoods','84-misty-valley':'mistyValley','85-lava-sound':'lavaSound','86-flora-beat':'floraBeat','118-storm-beacon':'stormBeacon','117-poly-peak':'polyPeak','116-terra-sound':'terraSound','115-paper-autumn':'paperAutumn','114-neon-oasis':'neonOasis','113-firefly-grove':'fireflyGrove','112-vector-canyon':'vectorCanyon','111-rainbow-pasture':'rainbowPasture','110-paper-winter':'paperWinter','109-starlit-fir':'starlitFir','108-midnight-castle':'midnightCastle','107-ice-fireworks':'iceFireworks','106-luminous-stag':'luminousStag','105-snow-hamlet':'snowHamlet','104-prism-bauble':'prismBauble','103-spectrum-fir':'spectrumFir','102-ginger-cottage':'gingerCottage','101-winter-woofer':'winterWoofer','100-frost-pines':'frostPines','99-snow-globe':'snowGlobe','98-neon-noel':'neonNoel','97-neon-summit':'neonSummit','96-hot-spring':'hotSpring','95-glow-meadow':'glowMeadow','94-sakura-lake':'sakuraLake','93-bamboo-zen':'bambooZen','92-neon-cove':'neonCove','91-jungle-glow':'jungleGlow','90-aurora-beats':'auroraBeats','89-neon-canyon':'neonCanyon','88-neon-woods':'neonWoods','87-terra-gold':'terraGold'}
REQUIRED = DESKTOP_REQUIRED + ('_internal/ffmpeg.exe', '_internal/web/index.html',
            '_internal/web/app.js', '_internal/web/engine.js', '_internal/web/beam_title.js', '_internal/web/landscape.js','_internal/web/animals.js','_internal/web/animal_data.js', '_internal/web/storm_wave.js', '_internal/web/storm_beacon.js', '_internal/web/poly_peak.js', '_internal/web/terra_sound.js', '_internal/web/paper_autumn.js', '_internal/web/neon_oasis.js', '_internal/web/firefly_grove.js', '_internal/web/vector_canyon.js', '_internal/web/rainbow_pasture.js', '_internal/web/paper_winter.js', '_internal/web/starlit_fir.js', '_internal/web/midnight_castle.js', '_internal/web/ice_fireworks.js', '_internal/web/luminous_stag.js', '_internal/web/snow_hamlet.js', '_internal/web/prism_bauble.js', '_internal/web/spectrum_fir.js', '_internal/web/ginger_cottage.js', '_internal/web/winter_woofer.js', '_internal/web/frost_pines.js', '_internal/web/snow_globe.js', '_internal/web/neon_noel.js', '_internal/web/neon_summit.js', '_internal/web/hot_spring.js', '_internal/web/glow_meadow.js', '_internal/web/sakura_lake.js', '_internal/web/bamboo_zen.js', '_internal/web/neon_cove.js', '_internal/web/jungle_glow.js', '_internal/web/aurora_beats.js', '_internal/web/neon_canyon.js', '_internal/web/neon_woods.js', '_internal/web/terra_gold.js', '_internal/web/flora_beat.js', '_internal/web/lava_sound.js', '_internal/web/misty_valley.js', '_internal/web/echo_woods.js', '_internal/web/violet_tree.js', '_internal/web/new_scenes.js', '_internal/web/expansion_scenes.js', '_internal/web/expansion_tiles.js', '_internal/web/walk_sixth.js', '_internal/web/walk_men.js', '_internal/web/walk_rig.js', '_internal/web/walk-rig-data.js', '_internal/web/walk-gait-data.js', '_internal/web/walk-motion-data.js', '_internal/web/audio-worker.js', '_internal/web/stage-atlas-worker.js',
            '_internal/web/export-pipeline.js', '_internal/web/audio-mix.js',
            '_internal/web/three.core.min.js', '_internal/web/three.module.min.js', '_internal/web/GLTFLoader.js', '_internal/web/BufferGeometryUtils.js', '_internal/web/model3d.js',
            '_internal/web/style.css', '_internal/web/sonomotion.png',
            'FFMPEG-BUILD-INFO.txt', 'THIRD-PARTY-NOTICES/inventory.json', 'THIRD-PARTY-NOTICES/ffmpeg-provenance.json', 'README.md')

WALK_RIG_PACKAGED = tuple(f'walk-rig-{i}.webp' for i in range(8)) + ('walk-motion-poster.webp',)


def verify_notice_references(root):
    folder = root / 'THIRD-PARTY-NOTICES'
    try:
        data = json.loads((folder / 'inventory.json').read_text(encoding='utf-8'))
        records = data['build_environment_packages']
        if type(data['python_license_present']) is not bool or not isinstance(data['python'], str) or not data['python'] or not isinstance(records, list):
            raise ValueError('Invalid notice inventory')
        schema=data.get('notice_schema',1)
        if type(schema) is not int or schema not in (1,NOTICE_SCHEMA,candidate_bundle.NOTICE_SCHEMA): raise ValueError('Unknown notice schema')
        required = frozenset(('pyinstaller',)) if schema==candidate_bundle.NOTICE_SCHEMA else REQUIRED_NOTICE_PACKAGES
        names = set()
        for record in records:
            name, version, files = record['name'], record['version'], record['files']
            if not isinstance(name, str) or not name or name in names or not isinstance(version, str) or not version or not isinstance(files, list):
                raise ValueError('Invalid notice package')
            names.add(name)
            if schema!=1 and name in required and not files:
                raise ValueError('Required package notices missing: ' + name)
            seen = set()
            for filename in files:
                if not isinstance(filename, str) or '\\' in filename or ':' in filename:
                    raise ValueError('Unsafe notice filename')
                path = PurePosixPath(filename)
                if path.is_absolute() or '..' in path.parts or path.as_posix() != filename or filename in seen or len(path.parts) < 2 or path.parts[0] != name:
                    raise ValueError('Unsafe or duplicate notice filename')
                seen.add(filename)
                target = folder / filename
                if not target.is_file() or target.is_symlink() or not target.stat().st_size:
                    raise ValueError('Missing or empty notice: ' + filename)
        if not required <= names:
            raise ValueError('Required build package notice records missing')
        python_license = folder / 'Python-LICENSE.txt'
        if schema!=1 and not data['python_license_present']:
            raise ValueError('Required Python runtime license missing')
        if data['python_license_present'] != python_license.is_file() or (python_license.is_file() and (python_license.is_symlink() or not python_license.stat().st_size)):
            raise ValueError('Python notice inventory does not match payload')
    except (KeyError, TypeError, OSError, ValueError) as exc:
        raise ValueError('Invalid third-party notice inventory: ' + str(exc)) from exc


def verify_ffmpeg_provenance(root):
    folder = root / 'THIRD-PARTY-NOTICES'
    try:
        data = json.loads((folder/'ffmpeg-provenance.json').read_text(encoding='utf-8'))
        notices = json.loads((folder/'inventory.json').read_text(encoding='utf-8'))
        schema=notices.get('notice_schema',1)
        if schema==candidate_bundle.NOTICE_SCHEMA or data.get('distribution')==candidate_bundle.PROVIDER:
            if schema!=candidate_bundle.NOTICE_SCHEMA or data.get('distribution')!=candidate_bundle.PROVIDER:
                raise ValueError('Candidate notice schema mismatch')
            candidate_bundle.verify_packaged(root,data)
            return
        candidate_bundle.verify_source_notice(folder, None)
        records = notices['build_environment_packages']
        versions = [r['version'] for r in records if r['name'] == 'imageio-ffmpeg']
        binary = root / '_internal/ffmpeg.exe'
        with binary.open('rb') as stream:
            digest = hashlib.file_digest(stream, 'sha256').digest()
        record = PurePosixPath(data['record_path'])
        if (data['distribution'] != 'imageio-ffmpeg' or versions != [data['version']]
                or record.is_absolute() or '..' in record.parts or not record.parts
                or record.parts[0] != 'imageio_ffmpeg' or record.suffix.lower() != '.exe'
                or data['sha256'] != digest.hex()
                or data['record_sha256'] != base64.urlsafe_b64encode(digest).decode('ascii').rstrip('=')
                or data['size'] != binary.stat().st_size
                or data['source_status'] != 'corresponding source not verified'
                or data['upstream_binary'] != ffmpeg_upstream_identity(binary, data['version'])):
            raise ValueError('FFmpeg provenance does not match payload')
        license_file = folder / FFMPEG_LICENSE_NAME
        # Older portable packages lack both of these fields/files.
        if 'build_origin' in data or license_file.exists():
            origin = FFMPEG_BUILD_ORIGINS.get(data['version'])
            if not origin or data.get('build_origin') != origin or not license_file.is_file() or license_file.is_symlink():
                raise ValueError('Missing or inconsistent FFmpeg build origin and license')
            with license_file.open('rb') as stream:
                license_sha256 = hashlib.file_digest(stream, 'sha256').hexdigest()
            if license_sha256 != origin['license_sha256']:
                raise ValueError('FFmpeg license does not match its upstream archive')
    except (KeyError, TypeError, OSError, ValueError) as exc:
        raise ValueError('Invalid FFmpeg provenance: ' + str(exc)) from exc


def inventory(root):
    root = Path(root)
    check_release(root)
    for name in REQUIRED:
        path = root / name
        if path.is_symlink() or not path.is_file() or path.stat().st_size == 0:
            raise ValueError('Missing or empty portable file: ' + name)
    verify_desktop_payload(root)
    verify_windows_executable(root / '_internal/ffmpeg.exe')
    verify_notice_references(root)
    verify_ffmpeg_provenance(root)
    presets = list((root / '_internal/Визуализации').glob('*.mvpreset'))
    if {p.stem for p in presets} != set(STOCK) or any(not p.is_file() or p.is_symlink() or not p.stat().st_size for p in presets):
        raise ValueError('Expected exact bundled preset identities')
    for p in presets:
        try:
            # Use the same bounded schema, safe paths, and CRC validation as
            # the actual application. A valid hash alone cannot certify a preset.
            manifest = read_preset(p, check_resources=True)
            if manifest['id'] != p.stem or manifest['scene'] != STOCK[p.stem]:
                raise ValueError('Wrong stock preset identity')
            if manifest['scene'] in COLLECTION_ASSETS and set(manifest.get('assets', [])) != set(COLLECTION_ASSETS[manifest['scene']]):
                raise ValueError('Missing independent collection artwork in stock package')
            if p.stem == '03-walk' and not set(WALK_RIG_PACKAGED) <= set(manifest.get('assets', [])):
                raise ValueError('Missing continuous Walk rig in stock package')
        except (OSError, zipfile.BadZipFile, ValueError, RuntimeError, NotImplementedError, KeyError, TypeError) as exc:
            raise ValueError('Invalid bundled preset: ' + p.name) from exc
    files = []
    for path in sorted(root.rglob('*'), key=Path.as_posix):
        name = path.relative_to(root).as_posix()
        if path.is_symlink():
            raise ValueError('Unexpected symlink: ' + name)
        if not path.is_file() or name == MANIFEST:
            continue
        digest = hashlib.sha256()
        size = 0
        with path.open('rb') as stream:
            for block in iter(lambda: stream.read(1024 * 1024), b''):
                digest.update(block)
                size += len(block)
        files.append({'path': name, 'bytes': size, 'sha256': digest.hexdigest()})
    return {'schema': 1, 'scope': 'Portable payload integrity only; redistribution clearance is separate.', 'files': files}


def write_inventory(root):
    root = Path(root)
    result = inventory(root)
    fd, name = tempfile.mkstemp(prefix='.inventory-', suffix='.tmp', dir=root)
    temporary = Path(name)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as stream:
            stream.write(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, root / MANIFEST)
    finally:
        temporary.unlink(missing_ok=True)
    return result


def verify_inventory(root):
    root = Path(root)
    expected = json.loads((root / MANIFEST).read_text(encoding='utf-8'))
    files = expected.get('files') if isinstance(expected, dict) else None
    if not isinstance(files, list) or any(
            not isinstance(entry, dict) or not isinstance(entry.get('path'), str) for entry in files):
        raise ValueError('Invalid portable package inventory')
    # Normalize inventories produced by older Windows builds, whose Path
    # sorting used case-insensitive ordering. Preserve every stored entry.
    expected['files'] = sorted(files, key=lambda entry: entry['path'])
    if expected != inventory(root):
        raise ValueError('Portable payload does not match its inventory')


if __name__ == '__main__':
    if len(sys.argv) != 3 or sys.argv[1] not in ('write', 'verify'):
        raise SystemExit('Usage: package_inventory.py write|verify ROOT')
    (write_inventory if sys.argv[1] == 'write' else verify_inventory)(sys.argv[2])
    print('Portable package inventory: ' + sys.argv[1] + ' PASS')
