# Техническая библиотека анимации SONOMOTION

Все 13 направлений 24,8% (107/432), +1,9 п.п.; библиотека №1–12 25,0% (98/392); №13 22,5% (9/40), +2,5 п.п., полное внедрение 0/10. Начальное наличие 108/108 (100,0%), остаток 0; 21 новых исходник, 2 лицензии (154888 байт), всего 177+17=194.

[Главный график готовности](READINESS.md). Не выдавать начальный материал за завершённое направление.


Физические модели, анимация, шейдеры, свет, движения, математика, процедурная генерация, демо и оптимизация. 177 настоящих файлов кода из 12 открытых проектов (MIT, CC0, ISC, Apache-2.0) и 13 оригинальных лицензий, 1529304 байт вместе с лицензиями. Все источники и SHA в [manifest.json](manifest.json). Справочные файлы не установлены в приложение; собственные оптимизации учитываются отдельно. Никаких новых картинок или звуков.

| Раздел | Что находится внутри |
|---|---|
| [Физические модели](physics/README.md) | 10 файлов кода |
| [Готовые системы анимации](animation/README.md) | 5 файлов кода |
| [Шейдеры](shaders/README.md) | 11 файлов кода |
| [Системы освещения](lighting/README.md) | 3 файлов кода |
| [Записи движений человека](human-motion/README.md) | 2 файлов кода |
| [Скелетная анимация](skeletal-animation/README.md) | 2 файлов кода |
| [Математика движения](motion-math/README.md) | 2 файлов кода |
| [Процедурная генерация](procedural-generation/README.md) | 5 файлов кода |
| [Демонстрационные проекты](demonstrations/README.md) | 3 файлов кода |
| [Оптимизация графики](optimization/README.md) | 25 файлов кода |
| [Музыка и эквалайзеры](music-and-equalizers/README.md) | 1 файлов кода |
| [Погодные алгоритмы](weather-and-atmosphere/fog/README.md) | 2 файлов кода |
| [Камера](camera-and-stylization/camera/README.md) и [рисованная стилизация](camera-and-stylization/toon/README.md) | 2 файлов кода |
| [Лицензии](licenses/README.md) | 0 файлов кода |

[Весь исходный перечень владельца](OWNER-REQUEST.txt) · [Общий график](COVERAGE.md) · [Остаток](PENDING.md).

Обязательное правило: сначала открывать тематическую папку и изучать принцип, затем генерировать подходящее изображение/форму, переносить только нужное в действующий Canvas. Не ставить Three.js/другие движки, не брать тяжёлые GPU-демо напрямую. Цель i3-8100/UHD 630; ограничивать сетку жидкости, число частиц, разрешение световых проходов, применять кэш и уровни детализации; детерминированное время и одинаковый preview/export. Сохранить лицензию при переносе. Все источники выборочные и могут требовать адаптации; не заявлять готовый результат до проверки сцены.

**Направление №13:** [Улучшение графики и оптимизация](optimization/README.md), 10 способов, 21 новый исходник; внедрение учитывается отдельно. При продолжении всех направлений вести его одновременно с остальными.


## Предыдущий пакет: пополнение и аудит

Первичный справочный охват: 56/108 → 66/108 (61,1%; +9,3 п.п.), +1 исправление учёта ранее сохранённых танцев, +9 групп от новых исходников. Осталось 42. 8 новых уникальных исходников (67886 байт); 73 технических + 17 прежних = 90. №13: материалы 10/10; полное внедрение 0/10; O02/O09 частично доработаны.

- [weather-and-atmosphere/fog](weather-and-atmosphere/fog/README.md)
- [lighting/point-lights](lighting/point-lights/README.md)
- [shaders/color-effects](shaders/color-effects/README.md)
- [demonstrations/particle-morph](demonstrations/particle-morph/README.md)
- [human-motion/facial-morph](human-motion/facial-morph/README.md)
- [camera-and-stylization/camera](camera-and-stylization/camera/README.md)
- [camera-and-stylization/toon](camera-and-stylization/toon/README.md)

## Новые тематические исходники — 11.12.2026

- Все 13 направлений 16,9% (73/432), +2,1 п.п.; библиотека №1–12 16,6% (65/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 75/108 (69,4%), остаток 33; 31 новых исходников (206102 байт), всего 104+17=121.
- Новые первые материалы: F34, F62, F49, F50, F41, F63, F55, F85, F74. Дополнены также свет, музыка, математика, анимация и материалы. Все 31 исходник Three.js MIT, закреплён upstream ab9d9c0d294a0c6dcd615af0fa552e56b60fc717, сохранён имеющийся LICENSE. Примеры требуют исходных зависимостей; картинки, звук, модели не копировались; снег и преломление воды не засчитаны как полноценная погода или подводная сцена.
- №13 O02/O09: упакованы постоянные числовые параметры и направления частиц в Float64Array с ограниченным ростом и LRU 16×180; сохранена точность, порядок и публичная выдача независимых объектов. V8 сравнение прежнего и нового алгоритма: 1701408 числовых/граничных утверждений PASS, синтаксис движка PASS. Добавлен штатный тест. Это частичное внедрение, без прироста этапа №13, без замера FPS и без заявления полного Windows CI. Установщик последним. Ещё не всё сделано.

- [Контуры и отверстия](geometry/shapes/three-js/examples/webgl_geometry_shapes.html)
- [Объёмный текст и поворот](camera-and-stylization/text/three-js/examples/webgl_geometry_text.html)
- [Проекция следов](materials/decals/three-js/examples/webgl_decals.html)
- [Карта рельефа](materials/maps/three-js/examples/webgl_materials_bumpmap.html)
- [IK руки](human-motion/hand-ik/three-js/examples/webgl_animation_skinning_ik.html)
- [Масочный переход](camera-and-stylization/transitions/three-js/examples/webgl_postprocessing_transition.html)
- [Рельеф и туман](environment/terrain/three-js/examples/webgl_geometry_terrain.html)
- [Объём вдоль кривой](geometry/volume/three-js/examples/webgl_geometry_extrude_shapes.html)
- [Снежные спрайты, не полный снегопад](weather-and-atmosphere/snow/three-js/examples/webgl_points_sprites.html)
- [Прозрачность](materials/transmission/three-js/examples/webgl_materials_physical_transmission.html)
- [Многослойные отражения](materials/clearcoat/three-js/examples/webgl_materials_physical_clearcoat.html)
- [Спектр](music-and-equalizers/audio-visualizer/three-js/examples/webaudio_visualizer.html)
- [Волны точек](geometry/particle-waves/three-js/examples/webgl_points_waves.html)
- [Блочный рельеф](environment/voxel-terrain/three-js/examples/webgl_geometry_minecraft.html)
- [Объёмная выборка](geometry/volume/three-js/examples/jsm/shaders/VolumeShader.js)
- [Выпуклая оболочка](geometry/shapes/three-js/examples/webgl_geometry_convex.html)
- [Рельеф и лучи](environment/terrain/three-js/examples/webgl_geometry_terrain_raycast.html)
- [Траектории](motion-math/spline/three-js/examples/webgl_geometry_spline_editor.html)
- [Параметрические поверхности](geometry/organic/three-js/examples/webgl_geometry_nurbs.html)
- [Динамическая карта](materials/dynamic-maps/three-js/examples/webgl_materials_texture_canvas.html)
- [Протяжённый свет](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html)
- [Отражение среды](materials/environment-maps/three-js/examples/webgl_materials_envmaps.html)
- [Оптические блики](lighting/lens-flares/three-js/examples/webgl_lensflares.html)
- [Контур](shaders/outline/three-js/examples/webgl_postprocessing_outline.html)
- [Ключевые кадры](animation/keyframes/three-js/examples/webgl_animation_keyframes.html)
- [Нормали](materials/maps/three-js/examples/webgl_materials_normalmap.html)
- [Карта высот](materials/maps/three-js/examples/webgl_materials_displacementmap.html)
- [Отсечение геометрии](geometry/clipping/three-js/examples/webgl_clipping.html)
- [Преломление воды, не подводная сцена](shaders/water-refraction/three-js/examples/jsm/shaders/WaterRefractionShader.js)
- [Локальное отражение](shaders/reflection/three-js/examples/jsm/objects/Reflector.js)
- [Плоские буквы](camera-and-stylization/text/three-js/examples/webgl_geometry_text_shapes.html)

## Новое пополнение (52 исходника)

- Все 13 направлений 22,9% (99/432), +6,0 п.п.; библиотека №1–12 23,2% (91/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 101/108 (93,5%), остаток 7; 52 новых исходника, 4 лицензии (506163 байт), всего 156+17=173.
- Новые первые материалы: F02, F03, F04, F05, F08, F10, F11, F12, F16, F18, F22, F24, F51, F53, F56, F57, F64, F67, F68, F69, F70, F71, F79, F80, F82, F88. Источники: Three.js (включая архивную версию r150, отдельная лицензия), Matter.js, Coding Train (MIT), MDN Web Audio (CC0), librosa (ISC); точные upstream SHA, blob SHA, лицензии и объём сохранены. Никакие сторонние движки, библиотеки, модели, изображения, звуки не включены в приложение. Примеры с внешними ресурсами и зависимостями предназначены для изучения, не являются готовыми сценами. Из аудиопримеров брать только анализ, не микрофон, фильтры, синтез или изменение музыки. Для льда, тепла и жидкости примеры ограничены указанной моделью; полное покрытие не подтверждено.
- №13 O02: в тяжёлом поле частиц Glitch повторно используются до 15 записей и их эллипсов на группу, массивы групп и суммы; рабочие записи локальны одному вызову, без разделения между кадрами или вложенными вызовами. Сохранены исходные формулы, порядок рисования, публичное поведение функций. V8: 1152507 утверждений PASS, включая сравнение команд и чисел 24 вариантов отрисовки со старым кодом на имитации Canvas, синтаксис движка PASS. Добавлена штатная регрессия изоляции и повторного кадра. Это не нативный растровый тест и не замер FPS; O02 остаётся 25%, №13 остаётся 20% до полного этапа. Установщик последним. Ещё не всё сделано.
- Без первых материалов: F06 Музыкальная техника; F21 Подводная сцена; F37 Бесконечные сцены; F48 Мягкие и природные поверхности; F54 Интерьеры; F81 Музыкальные предметы; F83 Превращения материалов. История ниже не является текущей шкалой.

[Тематический список новых исходников](NEW-SOURCES-2026-12-11-B.md).

## Первичный охват завершён (не полная готовность)

- Все 13 направлений 24,8% (107/432), +1,9 п.п.; библиотека №1–12 25,0% (98/392); №13 22,5% (9/40), +2,5 п.п., полное внедрение 0/10. Начальное наличие 108/108 (100,0%), остаток 0; 21 новых исходник, 2 лицензии (154888 байт), всего 177+17=194.
- Закрыт первый этап семи последних групп: F06, F21, F37, F48, F54, F81, F83. Сохранены исходники Three.js и Coding Train (MIT), myPhysicsLab (Apache-2.0), Sebastian Lague Hydraulic Erosion (MIT) с точными SHA и оригинальными лицензиями. Струна, каустики под водой, отражения и фракталы, материалы кожи/ткани, процедурная комната, эрозия; также лава, океан, мягкие тела, скелетное смешивание и маски переходов. Это справочные выборки, не полные комплекты и не интеграция сторонних движков. Не импортировать внешние модели, звуки, картинки или зависимости. Все 98 тематических групп получили первый материал, не все подэффекты; полный этап №1–12 ещё не завершён ни для одной группы.
- №13 O08: впервые выделена графическая CPU-тяжёлая задача в отдельный Web Worker, подготовка 200 текстур Stage при остановленном воспроизведении. Один ImageBitmap 384×384 в полёте, тот же детерминированный рисовальщик, без замены Canvas, отмена, тайм-аут, освобождение bitmap, fallback на прежний путь. Worker добавлен в разрешённые серверные JS и обязательный состав Windows-пакета. V8: синтаксис движка/worker и 13 адресных утверждений протокола на имитации worker PASS (порядок, ошибки, отмена, поздний ответ, тайм-аут, очистка). Добавлен штатный тест. Настоящий worker/WebView и нативные растры/FPS не проверены в этой среде. O08 0→25%, №13 20→22,5%, остальные методы без прироста. Установщик последним. Ещё не всё сделано.

[Новые исходники](NEW-SOURCES-2026-12-11-C.md).
