# Актуальная готовность 13 направлений — 11.12.2026

**Все 13 направлений 16,9% (73/432), +2,1 п.п.; библиотека №1–12 16,6% (65/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 75/108 (69,4%), остаток 33; 31 новых исходников (206102 байт), всего 104+17=121.**

Консервативная оценка подтверждённых этапов, не измерение времени или трудоёмкости. 4 равных этапа на каждую группу/метод, 25% за этап. Этапы последовательны; частичная проверка не закрывает весь последующий этап. 98 групп библиотеки и 10 методов внедрения отдельно; общий индекс 108 строк имеет равный вес каждой строки и не является готовностью всего приложения. Старый первичный охват — только инвентаризация, не готовность. Переход на новую шкалу — пересчёт, а не ухудшение работы или прирост.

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
| 6 | Свет, тени, отражения и цвет | 6/24 | 25,0% | +0,0 п.п. |
| 8 | Люди, животные и природа | 8/32 | 25,0% | +3,1 п.п. |
| 11 | Камера, стилизация и переходы | 6/24 | 25,0% | +8,3 п.п. |
| 7 | Частицы и абстрактная графика | 6/28 | 21,4% | +3,5 п.п. |
| 13 | Улучшение графики и оптимизация | 8/40 | 20,0% | +0,0 п.п. |
| 9 | Материалы и 3D-объекты | 5/28 | 17,9% | +7,2 п.п. |
| 4 | Дым, воздух и погода | 4/24 | 16,7% | +0,0 п.п. |
| 12 | Дополнительные тематические группы | 13/100 | 13,0% | +2,0 п.п. |
| 5 | Вода, лёд, жидкости и краски | 3/24 | 12,5% | +0,0 п.п. |
| 3 | Огонь, электричество и энергия | 2/24 | 8,3% | +0,0 п.п. |
| 10 | Окружение, транспорт и космос | 1/20 | 5,0% | +5,0 п.п. |
| 2 | Музыка и эквалайзеры | 1/24 | 4,2% | +0,0 п.п. |

## №13 — каждый метод

| Метод | Готовность | Что реально есть | Что осталось |
|---|---:|---|---|
| O01 Кэширование графики | 25% | web/engine.js: stageCanvas (507), miamiStaticSkyline (6367): существующий кэш фона. | Расширить и проверить применимые кэши, инвалидирование и бюджет памяти. |
| O02 Повторное использование частиц | 25% | web/engine.js: withSpectrumLevels (7763), particle (349): повторное использование временных массивов в отрисовке частиц; не полный пул частиц. Дополнительно: упакованные Float64 параметры и направления частиц. | Повторное использование самих записей частиц, жизненный цикл, сброс, границы и проверки. |
| O03 Уменьшение нагрузки тяжёлых эффектов | 25% | web/engine.js: haloLightBufferSize (5771), haloLight (5880–5884): уменьшенный буфер свечения и резкий основной проход. | Проверить/расширить тяжёлые мягкие эффекты, разные форматы и качество. |
| O04 Умная отрисовка объектов | 25% | web/engine.js: cyanCrowdVisible (13777), glitchParticleVisible (14637): отбрасывание невидимых объектов; существующие пути. | Проверить применимые сцены, уровни детализации, границы и плавность смены. |
| O05 Групповая отрисовка графики | 25% | web/engine.js: haloTickBatch (5795), применение (5836): группировка линий Canvas. Это не GPU batching. | Расширить совместимые группы с сохранением порядка, прозрачности и качества; не менять движок без разрешения. |
| O06 Локальная обработка графических эффектов | 25% | web/engine.js: radio mirror pass (6772), ограничение отражения снизу и размытие локального слоя; локальная графика тени (9413). | Ограничить применимые области тяжёлых эффектов, учесть радиусы размытия и шлейфов. |
| O07 Раздельный расчёт движения и отрисовки | 0% | Не подтверждён конкретный графический путь с фиксированным шагом физики и интерполяцией 30/60. Абсолютное время само по себе не равно этому методу. | Выбрать медленную систему, реализовать шаг и интерполяцию, проверить перемотку и музыкальные удары. |
| O08 Распределение работы между ядрами процессора | 0% | web/app.js: Worker (1250) относится к анализу музыки, не подтверждает распределение именно графических вычислений. | Выбрать независимую CPU-тяжёлую графическую работу, реализовать worker, отмену, fallback и проверить обмен данными. |
| O09 Компактное хранение данных объектов | 25% | web/engine.js: spectrumPlan (7731), withSpectrumLevels (7763): TypedArray и повторное использование; не все свойства частиц. Дополнительно: упакованные Float64 параметры и направления частиц. | Адаптировать числовые массивы к подходящим массовым объектам, проверить точность и память. |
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
| D06 | Скелетная анимация | 1/4 | 25% | [CCDIKSolver.js](skeletal-animation/inverse-kinematics/three-js/examples/jsm/animation/CCDIKSolver.js), [SkeletonUtils.js](skeletal-animation/retargeting/three-js/examples/jsm/utils/SkeletonUtils.js) |
| D07 | Математические формулы движения | 1/4 | 25% | [README.md](../effect-animation/shared/README.md), [MathUtils.js](motion-math/three-js/src/math/MathUtils.js), [ImprovedNoise.js](motion-math/three-js/examples/jsm/math/ImprovedNoise.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js), [vec2.js](physics/cloth-hair-rope/verlet-js/lib/vec2.js), [webgl_geometry_spline_editor.html](motion-math/spline/three-js/examples/webgl_geometry_spline_editor.html) |
| D08 | Процедурная генерация | 1/4 | 25% | [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [noise3D.glsl](procedural-generation/noise/webgl-noise/src/noise3D.glsl), [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js), [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| D09 | Демонстрационные проекты | 1/4 | 25% | [README.md](../effect-animation/fire-and-sparks/fire/README.md), [README.md](../effect-animation/fire-and-sparks/sparks/README.md), [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html) |
| D10 | Оптимизация графики | 1/4 | 25% | [webgl_instancing_performance.html](optimization/instancing/three-js/examples/webgl_instancing_performance.html), [Octree.js](optimization/spatial-index/three-js/examples/jsm/math/Octree.js), [LOD.js](optimization/three-js/src/objects/LOD.js), [Frustum.js](optimization/three-js/src/math/Frustum.js) |
| F01 | Спектры | 1/4 | 25% | [AudioAnalyser.js](music-and-equalizers/three-js/src/audio/AudioAnalyser.js), [webaudio_visualizer.html](music-and-equalizers/audio-visualizer/three-js/examples/webaudio_visualizer.html) |
| F02 | Звуковые волны | 0/4 | 0% | — |
| F03 | Реакция на удар | 0/4 | 0% | — |
| F04 | Реакция на частоты | 0/4 | 0% | — |
| F05 | Реакция на музыкальную фразу | 0/4 | 0% | — |
| F06 | Музыкальная техника | 0/4 | 0% | — |
| F07 | Пламя | 1/4 | 25% | [README.md](../effect-animation/fire-and-sparks/fire/README.md) |
| F08 | Тление и жар | 0/4 | 0% | — |
| F09 | Искры | 1/4 | 25% | [README.md](../effect-animation/fire-and-sparks/sparks/README.md) |
| F10 | Молнии и разряды | 0/4 | 0% | — |
| F11 | Взрывы и ударные волны | 0/4 | 0% | — |
| F12 | Плазма и энергетические поля | 0/4 | 0% | — |
| F13 | Дым и пар | 1/4 | 25% | [README.md](../effect-animation/air/smoke/README.md) |
| F14 | Туман и дымка | 1/4 | 25% | [fog_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js), [fog_pars_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_pars_fragment.glsl.js) |
| F15 | Пыль и песок | 1/4 | 25% | [README.md](../effect-animation/air/dust/README.md) |
| F16 | Ветер | 0/4 | 0% | — |
| F17 | Облака и небо | 1/4 | 25% | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F18 | Дождь и снег | 0/4 | 0% | — |
| F19 | Поверхность воды | 1/4 | 25% | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html) |
| F20 | Течение и брызги | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F21 | Подводная сцена | 0/4 | 0% | — |
| F22 | Лёд и иней | 0/4 | 0% | — |
| F23 | Чернила и краски | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F24 | Другие жидкости | 0/4 | 0% | — |
| F25 | Источники света | 1/4 | 25% | [PointLight.js](lighting/point-lights/three-js/src/lights/PointLight.js), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html) |
| F26 | Сценический свет | 1/4 | 25% | [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html) |
| F27 | Лучи и свечение | 1/4 | 25% | [README.md](../effect-animation/light-and-stars/light-spots/README.md), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html), [webgl_postprocessing_outline.html](shaders/outline/three-js/examples/webgl_postprocessing_outline.html) |
| F28 | Тени | 1/4 | 25% | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html) |
| F29 | Отражения и преломление | 1/4 | 25% | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [webgl_materials_envmaps.html](materials/environment-maps/three-js/examples/webgl_materials_envmaps.html), [WaterRefractionShader.js](shaders/water-refraction/three-js/examples/jsm/shaders/WaterRefractionShader.js), [Reflector.js](shaders/reflection/three-js/examples/jsm/objects/Reflector.js) |
| F30 | Цветовые эффекты | 1/4 | 25% | [HueSaturationShader.js](shaders/color-effects/three-js/examples/jsm/shaders/HueSaturationShader.js) |
| F31 | Потоки частиц | 1/4 | 25% | [README.md](../effect-animation/shared/README.md) |
| F32 | Превращения из частиц | 1/4 | 25% | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F33 | Шлейфы и ленты | 1/4 | 25% | [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F34 | Геометрические формы | 1/4 | 25% | [webgl_geometry_shapes.html](geometry/shapes/three-js/examples/webgl_geometry_shapes.html), [webgl_geometry_convex.html](geometry/shapes/three-js/examples/webgl_geometry_convex.html), [webgl_clipping.html](geometry/clipping/three-js/examples/webgl_clipping.html) |
| F35 | Математические узоры | 1/4 | 25% | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [webgl_points_waves.html](geometry/particle-waves/three-js/examples/webgl_points_waves.html) |
| F36 | Деформации | 1/4 | 25% | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F37 | Бесконечные сцены | 0/4 | 0% | — |
| F38 | Перемещение человека | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F39 | Позы и повседневные движения | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F40 | Голова, взгляд и мимика | 1/4 | 25% | [webgl_morphtargets_face.html](human-motion/facial-morph/three-js/examples/webgl_morphtargets_face.html) |
| F41 | Руки и взаимодействие с предметами | 1/4 | 25% | [webgl_animation_skinning_ik.html](human-motion/hand-ik/three-js/examples/webgl_animation_skinning_ik.html) |
| F42 | Танцы и сценические движения | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F43 | Волосы, шерсть, перья и ткань | 1/4 | 25% | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js) |
| F44 | Животные и стаи | 1/4 | 25% | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F45 | Растительность | 1/4 | 25% | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| F46 | Металлы и минералы | 1/4 | 25% | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_clearcoat.html](materials/clearcoat/three-js/examples/webgl_materials_physical_clearcoat.html) |
| F47 | Стекло и прозрачные материалы | 1/4 | 25% | [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_transmission.html](materials/transmission/three-js/examples/webgl_materials_physical_transmission.html) |
| F48 | Мягкие и природные поверхности | 0/4 | 0% | — |
| F49 | Следы на поверхностях | 1/4 | 25% | [webgl_decals.html](materials/decals/three-js/examples/webgl_decals.html) |
| F50 | Карты для 3D-материалов | 1/4 | 25% | [webgl_materials_bumpmap.html](materials/maps/three-js/examples/webgl_materials_bumpmap.html), [webgl_materials_texture_canvas.html](materials/dynamic-maps/three-js/examples/webgl_materials_texture_canvas.html), [webgl_materials_normalmap.html](materials/maps/three-js/examples/webgl_materials_normalmap.html), [webgl_materials_displacementmap.html](materials/maps/three-js/examples/webgl_materials_displacementmap.html) |
| F51 | Механизмы и реквизит | 0/4 | 0% | — |
| F52 | Разрушение и сборка | 1/4 | 25% | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F53 | Город и транспорт | 0/4 | 0% | — |
| F54 | Интерьеры | 0/4 | 0% | — |
| F55 | Природные сцены | 1/4 | 25% | [webgl_geometry_terrain.html](environment/terrain/three-js/examples/webgl_geometry_terrain.html), [webgl_geometry_minecraft.html](environment/voxel-terrain/three-js/examples/webgl_geometry_minecraft.html), [webgl_geometry_terrain_raycast.html](environment/terrain/three-js/examples/webgl_geometry_terrain_raycast.html) |
| F56 | Космос | 0/4 | 0% | — |
| F57 | Многослойные фоны | 0/4 | 0% | — |
| F58 | Движения камеры | 1/4 | 25% | [OrbitControls.js](camera-and-stylization/camera/three-js/examples/jsm/controls/OrbitControls.js) |
| F59 | Оптика | 1/4 | 25% | [BokehPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/BokehPass.js), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html) |
| F60 | Рисованная графика | 1/4 | 25% | [ToonShader.js](camera-and-stylization/toon/three-js/examples/jsm/shaders/ToonShader.js) |
| F61 | Ретро и цифровые эффекты | 1/4 | 25% | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js), [RGBShiftShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/RGBShiftShader.js) |
| F62 | Анимация текста | 1/4 | 25% | [webgl_geometry_text.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text.html), [webgl_geometry_text_shapes.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text_shapes.html) |
| F63 | Переходы между сценами | 1/4 | 25% | [webgl_postprocessing_transition.html](camera-and-stylization/transitions/three-js/examples/webgl_postprocessing_transition.html) |
| F64 | Воздух | 0/4 | 0% | — |
| F65 | Атмосфера | 1/4 | 25% | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F66 | Жидкости | 1/4 | 25% | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js) |
| F67 | Густые вещества | 0/4 | 0% | — |
| F68 | Холод | 0/4 | 0% | — |
| F69 | Жар и тление | 0/4 | 0% | — |
| F70 | Электричество и плазма | 0/4 | 0% | — |
| F71 | Сыпучие материалы | 0/4 | 0% | — |
| F72 | Разрушение | 1/4 | 25% | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F73 | Растения | 1/4 | 25% | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| F74 | Органические формы | 1/4 | 25% | [webgl_geometry_nurbs.html](geometry/organic/three-js/examples/webgl_geometry_nurbs.html) |
| F75 | Животные и стаи | 1/4 | 25% | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F76 | Персонажи | 1/4 | 25% | [manifest.json](../human-animation/manifest.json) |
| F77 | Волосы и оперение | 1/4 | 25% | [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js) |
| F78 | Ткань и гибкие предметы | 1/4 | 25% | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [spiderweb.html](physics/cloth-hair-rope/verlet-js/examples/spiderweb.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F79 | Мягкие тела | 0/4 | 0% | — |
| F80 | Механика | 0/4 | 0% | — |
| F81 | Музыкальные предметы | 0/4 | 0% | — |
| F82 | Космос | 0/4 | 0% | — |
| F83 | Превращения материалов | 0/4 | 0% | — |
| F84 | Узоры | 1/4 | 25% | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl) |
| F85 | Объёмные формы | 1/4 | 25% | [webgl_geometry_extrude_shapes.html](geometry/volume/three-js/examples/webgl_geometry_extrude_shapes.html), [VolumeShader.js](geometry/volume/three-js/examples/jsm/shaders/VolumeShader.js) |
| F86 | Движения форм | 1/4 | 25% | [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts) |
| F87 | Цифровая графика | 1/4 | 25% | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F88 | Музыкальные формы | 0/4 | 0% | — |

Оценка по реестру и указанным рабочим путям; не повторная побайтовая проверка всех старых файлов, не полный замер FPS. Не начислять проценты за документы, повторные проверки или ссылки без фактического прохождения следующего этапа. При последующих работах обновлять readiness, обосновывать каждый переход конкретными исходниками/проверками. [Инвентаризация](COVERAGE.md) — вспомогательная, не главный отчёт.

## Последнее пополнение — 11.12.2026

- Все 13 направлений 16,9% (73/432), +2,1 п.п.; библиотека №1–12 16,6% (65/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 75/108 (69,4%), остаток 33; 31 новых исходников (206102 байт), всего 104+17=121.
- Новые первые материалы: F34, F62, F49, F50, F41, F63, F55, F85, F74. Дополнены также свет, музыка, математика, анимация и материалы. Все 31 исходник Three.js MIT, закреплён upstream ab9d9c0d294a0c6dcd615af0fa552e56b60fc717, сохранён имеющийся LICENSE. Примеры требуют исходных зависимостей; картинки, звук, модели не копировались; снег и преломление воды не засчитаны как полноценная погода или подводная сцена.
- №13 O02/O09: упакованы постоянные числовые параметры и направления частиц в Float64Array с ограниченным ростом и LRU 16×180; сохранена точность, порядок и публичная выдача независимых объектов. V8 сравнение прежнего и нового алгоритма: 1701408 числовых/граничных утверждений PASS, синтаксис движка PASS. Добавлен штатный тест. Это частичное внедрение, без прироста этапа №13, без замера FPS и без заявления полного Windows CI. Установщик последним. Ещё не всё сделано.
