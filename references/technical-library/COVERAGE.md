# График наполнения — 11.12.2026

**Текущий расширенный охват: 56/108 (51,9%); без первичного материала 52.** На одинаковой новой шкале 46/108 (42,6%) → 56/108 (51,9%), +9,3 п.п. Предыдущая шкала 98 групп остаётся 46/98 (46,9%). Ниже сохранены исторические сведения первого пакета.

Всего 65 исходников и 7 лицензий в технической библиотеке. №13: 10/10 справочных наборов; подтверждённое внедрение 0/10.

13/98 (13.3%) → 46/98 (46.9%), +33.7 п.п. Осталось 52 групп без первичного источника.

10 согласованных направлений + 63 группы из основных разделов файла + 25 дополнительных групп = 98 строк. Это первичный охват, не завершение каждого перечисленного эффекта; все группы остаются открыты для расширения. Оригинальный перечень с каждым названием сохранён в [OWNER-REQUEST.txt](OWNER-REQUEST.txt). Один исходник может служить нескольким связанным группам, но считается одним файлом. Отдельно: 44 новых исходника, 5 лицензий, 0 видео, 0 новых записей движений.

## Десять направлений

| ID | Направление | Статус | Материалы |
|---|---|---|---|
| D01 | Физические модели | Есть первичный материал | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| D02 | Готовые системы анимации | Есть первичный материал | [README.md](../effect-animation/shared/README.md), [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts), [Tween.ts](animation/smooth-motion/tween-js/src/Tween.ts), [AnimationMixer.js](animation/keyframes/three-js/src/animation/AnimationMixer.js) |
| D03 | Шейдеры | Есть первичный материал | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [UnrealBloomPass.js](shaders/glow/three-js/examples/jsm/postprocessing/UnrealBloomPass.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js) |
| D04 | Системы освещения | Есть первичный материал | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html), [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html) |
| D05 | Записи реальных движений человека | Есть первичный материал | [manifest.json](../human-animation/manifest.json), [BVHLoader.js](human-motion/readers/three-js/examples/jsm/loaders/BVHLoader.js) |
| D06 | Скелетная анимация | Есть первичный материал | [CCDIKSolver.js](skeletal-animation/inverse-kinematics/three-js/examples/jsm/animation/CCDIKSolver.js), [SkeletonUtils.js](skeletal-animation/retargeting/three-js/examples/jsm/utils/SkeletonUtils.js) |
| D07 | Математические формулы движения | Есть первичный материал | [README.md](../effect-animation/shared/README.md), [MathUtils.js](motion-math/three-js/src/math/MathUtils.js), [ImprovedNoise.js](motion-math/three-js/examples/jsm/math/ImprovedNoise.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js), [vec2.js](physics/cloth-hair-rope/verlet-js/lib/vec2.js) |
| D08 | Процедурная генерация | Есть первичный материал | [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [noise3D.glsl](procedural-generation/noise/webgl-noise/src/noise3D.glsl), [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js), [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| D09 | Демонстрационные проекты | Есть первичный материал | [README.md](../effect-animation/fire-and-sparks/fire/README.md), [README.md](../effect-animation/fire-and-sparks/sparks/README.md), [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html) |
| D10 | Оптимизация графики | Есть первичный материал | [webgl_instancing_performance.html](optimization/instancing/three-js/examples/webgl_instancing_performance.html), [Octree.js](optimization/spatial-index/three-js/examples/jsm/math/Octree.js), [LOD.js](optimization/three-js/src/objects/LOD.js), [Frustum.js](optimization/three-js/src/math/Frustum.js) |

## 1. Музыка и эквалайзеры (1/6)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F01 | Спектры | Есть первичный материал | [AudioAnalyser.js](music-and-equalizers/three-js/src/audio/AudioAnalyser.js) |
| F02 | Звуковые волны | Нет материала | — |
| F03 | Реакция на удар | Нет материала | — |
| F04 | Реакция на частоты | Нет материала | — |
| F05 | Реакция на музыкальную фразу | Нет материала | — |
| F06 | Музыкальная техника | Нет материала | — |

## 2. Огонь, электричество и энергия (2/6)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F07 | Пламя | Есть первичный материал | [README.md](../effect-animation/fire-and-sparks/fire/README.md) |
| F08 | Тление и жар | Нет материала | — |
| F09 | Искры | Есть первичный материал | [README.md](../effect-animation/fire-and-sparks/sparks/README.md) |
| F10 | Молнии и разряды | Нет материала | — |
| F11 | Взрывы и ударные волны | Нет материала | — |
| F12 | Плазма и энергетические поля | Нет материала | — |

## 3. Дым, воздух и погода (3/6)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F13 | Дым и пар | Есть первичный материал | [README.md](../effect-animation/air/smoke/README.md) |
| F14 | Туман и дымка | Нет материала | — |
| F15 | Пыль и песок | Есть первичный материал | [README.md](../effect-animation/air/dust/README.md) |
| F16 | Ветер | Нет материала | — |
| F17 | Облака и небо | Есть первичный материал | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F18 | Дождь и снег | Нет материала | — |

## 4. Вода, лёд, жидкости и краски (3/6)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F19 | Поверхность воды | Есть первичный материал | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html) |
| F20 | Течение и брызги | Есть первичный материал | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F21 | Подводная сцена | Нет материала | — |
| F22 | Лёд и иней | Нет материала | — |
| F23 | Чернила и краски | Есть первичный материал | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F24 | Другие жидкости | Нет материала | — |

## 5. Свет, тени, отражения и цвет (4/6)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F25 | Источники света | Нет материала | — |
| F26 | Сценический свет | Есть первичный материал | [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html) |
| F27 | Лучи и свечение | Есть первичный материал | [README.md](../effect-animation/light-and-stars/light-spots/README.md) |
| F28 | Тени | Есть первичный материал | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html) |
| F29 | Отражения и преломление | Есть первичный материал | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js) |
| F30 | Цветовые эффекты | Нет материала | — |

## 6. Частицы, геометрия и абстрактная графика (4/7)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F31 | Потоки частиц | Есть первичный материал | [README.md](../effect-animation/shared/README.md) |
| F32 | Превращения из частиц | Нет материала | — |
| F33 | Шлейфы и ленты | Есть первичный материал | [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F34 | Геометрические формы | Нет материала | — |
| F35 | Математические узоры | Есть первичный материал | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl) |
| F36 | Деформации | Есть первичный материал | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F37 | Бесконечные сцены | Нет материала | — |

## 7. Люди, животные и живая природа (5/8)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F38 | Перемещение человека | Есть первичный материал | [manifest.json](../human-animation/manifest.json) |
| F39 | Позы и повседневные движения | Есть первичный материал | [manifest.json](../human-animation/manifest.json) |
| F40 | Голова, взгляд и мимика | Нет материала | — |
| F41 | Руки и взаимодействие с предметами | Нет материала | — |
| F42 | Танцы и сценические движения | Нет материала | — |
| F43 | Волосы, шерсть, перья и ткань | Есть первичный материал | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js) |
| F44 | Животные и стаи | Есть первичный материал | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F45 | Растительность | Есть первичный материал | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |

## 8. Материалы, поверхности и 3D-объекты (2/7)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F46 | Металлы и минералы | Есть первичный материал | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js) |
| F47 | Стекло и прозрачные материалы | Есть первичный материал | [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js) |
| F48 | Мягкие и природные поверхности | Нет материала | — |
| F49 | Следы на поверхностях | Нет материала | — |
| F50 | Карты для 3D-материалов | Нет материала | — |
| F51 | Механизмы и реквизит | Нет материала | — |
| F52 | Разрушение и сборка | Нет материала | — |

## 9. Окружение, транспорт и космос (0/5)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F53 | Город и транспорт | Нет материала | — |
| F54 | Интерьеры | Нет материала | — |
| F55 | Природные сцены | Нет материала | — |
| F56 | Космос | Нет материала | — |
| F57 | Многослойные фоны | Нет материала | — |

## 10. Камера, стилизация, надписи и переходы (2/6)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F58 | Движения камеры | Нет материала | — |
| F59 | Оптика | Есть первичный материал | [BokehPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/BokehPass.js) |
| F60 | Рисованная графика | Нет материала | — |
| F61 | Ретро и цифровые эффекты | Есть первичный материал | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js), [RGBShiftShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/RGBShiftShader.js) |
| F62 | Анимация текста | Нет материала | — |
| F63 | Переходы между сценами | Нет материала | — |

## 11. Дополнительные тематические списки (10/25)

| ID | Группа | Статус | Материалы |
|---|---|---|---|
| F64 | Воздух | Нет материала | — |
| F65 | Атмосфера | Есть первичный материал | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F66 | Жидкости | Есть первичный материал | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js) |
| F67 | Густые вещества | Нет материала | — |
| F68 | Холод | Нет материала | — |
| F69 | Жар и тление | Нет материала | — |
| F70 | Электричество и плазма | Нет материала | — |
| F71 | Сыпучие материалы | Нет материала | — |
| F72 | Разрушение | Нет материала | — |
| F73 | Растения | Есть первичный материал | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| F74 | Органические формы | Нет материала | — |
| F75 | Животные и стаи | Есть первичный материал | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F76 | Персонажи | Есть первичный материал | [manifest.json](../human-animation/manifest.json) |
| F77 | Волосы и оперение | Есть первичный материал | [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js) |
| F78 | Ткань и гибкие предметы | Есть первичный материал | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [spiderweb.html](physics/cloth-hair-rope/verlet-js/examples/spiderweb.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F79 | Мягкие тела | Нет материала | — |
| F80 | Механика | Нет материала | — |
| F81 | Музыкальные предметы | Нет материала | — |
| F82 | Космос | Нет материала | — |
| F83 | Превращения материалов | Нет материала | — |
| F84 | Узоры | Есть первичный материал | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl) |
| F85 | Объёмные формы | Нет материала | — |
| F86 | Движения форм | Есть первичный материал | [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts) |
| F87 | Цифровая графика | Есть первичный материал | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F88 | Музыкальные формы | Нет материала | — |


## Направление отчёта №13. Улучшение графики и оптимизация (10/10)

| ID | Метод | Материалы | Подтверждённое внедрение |
|---|---|---|---|
| O01 | [Кэширование графики](optimization/01-cache/README.md) | 1 новых исходников | Не подтверждено |
| O02 | [Повторное использование частиц](optimization/02-object-pool/README.md) | 1 новых исходников | Не подтверждено |
| O03 | [Уменьшение нагрузки тяжёлых эффектов](optimization/03-multi-resolution/README.md) | 2 новых исходников | Не подтверждено |
| O04 | [Умная отрисовка объектов](optimization/04-culling-lod/README.md) | 1 новых исходников | Не подтверждено |
| O05 | [Групповая отрисовка графики](optimization/05-batching/README.md) | 4 новых исходников | Не подтверждено |
| O06 | [Локальная обработка графических эффектов](optimization/06-local-effects/README.md) | 1 новых исходников | Не подтверждено |
| O07 | [Раздельный расчёт движения и отрисовки](optimization/07-fixed-timestep/README.md) | 1 новых исходников | Не подтверждено |
| O08 | [Распределение работы между ядрами процессора](optimization/08-workers/README.md) | 4 новых исходников | Не подтверждено |
| O09 | [Компактное хранение данных объектов](optimization/09-typed-arrays/README.md) | 2 новых исходников | Не подтверждено |
| O10 | [Предварительная подготовка графики](optimization/10-prewarming/README.md) | 4 новых исходников | Не подтверждено |

[Порядок совместной работы](optimization/README.md).
