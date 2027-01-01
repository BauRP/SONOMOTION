"""Download the CMU dance and simple motion references and write their manifests."""
import concurrent.futures
import hashlib
import json
import pathlib
import re
import urllib.request

BASE = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/09a07f54f3bbb58797325f009282d0b2048a2871'
DANCE_IDS = '05_02 05_03 05_04 05_05 05_06 05_07 05_08 05_09 05_10 05_11 05_12 05_13 05_14 05_15 05_16 05_17 05_18 05_19 05_20 103_03 103_04 103_05 103_06 103_08 15_04 15_05 15_12 18_15 19_15 20_01 21_01 49_09 49_10 49_11 49_12 49_13 49_14 49_15 49_16 49_17 49_22 55_01 55_02 55_12 55_25 55_27 60_01 60_02 60_03 60_04 60_05 60_06 60_07 60_08 60_09 60_10 60_11 60_12 60_13 60_14 60_15 61_01 61_02 61_03 61_04 61_05 61_06 61_07 61_08 61_09 61_10 61_11 61_12 61_13 61_14 61_15 85_10 90_28 90_30 90_31 93_03 93_04 93_05 93_06 93_08 94_01 94_02 94_03 94_04 94_05 94_06 94_07 94_08 94_09 94_10 94_11 94_12 94_13 94_14 94_15 94_16'.split()
SIMPLE_IDS = '23_25:walk 22_25:walk 78_19:walk 23_22:walk 22_22:walk 21_08:walk 20_08:walk 78_18:walk 21_02:walk 20_02:walk 19_09:walk 18_09:walk 93_07:walk 07_12:walk 74_02:walk 08_10:walk 16_33:walk 19_07:walk 18_07:walk 08_05:walk 69_02:walk 03_02:walk 82_12:walk 82_13:walk 37_01:walk 77_26:walk 90_22:walk 90_32:walk 69_69:walk 91_36:walk 81_04:walk 91_57:walk 77_30:walk 56_01:walk 54_22:walk 15_01:walk 17_09:walk 17_06:walk 86_13:walk 86_12:walk 08_01:walk 08_08:walk 08_09:walk 08_06:walk 02_02:walk 07_10:walk 16_22:walk 02_01:walk 39_08:walk 38_01:walk 35_01:walk 35_07:walk 39_07:walk 39_06:walk 39_13:walk 39_01:walk 35_09:walk 35_11:walk 35_32:walk 39_10:walk 35_12:walk 39_09:walk 39_14:walk 39_02:walk 35_02:walk 35_15:walk 39_05:walk 35_14:walk 39_03:walk 35_30:walk 16_49:turn 16_48:turn 16_54:turn 16_39:turn 78_01:turn 78_03:turn 78_35:turn 88_06:turn 78_02:turn 91_46:turn 83_58:turn 69_31:turn 69_30:turn 83_65:turn 83_57:turn 69_27:turn 83_54:turn 91_48:turn 69_53:turn 91_51:turn 91_52:turn 87_01:turn 82_15:turn 39_11:turn 76_10:turn 89_04:turn 89_05:turn 86_11:turn 38_04:turn 16_50:turn 49_05:jump 75_11:jump 75_03:jump 91_43:jump 16_05:jump 13_40:jump 75_16:jump 75_09:jump 16_04:jump 91_45:jump 22_16:jump 23_16:jump 75_12:jump 02_04:jump 22_15:jump 23_15:jump 81_12:jump 83_50:jump 91_53:jump 75_06:jump 85_02:jump 82_04:jump 75_08:jump 75_07:jump 34_02:jump 33_02:jump 49_03:jump 75_15:jump 88_11:jump 14_07:jump 78_12:run 78_06:run 78_08:run 09_03:run 16_45:run 78_10:run 78_07:run 78_09:run 16_08:run 75_04:run 75_05:run 77_11:run 19_14:run 18_14:run 38_03:run 77_12:run 77_13:run 56_08:run 86_06:run 09_08:run 09_02:run 09_10:run 16_46:run 09_04:run 35_26:run 75_18:sit 75_17:sit 75_20:sit 77_16:sit 79_19:sit 79_18:sit 79_17:sit 22_03:sit 23_03:sit 77_18:sit 77_09:sit 14_28:sit 14_31:sit 82_05:sit 14_29:sit 14_30:sit 13_06:sit 13_05:sit 13_04:sit 86_09:sit 40_09:sit 40_06:sit 86_15:sit 86_10:sit 41_07:sit 88_08:backward 83_02:backward 83_06:backward 83_07:backward 83_14:backward 83_04:backward 83_05:backward 83_19:backward 83_12:backward 83_16:backward 76_11:backward 69_50:backward 83_23:backward 83_68:backward 83_66:backward 83_67:backward 83_63:backward 76_01:backward 76_02:backward 83_33:backward 76_09:backward 09_12:backward 81_15:backward 41_02:backward 40_02:backward 83_28:stairs 83_34:stairs 83_35:stairs 13_35:stairs 14_33:stairs 83_31:stairs 83_29:stairs 83_27:stairs 83_30:stairs 83_32:stairs 14_21:stairs 14_22:stairs 13_38:stairs 14_23:stairs 13_36:stairs 26_11:bend 22_14:bend 23_14:bend 26_09:bend 02_06:bend 26_10:bend 78_32:stand 78_24:stand 89_03:stand 78_27:stand 78_26:stand 78_25:stand 77_02:stand 40_11:stand 40_10:stand 83_09:other 83_08:other 83_18:other 83_21:other 83_15:other 83_26:other 83_20:other 83_17:other 83_24:other 83_25:other 83_03:other 76_06:other 76_08:other 83_10:other 83_44:other'.split()

LICENSE = '''CMU Graphics Lab Motion Capture Database
https://mocap.cs.cmu.edu/

The data used in this project was obtained from mocap.cs.cmu.edu.
The database was created with funding from NSF EIA-0196217.

Terms (CMU Graphics Lab Motion Capture Database):
- The motion data may be copied, modified, and redistributed without permission.
- The data may be used in research and commercial projects worldwide.
- Selling the motion data itself, including converted or modified forms, is forbidden.
- CMU does not guarantee data quality or the correctness of motion classifications.

BVH conversion: Bruce Hahn / cgspeed, https://mocap.cs.cmu.edu/resources.php
No additional restrictions are placed on this BVH conversion.
Mirror used: https://github.com/una-dinosauria/cmu-mocap
Commit: 09a07f54f3bbb58797325f009282d0b2048a2871

The BVH files in this folder are copied unchanged from that mirror.
'''
SRC = {
    'name': 'CMU Graphics Lab Motion Capture Database',
    'author': 'Carnegie Mellon University Graphics Lab',
    'url': 'https://mocap.cs.cmu.edu/',
    'bvhMirror': 'https://github.com/una-dinosauria/cmu-mocap',
    'bvhCommit': '09a07f54f3bbb58797325f009282d0b2048a2871',
    'conversion': 'Bruce Hahn / cgspeed',
    'license': 'CMU dataset terms: data may be copied, modified and redistributed; use in research and commercial projects is allowed; resale of the motion data itself (even converted) is forbidden.',
    'licenseFile': 'LICENSE-CMU.txt',
    'attribution': 'The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.',
    'changes': 'BVH files copied unchanged from the pinned mirror commit.',
}
README_DANCE = '''# 3D движения · 3D танцы

Офлайн-справочник танцевальных 3D-движений: 101 клип захвата движения (BVH, 120 кадров/с, скелет 31–32 сустава). Папка не входит в приложение и установщик. Файлы не подключены к сценам автоматически.

## Что внутри

- `CMU/` — 101 файл BVH из CMU Graphics Lab Motion Capture Database: современный танец и балетные элементы (05_02–05_20, 49_09–49_22), сальса (60_01–60_15, 61_01–61_15), чарльстон и линди-хоп (93_03–93_08, 103_03–103_08), брейк-данс (85_10, 90_28), русский танец (90_30, 90_31), индийский танец (94_01–94_16), «куриный танец» (18_15, 19_15, 20_01, 21_01), ламбада (55_02), танцевальные движения (55_01, 55_12, 55_25, 55_27, 15_04, 15_05, 15_12).
- `manifest.json` — путь, описание, ссылка, размер и SHA-256 каждого файла.
- `LICENSE-CMU.txt` — условия использования и атрибуция.

## Источник и лицензия

CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/ . BVH-конвертация Bruce Hahn / cgspeed, зеркало https://github.com/una-dinosauria/cmu-mocap (коммит `09a07f54f3bbb58797325f009282d0b2048a2871`). Файлы скопированы без изменений. Данные можно использовать и распространять; продавать сами файлы движения нельзя. Mixamo не входит: требуется вход в Adobe-аккаунт, а его лицензия запрещает распространять исходные файлы.

## Как использовать

1. Выберите клип по описанию в `manifest.json`.
2. Проверьте движение глазами в 3D-редакторе.
3. Переназначьте скелет на персонажа, сохраните опору стоп и контакты с полом.
4. Исправьте дрожание и стыки цикла, запеките компактные данные для движка.
5. Для приложения и установщика делайте отдельные облегчённые файлы; исходные BVH и эта папка в EXE не попадают.
'''
README_SIMPLE = '''# 3D движения · Простые движения

Офлайн-справочник простых движений человека: 250 клипов захвата движения (BVH, 120 кадров/с, скелет 31–32 сустава). Папка не входит в приложение и установщик. Файлы не подключены к сценам автоматически.

## Что внутри

Все файлы лежат в `CMU/`. Подробное описание каждого клипа — в `manifest.json` (поля `description`, `category`, `categoryRu`).

| Категория | Клипов | Примеры |
|---|---:|---|
| Ходьба | 70 | обычная, медленная, быстрая, по неровной земле, с поворотом, широкая походка |
| Повороты | 30 | поворот на 90°, разворот, ходьба с отклонением влево/вправо |
| Назад и в сторону | 25 | ходьба спиной вперёд, боком, приставными шагами |
| Бег и трусца | 25 | бег, трусца, резкая остановка после бега |
| Сесть, встать, лечь | 25 | сесть на стул или табурет и встать, присесть, лечь, встать с пола |
| Прыжки | 30 | прыжок вверх, вперёд, с разбега |
| Лестницы и подъём | 15 | подъём по ступеням, по лестнице, спуск |
| Наклоны и приседания | 6 | наклон, приседание, подъём предмета с пола |
| Стоять, остановка, старт | 9 | стояние, ожидание, начало и конец движения |
| Прочее | 15 | бытовые движения |

## Источник и лицензия

CMU Graphics Lab Motion Capture Database, https://mocap.cs.cmu.edu/ . BVH-конвертация Bruce Hahn / cgspeed, зеркало https://github.com/una-dinosauria/cmu-mocap (коммит `09a07f54f3bbb58797325f009282d0b2048a2871`). Файлы скопированы без изменений. Данные можно использовать и распространять; продавать сами файлы движения нельзя. Mixamo не входит: требуется вход в Adobe-аккаунт, а его лицензия запрещает распространять исходные файлы.

## Как использовать

1. Выберите клип по категории и описанию в `manifest.json`.
2. Проверьте движение глазами в 3D-редакторе.
3. Переназначьте скелет на персонажа, сохраните опору стоп и контакты с полом.
4. Исправьте дрожание и стыки цикла, запеките компактные данные для движка.
5. Для приложения и установщика делайте отдельные облегчённые файлы; исходные BVH и эта папка в EXE не попадают.
'''
CATEGORY_RU = {
    'walk': 'Ходьба', 'turn': 'Повороты', 'jump': 'Прыжки', 'run': 'Бег и трусца',
    'sit': 'Сесть, встать, лечь', 'backward': 'Назад и в сторону',
    'stairs': 'Лестницы и подъём', 'bend': 'Наклоны и приседания',
    'stand': 'Стоять, остановка, старт', 'other': 'Прочее',
}


def main():
    req = urllib.request.Request(BASE + '/cmu-mocap-index-text.txt', headers={'User-Agent': 'SONOMOTION-reference-upload'})
    idx = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', errors='replace')
    desc = {}
    for line in idx.splitlines():
        m = re.match(r'^(\d{2}_\d{2})\t(.+)$', line)
        if m:
            desc[m.group(1)] = m.group(2).strip()
    for i in range(1, 17):
        desc[f'94_{i:02d}'] = 'dance - Indian dance (subject 94; description from cmubvh index)'
    desc.update({'103_03': 'charleston_01', '103_04': 'charleston_side_by_side_female',
                 '103_05': 'charleston_side_by_side_male', '103_06': 'lindyHop2',
                 '103_08': 'xtra fancY charleston'})
    root_d = pathlib.Path('references/3D движения/3D танцы')
    root_s = pathlib.Path('references/3D движения/Простые движения')
    for r in (root_d / 'CMU', root_s / 'CMU'):
        r.mkdir(parents=True, exist_ok=True)
    simple = [(x.split(':')[0], x.split(':')[1]) for x in SIMPLE_IDS]
    allids = [(cid, root_d) for cid in DANCE_IDS] + [(cid, root_s) for cid, _ in simple]

    def fetch(item):
        cid, root = item
        url = f'{BASE}/data/{int(cid.split("_")[0]):03d}/{cid}.bvh'
        dest = root / 'CMU' / f'{cid}.bvh'
        err = ''
        for _ in range(4):
            try:
                r = urllib.request.Request(url, headers={'User-Agent': 'SONOMOTION-reference-upload'})
                data = urllib.request.urlopen(r, timeout=60).read()
                if not data.startswith(b'HIERARCHY'):
                    raise ValueError('not BVH')
                data.decode('utf-8')
                dest.write_bytes(data)
                return cid, url, len(data), hashlib.sha256(data).hexdigest(), None
            except Exception as exc:
                err = str(exc)
        return cid, url, 0, '', err

    results = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
        for cid, url, size, sha, err in pool.map(fetch, allids):
            if err:
                print('FAIL', cid, err)
            else:
                results[cid] = (url, size, sha)
    fails = [cid for cid, _ in allids if cid not in results]
    if fails:
        raise SystemExit(f'Failed downloads: {fails}')

    dance_files = []
    for cid in sorted(DANCE_IDS):
        url, size, sha = results[cid]
        dance_files.append({'path': f'CMU/{cid}.bvh', 'id': cid, 'description': desc.get(cid, 'Unknown'),
                            'source': url, 'bytes': size, 'sha256': sha, 'license': 'CMU'})
    dance_manifest = {'schemaVersion': 1, 'title': '3D движения · 3D танцы',
                      'purpose': 'Офлайн-справочник 3D-движений (танцы) для анимации персонажей. Не входит в приложение и установщик.',
                      'updated': '2027-01-01', 'folders': {'3D танцы': 'Танцевальные клипы для 3D-анимации'},
                      'source': SRC, 'excluded': ['Mixamo'], 'count': len(dance_files), 'files': dance_files}
    (root_d / 'manifest.json').write_text(json.dumps(dance_manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (root_d / 'LICENSE-CMU.txt').write_text(LICENSE, encoding='utf-8')
    (root_d / 'README.md').write_text(README_DANCE, encoding='utf-8')

    simple_files = []
    counts = {}
    for cid, cat in sorted(simple):
        url, size, sha = results[cid]
        counts[cat] = counts.get(cat, 0) + 1
        simple_files.append({'path': f'CMU/{cid}.bvh', 'id': cid, 'category': cat,
                             'categoryRu': CATEGORY_RU[cat], 'description': desc.get(cid, 'Unknown'),
                             'source': url, 'bytes': size, 'sha256': sha, 'license': 'CMU'})
    simple_manifest = {'schemaVersion': 1, 'title': '3D движения · Простые движения',
                       'purpose': 'Офлайн-справочник простых 3D-движений человека (ходьба, повороты, бег, посадка, прыжки и другие). Не входит в приложение и установщик.',
                       'updated': '2027-01-01', 'folders': {'Простые движения': 'Простые бытовые движения тела'},
                       'source': SRC, 'excluded': ['Mixamo'], 'count': len(simple_files),
                       'categories': {k: {'count': counts[k], 'titleRu': CATEGORY_RU[k]} for k in CATEGORY_RU if counts.get(k)},
                       'files': simple_files}
    (root_s / 'manifest.json').write_text(json.dumps(simple_manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (root_s / 'LICENSE-CMU.txt').write_text(LICENSE, encoding='utf-8')
    (root_s / 'README.md').write_text(README_SIMPLE, encoding='utf-8')

    readme = pathlib.Path('references/README.md')
    text = readme.read_text(encoding='utf-8')
    if '3D движения · 3D танцы' not in text:
        anchor = '| [human-animation](human-animation/README.md) |'
        rows = ('| [3D движения · 3D танцы](3D%20движения/3D%20танцы/README.md) | 101 танцевальный BVH-клип CMU, только офлайн, в установщик не входит |\n'
                '| [3D движения · Простые движения](3D%20движения/Простые%20движения/README.md) | 250 BVH-клипов CMU с обычными движениями: ходьба, ходьба спиной и боком, повороты, бег, сесть/встать/лечь, прыжки, лестницы, наклоны, стояние; только офлайн, в установщик не входит |\n')
        i = text.index(anchor)
        j = text.index('\n', i) + 1
        readme.write_text(text[:j] + rows + text[j:], encoding='utf-8')

    man = pathlib.Path('references/manifest.json')
    s = man.read_text(encoding='utf-8')
    key = '  "humanAnimation": {\n'
    add = ('  "motion3d": {\n    "directory": "3D движения/3D танцы/",\n    "manifest": "3D движения/3D танцы/manifest.json",\n'
           '    "status": "reference-only",\n    "license": "CMU dataset terms; read own manifest; Mixamo excluded",\n    "count": 101\n  },\n'
           '  "motion3dSimple": {\n    "directory": "3D движения/Простые движения/",\n    "manifest": "3D движения/Простые движения/manifest.json",\n'
           '    "status": "reference-only",\n    "license": "CMU dataset terms; read own manifest; Mixamo excluded",\n    "count": 250\n  },\n')
    if '"motion3dSimple"' not in s and key in s:
        s = s.replace(key, add + key, 1)
        json.loads(s)
        man.write_text(s, encoding='utf-8')
    print('Downloaded', len(DANCE_IDS), 'dance and', len(simple), 'simple clips')


if __name__ == '__main__':
    main()
