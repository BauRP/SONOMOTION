# Актуальная готовность 13 направлений — 11.12.2026

**Все 13 направлений 28,9% (125/432), +1,9 п.п.; библиотека №1–12 29,3% (115/392); №13 25%, полное внедрение 0/10. Первичный охват 108/108; 262 ранее скачанных уникальных исходника, новых внешних загрузок 0.**

Консервативная оценка подтверждённых этапов, не измерение времени или трудоёмкости. 4 равных этапа на каждую группу/метод, 25% за этап. Этапы последовательны; частичная проверка не закрывает весь последующий этап. 98 групп библиотеки и 10 методов внедрения отдельно; общий индекс 108 строк имеет равный вес каждой строки и не является готовностью всего приложения. Старый первичный охват — только инвентаризация, не готовность. Переход на новую шкалу — пересчёт, а не ухудшение работы или прирост.


Адресный реестр [SUBEFFECTS.md](SUBEFFECTS.md): 98 групп, 724 строки (включая 10 ещё не декомпозированных основных направлений), 7 точных соответствий F50. Новые 28 исходников Three.js (MIT) и librosa (ISC), точные upstream SHA/лицензии сохранены; остальные новые материалы — кандидаты, не подтверждённое покрытие каждого эффекта. F50: все 7 типов карт имеют прямой программный материал, этап 2 закрыт, комплект зависимостей и проверка не завершены. O07: расчёт медленного ветра 420 снежинок на фиксированной сетке 30 Гц, две кешированные Float64Array, интерполяция при отрисовке; аналитический точный публичный расчёт сохранён. 1748240 адресных проверок V8 PASS, максимальное отклонение 0,000686205 px, прозрачность 0,000007472; перемотка детерминирована. Не полный физический интегратор и не замер FPS.


8 групп F01/F02/F03/F04/F30/F31/F33/F58 получили адресные соответствия через [оригинальные примеры проекта](project-examples/README.md), без внешних зависимостей. 50 новых соответствий, всего 57 из 767 строк реестра; D01–D10 декомпозированы как рабочая карта. 81 адресное утверждение V8 PASS. Не считать это скачанными файлами или готовыми сценами. Новые 40 внешних исходников MIT — кандидаты для следующего этапа; часть требует отсутствующих зависимостей и моделей. O02/O09: повторно используемый буфер 420×3 Float64Array в «Снежном лесу», исключены 420 временных объектов на кадр и ненужные расчёты радиуса/хвоста; 828037 проверок V8 PASS, точное совпадение публичного расчёта и данных отрисовки, вложенность и возврат после исключения. Полный объём методов не завершён; FPS не измерен.


Новый пакет: 49 адресных соответствий (106/767), F05/F07/F09/F13/F19/F25/F32/F57: музыкальные фразы по переданным границам, огонь, искры, дым/пар, вода, свет, морфинг частиц, параллакс. Оригинальные нормированные примеры, 634 изолированных утверждений PASS. Требуют исходных масок/геометрии, разметки фраз и художественной адаптации; полные комплекты и нативная отрисовка не подтверждены. O02/O09: общий пользовательский слой spectrumLayer использует существующий ограниченный пул Float32Array вместо нового массива спектра на каждом кадре; совпали команды Canvas в 96 вариантах с имитацией анализатора/Canvas. Полный метод, FPS и нативный рендер не подтверждены.

## Шкала библиотеки №1–12

1. +25 п.п. — Есть относящийся к группе начальный программный материал (не просто ссылка на внешний сайт).
2. +25 п.п. — Все перечисленные владельцем подэффекты обеспечены непосредственно относящимися исходниками или записями; каждому пункту соответствует материал.
3. +25 п.п. — Собран полный пригодный для изучения комплект, включая необходимые части, лицензии и понятные инструкции; учтены зависимости и ограничения.
4. +25 п.п. — Полный комплект принят по проверяемому перечню: примеры/данные проверены в доступной среде, нет известных пропущенных пунктов. Это готовность библиотеки, не внедрение всех эффектов в приложение.

## Шкала внедрения №13

1. +25 п.п. — В рабочем коде найден хотя бы один конкретный частичный путь применения метода; скачанные материалы не считаются.
2. +25 п.п. — Реализован полный согласованный объём метода во всех применимых путях; не требуется применять метод там, где он не полезен.
3. +25 п.п. — Необходимые автоматические проверки полного объёма подтверждают качество, корректность и синхронизацию предпросмотра и экспорта.
4. +25 п.п. — Подтверждена польза и отсутствие критических регрессий в доступной среде; ручная проверка на ПК владельца отдельно, не блокирует программную готовность.

## Общий отчёт (главная шкала)

| № | Направление | Подтверждённые этапы | Готовность | Прирост |
|---:|---|---:|---:|---:|
| 1 | Десять основных направлений | 10/40 | 25,0% | +0,0 п.п. |
| 2 | Музыка и эквалайзеры | 11/24 | 45,8% | +4,2 п.п. |
| 3 | Огонь, электричество и энергия | 8/24 | 33,3% | +8,3 п.п. |
| 4 | Дым, воздух и погода | 7/24 | 29,2% | +4,2 п.п. |
| 5 | Вода, лёд, жидкости и краски | 7/24 | 29,2% | +4,2 п.п. |
| 6 | Свет, тени, отражения и цвет | 8/24 | 33,3% | +4,2 п.п. |
| 7 | Частицы и абстрактная графика | 10/28 | 35,7% | +3,6 п.п. |
| 8 | Люди, животные и природа | 8/32 | 25,0% | +0,0 п.п. |
| 9 | Материалы и 3D-объекты | 8/28 | 28,6% | +0,0 п.п. |
| 10 | Окружение, транспорт и космос | 6/20 | 30,0% | +5,0 п.п. |
| 11 | Камера, стилизация и переходы | 7/24 | 29,2% | +0,0 п.п. |
| 12 | Дополнительные тематические группы | 25/100 | 25,0% | +0,0 п.п. |
| 13 | Улучшение графики и оптимизация | 10/40 | 25,0% | +0,0 п.п. |

## №13 — каждый метод

| Метод | Готовность | Что реально есть | Что осталось |
|---|---:|---|---|
| O01 Кэширование графики | 25% | web/engine.js: stageCanvas (507), miamiStaticSkyline (6367): существующий кэш фона. | Расширить и проверить применимые кэши, инвалидирование и бюджет памяти. |
| O02 Повторное использование частиц | 25% | web/engine.js: withSpectrumLevels (7763), particle (349): повторное использование временных массивов в отрисовке частиц; не полный пул частиц. Дополнительно: упакованные Float64 параметры и направления частиц. Дополнительно: draw-local пул 15 записей и переиспользование групп. Дополнительно: withSnowForestDrawData — повторное использование 420×3 Float64Array, 828037 проверок V8 PASS. O02/O09: общий пользовательский слой spectrumLayer использует существующий ограниченный пул Float32Array вместо нового массива спектра на каждом кадре; совпали команды Canvas в 96 вариантах с имитацией анализатора/Canvas. Полный метод, FPS и нативный рендер не подтверждены. | Повторное использование самих записей частиц, жизненный цикл, сброс, границы и проверки. |
| O03 Уменьшение нагрузки тяжёлых эффектов | 25% | web/engine.js: haloLightBufferSize (5771), haloLight (5880–5884): уменьшенный буфер свечения и резкий основной проход. | Проверить/расширить тяжёлые мягкие эффекты, разные форматы и качество. |
| O04 Умная отрисовка объектов | 25% | web/engine.js: cyanCrowdVisible (13777), glitchParticleVisible (14637): отбрасывание невидимых объектов; существующие пути. | Проверить применимые сцены, уровни детализации, границы и плавность смены. |
| O05 Групповая отрисовка графики | 25% | web/engine.js: haloTickBatch (5795), применение (5836): группировка линий Canvas. Это не GPU batching. | Расширить совместимые группы с сохранением порядка, прозрачности и качества; не менять движок без разрешения. |
| O06 Локальная обработка графических эффектов | 25% | web/engine.js: radio mirror pass (6772), ограничение отражения снизу и размытие локального слоя; локальная графика тени (9413). | Ограничить применимые области тяжёлых эффектов, учесть радиусы размытия и шлейфов. |
| O07 Раздельный расчёт движения и отрисовки | 25% | web/engine.js: snowForestRenderFlakes — медленный ветер 420 снежинок на сетке 30 Гц, две Float64Array, интерполяция по абсолютному времени, прямой публичный расчёт сохранён. 1748240 проверок PASS в V8. | Расширить на применимые системы, полноценные физические интеграторы и проверки полного объёма; нативный рендер и FPS не подтверждены. |
| O08 Распределение работы между ядрами процессора | 25% | web/engine.js: prepareStageTextures, requestStageAtlasFrames, stageAtlasWorkerFrame; web/stage-atlas-worker.js: preparation of 200 stage atlas textures with same OffscreenCanvas painter, one transferred ImageBitmap at a time, termination/abort/timeout/fallback. server.py and package_inventory.py include worker. V8 isolated fake-worker protocol 13 assertions PASS; real Windows WebView/bitmap raster and benefit not yet verified. | Проверить реальные Worker/OffscreenCanvas/ImageBitmap на Windows, нативное совпадение растров и выигрыш; оценить остальные применимые CPU-тяжёлые задачи. Полный метод не закрыт. |
| O09 Компактное хранение данных объектов | 25% | web/engine.js: spectrumPlan (7731), withSpectrumLevels (7763): TypedArray и повторное использование; не все свойства частиц. Дополнительно: упакованные Float64 параметры и направления частиц. Дополнительно: withSnowForestDrawData — повторное использование 420×3 Float64Array, 828037 проверок V8 PASS. O02/O09: общий пользовательский слой spectrumLayer использует существующий ограниченный пул Float32Array вместо нового массива спектра на каждом кадре; совпали команды Canvas в 96 вариантах с имитацией анализатора/Canvas. Полный метод, FPS и нативный рендер не подтверждены. | Адаптировать числовые массивы к подходящим массовым объектам, проверить точность и память. |
| O10 Предварительная подготовка графики | 25% | web/app.js: prepareStageTextures (848), prepareWalkActors/prepareCyanCrowdTextures/prepareVinylTextures (877–879): предварительная подготовка выбранных сцен. | Расширить только нужные подготовки, проверить отмену, первый кадр, время и память. |

## №6 — каждый раздел

| Раздел | Готовность | Что есть | Примеры непокрытых задач |
|---|---:|---|---|
| F25 Источники света | 25% | Точечный свет | Неоновая трубка, LED-лента, маяк, фары |
| F26 Сценический свет | 25% | Один прожектор и его параметры | Пересекающиеся лазеры, световой занавес, диско-шар |
| F27 Лучи и свечение | 25% | Частицы-светлячки и затухание прозрачности | Солнечные лучи в тумане, свет через жалюзи, контровой свет |
| F28 Тени | 25% | Пример карты теней | Контактная тень, движущаяся тень вентилятора, тень листвы |
| F29 Отражения и преломление | 25% | Вода и преломление | Мокрый асфальт, отражение в витрине, призма |
| F30 Цветовые эффекты | 25% | Оттенок и насыщенность | Бегущая граница цвета, интерференция, выборочная окраска |

## Все группы библиотеки

| ID | Группа | Этапы | Готовность | Источники |
|---|---|---:|---:|---|
| D01 | Физические модели | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| D02 | Готовые системы анимации | 1/4 | 25% | [README.md](../effect-animation/shared/README.md), [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts), [Tween.ts](animation/smooth-motion/tween-js/src/Tween.ts), [AnimationMixer.js](animation/keyframes/three-js/src/animation/AnimationMixer.js), [webgl_animation_keyframes.html](animation/keyframes/three-js/examples/webgl_animation_keyframes.html) |
| D03 | Шейдеры | 1/4 | 25% | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [UnrealBloomPass.js](shaders/glow/three-js/examples/jsm/postprocessing/UnrealBloomPass.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js) |
| D04 | Системы освещения | 1/4 | 25% | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html), [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html) |
| D05 | Записи реальных движений человека | 1/4 | 25% | [manifest.json](../human-animation/manifest.json), [BVHLoader.js](human-motion/readers/three-js/examples/jsm/loaders/BVHLoader.js) |
| D06 | Скелетная анимация | 1/4 | 25% | [CCDIKSolver.js](skeletal-animation/inverse-kinematics/three-js/examples/jsm/animation/CCDIKSolver.js), [SkeletonUtils.js](skeletal-animation/retargeting/three-js/examples/jsm/utils/SkeletonUtils.js), [webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html), [webgl_animation_skinning_morph.html](human-motion/skin-morph/three-js/examples/webgl_animation_skinning_morph.html) |
| D07 | Математические формулы движения | 1/4 | 25% | [README.md](../effect-animation/shared/README.md), [MathUtils.js](motion-math/three-js/src/math/MathUtils.js), [ImprovedNoise.js](motion-math/three-js/examples/jsm/math/ImprovedNoise.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js), [vec2.js](physics/cloth-hair-rope/verlet-js/lib/vec2.js), [webgl_geometry_spline_editor.html](motion-math/spline/three-js/examples/webgl_geometry_spline_editor.html) |
| D08 | Процедурная генерация | 1/4 | 25% | [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [noise3D.glsl](procedural-generation/noise/webgl-noise/src/noise3D.glsl), [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js), [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html), [sketch.js](procedural-generation/reaction-diffusion/coding-train/CodingChallenges/CC_013_ReactionDiffusion/P5/sketch.js) |
| D09 | Демонстрационные проекты | 1/4 | 25% | [README.md](../effect-animation/fire-and-sparks/fire/README.md), [README.md](../effect-animation/fire-and-sparks/sparks/README.md), [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html) |
| D10 | Оптимизация графики | 1/4 | 25% | [webgl_instancing_performance.html](optimization/instancing/three-js/examples/webgl_instancing_performance.html), [Octree.js](optimization/spatial-index/three-js/examples/jsm/math/Octree.js), [LOD.js](optimization/three-js/src/objects/LOD.js), [Frustum.js](optimization/three-js/src/math/Frustum.js) |
| F01 | Спектры | 2/4 | 50% | [Оригинальный пример](project-examples/audio-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F02 | Звуковые волны | 2/4 | 50% | [Оригинальный пример](project-examples/audio-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F03 | Реакция на удар | 2/4 | 50% | [Оригинальный пример](project-examples/audio-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F04 | Реакция на частоты | 2/4 | 50% | [Оригинальный пример](project-examples/audio-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F05 | Реакция на музыкальную фразу | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F06 | Музыкальная техника | 1/4 | 25% | [AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts), [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts), [StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts), [StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts) |
| F07 | Пламя | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F08 | Тление и жар | 1/4 | 25% | [sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js) |
| F09 | Искры | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F10 | Молнии и разряды | 1/4 | 25% | [LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js), [LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js), [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) |
| F11 | Взрывы и ударные волны | 1/4 | 25% | [firework.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/firework.js), [particle.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/particle.js), [sketch.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/sketch.js) |
| F12 | Плазма и энергетические поля | 1/4 | 25% | [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) |
| F13 | Дым и пар | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F14 | Туман и дымка | 1/4 | 25% | [fog_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js), [fog_pars_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_pars_fragment.glsl.js) |
| F15 | Пыль и песок | 1/4 | 25% | [README.md](../effect-animation/air/dust/README.md) |
| F16 | Ветер | 1/4 | 25% | [particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js), [sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js) |
| F17 | Облака и небо | 1/4 | 25% | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F18 | Дождь и снег | 1/4 | 25% | [drop.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/drop.js), [sketch.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/sketch.js), [sketch.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/sketch.js), [snowflake.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/snowflake.js) |
| F19 | Поверхность воды | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F20 | Течение и брызги | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F21 | Подводная сцена | 1/4 | 25% | [webgpu_caustics.html](physics/underwater/three-js/examples/webgpu_caustics.html), [webgpu_volume_caustics.html](physics/underwater/three-js/examples/webgpu_volume_caustics.html) |
| F22 | Лёд и иней | 1/4 | 25% | [particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js), [sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js) |
| F23 | Чернила и краски | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F24 | Другие жидкости | 1/4 | 25% | [fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js), [fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js), [sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js), [webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html) |
| F25 | Источники света | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F26 | Сценический свет | 1/4 | 25% | [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html) |
| F27 | Лучи и свечение | 1/4 | 25% | [README.md](../effect-animation/light-and-stars/light-spots/README.md), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html), [webgl_postprocessing_outline.html](shaders/outline/three-js/examples/webgl_postprocessing_outline.html) |
| F28 | Тени | 1/4 | 25% | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html) |
| F29 | Отражения и преломление | 1/4 | 25% | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [webgl_materials_envmaps.html](materials/environment-maps/three-js/examples/webgl_materials_envmaps.html), [WaterRefractionShader.js](shaders/water-refraction/three-js/examples/jsm/shaders/WaterRefractionShader.js), [Reflector.js](shaders/reflection/three-js/examples/jsm/objects/Reflector.js) |
| F30 | Цветовые эффекты | 2/4 | 50% | [Оригинальный пример](project-examples/color-effects.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F31 | Потоки частиц | 2/4 | 50% | [Оригинальный пример](project-examples/motion-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F32 | Превращения из частиц | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F33 | Шлейфы и ленты | 2/4 | 50% | [Оригинальный пример](project-examples/motion-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F34 | Геометрические формы | 1/4 | 25% | [webgl_geometry_shapes.html](geometry/shapes/three-js/examples/webgl_geometry_shapes.html), [webgl_geometry_convex.html](geometry/shapes/three-js/examples/webgl_geometry_convex.html), [webgl_clipping.html](geometry/clipping/three-js/examples/webgl_clipping.html) |
| F35 | Математические узоры | 1/4 | 25% | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [webgl_points_waves.html](geometry/particle-waves/three-js/examples/webgl_points_waves.html) |
| F36 | Деформации | 1/4 | 25% | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F37 | Бесконечные сцены | 1/4 | 25% | [webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html), [sketch.js](geometry/fractal-zoom/coding-train/CodingChallenges/CC_021_Mandelbrot/P5/sketch.js) |
| F38 | Перемещение человека | 1/4 | 25% | [manifest.json](../human-animation/manifest.json), [webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html) |
| F39 | Позы и повседневные движения | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F40 | Голова, взгляд и мимика | 1/4 | 25% | [webgl_morphtargets_face.html](human-motion/facial-morph/three-js/examples/webgl_morphtargets_face.html) |
| F41 | Руки и взаимодействие с предметами | 1/4 | 25% | [webgl_animation_skinning_ik.html](human-motion/hand-ik/three-js/examples/webgl_animation_skinning_ik.html) |
| F42 | Танцы и сценические движения | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F43 | Волосы, шерсть, перья и ткань | 1/4 | 25% | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [physics_ammo_cloth.html](physics/wind-cloth/three-js/examples/physics_ammo_cloth.html) |
| F44 | Животные и стаи | 1/4 | 25% | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F45 | Растительность | 1/4 | 25% | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| F46 | Металлы и минералы | 1/4 | 25% | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_clearcoat.html](materials/clearcoat/three-js/examples/webgl_materials_physical_clearcoat.html), [webgl_materials_physical_clearcoat.html](materials/layered/three-js-r150/examples/webgl_materials_physical_clearcoat.html) |
| F47 | Стекло и прозрачные материалы | 1/4 | 25% | [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_transmission.html](materials/transmission/three-js/examples/webgl_materials_physical_transmission.html), [webgl_materials_physical_transmission_alpha.html](materials/transparent-liquid/three-js/examples/webgl_materials_physical_transmission_alpha.html) |
| F48 | Мягкие и природные поверхности | 1/4 | 25% | [webgl_loader_gltf_sheen.html](materials/soft-surfaces/three-js/examples/webgl_loader_gltf_sheen.html), [webgl_materials_subsurface_scattering.html](materials/soft-surfaces/three-js/examples/webgl_materials_subsurface_scattering.html), [webgpu_materials_sss.html](materials/soft-surfaces/three-js/examples/webgpu_materials_sss.html) |
| F49 | Следы на поверхностях | 1/4 | 25% | [webgl_decals.html](materials/decals/three-js/examples/webgl_decals.html) |
| F50 | Карты для 3D-материалов | 2/4 | 50% | [Семь типов карт и точные исходники](SUBEFFECTS.md#f50-карты-для-3d-материалов) |
| F51 | Механизмы и реквизит | 1/4 | 25% | [constraints.js](physics/mechanics/matter-js/examples/constraints.js), [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [physics_ammo_rope.html](physics/rope/three-js/examples/physics_ammo_rope.html) |
| F52 | Разрушение и сборка | 1/4 | 25% | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F53 | Город и транспорт | 1/4 | 25% | [webgl_materials_car.html](environment/vehicles/three-js/examples/webgl_materials_car.html), [car.js](physics/vehicles/matter-js/examples/car.js) |
| F54 | Интерьеры | 1/4 | 25% | [RoomEnvironment.js](environment/interiors/three-js/examples/jsm/environments/RoomEnvironment.js), [webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html) |
| F55 | Природные сцены | 1/4 | 25% | [webgl_geometry_terrain.html](environment/terrain/three-js/examples/webgl_geometry_terrain.html), [webgl_geometry_minecraft.html](environment/voxel-terrain/three-js/examples/webgl_geometry_minecraft.html), [webgl_geometry_terrain_raycast.html](environment/terrain/three-js/examples/webgl_geometry_terrain_raycast.html) |
| F56 | Космос | 1/4 | 25% | [planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js), [sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js), [Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js), [sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js) |
| F57 | Многослойные фоны | 2/4 | 50% | [Оригинальный пример](project-examples/environment-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F58 | Движения камеры | 2/4 | 50% | [Оригинальный пример](project-examples/motion-geometry.mjs) и [точные соответствия](SUBEFFECTS.md) |
| F59 | Оптика | 1/4 | 25% | [BokehPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/BokehPass.js), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html) |
| F60 | Рисованная графика | 1/4 | 25% | [ToonShader.js](camera-and-stylization/toon/three-js/examples/jsm/shaders/ToonShader.js) |
| F61 | Ретро и цифровые эффекты | 1/4 | 25% | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js), [RGBShiftShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/RGBShiftShader.js) |
| F62 | Анимация текста | 1/4 | 25% | [webgl_geometry_text.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text.html), [webgl_geometry_text_shapes.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text_shapes.html) |
| F63 | Переходы между сценами | 1/4 | 25% | [webgl_postprocessing_transition.html](camera-and-stylization/transitions/three-js/examples/webgl_postprocessing_transition.html), [webgl_postprocessing_masking.html](camera-and-stylization/masking/three-js/examples/webgl_postprocessing_masking.html) |
| F64 | Воздух | 1/4 | 25% | [particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js), [sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js) |
| F65 | Атмосфера | 1/4 | 25% | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F66 | Жидкости | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js) |
| F67 | Густые вещества | 1/4 | 25% | [fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js), [fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js), [sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js), [webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html) |
| F68 | Холод | 1/4 | 25% | [particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js), [sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js) |
| F69 | Жар и тление | 1/4 | 25% | [sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js) |
| F70 | Электричество и плазма | 1/4 | 25% | [LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js), [LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js), [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) |
| F71 | Сыпучие материалы | 1/4 | 25% | [sketch.js](physics/granular/coding-train/CodingChallenges/CC_107_sandpiles/P5/sketch.js), [avalanche.js](physics/granular/matter-js/examples/avalanche.js) |
| F72 | Разрушение | 1/4 | 25% | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F73 | Растения | 1/4 | 25% | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| F74 | Органические формы | 1/4 | 25% | [webgl_geometry_nurbs.html](geometry/organic/three-js/examples/webgl_geometry_nurbs.html), [blob.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/blob.js), [sketch.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/sketch.js) |
| F75 | Животные и стаи | 1/4 | 25% | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F76 | Персонажи | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F77 | Волосы и оперение | 1/4 | 25% | [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js) |
| F78 | Ткань и гибкие предметы | 1/4 | 25% | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [spiderweb.html](physics/cloth-hair-rope/verlet-js/examples/spiderweb.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F79 | Мягкие тела | 1/4 | 25% | [softBody.js](physics/soft-bodies/matter-js/examples/softBody.js), [physics_ammo_volume.html](physics/soft-bodies/three-js/examples/physics_ammo_volume.html) |
| F80 | Механика | 1/4 | 25% | [constraints.js](physics/mechanics/matter-js/examples/constraints.js), [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [sketch.js](physics/pendulum/coding-train/CodingChallenges/CC_093_DoublePendulum/P5/sketch.js) |
| F81 | Музыкальные предметы | 1/4 | 25% | [AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts), [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts), [StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts), [StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts) |
| F82 | Космос | 1/4 | 25% | [planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js), [sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js), [Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js), [sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js) |
| F83 | Превращения материалов | 1/4 | 25% | [Erosion.cs](physics/material-transformation/hydraulic-erosion/Assets/Scripts/Erosion.cs) |
| F84 | Узоры | 1/4 | 25% | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl) |
| F85 | Объёмные формы | 1/4 | 25% | [webgl_geometry_extrude_shapes.html](geometry/volume/three-js/examples/webgl_geometry_extrude_shapes.html), [VolumeShader.js](geometry/volume/three-js/examples/jsm/shaders/VolumeShader.js) |
| F86 | Движения форм | 1/4 | 25% | [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts) |
| F87 | Цифровая графика | 1/4 | 25% | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F88 | Музыкальные формы | 1/4 | 25% | [curve.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/curve.js), [sketch.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/sketch.js), [app.js](music-and-equalizers/waveform/mdn-webaudio/voice-change-o-matic/scripts/app.js) |

Оценка по реестру и указанным рабочим путям; не повторная побайтовая проверка всех старых файлов, не полный замер FPS. Не начислять проценты за документы, повторные проверки или ссылки без фактического прохождения следующего этапа. При последующих работах обновлять readiness, обосновывать каждый переход конкретными исходниками/проверками. [Инвентаризация](COVERAGE.md) — вспомогательная, не главный отчёт.

## Последнее пополнение — 11.12.2026

- Все 13 направлений 16,9% (73/432), +2,1 п.п.; библиотека №1–12 16,6% (65/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 75/108 (69,4%), остаток 33; 31 новых исходников (206102 байт), всего 104+17=121.
- Новые первые материалы: F34, F62, F49, F50, F41, F63, F55, F85, F74. Дополнены также свет, музыка, математика, анимация и материалы. Все 31 исходник Three.js MIT, закреплён upstream ab9d9c0d294a0c6dcd615af0fa552e56b60fc717, сохранён имеющийся LICENSE. Примеры требуют исходных зависимостей; картинки, звук, модели не копировались; снег и преломление воды не засчитаны как полноценная погода или подводная сцена.
- №13 O02/O09: упакованы постоянные числовые параметры и направления частиц в Float64Array с ограниченным ростом и LRU 16×180; сохранена точность, порядок и публичная выдача независимых объектов. V8 сравнение прежнего и нового алгоритма: 1701408 числовых/граничных утверждений PASS, синтаксис движка PASS. Добавлен штатный тест. Это частичное внедрение, без прироста этапа №13, без замера FPS и без заявления полного Windows CI. Установщик последним. Ещё не всё сделано.

## Следующее пополнение — 11.12.2026

- Все 13 направлений 22,9% (99/432), +6,0 п.п.; библиотека №1–12 23,2% (91/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 101/108 (93,5%), остаток 7; 52 новых исходника, 4 лицензии (506163 байт), всего 156+17=173.
- Новые первые материалы: F02, F03, F04, F05, F08, F10, F11, F12, F16, F18, F22, F24, F51, F53, F56, F57, F64, F67, F68, F69, F70, F71, F79, F80, F82, F88. Источники: Three.js (включая архивную версию r150, отдельная лицензия), Matter.js, Coding Train (MIT), MDN Web Audio (CC0), librosa (ISC); точные upstream SHA, blob SHA, лицензии и объём сохранены. Никакие сторонние движки, библиотеки, модели, изображения, звуки не включены в приложение. Примеры с внешними ресурсами и зависимостями предназначены для изучения, не являются готовыми сценами. Из аудиопримеров брать только анализ, не микрофон, фильтры, синтез или изменение музыки. Для льда, тепла и жидкости примеры ограничены указанной моделью; полное покрытие не подтверждено.
- №13 O02: в тяжёлом поле частиц Glitch повторно используются до 15 записей и их эллипсов на группу, массивы групп и суммы; рабочие записи локальны одному вызову, без разделения между кадрами или вложенными вызовами. Сохранены исходные формулы, порядок рисования, публичное поведение функций. V8: 1152507 утверждений PASS, включая сравнение команд и чисел 24 вариантов отрисовки со старым кодом на имитации Canvas, синтаксис движка PASS. Добавлена штатная регрессия изоляции и повторного кадра. Это не нативный растровый тест и не замер FPS; O02 остаётся 25%, №13 остаётся 20% до полного этапа. Установщик последним. Ещё не всё сделано.
- Без первых материалов: F06 Музыкальная техника; F21 Подводная сцена; F37 Бесконечные сцены; F48 Мягкие и природные поверхности; F54 Интерьеры; F81 Музыкальные предметы; F83 Превращения материалов. История ниже не является текущей шкалой.

## Новое пополнение — 11.12.2026

- Все 13 направлений 24,8% (107/432), +1,9 п.п.; библиотека №1–12 25,0% (98/392); №13 22,5% (9/40), +2,5 п.п., полное внедрение 0/10. Начальное наличие 108/108 (100,0%), остаток 0; 21 новых исходник, 2 лицензии (154888 байт), всего 177+17=194.
- Закрыт первый этап семи последних групп: F06, F21, F37, F48, F54, F81, F83. Сохранены исходники Three.js и Coding Train (MIT), myPhysicsLab (Apache-2.0), Sebastian Lague Hydraulic Erosion (MIT) с точными SHA и оригинальными лицензиями. Струна, каустики под водой, отражения и фракталы, материалы кожи/ткани, процедурная комната, эрозия; также лава, океан, мягкие тела, скелетное смешивание и маски переходов. Это справочные выборки, не полные комплекты и не интеграция сторонних движков. Не импортировать внешние модели, звуки, картинки или зависимости. Все 98 тематических групп получили первый материал, не все подэффекты; полный этап №1–12 ещё не завершён ни для одной группы.
- №13 O08: впервые выделена графическая CPU-тяжёлая задача в отдельный Web Worker, подготовка 200 текстур Stage при остановленном воспроизведении. Один ImageBitmap 384×384 в полёте, тот же детерминированный рисовальщик, без замены Canvas, отмена, тайм-аут, освобождение bitmap, fallback на прежний путь. Worker добавлен в разрешённые серверные JS и обязательный состав Windows-пакета. V8: синтаксис движка/worker и 13 адресных утверждений протокола на имитации worker PASS (порядок, ошибки, отмена, поздний ответ, тайм-аут, очистка). Добавлен штатный тест. Настоящий worker/WebView и нативные растры/FPS не проверены в этой среде. O08 0→25%, №13 20→22,5%, остальные методы без прироста. Установщик последним. Ещё не всё сделано.
