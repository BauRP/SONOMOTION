# График первичного справочного наполнения — 11.12.2026

**ВНИМАНИЕ: это только вспомогательная инвентаризация наличия первых материалов. Проценты и счётчики ниже НЕ являются готовностью направления. Главный отчёт: [READINESS.md](READINESS.md).**

Все 13 направлений 27,1% (117/432), +1,9 п.п.; библиотека №1–12 27,3% (107/392); №13 25,0% (10/40), +0 п.п., полное внедрение 0/10. Начальное наличие 108/108 (100%), остаток 0; 40 новых скачанных исходников, 0 новых лицензий (232779 байт), всего 245+17=262. Отдельно 3 оригинальных модуля и тест.


**Первичный справочный охват: 108/108 → 108/108; +0 п.п.; остаток 0. 40 новых внешних исходников и 3 оригинальных модуля отдельно.**

Не готовность приложения. Каждая заполненная группа содержит первый материал, не все эффекты. Исторические значения 46/98 и 56/108. Все 108 строк проверены по идентификаторам и путям в реестрах; старые файлы повторно побайтово не сверялись. Новые файлы получены из закреплённого upstream SHA.


Адресный реестр [SUBEFFECTS.md](SUBEFFECTS.md): 98 групп, 724 строки (включая 10 ещё не декомпозированных основных направлений), 7 точных соответствий F50. Новые 28 исходников Three.js (MIT) и librosa (ISC), точные upstream SHA/лицензии сохранены; остальные новые материалы — кандидаты, не подтверждённое покрытие каждого эффекта. F50: все 7 типов карт имеют прямой программный материал, этап 2 закрыт, комплект зависимостей и проверка не завершены. O07: расчёт медленного ветра 420 снежинок на фиксированной сетке 30 Гц, две кешированные Float64Array, интерполяция при отрисовке; аналитический точный публичный расчёт сохранён. 1748240 адресных проверок V8 PASS, максимальное отклонение 0,000686205 px, прозрачность 0,000007472; перемотка детерминирована. Не полный физический интегратор и не замер FPS.


8 групп F01/F02/F03/F04/F30/F31/F33/F58 получили адресные соответствия через [оригинальные примеры проекта](project-examples/README.md), без внешних зависимостей. 50 новых соответствий, всего 57 из 767 строк реестра; D01–D10 декомпозированы как рабочая карта. 81 адресное утверждение V8 PASS. Не считать это скачанными файлами или готовыми сценами. Новые 40 внешних исходников MIT — кандидаты для следующего этапа; часть требует отсутствующих зависимостей и моделей. O02/O09: повторно используемый буфер 420×3 Float64Array в «Снежном лесу», исключены 420 временных объектов на кадр и ненужные расчёты радиуса/хвоста; 828037 проверок V8 PASS, точное совпадение публичного расчёта и данных отрисовки, вложенность и возврат после исключения. Полный объём методов не завершён; FPS не измерен.

## 1. Десять основных направлений (10/10)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| D01 | Физические модели | Есть | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| D02 | Готовые системы анимации | Есть | [README.md](../effect-animation/shared/README.md), [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts), [Tween.ts](animation/smooth-motion/tween-js/src/Tween.ts), [AnimationMixer.js](animation/keyframes/three-js/src/animation/AnimationMixer.js), [webgl_animation_keyframes.html](animation/keyframes/three-js/examples/webgl_animation_keyframes.html) |
| D03 | Шейдеры | Есть | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [UnrealBloomPass.js](shaders/glow/three-js/examples/jsm/postprocessing/UnrealBloomPass.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js) |
| D04 | Системы освещения | Есть | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html), [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html) |
| D05 | Записи реальных движений человека | Есть | [manifest.json](../human-animation/manifest.json), [BVHLoader.js](human-motion/readers/three-js/examples/jsm/loaders/BVHLoader.js) |
| D06 | Скелетная анимация | Есть | [CCDIKSolver.js](skeletal-animation/inverse-kinematics/three-js/examples/jsm/animation/CCDIKSolver.js), [SkeletonUtils.js](skeletal-animation/retargeting/three-js/examples/jsm/utils/SkeletonUtils.js), [webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html), [webgl_animation_skinning_morph.html](human-motion/skin-morph/three-js/examples/webgl_animation_skinning_morph.html) |
| D07 | Математические формулы движения | Есть | [README.md](../effect-animation/shared/README.md), [MathUtils.js](motion-math/three-js/src/math/MathUtils.js), [ImprovedNoise.js](motion-math/three-js/examples/jsm/math/ImprovedNoise.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js), [vec2.js](physics/cloth-hair-rope/verlet-js/lib/vec2.js), [webgl_geometry_spline_editor.html](motion-math/spline/three-js/examples/webgl_geometry_spline_editor.html) |
| D08 | Процедурная генерация | Есть | [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [noise3D.glsl](procedural-generation/noise/webgl-noise/src/noise3D.glsl), [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js), [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html), [sketch.js](procedural-generation/reaction-diffusion/coding-train/CodingChallenges/CC_013_ReactionDiffusion/P5/sketch.js) |
| D09 | Демонстрационные проекты | Есть | [README.md](../effect-animation/fire-and-sparks/fire/README.md), [README.md](../effect-animation/fire-and-sparks/sparks/README.md), [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html) |
| D10 | Оптимизация графики | Есть | [webgl_instancing_performance.html](optimization/instancing/three-js/examples/webgl_instancing_performance.html), [Octree.js](optimization/spatial-index/three-js/examples/jsm/math/Octree.js), [LOD.js](optimization/three-js/src/objects/LOD.js), [Frustum.js](optimization/three-js/src/math/Frustum.js) |

## 2. Музыка и эквалайзеры (6/6)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F01 | Спектры | Есть | [AudioAnalyser.js](music-and-equalizers/three-js/src/audio/AudioAnalyser.js), [webaudio_visualizer.html](music-and-equalizers/audio-visualizer/three-js/examples/webaudio_visualizer.html), [spectrum.py](music-and-equalizers/spectrum/librosa/librosa/core/spectrum.py) |
| F02 | Звуковые волны | Есть | [curve.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/curve.js), [sketch.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/sketch.js), [index.html](music-and-equalizers/waveform/mdn-webaudio/audio-analyser/index.html), [app.js](music-and-equalizers/waveform/mdn-webaudio/voice-change-o-matic/scripts/app.js) |
| F03 | Реакция на удар | Есть | [beat.py](music-and-equalizers/onsets/librosa/librosa/beat.py), [onset.py](music-and-equalizers/onsets/librosa/librosa/onset.py), [rhythm.py](music-and-equalizers/rhythm/librosa/librosa/feature/rhythm.py) |
| F04 | Реакция на частоты | Есть | [spectral.py](music-and-equalizers/frequency-features/librosa/librosa/feature/spectral.py), [spectrum.py](music-and-equalizers/spectrum/librosa/librosa/core/spectrum.py) |
| F05 | Реакция на музыкальную фразу | Есть | [segment.py](music-and-equalizers/phrases/librosa/librosa/segment.py) |
| F06 | Музыкальная техника | Есть | [AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts), [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts), [StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts), [StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts) |

## 3. Огонь, электричество и энергия (6/6)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F07 | Пламя | Есть | [README.md](../effect-animation/fire-and-sparks/fire/README.md) |
| F08 | Тление и жар | Есть | [sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js) |
| F09 | Искры | Есть | [README.md](../effect-animation/fire-and-sparks/sparks/README.md) |
| F10 | Молнии и разряды | Есть | [LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js), [LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js), [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) |
| F11 | Взрывы и ударные волны | Есть | [firework.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/firework.js), [particle.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/particle.js), [sketch.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/sketch.js) |
| F12 | Плазма и энергетические поля | Есть | [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) |

## 4. Дым, воздух и погода (6/6)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F13 | Дым и пар | Есть | [README.md](../effect-animation/air/smoke/README.md) |
| F14 | Туман и дымка | Есть | [fog_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js), [fog_pars_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_pars_fragment.glsl.js) |
| F15 | Пыль и песок | Есть | [README.md](../effect-animation/air/dust/README.md) |
| F16 | Ветер | Есть | [particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js), [sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js) |
| F17 | Облака и небо | Есть | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F18 | Дождь и снег | Есть | [drop.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/drop.js), [sketch.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/sketch.js), [sketch.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/sketch.js), [snowflake.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/snowflake.js) |

## 5. Вода, лёд, жидкости и краски (6/6)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F19 | Поверхность воды | Есть | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [sketch.js](physics/water-ripples/coding-train/CodingChallenges/CC_102_WaterRipples/P5/sketch.js), [webgl_shaders_ocean.html](physics/ocean/three-js/examples/webgl_shaders_ocean.html) |
| F20 | Течение и брызги | Есть | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F21 | Подводная сцена | Есть | [webgpu_caustics.html](physics/underwater/three-js/examples/webgpu_caustics.html), [webgpu_volume_caustics.html](physics/underwater/three-js/examples/webgpu_volume_caustics.html) |
| F22 | Лёд и иней | Есть | [particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js), [sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js) |
| F23 | Чернила и краски | Есть | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js) |
| F24 | Другие жидкости | Есть | [fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js), [fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js), [sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js), [webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html) |

## 6. Свет, тени, отражения и цвет (6/6)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F25 | Источники света | Есть | [PointLight.js](lighting/point-lights/three-js/src/lights/PointLight.js), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html) |
| F26 | Сценический свет | Есть | [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html) |
| F27 | Лучи и свечение | Есть | [README.md](../effect-animation/light-and-stars/light-spots/README.md), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html), [webgl_postprocessing_outline.html](shaders/outline/three-js/examples/webgl_postprocessing_outline.html) |
| F28 | Тени | Есть | [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html) |
| F29 | Отражения и преломление | Есть | [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [webgl_materials_envmaps.html](materials/environment-maps/three-js/examples/webgl_materials_envmaps.html), [WaterRefractionShader.js](shaders/water-refraction/three-js/examples/jsm/shaders/WaterRefractionShader.js), [Reflector.js](shaders/reflection/three-js/examples/jsm/objects/Reflector.js) |
| F30 | Цветовые эффекты | Есть | [HueSaturationShader.js](shaders/color-effects/three-js/examples/jsm/shaders/HueSaturationShader.js), [webgl_loader_gltf_iridescence.html](materials/iridescence/three-js/examples/webgl_loader_gltf_iridescence.html) |

## 7. Частицы, геометрия и абстрактная графика (7/7)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F31 | Потоки частиц | Есть | [README.md](../effect-animation/shared/README.md) |
| F32 | Превращения из частиц | Есть | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F33 | Шлейфы и ленты | Есть | [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F34 | Геометрические формы | Есть | [webgl_geometry_shapes.html](geometry/shapes/three-js/examples/webgl_geometry_shapes.html), [webgl_geometry_convex.html](geometry/shapes/three-js/examples/webgl_geometry_convex.html), [webgl_clipping.html](geometry/clipping/three-js/examples/webgl_clipping.html) |
| F35 | Математические узоры | Есть | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [webgl_points_waves.html](geometry/particle-waves/three-js/examples/webgl_points_waves.html) |
| F36 | Деформации | Есть | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F37 | Бесконечные сцены | Есть | [webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html), [sketch.js](geometry/fractal-zoom/coding-train/CodingChallenges/CC_021_Mandelbrot/P5/sketch.js) |

## 8. Люди, животные и живая природа (8/8)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F38 | Перемещение человека | Есть | [manifest.json](../human-animation/manifest.json), [webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html) |
| F39 | Позы и повседневные движения | Есть | [manifest.json](../human-animation/manifest.json) |
| F40 | Голова, взгляд и мимика | Есть | [webgl_morphtargets_face.html](human-motion/facial-morph/three-js/examples/webgl_morphtargets_face.html) |
| F41 | Руки и взаимодействие с предметами | Есть | [webgl_animation_skinning_ik.html](human-motion/hand-ik/three-js/examples/webgl_animation_skinning_ik.html) |
| F42 | Танцы и сценические движения | Есть | [manifest.json](../human-animation/manifest.json) |
| F43 | Волосы, шерсть, перья и ткань | Есть | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [physics_ammo_cloth.html](physics/wind-cloth/three-js/examples/physics_ammo_cloth.html) |
| F44 | Животные и стаи | Есть | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F45 | Растительность | Есть | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |

## 9. Материалы, поверхности и 3D-объекты (7/7)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F46 | Металлы и минералы | Есть | [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_clearcoat.html](materials/clearcoat/three-js/examples/webgl_materials_physical_clearcoat.html), [webgl_materials_physical_clearcoat.html](materials/layered/three-js-r150/examples/webgl_materials_physical_clearcoat.html) |
| F47 | Стекло и прозрачные материалы | Есть | [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_transmission.html](materials/transmission/three-js/examples/webgl_materials_physical_transmission.html), [webgl_materials_physical_transmission_alpha.html](materials/transparent-liquid/three-js/examples/webgl_materials_physical_transmission_alpha.html) |
| F48 | Мягкие и природные поверхности | Есть | [webgl_loader_gltf_sheen.html](materials/soft-surfaces/three-js/examples/webgl_loader_gltf_sheen.html), [webgl_materials_subsurface_scattering.html](materials/soft-surfaces/three-js/examples/webgl_materials_subsurface_scattering.html), [webgpu_materials_sss.html](materials/soft-surfaces/three-js/examples/webgpu_materials_sss.html) |
| F49 | Следы на поверхностях | Есть | [webgl_decals.html](materials/decals/three-js/examples/webgl_decals.html) |
| F50 | Карты для 3D-материалов | Есть | [webgl_materials_bumpmap.html](materials/maps/three-js/examples/webgl_materials_bumpmap.html), [webgl_materials_texture_canvas.html](materials/dynamic-maps/three-js/examples/webgl_materials_texture_canvas.html), [webgl_materials_normalmap.html](materials/maps/three-js/examples/webgl_materials_normalmap.html), [webgl_materials_displacementmap.html](materials/maps/three-js/examples/webgl_materials_displacementmap.html), [webgl_materials_normalmap.html](materials/surfaces/three-js-r150/examples/webgl_materials_normalmap.html) |
| F51 | Механизмы и реквизит | Есть | [constraints.js](physics/mechanics/matter-js/examples/constraints.js), [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [physics_ammo_rope.html](physics/rope/three-js/examples/physics_ammo_rope.html) |
| F52 | Разрушение и сборка | Есть | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |

## 10. Окружение, транспорт и космос (5/5)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F53 | Город и транспорт | Есть | [webgl_materials_car.html](environment/vehicles/three-js/examples/webgl_materials_car.html), [car.js](physics/vehicles/matter-js/examples/car.js) |
| F54 | Интерьеры | Есть | [RoomEnvironment.js](environment/interiors/three-js/examples/jsm/environments/RoomEnvironment.js), [webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html) |
| F55 | Природные сцены | Есть | [webgl_geometry_terrain.html](environment/terrain/three-js/examples/webgl_geometry_terrain.html), [webgl_geometry_minecraft.html](environment/voxel-terrain/three-js/examples/webgl_geometry_minecraft.html), [webgl_geometry_terrain_raycast.html](environment/terrain/three-js/examples/webgl_geometry_terrain_raycast.html) |
| F56 | Космос | Есть | [planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js), [sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js), [Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js), [sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js) |
| F57 | Многослойные фоны | Есть | [webgl_materials_cubemap_dynamic.html](environment/panorama/three-js-r150/examples/webgl_materials_cubemap_dynamic.html), [webgl_materials_envmaps.html](environment/panorama/three-js-r150/examples/webgl_materials_envmaps.html) |

## 11. Камера, стилизация, надписи и переходы (6/6)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F58 | Движения камеры | Есть | [OrbitControls.js](camera-and-stylization/camera/three-js/examples/jsm/controls/OrbitControls.js) |
| F59 | Оптика | Есть | [BokehPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/BokehPass.js), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html) |
| F60 | Рисованная графика | Есть | [ToonShader.js](camera-and-stylization/toon/three-js/examples/jsm/shaders/ToonShader.js) |
| F61 | Ретро и цифровые эффекты | Есть | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js), [RGBShiftShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/RGBShiftShader.js) |
| F62 | Анимация текста | Есть | [webgl_geometry_text.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text.html), [webgl_geometry_text_shapes.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text_shapes.html) |
| F63 | Переходы между сценами | Есть | [webgl_postprocessing_transition.html](camera-and-stylization/transitions/three-js/examples/webgl_postprocessing_transition.html), [webgl_postprocessing_masking.html](camera-and-stylization/masking/three-js/examples/webgl_postprocessing_masking.html) |

## 12. Дополнительные тематические списки (25/25)

| ID | Группа | Первичный материал | Источники |
|---|---|---|---|
| F64 | Воздух | Есть | [particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js), [sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js) |
| F65 | Атмосфера | Есть | [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js) |
| F66 | Жидкости | Есть | [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js) |
| F67 | Густые вещества | Есть | [fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js), [fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js), [sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js), [webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html) |
| F68 | Холод | Есть | [particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js), [sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js) |
| F69 | Жар и тление | Есть | [sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js) |
| F70 | Электричество и плазма | Есть | [LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js), [LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js), [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) |
| F71 | Сыпучие материалы | Есть | [sketch.js](physics/granular/coding-train/CodingChallenges/CC_107_sandpiles/P5/sketch.js), [avalanche.js](physics/granular/matter-js/examples/avalanche.js) |
| F72 | Разрушение | Есть | [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html) |
| F73 | Растения | Есть | [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html) |
| F74 | Органические формы | Есть | [webgl_geometry_nurbs.html](geometry/organic/three-js/examples/webgl_geometry_nurbs.html), [blob.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/blob.js), [sketch.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/sketch.js) |
| F75 | Животные и стаи | Есть | [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html) |
| F76 | Персонажи | Есть | [manifest.json](../human-animation/manifest.json) |
| F77 | Волосы и оперение | Есть | [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js) |
| F78 | Ткань и гибкие предметы | Есть | [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [spiderweb.html](physics/cloth-hair-rope/verlet-js/examples/spiderweb.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js) |
| F79 | Мягкие тела | Есть | [softBody.js](physics/soft-bodies/matter-js/examples/softBody.js), [physics_ammo_volume.html](physics/soft-bodies/three-js/examples/physics_ammo_volume.html) |
| F80 | Механика | Есть | [constraints.js](physics/mechanics/matter-js/examples/constraints.js), [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [sketch.js](physics/pendulum/coding-train/CodingChallenges/CC_093_DoublePendulum/P5/sketch.js) |
| F81 | Музыкальные предметы | Есть | [AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts), [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts), [StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts), [StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts) |
| F82 | Космос | Есть | [planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js), [sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js), [Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js), [sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js) |
| F83 | Превращения материалов | Есть | [Erosion.cs](physics/material-transformation/hydraulic-erosion/Assets/Scripts/Erosion.cs) |
| F84 | Узоры | Есть | [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl) |
| F85 | Объёмные формы | Есть | [webgl_geometry_extrude_shapes.html](geometry/volume/three-js/examples/webgl_geometry_extrude_shapes.html), [VolumeShader.js](geometry/volume/three-js/examples/jsm/shaders/VolumeShader.js) |
| F86 | Движения форм | Есть | [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts) |
| F87 | Цифровая графика | Есть | [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js) |
| F88 | Музыкальные формы | Есть | [curve.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/curve.js), [sketch.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/sketch.js), [app.js](music-and-equalizers/waveform/mdn-webaudio/voice-change-o-matic/scripts/app.js) |

## 13. Улучшение графики и оптимизация

Материалы 10/10 (100%); полное внедрение 0/10 (0%). Частично доработаны O02/O09.

| ID | Метод | Материалы | Внедрение |
|---|---|---|---|
| O01 | [Кэширование графики](optimization/01-cache/README.md) | Есть | Полное не подтверждено |
| O02 | [Повторное использование частиц](optimization/02-object-pool/README.md) | Есть | Частичная доработка |
| O03 | [Уменьшение нагрузки тяжёлых эффектов](optimization/03-multi-resolution/README.md) | Есть | Полное не подтверждено |
| O04 | [Умная отрисовка объектов](optimization/04-culling-lod/README.md) | Есть | Полное не подтверждено |
| O05 | [Групповая отрисовка графики](optimization/05-batching/README.md) | Есть | Полное не подтверждено |
| O06 | [Локальная обработка графических эффектов](optimization/06-local-effects/README.md) | Есть | Полное не подтверждено |
| O07 | [Раздельный расчёт движения и отрисовки](optimization/07-fixed-timestep/README.md) | Есть | Полное не подтверждено |
| O08 | [Распределение работы между ядрами процессора](optimization/08-workers/README.md) | Есть | Частичная реализация worker подготовки Stage |
| O09 | [Компактное хранение данных объектов](optimization/09-typed-arrays/README.md) | Есть | Частичная доработка |
| O10 | [Предварительная подготовка графики](optimization/10-prewarming/README.md) | Есть | Полное не подтверждено |

Частично O02/O09: ограниченный пул временных Float32Array спектра (до 16 размеров, до 180 ячеек) используется при отрисовке полос и частиц. Публичный spectrumLevels возвращает независимый массив. Не полный пул объектов частиц. Проверено точное совпадение чисел, вложенные вызовы, очистка, исключения.

- Все 13 направлений 16,9% (73/432), +2,1 п.п.; библиотека №1–12 16,6% (65/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 75/108 (69,4%), остаток 33; 31 новых исходников (206102 байт), всего 104+17=121.
- Новые первые материалы: F34, F62, F49, F50, F41, F63, F55, F85, F74. Дополнены также свет, музыка, математика, анимация и материалы. Все 31 исходник Three.js MIT, закреплён upstream ab9d9c0d294a0c6dcd615af0fa552e56b60fc717, сохранён имеющийся LICENSE. Примеры требуют исходных зависимостей; картинки, звук, модели не копировались; снег и преломление воды не засчитаны как полноценная погода или подводная сцена.
- №13 O02/O09: упакованы постоянные числовые параметры и направления частиц в Float64Array с ограниченным ростом и LRU 16×180; сохранена точность, порядок и публичная выдача независимых объектов. V8 сравнение прежнего и нового алгоритма: 1701408 числовых/граничных утверждений PASS, синтаксис движка PASS. Добавлен штатный тест. Это частичное внедрение, без прироста этапа №13, без замера FPS и без заявления полного Windows CI. Установщик последним. Ещё не всё сделано.

- Все 13 направлений 22,9% (99/432), +6,0 п.п.; библиотека №1–12 23,2% (91/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 101/108 (93,5%), остаток 7; 52 новых исходника, 4 лицензии (506163 байт), всего 156+17=173.
- Новые первые материалы: F02, F03, F04, F05, F08, F10, F11, F12, F16, F18, F22, F24, F51, F53, F56, F57, F64, F67, F68, F69, F70, F71, F79, F80, F82, F88. Источники: Three.js (включая архивную версию r150, отдельная лицензия), Matter.js, Coding Train (MIT), MDN Web Audio (CC0), librosa (ISC); точные upstream SHA, blob SHA, лицензии и объём сохранены. Никакие сторонние движки, библиотеки, модели, изображения, звуки не включены в приложение. Примеры с внешними ресурсами и зависимостями предназначены для изучения, не являются готовыми сценами. Из аудиопримеров брать только анализ, не микрофон, фильтры, синтез или изменение музыки. Для льда, тепла и жидкости примеры ограничены указанной моделью; полное покрытие не подтверждено.
- №13 O02: в тяжёлом поле частиц Glitch повторно используются до 15 записей и их эллипсов на группу, массивы групп и суммы; рабочие записи локальны одному вызову, без разделения между кадрами или вложенными вызовами. Сохранены исходные формулы, порядок рисования, публичное поведение функций. V8: 1152507 утверждений PASS, включая сравнение команд и чисел 24 вариантов отрисовки со старым кодом на имитации Canvas, синтаксис движка PASS. Добавлена штатная регрессия изоляции и повторного кадра. Это не нативный растровый тест и не замер FPS; O02 остаётся 25%, №13 остаётся 20% до полного этапа. Установщик последним. Ещё не всё сделано.
- Без первых материалов: F06 Музыкальная техника; F21 Подводная сцена; F37 Бесконечные сцены; F48 Мягкие и природные поверхности; F54 Интерьеры; F81 Музыкальные предметы; F83 Превращения материалов. История ниже не является текущей шкалой.

- Все 13 направлений 24,8% (107/432), +1,9 п.п.; библиотека №1–12 25,0% (98/392); №13 22,5% (9/40), +2,5 п.п., полное внедрение 0/10. Начальное наличие 108/108 (100,0%), остаток 0; 21 новых исходник, 2 лицензии (154888 байт), всего 177+17=194.
- Закрыт первый этап семи последних групп: F06, F21, F37, F48, F54, F81, F83. Сохранены исходники Three.js и Coding Train (MIT), myPhysicsLab (Apache-2.0), Sebastian Lague Hydraulic Erosion (MIT) с точными SHA и оригинальными лицензиями. Струна, каустики под водой, отражения и фракталы, материалы кожи/ткани, процедурная комната, эрозия; также лава, океан, мягкие тела, скелетное смешивание и маски переходов. Это справочные выборки, не полные комплекты и не интеграция сторонних движков. Не импортировать внешние модели, звуки, картинки или зависимости. Все 98 тематических групп получили первый материал, не все подэффекты; полный этап №1–12 ещё не завершён ни для одной группы.
- №13 O08: впервые выделена графическая CPU-тяжёлая задача в отдельный Web Worker, подготовка 200 текстур Stage при остановленном воспроизведении. Один ImageBitmap 384×384 в полёте, тот же детерминированный рисовальщик, без замены Canvas, отмена, тайм-аут, освобождение bitmap, fallback на прежний путь. Worker добавлен в разрешённые серверные JS и обязательный состав Windows-пакета. V8: синтаксис движка/worker и 13 адресных утверждений протокола на имитации worker PASS (порядок, ошибки, отмена, поздний ответ, тайм-аут, очистка). Добавлен штатный тест. Настоящий worker/WebView и нативные растры/FPS не проверены в этой среде. O08 0→25%, №13 20→22,5%, остальные методы без прироста. Установщик последним. Ещё не всё сделано.
