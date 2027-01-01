# Животные SONOMOTION — олени, овцы, четвероногие

Обновлено 31.12.2026 (Preview 66). Папка — **только офлайн-справочник**. Файлы отсюда не подключаются к приложению, не входят в установщик и не заменяют художественные слои сцен. Звуков нет.

Нужна для фото **26, 30, 31, 35** из [очереди 37 сцен](../../temp-visuals-37/). В №25 оленей и Санту нужно убрать, в №28 стоит каменная статуя-грифон, поэтому там животные не анимируются. Полный разбор задания и план — в [ANALYSIS.md](ANALYSIS.md). Происхождение и SHA-256 каждого файла — в [manifest.json](manifest.json), авторы и лицензии — в [licenses/CREDITS.md](licenses/CREDITS.md).

## Быстрый указатель по сценам

| Сцена | Животное | Смотреть в первую очередь |
|---|---|---|
| [26 · Светящийся олень](../../temp-visuals-37/photos/26.jpg) | олень с рогами, боком | `quaternius/ultimate-animated-animals/glb/Stag.glb` (Idle, Idle_2, Idle_Headlow, Eating), `motion/deer-side-view.jpg`, `anatomy/deer-anatomy-PSF.png` |
| [30 · Бумажная зима](../../temp-visuals-37/photos/30.jpg) | два оленя (меньший и рогатый), бумажный стиль; левого козла удалить | `quaternius/ultimate-animated-animals/glb/Deer.glb`, `Stag.glb`, `opengameart/deer-rigged-crownjoshua/Deer-Updated.zip` |
| [31 · Радужная долина](../../temp-visuals-37/photos/31.jpg) | стадо овец: лежит, щиплет траву, смотрит | `opengameart/sheep-rigged-p0ss/sheepies.blend` (Idle, Eating, Start/Stop eating), `quaternius/farm-animals/FBX/Sheep.fbx`, `motion/sheep-lying-down.jpg`, `motion/sheep-flock-meadow.jpg`, `motion/sheep-grazing-summit.jpg` |
| [35 · Бумажная осень](../../temp-visuals-37/photos/35.jpg) | один олень с рогами, бумажный стиль | `quaternius/ultimate-animated-animals/glb/Stag.glb`, `opengameart/deer-rigged-crownjoshua/Deer-Updated.zip` |

## Что лежит в папке

### `quaternius/ultimate-animated-animals/glb/` — 12 животных, CC0

Оригинальный пакет Quaternius «Ultimate Animated Animal Pack» (июль 2021, CC0): 12 моделей, у каждой один скелет и 12–13 клипов: `Attack_Headbutt`/`Attack`, `Attack_Kick`, `Death`, `Eating`, `Gallop`, `Gallop_Jump`, `Idle`, `Idle_2`, `Idle_Headlow`, `Idle_HitReact_Left/Right`, `Jump_toIdle`, `Walk`.

Файлы: `Deer.glb`, `Stag.glb`, `Alpaca.glb`, `Bull.glb`, `Cow.glb`, `Donkey.glb`, `Fox.glb`, `Horse.glb`, `Horse_White.glb`, `Husky.glb`, `ShibaInu.glb`, `Wolf.glb`. Официальная страница: https://quaternius.com/packs/ultimateanimatedanimals.html. Взято из GitHub-зеркала `trebeljahr/quaternius-showcase` (файлы не изменены).

### `quaternius/farm-animals/` — овца и другие, CC0

Оригинальный пакет Quaternius «Farm Animal Pack» (июнь 2018, CC0): 7 животных с анимациями, форматы FBX, OBJ, Blend.

- `FBX/Sheep.fbx`, `Blends/Sheep.blend`, `OBJ/Sheep.obj`, `OBJ/Sheep.mtl` — овца.
- `FBX/Llama.fbx`, `FBX/Horse.fbx`, `FBX/Cow.fbx` — для сравнения постановки ног и переноса веса.
- `License.txt` — текст лицензии CC0 от Quaternius. Официальная страница: https://quaternius.com/packs/farmanimal.html. Взято из GitHub-зеркала `tilakpatell/tilakverse-assets`.

### `opengameart/` — авторы с OpenGameArt

- `sheep-rigged-p0ss/` — **p0ss**, «Sheep rigged, textured and animated», **CC-BY-SA 3.0**. `sheepies.blend` (Blender 2.56), 4 стадии роста шерсти, текстура 1024×1024, 7 анимаций: Idle, Start walking, Walking, Stop walking, Start eating, Eating, Stop eating. Превью: `render-4.png`, `render-7b.png`. Страница: https://opengameart.org/content/sheep-rigged-textured-and-animated. **Производные файлы этой овцы нужно распространять под CC-BY-SA 3.0 с указанием автора.**
- `deer-rigged-crownjoshua/` — **crownjoshua**, «Deer low poly rigged», **CC0**. `Deer-Updated.zip`: `Deer/Editable/Rigged/Deer(rigged).blend`, версии без рига, `.obj`, `.3ds`, `.mtl`. В риге простая анимация; 414 вершин. Превью: `preview-sideview.png`, `preview-grass.png`. Страница: https://opengameart.org/content/deer-low-poly-rigged.
- `deer-female-cdmir/` — **CDmir** (при участии TinyWorlds), «Deer female», **CC0**. `doe.blend` (Blender 2.76), `deer-female-FBX.7z`, превью `preview.png`. Модель оленихи с ригом, анимацией и текстурой. Страница: https://opengameart.org/content/deer-female.

### `gltf-sample-assets/fox/` — эталон Khronos, CC BY 4.0 / CC0

`Fox.glb` из Khronos glTF-Sample-Assets: 24 сустава, клипы Survey, Walk, Run. Лицензии и метаданные: `Fox-LICENSE.md`, `Fox-metadata.json`. Удобен как эталон структуры скелета четвероногого.

### `rigify/` — метариги Blender Rigify, GPL-2.0-or-later

`horse.py`, `wolf.py`, `cat.py`, `bird.py`, а также `paw.py`, `front_paw.py`, `rear_paw.py`. Показывают, как строятся цепи позвоночника, шеи, передних и задних лап, где ставить суставы и как работает IK. Исходники: https://github.com/blender/blender-addons/tree/main/rigify/metarigs/Animals. Лицензия: `rigify/GPL-2.txt`. Не импортировать в SonoMotion.

### `anatomy/` — как устроены животные

- `deer-anatomy-PSF.png` — внешняя анатомия оленя (Pearson Scott Foresman, public domain), 3084×2516.
- `marsh-deer-skeleton.jpg` — скелет болотного оленя, музей ветеринарной анатомии MAV-USP (Wagner Souza e Silva), **CC BY-SA 4.0**.
- `goat-skeleton.jpg` — скелет козы, MAV-USP, **CC BY-SA 4.0**. Отдельного свободного фото скелета овцы не нашлось; коза — ближайший родственник по строению.

### `motion/` — живая натура

- `deer-side-view.jpg` — олень в поле, вид сбоку (~riley, CC BY-SA 4.0), уменьшен до 1280 px.
- `red-deer-stag.jpg` — самец косули с рогами, стойка (Arend Vermazeren, CC BY 2.0, Flickr).
- `deer-walking-away.jpg` — олень уходит, вид сзади-сбоку (D Coetzee, CC0 1.0, Flickr).
- `sheep-lying-down.jpg` — лежащая овца (danperry.com, CC BY 2.0, Flickr).
- `sheep-flock-meadow.jpg` — стадо овец на лугу (enneafive, CC BY 2.0, Flickr).
- `sheep-grazing-summit.jpg` — овца щиплет траву на склоне (Mick Garratt, geograph, CC BY-SA 2.0).

Видео Викисклада (короткие ролики оленя и овец):

- `deer-arrives-backyard.webm` — олень приходит на задний двор (Fowler&fowler, CC BY-SA 4.0).
- `deer-feeds-backyard.webm` — олень кормится (Fowler&fowler, CC BY-SA 4.0).
- `sheep-grazing-countryside.webm` — овцы пасутся в сельской местности (François Nguyen, CC BY 2.0).
- `bighorn-sheep-zion.webm` — толстороги щиплют траву в национальном парке Зайон (Fredlyfish4, CC BY-SA 3.0).

## Важные правила

1. **Анимировать суставами, не масштабом.** Конечность поворачивается вокруг сустава, корпус и ноги не растягиваются.
2. **Опора.** Копыто на земле стоит на месте; вес переносится корпусом и тазом.
3. **Задняя нога сгибается назад, передняя — вперёд.** Шея ведёт голову, уши запаздывают.
4. **Движение редкое.** У оленя и овцы основное состояние — покой с редкими малыми действиями; у соседних животных разные действия и фазы.
5. **Формат сцены.** Для 2D-сцены модель рендерится офлайн в последовательность кадров (WebP/PNG) или части тела раскладываются по костям; в движке кадр выбирается по абсолютному времени, чтобы предпросмотр и экспорт совпадали.
6. **Лицензии.** CC0-файлы можно использовать свободно; файлы CC-BY и CC-BY-SA требуют указания автора, а производные от `sheepies.blend` — ещё и лицензии CC-BY-SA 3.0. Ссылки на источники сохранять рядом с производными материалами.
7. **Приёмка.** Полный список проверок — в [ANALYSIS.md](ANALYSIS.md#5-приёмка-анимации-животного-обязательный-список).
