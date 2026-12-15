# Адресный реестр подэффектов — 15.12.2026

98 групп имеют полное адресное соответствие (этап 2, не готовый комплект); D05 6/6. 767/767 точных соответствий. D01–D10 рабочая декомпозиция. [Оригинальные примеры](project-examples/README.md).

## D01 Физические модели

Кандидаты для изучения: [GPUComputationRenderer.js](physics/grid-compute/three-js/examples/jsm/misc/GPUComputationRenderer.js).

Сохранённые материалы: [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js).

- жидкости и потоки: сопоставлен — liquid solver; [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js).
- упругость и ограничения: сопоставлен — Verlet constraints; [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js).
- твёрдые и мягкие тела: сопоставлен — rigid and soft bodies; [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [softBody.js](physics/soft-bodies/matter-js/examples/softBody.js).
- частицы и столкновения: сопоставлен — granular collisions; [avalanche.js](physics/granular/matter-js/examples/avalanche.js), [particle.js](physics/fluids/canvas-fluid-solver/src/particle.js).
- волны и тепло: сопоставлен — wave equation and heat diffusion; [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [heat-diffusion.mjs](project-examples/heat-diffusion.mjs).

## D02 Готовые системы анимации

Самостоятельный комплект: [timeline-kit.mjs](project-examples/timeline-kit.mjs).

Кандидаты для изучения: [AnimationAction.js](animation/action-blend/three-js/src/animation/AnimationAction.js), [Interpolant.js](motion-math/interpolant/three-js/src/math/Interpolant.js).

Сохранённые материалы: [README.md](../effect-animation/shared/README.md), [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts), [Tween.ts](animation/smooth-motion/tween-js/src/Tween.ts), [AnimationMixer.js](animation/keyframes/three-js/src/animation/AnimationMixer.js), [webgl_animation_keyframes.html](animation/keyframes/three-js/examples/webgl_animation_keyframes.html).

- ключевые кадры: сопоставлен — keyframe / ordered keys; [physical-motion.mjs](project-examples/physical-motion.mjs).
- смешивание: сопоставлен — blendPose; [physical-motion.mjs](project-examples/physical-motion.mjs).
- интерполяция: сопоставлен — keyframe / linear or smooth; [physical-motion.mjs](project-examples/physical-motion.mjs).
- слои и маски: сопоставлен — layeredPose / mask; [physical-motion.mjs](project-examples/physical-motion.mjs).
- циклы: сопоставлен — keyframe / loop; [physical-motion.mjs](project-examples/physical-motion.mjs).

## D03 Шейдеры

Сохранённые материалы: [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [UnrealBloomPass.js](shaders/glow/three-js/examples/jsm/postprocessing/UnrealBloomPass.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js).

- материалы: сопоставлен — physical material shader; [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js).
- свет и тени: сопоставлен — shadow map demo / depth shader; [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html), [UnpackDepthRGBAShader.js](lighting/depth/three-js/examples/jsm/shaders/UnpackDepthRGBAShader.js).
- вода и отражения: сопоставлен — water and mirror shaders; [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [MirrorShader.js](shaders/mirror/three-js/examples/jsm/shaders/MirrorShader.js).
- цвет и постэффекты: сопоставлен — color and bloom; [HueSaturationShader.js](shaders/color-effects/three-js/examples/jsm/shaders/HueSaturationShader.js), [UnrealBloomPass.js](shaders/glow/three-js/examples/jsm/postprocessing/UnrealBloomPass.js).
- частицы: сопоставлен — particle shader demo; [webgl_buffergeometry_custom_attributes_particles.html](optimization/09-typed-arrays/three-js/examples/webgl_buffergeometry_custom_attributes_particles.html).

## D04 Системы освещения

Кандидаты для изучения: [HemisphereLight.js](lighting/hemisphere/three-js/src/lights/HemisphereLight.js).

Сохранённые материалы: [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html), [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html).

- источники: сопоставлен — point / spot sources; [PointLight.js](lighting/point-lights/three-js/src/lights/PointLight.js), [SpotLight.js](lighting/spotlight-source/three-js/src/lights/SpotLight.js).
- тени: сопоставлен — shadow mapping; [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html).
- объёмный свет: сопоставлен — volumetric caustics; [webgpu_volume_caustics.html](physics/underwater/three-js/examples/webgpu_volume_caustics.html).
- отражение: сопоставлен — reflection target; [Reflector.js](shaders/reflection/three-js/examples/jsm/objects/Reflector.js).
- сценические схемы: сопоставлен — spotlight and area-light scenes; [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html).

Собственный комплект для всех пяти позиций: [LIGHTING-KIT](project-examples/LIGHTING-KIT.md), [код](project-examples/lighting-kit.mjs).

## D05 Записи реальных движений человека

Сохранённые материалы: [manifest.json](../human-animation/manifest.json), [BVHLoader.js](human-motion/readers/three-js/examples/jsm/loaders/BVHLoader.js).

- походка и бег: сопоставлен — реальные записи CMU; [07_01.bvh](../human-animation/cmu/07_01.bvh), [07_04.bvh](../human-animation/cmu/07_04.bvh), [07_12.bvh](../human-animation/cmu/07_12.bvh), [09_01.bvh](../human-animation/cmu/09_01.bvh), [16_35.bvh](../human-animation/cmu/16_35.bvh).
- позы: сопоставлен — статическая и защитная позы CMU; [82_01.bvh](../human-animation/cmu/82_01.bvh), [76_04.bvh](../human-animation/cmu/76_04.bvh).
- руки и пальцы: сопоставлен — real DFKI 6000-frame hand capture; [реестр](../human-animation/dfki/full-capture.json).
- мимика: сопоставлен — real Live Link Face author example CSV, 7839 frames; [реестр](../human-animation/livelink-face/manifest.json).
- танцы: сопоставлен — four captured CMU dance recordings; [05_03.bvh](../human-animation/cmu/05_03.bvh), [05_11.bvh](../human-animation/cmu/05_11.bvh), [93_03.bvh](../human-animation/cmu/93_03.bvh), [93_06.bvh](../human-animation/cmu/93_06.bvh).
- ракурсы: сопоставлен — seven silent Pose2Sim camera clips in two sessions; [один человек](../human-animation/pose2sim/manifest.json), [несколько людей](../human-animation/pose2sim/multi-person/manifest.json). [Комплект D05](../human-animation/STUDY-KIT.md).

## D06 Скелетная анимация

Самостоятельный комплект: [skeleton-kit.mjs](project-examples/skeleton-kit.mjs).

Кандидаты для изучения: [Quaternion.js](motion-math/rotation/three-js/src/math/Quaternion.js), [SkinnedMesh.js](skeletal-animation/skinned-mesh/three-js/src/objects/SkinnedMesh.js).

Сохранённые материалы: [CCDIKSolver.js](skeletal-animation/inverse-kinematics/three-js/examples/jsm/animation/CCDIKSolver.js), [SkeletonUtils.js](skeletal-animation/retargeting/three-js/examples/jsm/utils/SkeletonUtils.js), [webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html), [webgl_animation_skinning_morph.html](human-motion/skin-morph/three-js/examples/webgl_animation_skinning_morph.html).

- иерархия костей: сопоставлен — boneWorld; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- прямая/обратная кинематика: сопоставлен — boneWorld / twoBoneIK; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- ретаргетинг: сопоставлен — retargetAngles; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- смешивание: сопоставлен — blendAngles; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- деформация: сопоставлен — skinPoint; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## D07 Математические формулы движения

Кандидаты для изучения: [Cylindrical.js](motion-math/cylindrical/three-js/src/math/Cylindrical.js), [Interpolant.js](motion-math/interpolant/three-js/src/math/Interpolant.js), [Vector3.js](motion-math/vector/three-js/src/math/Vector3.js), [Matrix4.js](motion-math/matrix/three-js/src/math/Matrix4.js).

Сохранённые материалы: [README.md](../effect-animation/shared/README.md), [MathUtils.js](motion-math/three-js/src/math/MathUtils.js), [ImprovedNoise.js](motion-math/three-js/examples/jsm/math/ImprovedNoise.js), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js), [vec2.js](physics/cloth-hair-rope/verlet-js/lib/vec2.js), [webgl_geometry_spline_editor.html](motion-math/spline/three-js/examples/webgl_geometry_spline_editor.html).

- векторы и матрицы: сопоставлен — affine; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- интерполяция: сопоставлен — L/E; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- шум: сопоставлен — noise; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- траектории: сопоставлен — bezier; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- динамика: сопоставлен — damp; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## D08 Процедурная генерация

Самостоятельный комплект: [procedural-kit.mjs](project-examples/procedural-kit.mjs).

Сохранённые материалы: [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [noise3D.glsl](procedural-generation/noise/webgl-noise/src/noise3D.glsl), [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js), [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html), [sketch.js](procedural-generation/reaction-diffusion/coding-train/CodingChallenges/CC_013_ReactionDiffusion/P5/sketch.js).

- шум: сопоставлен — procedural / noise; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- геометрия: сопоставлен — procedural / mesh; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- ландшафты: сопоставлен — procedural / terrain; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- растения: сопоставлен — procedural / plant; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- текстуры: сопоставлен — procedural / texture; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## D09 Демонстрационные проекты

Сохранённые материалы: [README.md](../effect-animation/fire-and-sparks/fire/README.md), [README.md](../effect-animation/fire-and-sparks/sparks/README.md), [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html).

- физические примеры: сопоставлен — cloth and granular physics; [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [avalanche.js](physics/granular/matter-js/examples/avalanche.js).
- графические эффекты: сопоставлен — dynamic point effects; [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html).
- музыкальный анализ: сопоставлен — FFT / PCM analysis only; [index.html](music-and-equalizers/waveform/mdn-webaudio/audio-analyser/index.html), [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- анимация: сопоставлен — keyframe animation; [webgl_animation_keyframes.html](animation/keyframes/three-js/examples/webgl_animation_keyframes.html).
- сцены: сопоставлен — scene lighting / water / flocking; [webgl_materials_lightmap.html](environment/interiors/three-js-r150/examples/webgl_materials_lightmap.html), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html).

## D10 Оптимизация графики

Сохранённые материалы: [webgl_instancing_performance.html](optimization/instancing/three-js/examples/webgl_instancing_performance.html), [Octree.js](optimization/spatial-index/three-js/examples/jsm/math/Octree.js), [LOD.js](optimization/three-js/src/objects/LOD.js), [Frustum.js](optimization/three-js/src/math/Frustum.js).

- кеш: сопоставлен — cacheAsTexture; [cacheAsTextureMixin.ts](optimization/01-cache/pixijs/src/scene/container/container-mixins/cacheAsTextureMixin.ts).
- пул и массивы: сопоставлен — pool and typed attributes; [Pool.ts](optimization/02-object-pool/pixijs/src/utils/pool/Pool.ts), [BufferAttribute.js](optimization/09-typed-arrays/three-js/src/core/BufferAttribute.js).
- локальные эффекты: сопоставлен — filter bounds; [FilterSystem.ts](optimization/06-local-effects/pixijs/src/filters/FilterSystem.ts).
- видимость и LOD: сопоставлен — culling and LOD; [Culler.ts](optimization/04-culling-lod/pixijs/src/culling/Culler.ts), [LOD.js](optimization/three-js/src/objects/LOD.js).
- группировка: сопоставлен — batcher and particle buffer; [Batcher.ts](optimization/05-batching/pixijs/src/rendering/batcher/shared/Batcher.ts), [ParticleBuffer.ts](optimization/05-batching/pixijs/src/scene/particle-container/shared/ParticleBuffer.ts).
- шаг и worker: сопоставлен — fixed step and worker; [Runner.js](optimization/07-fixed-timestep/matter-js/src/core/Runner.js), [webgl_worker_offscreencanvas.html](optimization/08-workers/three-js/examples/webgl_worker_offscreencanvas.html).
- подготовка: сопоставлен — prepare queue; [PrepareQueue.ts](optimization/10-prewarming/pixijs/src/prepare/PrepareQueue.ts), [PrepareSystem.ts](optimization/10-prewarming/pixijs/src/prepare/PrepareSystem.ts).

## F01 Спектры

Сохранённые материалы: [AudioAnalyser.js](music-and-equalizers/three-js/src/audio/AudioAnalyser.js), [webaudio_visualizer.html](music-and-equalizers/audio-visualizer/three-js/examples/webaudio_visualizer.html), [spectrum.py](music-and-equalizers/spectrum/librosa/librosa/core/spectrum.py), [audio-geometry.mjs](project-examples/audio-geometry.mjs).

- столбики: сопоставлен — spectrumGeometry / bars; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- зеркальные полосы: сопоставлен — spectrumGeometry / mirror; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- круговой спектр: сопоставлен — spectrumGeometry / circle; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- полукольцо: сопоставлен — spectrumGeometry / half; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- радиальные лучи: сопоставлен — spectrumGeometry / rays; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- частотная сетка: сопоставлен — spectrumGeometry / grid; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- спектрограмма-водопад: сопоставлен — spectrumGeometry / waterfall; [audio-geometry.mjs](project-examples/audio-geometry.mjs).

## F02 Звуковые волны

Сохранённые материалы: [curve.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/curve.js), [sketch.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/sketch.js), [index.html](music-and-equalizers/waveform/mdn-webaudio/audio-analyser/index.html), [app.js](music-and-equalizers/waveform/mdn-webaudio/voice-change-o-matic/scripts/app.js), [audio-geometry.mjs](project-examples/audio-geometry.mjs).

- осциллограмма: сопоставлен — waveGeometry / oscilloscope; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- стереоволна: сопоставлен — waveGeometry / stereo; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- ленточная волна: сопоставлен — waveGeometry / ribbon; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- волна по контуру: сопоставлен — waveGeometry / contour; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- фигуры Лиссажу: сопоставлен — waveGeometry / lissajous; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- трёхмерная звуковая поверхность: сопоставлен — waveGeometry / surface; [audio-geometry.mjs](project-examples/audio-geometry.mjs).

## F03 Реакция на удар

Кандидаты для изучения: [utils.py](music-and-equalizers/feature-delta/librosa/librosa/feature/utils.py).

Сохранённые материалы: [beat.py](music-and-equalizers/onsets/librosa/librosa/beat.py), [onset.py](music-and-equalizers/onsets/librosa/librosa/onset.py), [rhythm.py](music-and-equalizers/rhythm/librosa/librosa/feature/rhythm.py), [audio-geometry.mjs](project-examples/audio-geometry.mjs).

- басовый импульс: сопоставлен — beatVisuals / bassScale; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- расходящееся кольцо: сопоставлен — beatVisuals / ring; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- толчок камеры: сопоставлен — beatVisuals / shake; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- вспышка контура: сопоставлен — beatVisuals / outline; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- выброс частиц: сопоставлен — beatVisuals / particles; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- краткая деформация объекта: сопоставлен — beatVisuals / deformation; [audio-geometry.mjs](project-examples/audio-geometry.mjs).

## F04 Реакция на частоты

Кандидаты для изучения: [utils.py](music-and-equalizers/feature-delta/librosa/librosa/feature/utils.py).

Сохранённые материалы: [spectral.py](music-and-equalizers/frequency-features/librosa/librosa/feature/spectral.py), [spectrum.py](music-and-equalizers/spectrum/librosa/librosa/core/spectrum.py), [audio-geometry.mjs](project-examples/audio-geometry.mjs).

- пульсация сабвуфера на бас: сопоставлен — frequencyVisuals / speakerScale; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- движение фигуры на средние частоты: сопоставлен — frequencyVisuals / figureOffset; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- мерцание на высокие: сопоставлен — frequencyVisuals / sparkOpacity; [audio-geometry.mjs](project-examples/audio-geometry.mjs).
- раздельная реакция левого и правого каналов: сопоставлен — frequencyVisuals / left/right; [audio-geometry.mjs](project-examples/audio-geometry.mjs).

## F05 Реакция на музыкальную фразу

Кандидаты для изучения: [decompose.py](music-and-equalizers/decomposition/librosa/librosa/decompose.py).

Сохранённые материалы: [segment.py](music-and-equalizers/phrases/librosa/librosa/segment.py).

- нарастание света: сопоставлен — phraseFrame / light; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- накопление частиц: сопоставлен — phraseFrame / particles; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- раскрытие сцены на дропе: сопоставлен — phraseFrame / reveal; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- смена палитры между куплетом и припевом: сопоставлен — phraseFrame / paletteMix; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- затухание на паузе: сопоставлен — phraseFrame / opacity; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F06 Музыкальная техника

Сохранённые материалы: [AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts), [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts), [StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts), [StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts).

- виниловая пластинка: сопоставлен — musicDevice / vinyl; [physical-motion.mjs](project-examples/physical-motion.mjs).
- игла проигрывателя: сопоставлен — musicDevice / needle; [physical-motion.mjs](project-examples/physical-motion.mjs).
- кассетная лента: сопоставлен — musicDevice / cassette; [physical-motion.mjs](project-examples/physical-motion.mjs).
- магнитофонные катушки: сопоставлен — musicDevice / reels; [physical-motion.mjs](project-examples/physical-motion.mjs).
- стрелочный индикатор уровня: сопоставлен — musicDevice / meter; [physical-motion.mjs](project-examples/physical-motion.mjs).
- мембрана динамика: сопоставлен — musicDevice / speaker; [physical-motion.mjs](project-examples/physical-motion.mjs).
- клавиши: сопоставлен — musicDevice / keys; [physical-motion.mjs](project-examples/physical-motion.mjs).
- струны: сопоставлен — musicDevice / string; [physical-motion.mjs](project-examples/physical-motion.mjs).
- барабанная мембрана: сопоставлен — musicDevice / drum; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F07 Пламя

Сохранённые материалы: [README.md](../effect-animation/fire-and-sparks/fire/README.md).

- огонь свечи: сопоставлен — flameGeometry / candle; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- пламя факела: сопоставлен — flameGeometry / torch; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- языки костра: сопоставлен — flameGeometry / campfire; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- газовое пламя: сопоставлен — flameGeometry / gas; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- огненная струя: сопоставлен — flameGeometry / jet; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- огненное кольцо: сопоставлен — flameGeometry / ring; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- бегущая кромка огня: сопоставлен — flameGeometry / edge; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F08 Тление и жар

Кандидаты для изучения: [ConvolutionShader.js](shaders/convolution/three-js/examples/jsm/shaders/ConvolutionShader.js).

Сохранённые материалы: [sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js).

- раскалённые угли: сопоставлен — ember / coal; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- красные прожилки в золе: сопоставлен — ember / veins; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- тлеющий край бумаги: сопоставлен — ember / edge; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- летящие угольки: сопоставлен — ember / sparks; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- осыпающийся пепел: сопоставлен — ember / ash; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- дрожание воздуха над огнём: сопоставлен — ember / shimmer; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F09 Искры

Кандидаты для изучения: [webgl_points_billboards.html](particles/billboards/three-js/examples/webgl_points_billboards.html), [MeshSurfaceSampler.js](particles/surface/three-js/examples/jsm/math/MeshSurfaceSampler.js).

Сохранённые материалы: [README.md](../effect-animation/fire-and-sparks/sparks/README.md).

- веер сварочных искр: сопоставлен — sparksGeometry / weld; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- искры от трения металла: сопоставлен — sparksGeometry / friction; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- одиночные отскоки от пола: сопоставлен — sparksGeometry / bounce; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- искровой фонтан: сопоставлен — sparksGeometry / fountain; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- бенгальский огонь: сопоставлен — sparksGeometry / sparkler; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- затухающие искровые следы: сопоставлен — sparksGeometry / trail; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F10 Молнии и разряды

Кандидаты для изучения: [TubeGeometry.js](procedural-generation/tube/three-js/src/geometries/TubeGeometry.js).

Сохранённые материалы: [LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js), [LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js), [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html).

- ветвистая молния: сопоставлен — lightning / branch; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- вспышка внутри облака: сопоставлен — lightning / cloud; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- дуга между контактами: сопоставлен — lightning / arc; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- разряд вдоль провода: сопоставлен — lightning / wire; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- пробой между буквами: сопоставлен — lightning / letters; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- коронный разряд: сопоставлен — lightning / corona; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F11 Взрывы и ударные волны

Кандидаты для изучения: [webgl_buffergeometry_instancing.html](particles/instancing/three-js/examples/webgl_buffergeometry_instancing.html).

Сохранённые материалы: [firework.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/firework.js), [particle.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/particle.js), [sketch.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/sketch.js).

- огненный шар: сопоставлен — burst / fireball; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- кольцо давления: сопоставлен — burst / pressure; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- пылевой фронт: сопоставлен — burst / dust; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- разлёт осколков: сопоставлен — burst / shards; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- осыпание обломков: сопоставлен — burst / debris; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- волна искажения воздуха: сопоставлен — burst / distortion; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F12 Плазма и энергетические поля

Кандидаты для изучения: [SphereGeometry.js](geometry/sphere/three-js/src/geometries/SphereGeometry.js), [GPUComputationRenderer.js](physics/grid-compute/three-js/examples/jsm/misc/GPUComputationRenderer.js).

Сохранённые материалы: [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html).

- плазменные нити: сопоставлен — plasma / filament; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- энергетическая сфера: сопоставлен — plasma / sphere; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- пульсирующее ядро: сопоставлен — plasma / core; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- вращающийся портал: сопоставлен — plasma / portal; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- силовой купол: сопоставлен — plasma / dome; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- светящиеся силовые линии: сопоставлен — plasma / field; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F13 Дым и пар

Кандидаты для изучения: [webgl_points_billboards.html](particles/billboards/three-js/examples/webgl_points_billboards.html).

Сохранённые материалы: [README.md](../effect-animation/air/smoke/README.md).

- тонкая струйка от свечи: сопоставлен — vaporGeometry / wick; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- клубы дыма: сопоставлен — vaporGeometry / cloud; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- дымовое кольцо: сопоставлен — vaporGeometry / ring; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- цветной сценический дым: сопоставлен — vaporGeometry / stage; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- пар из трубы: сопоставлен — vaporGeometry / pipe; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- пар над кружкой: сопоставлен — vaporGeometry / cup; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- дыхание на морозе: сопоставлен — vaporGeometry / breath; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F14 Туман и дымка

Кандидаты для изучения: [ConvolutionShader.js](shaders/convolution/three-js/examples/jsm/shaders/ConvolutionShader.js), [DepthLimitedBlurShader.js](shaders/depth-blur/three-js/examples/jsm/shaders/DepthLimitedBlurShader.js).

Сохранённые материалы: [fog_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_fragment.glsl.js), [fog_pars_fragment.glsl.js](weather-and-atmosphere/fog/three-js/src/renderers/shaders/ShaderChunk/fog_pars_fragment.glsl.js).

- стелющийся туман: сопоставлен — fogDensity / ground; [physical-motion.mjs](project-examples/physical-motion.mjs).
- туман между деревьями: сопоставлен — fogDensity / forest; [physical-motion.mjs](project-examples/physical-motion.mjs).
- полосы тумана над водой: сопоставлен — fogDensity / water; [physical-motion.mjs](project-examples/physical-motion.mjs).
- горная дымка: сопоставлен — fogDensity / mountain; [physical-motion.mjs](project-examples/physical-motion.mjs).
- городской смог: сопоставлен — fogDensity / smog; [physical-motion.mjs](project-examples/physical-motion.mjs).
- просветы в тумане: сопоставлен — fogDensity / gaps; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F15 Пыль и песок

Кандидаты для изучения: [webgl_points_billboards.html](particles/billboards/three-js/examples/webgl_points_billboards.html), [webgl_buffergeometry_instancing.html](particles/instancing/three-js/examples/webgl_buffergeometry_instancing.html), [MeshSurfaceSampler.js](particles/surface/three-js/examples/jsm/math/MeshSurfaceSampler.js).

Сохранённые материалы: [README.md](../effect-animation/air/dust/README.md).

- пылинки в луче света: сопоставлен — dust / beam; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- пыль из-под ног: сопоставлен — dust / foot; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- дорожная пыль за машиной: сопоставлен — dust / road; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- песчаный вихрь: сопоставлен — dust / vortex; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- позёмка из песка: сопоставлен — dust / drift; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- оседающий налёт: сопоставлен — dust / deposit; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F16 Ветер

Сохранённые материалы: [particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js), [sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js).

- порыв по траве: сопоставлен — wind / grass; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- волна по верхушкам деревьев: сопоставлен — wind / canopy; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- развевающийся флаг: сопоставлен — wind / flag; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- летящие листья: сопоставлен — wind / leaf; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- вихрь лепестков: сопоставлен — wind / petal; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- перекатывающаяся бумага: сопоставлен — wind / paper; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F17 Облака и небо

Кандидаты для изучения: [webgl_shaders_sky.html](weather-and-atmosphere/sky-demo/three-js/examples/webgl_shaders_sky.html).

Сохранённые материалы: [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js).

- перистые облака: сопоставлен — sky / cirrus; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- кучевые облака: сопоставлен — sky / cumulus; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- грозовой фронт: сопоставлен — sky / storm; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- разрыв в облаках: сопоставлен — sky / gap; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- облачная тень по земле: сопоставлен — sky / shadow; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- рассвет: сопоставлен — sky / dawn; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- сумерки: сопоставлен — sky / dusk; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- северное сияние: сопоставлен — sky / aurora; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F18 Дождь и снег

Кандидаты для изучения: [webgl_points_billboards.html](particles/billboards/three-js/examples/webgl_points_billboards.html).

Сохранённые материалы: [drop.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/drop.js), [sketch.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/sketch.js), [sketch.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/sketch.js), [snowflake.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/snowflake.js).

- морось: сопоставлен — weather / drizzle; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- косой ливень: сопоставлен — weather / rain; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- дождь в свете фар: сопоставлен — weather / headlights; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- капли на стекле: сопоставлен — weather / glass; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- крупные хлопья снега: сопоставлен — weather / flakes; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- снежная крупа: сопоставлен — weather / graupel; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- метель: сопоставлен — weather / blizzard; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- снежный след от шага: сопоставлен — weather / footprint; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F19 Поверхность воды

Кандидаты для изучения: [Water2.js](physics/water-flow/three-js/examples/jsm/objects/Water2.js), [GPUComputationRenderer.js](physics/grid-compute/three-js/examples/jsm/misc/GPUComputationRenderer.js).

Сохранённые материалы: [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [webgl_gpgpu_water.html](demonstrations/water/three-js/examples/webgl_gpgpu_water.html), [sketch.js](physics/water-ripples/coding-train/CodingChallenges/CC_102_WaterRipples/P5/sketch.js), [webgl_shaders_ocean.html](physics/ocean/three-js/examples/webgl_shaders_ocean.html).

- круги от капель: сопоставлен — waterSurface / drop; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- мелкая рябь: сопоставлен — waterSurface / ripple; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- перекрёстные волны: сопоставлен — waterSurface / cross; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- озёрная зыбь: сопоставлен — waterSurface / lake; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- морской прибой: сопоставлен — waterSurface / surf; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- пена на гребне: сопоставлен — waterSurface / foam; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- след за лодкой: сопоставлен — waterSurface / wake; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F20 Течение и брызги

Сохранённые материалы: [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js).

- ручей: сопоставлен — water / stream; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- водопад: сопоставлен — water / fall; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- водоворот: сопоставлен — water / vortex; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- фонтан: сопоставлен — water / fountain; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- удар капли с короной: сопоставлен — water / crown; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- всплеск от шага: сопоставлен — water / step; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- струйки по стене: сопоставлен — water / wall; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- капля на краю предмета: сопоставлен — water / edge; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F21 Подводная сцена

Кандидаты для изучения: [GPUComputationRenderer.js](physics/grid-compute/three-js/examples/jsm/misc/GPUComputationRenderer.js).

Сохранённые материалы: [webgpu_caustics.html](physics/underwater/three-js/examples/webgpu_caustics.html), [webgpu_volume_caustics.html](physics/underwater/three-js/examples/webgpu_volume_caustics.html).

- цепочки пузырьков: сопоставлен — underwater / bubbles; [physical-motion.mjs](project-examples/physical-motion.mjs).
- взвесь в воде: сопоставлен — underwater / suspension; [physical-motion.mjs](project-examples/physical-motion.mjs).
- солнечные лучи с поверхности: сопоставлен — underwater / sunrays; [physical-motion.mjs](project-examples/physical-motion.mjs).
- световая рябь на дне: сопоставлен — underwater / caustics; [physical-motion.mjs](project-examples/physical-motion.mjs).
- колебание водорослей: сопоставлен — underwater / kelp; [physical-motion.mjs](project-examples/physical-motion.mjs).
- искажение силуэта под водой: сопоставлен — underwater / distortion; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F22 Лёд и иней

Сохранённые материалы: [particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js), [sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js).

- морозный узор на стекле: сопоставлен — ice / frost; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- нарастающие кристаллы: сопоставлен — ice / crystal; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- трещины во льду: сопоставлен — ice / crack; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- ледяная крошка: сопоставлен — ice / chips; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- тающая кромка: сопоставлен — ice / melt; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- капли с сосульки: сопоставлен — ice / drip; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F23 Чернила и краски

Сохранённые материалы: [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js).

- чернила в воде: сопоставлен — pigment / ink; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- акварельные разводы: сопоставлен — pigment / wash; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- растекание по бумаге: сопоставлен — pigment / paper; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- густые потёки: сопоставлен — pigment / drip; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- мазок кисти: сопоставлен — pigment / brush; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- аэрозольная краска: сопоставлен — pigment / spray; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- смешение пигментов: сопоставлен — pigment / mix; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- мраморные разводы: сопоставлен — pigment / marble; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F24 Другие жидкости

Кандидаты для изучения: [GPUComputationRenderer.js](physics/grid-compute/three-js/examples/jsm/misc/GPUComputationRenderer.js).

Сохранённые материалы: [fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js), [fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js), [sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js), [webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html).

- тягучая смола: сопоставлен — liquid / resin; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- расплавленный воск: сопоставлен — liquid / wax; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- лава с тёмной коркой: сопоставлен — liquid / lava; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- жидкий металл: сопоставлен — liquid / metal; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- магнитная жидкость: сопоставлен — liquid / ferro; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- масляная плёнка: сопоставлен — liquid / oil; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- переливы мыльного пузыря: сопоставлен — liquid / bubble; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F25 Источники света

Сохранённые материалы: [PointLight.js](lighting/point-lights/three-js/src/lights/PointLight.js), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html).

- неоновая трубка: сопоставлен — lightGeometry / neon; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- светодиодная лента: сопоставлен — lightGeometry / led; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- лампа накаливания: сопоставлен — lightGeometry / bulb; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- мигающая вывеска: сопоставлен — lightGeometry / sign; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- автомобильные фары: сопоставлен — lightGeometry / headlights; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- вращающийся маяк: сопоставлен — lightGeometry / beacon; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- свет из окна: сопоставлен — lightGeometry / window; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F26 Сценический свет

Кандидаты для изучения: [SpotLight.js](lighting/spotlight-source/three-js/src/lights/SpotLight.js).

Сохранённые материалы: [webgl_lights_spotlight.html](lighting/spotlights/three-js/examples/webgl_lights_spotlight.html), [webgl_lights_rectarealight.html](lighting/area-lights/three-js/examples/webgl_lights_rectarealight.html).

- веер прожекторов: сопоставлен — stage / fan; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- пересекающиеся лазеры: сопоставлен — stage / cross; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- лазерная плоскость в дыму: сопоставлен — stage / plane; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- бегущий свет: сопоставлен — stage / chase; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- стробоскоп: сопоставлен — stage / strobe; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- световой занавес: сопоставлен — stage / curtain; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- узор от диско-шара: сопоставлен — stage / disco; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F27 Лучи и свечение

Кандидаты для изучения: [Lensflare.js](lighting/lens-flare/three-js/examples/jsm/objects/Lensflare.js).

Сохранённые материалы: [README.md](../effect-animation/light-and-stars/light-spots/README.md), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html), [webgl_postprocessing_outline.html](shaders/outline/three-js/examples/webgl_postprocessing_outline.html).

- солнечный столб в тумане: сопоставлен — glowSample / sun; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- луч через жалюзи: сопоставлен — glowSample / blinds; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- ореол вокруг лампы: сопоставлен — glowSample / halo; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- контровой свет по силуэту: сопоставлен — glowSample / rim; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- рассеянное свечение: сопоставлен — glowSample / diffuse; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- светящийся контур: сопоставлен — glowSample / outline; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F28 Тени

Кандидаты для изучения: [SpotLight.js](lighting/spotlight-source/three-js/src/lights/SpotLight.js), [UnpackDepthRGBAShader.js](lighting/depth/three-js/examples/jsm/shaders/UnpackDepthRGBAShader.js).

Сохранённые материалы: [webgl_shadowmap.html](lighting/shadows/three-js/examples/webgl_shadowmap.html).

- контактная тень под ногами: сопоставлен — shadow / contact; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- мягкая тень от окна: сопоставлен — shadow / window; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- жёсткая тень прожектора: сопоставлен — shadow / spot; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- тень сквозь листву: сопоставлен — shadow / leaves; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- движущаяся тень вентилятора: сопоставлен — shadow / fan; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F29 Отражения и преломление

Сохранённые материалы: [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [webgl_materials_envmaps.html](materials/environment-maps/three-js/examples/webgl_materials_envmaps.html), [WaterRefractionShader.js](shaders/water-refraction/three-js/examples/jsm/shaders/WaterRefractionShader.js), [Reflector.js](shaders/reflection/three-js/examples/jsm/objects/Reflector.js).

- неон на мокром асфальте: сопоставлен — reflection / neon; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- лунная дорожка на воде: сопоставлен — reflection / moon; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- вытянутый блик на металле: сопоставлен — reflection / metal; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- отражение в витрине: сопоставлен — reflection / window; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- искажение через толстое стекло: сопоставлен — reflection / thick; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- радужное расщепление света призмой: сопоставлен — reflection / prism; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F30 Цветовые эффекты

Кандидаты для изучения: [ColorCorrectionShader.js](shaders/color-correction/three-js/examples/jsm/shaders/ColorCorrectionShader.js), [TechnicolorShader.js](shaders/color-correction/three-js/examples/jsm/shaders/TechnicolorShader.js), [BlendShader.js](shaders/blend/three-js/examples/jsm/shaders/BlendShader.js), [Color.js](motion-math/color/three-js/src/math/Color.js), [LuminosityShader.js](shaders/luminance/three-js/examples/jsm/shaders/LuminosityShader.js).

Сохранённые материалы: [HueSaturationShader.js](shaders/color-effects/three-js/examples/jsm/shaders/HueSaturationShader.js), [webgl_loader_gltf_iridescence.html](materials/iridescence/three-js/examples/webgl_loader_gltf_iridescence.html), [color-effects.mjs](project-examples/color-effects.mjs).

- двухцветная палитра: сопоставлен — colorEffect / duotone; [color-effects.mjs](project-examples/color-effects.mjs).
- плавный перелив оттенков: сопоставлен — colorEffect / hueShift; [color-effects.mjs](project-examples/color-effects.mjs).
- бегущая граница цвета: сопоставлен — colorEffect / movingBoundary; [color-effects.mjs](project-examples/color-effects.mjs).
- радужная интерференция: сопоставлен — colorEffect / interference; [color-effects.mjs](project-examples/color-effects.mjs).
- цветовой след: сопоставлен — colorEffect / colorTrail; [color-effects.mjs](project-examples/color-effects.mjs).
- выборочный цвет: сопоставлен — colorEffect / selective; [color-effects.mjs](project-examples/color-effects.mjs).
- цветной герой среди серой толпы: сопоставлен — colorEffect / hero; [color-effects.mjs](project-examples/color-effects.mjs).

## F31 Потоки частиц

Кандидаты для изучения: [rocket.js](animation/steering/coding-train/CodingChallenges/CC_029_SmartRockets/P5/rocket.js), [Vector3.js](motion-math/vector/three-js/src/math/Vector3.js).

Сохранённые материалы: [README.md](../effect-animation/shared/README.md), [motion-geometry.mjs](project-examples/motion-geometry.mjs).

- направленная струя: сопоставлен — flowParticles / jet; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- спиральный поток: сопоставлен — flowParticles / spiral; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- орбитальное движение: сопоставлен — flowParticles / orbit; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- притяжение к точке: сопоставлен — flowParticles / attract; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- отталкивание от объекта: сопоставлен — flowParticles / repel; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- рой: сопоставлен — flowParticles / swarm; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- рассеивание по ветру: сопоставлен — flowParticles / wind; [motion-geometry.mjs](project-examples/motion-geometry.mjs).

## F32 Превращения из частиц

Кандидаты для изучения: [MeshSurfaceSampler.js](particles/surface/three-js/examples/jsm/math/MeshSurfaceSampler.js).

Сохранённые материалы: [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html).

- сборка портрета из точек: сопоставлен — morphGeometry / portrait; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- распад силуэта: сопоставлен — morphGeometry / break; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- формирование букв: сопоставлен — morphGeometry / letters; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- перетекание одной фигуры в другую: сопоставлен — morphGeometry / morph; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- осыпание по контуру: сопоставлен — morphGeometry / edge; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F33 Шлейфы и ленты

Кандидаты для изучения: [AfterimageShader.js](shaders/afterimage/three-js/examples/jsm/shaders/AfterimageShader.js), [CatmullRomCurve3.js](animation/spline/three-js/src/extras/curves/CatmullRomCurve3.js).

Сохранённые материалы: [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js), [motion-geometry.mjs](project-examples/motion-geometry.mjs).

- след кометы: сопоставлен — trailGeometry / comet; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- световой росчерк: сопоставлен — trailGeometry / stroke; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- лента за рукой: сопоставлен — trailGeometry / ribbon; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- двойной спиральный след: сопоставлен — trailGeometry / doubleHelix; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- послесвечение при движении: сопоставлен — trailGeometry / afterglow; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- следы фар: сопоставлен — trailGeometry / headlights; [motion-geometry.mjs](project-examples/motion-geometry.mjs).

## F34 Геометрические формы

Кандидаты для изучения: [Cylindrical.js](motion-math/cylindrical/three-js/src/math/Cylindrical.js), [TubeGeometry.js](procedural-generation/tube/three-js/src/geometries/TubeGeometry.js), [PolyhedronGeometry.js](geometry/polyhedra/three-js/src/geometries/PolyhedronGeometry.js), [TorusGeometry.js](geometry/torus/three-js/src/geometries/TorusGeometry.js), [RingGeometry.js](geometry/ring/three-js/src/geometries/RingGeometry.js), [WireframeGeometry.js](geometry/wireframe/three-js/src/geometries/WireframeGeometry.js).

Сохранённые материалы: [webgl_geometry_shapes.html](geometry/shapes/three-js/examples/webgl_geometry_shapes.html), [webgl_geometry_convex.html](geometry/shapes/three-js/examples/webgl_geometry_convex.html), [webgl_clipping.html](geometry/clipping/three-js/examples/webgl_clipping.html).

- проволочные многогранники: сопоставлен — shape / polyhedron; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- вложенные кольца: сопоставлен — shape / rings; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- вращающийся тор: сопоставлен — shape / torus; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- спиральные лестницы: сопоставлен — shape / stairs; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- мозаика Вороного: сопоставлен — shape / voronoi; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- шестиугольные соты: сопоставлен — shape / hex; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- облака точек: сопоставлен — shape / cloud; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F35 Математические узоры

Кандидаты для изучения: [KaleidoShader.js](shaders/kaleidoscope/three-js/examples/jsm/shaders/KaleidoShader.js), [sketch.js](procedural-generation/fractal-tree/coding-train/CodingChallenges/CC_014_FractalTree/P5/sketch.js), [sketch.js](motion-math/lorenz/coding-train/CodingChallenges/CC_012_LorenzAttractor/P5/sketch.js).

Сохранённые материалы: [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl), [webgl_points_waves.html](geometry/particle-waves/three-js/examples/webgl_points_waves.html).

- фрактальные деревья: сопоставлен — treeBranches; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- аттракторы: сопоставлен — lorenz; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- спирографы: сопоставлен — spiro; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- муаровые полосы: сопоставлен — mathematical / moire; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- калейдоскопы: сопоставлен — mathematical / kaleido; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- узоры реакции и диффузии: сопоставлен — reactionStep; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- контурные линии рельефа: сопоставлен — mathematical / contour; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F36 Деформации

Кандидаты для изучения: [CurveModifier.js](animation/curve-bend/three-js/examples/jsm/modifiers/CurveModifier.js).

Сохранённые материалы: [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js).

- изгиб: сопоставлен — deform / bend; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- скручивание: сопоставлен — deform / twist; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- растяжение: сопоставлен — deform / stretch; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- пульсация поверхности: сопоставлен — deform / pulse; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- волна по сетке: сопоставлен — deform / wave; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- выворачивание оболочки: сопоставлен — deform / invert; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- плавное слияние объёмов: сопоставлен — deform / merge; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F37 Бесконечные сцены

Кандидаты для изучения: [MirrorShader.js](shaders/mirror/three-js/examples/jsm/shaders/MirrorShader.js).

Сохранённые материалы: [webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html), [sketch.js](geometry/fractal-zoom/coding-train/CodingChallenges/CC_021_Mandelbrot/P5/sketch.js).

- полёт сквозь тоннель: сопоставлен — endless / tunnel; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- бесконечная сетка: сопоставлен — endless / grid; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- повторяющийся коридор: сопоставлен — endless / corridor; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- вложенные рамки: сопоставлен — endless / frames; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- рекурсивное приближение: сопоставлен — endless / zoom; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- зеркальный лабиринт: сопоставлен — endless / mirrors; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F38 Перемещение человека

Кандидаты для изучения: [SkinnedMesh.js](skeletal-animation/skinned-mesh/three-js/src/objects/SkinnedMesh.js).

Сохранённые материалы: [manifest.json](../human-animation/manifest.json), [webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- спокойная походка: сопоставлен — gait / walk; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- быстрый шаг: сопоставлен — gait / brisk; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- бег: сопоставлен — gait / run; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- движение спиной: сопоставлен — gait / backward; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- боковой шаг: сопоставлен — gait / sidestep; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- разворот на месте: сопоставлен — gait / turn; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- смена направления: сопоставлен — gait / redirect; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- остановка с переносом веса: сопоставлен — gait / stop; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

Собственный комплект: [MOTION-KIT.md](project-examples/MOTION-KIT.md), [код](project-examples/motion-kit.mjs).

## F39 Позы и повседневные движения

Кандидаты для изучения: [AnimationAction.js](animation/action-blend/three-js/src/animation/AnimationAction.js), [webgl_animation_skinning_additive_blending.html](human-motion/additive-blend/three-js/examples/webgl_animation_skinning_additive_blending.html).

Сохранённые материалы: [manifest.json](../human-animation/manifest.json).

- дыхание стоя: сопоставлен — pose / breath; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- переминание с ноги на ногу: сопоставлен — pose / weight; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- посадка на стул: сопоставлен — pose / sit; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- подъём со стула: сопоставлен — pose / stand; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- покачивание ног сидя: сопоставлен — pose / swing; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- опора на перила: сопоставлен — pose / rail; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- удержание равновесия: сопоставлен — pose / balance; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

Собственный комплект: [MOTION-KIT.md](project-examples/MOTION-KIT.md), [код](project-examples/motion-kit.mjs).

## F40 Голова, взгляд и мимика

Самостоятельный комплект: [face-kit.mjs](project-examples/face-kit.mjs).

Сохранённые материалы: [webgl_morphtargets_face.html](human-motion/facial-morph/three-js/examples/webgl_morphtargets_face.html).

- поворот головы за взглядом: сопоставлен — face / gaze; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- моргание: сопоставлен — face / blink; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- движение бровей: сопоставлен — face / brow; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- улыбка: сопоставлен — face / smile; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- движения губ при пении: сопоставлен — face / sing; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- движение челюсти: сопоставлен — face / jaw; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- кивок в ритм: сопоставлен — face / nod; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F41 Руки и взаимодействие с предметами

Самостоятельный комплект: [hand-kit.mjs](project-examples/hand-kit.mjs).

Сохранённые материалы: [webgl_animation_skinning_ik.html](human-motion/hand-ik/three-js/examples/webgl_animation_skinning_ik.html), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- захват микрофона: сопоставлен — handAction / mic; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- смена хвата: сопоставлен — handAction / regrip; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- нажатие клавиши: сопоставлен — handAction / key; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- вращение ручки микшера: сопоставлен — handAction / knob; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- удар палочкой: сопоставлен — handAction / drum; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- перебор струн: сопоставлен — handAction / string; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- хлопок ладонями: сопоставлен — handAction / clap; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F42 Танцы и сценические движения

Кандидаты для изучения: [AnimationAction.js](animation/action-blend/three-js/src/animation/AnimationAction.js), [webgl_animation_skinning_additive_blending.html](human-motion/additive-blend/three-js/examples/webgl_animation_skinning_additive_blending.html).

Сохранённые материалы: [manifest.json](../human-animation/manifest.json), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- перенос веса в такт: сопоставлен — dance / weight; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- танцевальный шаг: сопоставлен — dance / step; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- изоляция плеч: сопоставлен — dance / shoulder; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- волна руками: сопоставлен — dance / wave; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- балетные позы: сопоставлен — dance / ballet; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- движения диджея: сопоставлен — dance / dj; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- покачивание зрителей: сопоставлен — dance / sway; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- несинхронные жесты толпы: сопоставлен — dance / crowd; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

Собственный комплект: [MOTION-KIT.md](project-examples/MOTION-KIT.md), [код](project-examples/motion-kit.mjs).

## F43 Волосы, шерсть, перья и ткань

Кандидаты для изучения: [CurveModifier.js](animation/curve-bend/three-js/examples/jsm/modifiers/CurveModifier.js).

Сохранённые материалы: [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [physics_ammo_cloth.html](physics/wind-cloth/three-js/examples/physics_ammo_cloth.html).

- запаздывание прядей при повороте: сопоставлен — flexible / hair; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- колебание бороды: сопоставлен — flexible / beard; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- движение длинной шерсти: сопоставлен — flexible / fur; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- раскрытие маховых перьев: сопоставлен — flexible / feather; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- складки рукава: сопоставлен — flexible / sleeve; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- раскачивание подола: сопоставлен — flexible / hem; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- движение шарфа: сопоставлен — flexible / scarf; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F44 Животные и стаи

Кандидаты для изучения: [rocket.js](animation/steering/coding-train/CodingChallenges/CC_029_SmartRockets/P5/rocket.js).

Сохранённые материалы: [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- походка четвероногих: сопоставлен — animalMotion / quadruped; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- движение хвоста: сопоставлен — animalMotion / tail; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- взмах крыльев: сопоставлен — animalMotion / flap; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- планирование птицы: сопоставлен — animalMotion / glide; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- поворот стаи: сопоставлен — animalMotion / flock; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- движение косяка рыб: сопоставлен — animalMotion / fish; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- полёт бабочек: сопоставлен — animalMotion / butterfly; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- мерцание светлячков: сопоставлен — animalMotion / firefly; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F45 Растительность

Кандидаты для изучения: [sketch.js](procedural-generation/fractal-tree/coding-train/CodingChallenges/CC_014_FractalTree/P5/sketch.js), [sketch.js](procedural-generation/phyllotaxis/coding-train/CodingChallenges/CC_030_Phyllotaxis/P5/sketch.js).

Сохранённые материалы: [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html).

- колыхание травы: сопоставлен — plantMotion / grass; [physical-motion.mjs](project-examples/physical-motion.mjs).
- изгиб ветвей: сопоставлен — plantMotion / branch; [physical-motion.mjs](project-examples/physical-motion.mjs).
- дрожание листьев: сопоставлен — plantMotion / leaf; [physical-motion.mjs](project-examples/physical-motion.mjs).
- раскрытие бутона: сопоставлен — plantMotion / bud; [physical-motion.mjs](project-examples/physical-motion.mjs).
- рост корней: сопоставлен — plantMotion / root; [physical-motion.mjs](project-examples/physical-motion.mjs).
- распространение света по прожилкам листа: сопоставлен — plantMotion / vein; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F46 Металлы и минералы

Кандидаты для изучения: [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js).

Сохранённые материалы: [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_clearcoat.html](materials/clearcoat/three-js/examples/webgl_materials_physical_clearcoat.html), [webgl_materials_physical_clearcoat.html](materials/layered/three-js-r150/examples/webgl_materials_physical_clearcoat.html).

- полированная сталь: сопоставлен — materialSample / steel; [physical-motion.mjs](project-examples/physical-motion.mjs).
- шлифованный алюминий: сопоставлен — materialSample / aluminum; [physical-motion.mjs](project-examples/physical-motion.mjs).
- потёртая медь: сопоставлен — materialSample / copper; [physical-motion.mjs](project-examples/physical-motion.mjs).
- ржавое железо: сопоставлен — materialSample / rust; [physical-motion.mjs](project-examples/physical-motion.mjs).
- обсидиан: сопоставлен — materialSample / obsidian; [physical-motion.mjs](project-examples/physical-motion.mjs).
- слоистый камень: сопоставлен — materialSample / stone; [physical-motion.mjs](project-examples/physical-motion.mjs).
- гранёный кристалл: сопоставлен — materialSample / crystal; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F47 Стекло и прозрачные материалы

Кандидаты для изучения: [MeshPhysicalMaterial.js](materials/physical-material/three-js/src/materials/MeshPhysicalMaterial.js).

Сохранённые материалы: [Refractor.js](shaders/glass-refraction/three-js/examples/jsm/objects/Refractor.js), [lights_physical_pars_fragment.glsl.js](shaders/metal-and-materials/three-js/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js), [webgl_materials_physical_transmission.html](materials/transmission/three-js/examples/webgl_materials_physical_transmission.html), [webgl_materials_physical_transmission_alpha.html](materials/transparent-liquid/three-js/examples/webgl_materials_physical_transmission_alpha.html).

- оконное стекло: сопоставлен — glass / window; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- матовое стекло: сопоставлен — glass / frosted; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- цветной витраж: сопоставлен — glass / stained; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- запотевшая колба: сопоставлен — glass / condensed; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- поцарапанный пластик: сопоставлен — glass / scratched; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- прозрачная смола: сопоставлен — glass / resin; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F48 Мягкие и природные поверхности

Кандидаты для изучения: [MeshPhysicalMaterial.js](materials/physical-material/three-js/src/materials/MeshPhysicalMaterial.js).

Сохранённые материалы: [webgl_loader_gltf_sheen.html](materials/soft-surfaces/three-js/examples/webgl_loader_gltf_sheen.html), [webgl_materials_subsurface_scattering.html](materials/soft-surfaces/three-js/examples/webgl_materials_subsurface_scattering.html), [webgpu_materials_sss.html](materials/soft-surfaces/three-js/examples/webgpu_materials_sss.html).

- кожа человека: сопоставлен — softMaterial / skin; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- бархат: сопоставлен — softMaterial / velvet; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- шерстяная ткань: сопоставлен — softMaterial / wool; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- шёлк: сопоставлен — softMaterial / silk; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- мех: сопоставлен — softMaterial / fur; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- древесная кора: сопоставлен — softMaterial / bark; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- мох: сопоставлен — softMaterial / moss; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- влажная земля: сопоставлен — softMaterial / soil; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F49 Следы на поверхностях

Самостоятельный комплект: [decal-kit.mjs](project-examples/decal-kit.mjs).

Сохранённые материалы: [webgl_decals.html](materials/decals/three-js/examples/webgl_decals.html), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- царапины: сопоставлен — surfaceMark / scratch; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- отпечатки пальцев: сопоставлен — surfaceMark / fingerprint; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- пыль в углублениях: сопоставлен — surfaceMark / dust; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- облупившаяся краска: сопоставлен — surfaceMark / peel; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- потёки воды: сопоставлен — surfaceMark / drip; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- трещины: сопоставлен — surfaceMark / crack; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- следы обуви: сопоставлен — surfaceMark / shoe; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- мокрые отпечатки: сопоставлен — surfaceMark / wet; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F50 Карты для 3D-материалов

Кандидаты для изучения: [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [map_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/map_fragment.glsl.js), [normal_fragment_maps.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/normal_fragment_maps.glsl.js), [displacementmap_vertex.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/displacementmap_vertex.glsl.js), [roughnessmap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/roughnessmap_fragment.glsl.js), [metalnessmap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/metalnessmap_fragment.glsl.js), [alphamap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/alphamap_fragment.glsl.js), [emissivemap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/emissivemap_fragment.glsl.js), [NormalMapShader.js](materials/normal-map/three-js/examples/jsm/shaders/NormalMapShader.js).

Сохранённые материалы: [webgl_materials_bumpmap.html](materials/maps/three-js/examples/webgl_materials_bumpmap.html), [webgl_materials_texture_canvas.html](materials/dynamic-maps/three-js/examples/webgl_materials_texture_canvas.html), [webgl_materials_normalmap.html](materials/maps/three-js/examples/webgl_materials_normalmap.html), [webgl_materials_displacementmap.html](materials/maps/three-js/examples/webgl_materials_displacementmap.html), [webgl_materials_normalmap.html](materials/surfaces/three-js-r150/examples/webgl_materials_normalmap.html), [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [map_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/map_fragment.glsl.js), [normal_fragment_maps.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/normal_fragment_maps.glsl.js), [displacementmap_vertex.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/displacementmap_vertex.glsl.js), [roughnessmap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/roughnessmap_fragment.glsl.js), [metalnessmap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/metalnessmap_fragment.glsl.js), [alphamap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/alphamap_fragment.glsl.js), [emissivemap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/emissivemap_fragment.glsl.js).

- цвет поверхности: сопоставлен — map; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [map_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/map_fragment.glsl.js).
- рельеф мелких деталей: сопоставлен — normalMap / bumpMap; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [normal_fragment_maps.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/normal_fragment_maps.glsl.js).
- высота: сопоставлен — displacementMap; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [displacementmap_vertex.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/displacementmap_vertex.glsl.js).
- шероховатость: сопоставлен — roughnessMap; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [roughnessmap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/roughnessmap_fragment.glsl.js).
- металличность: сопоставлен — metalnessMap; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [metalnessmap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/metalnessmap_fragment.glsl.js).
- прозрачность: сопоставлен — alphaMap; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [alphamap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/alphamap_fragment.glsl.js).
- собственное свечение: сопоставлен — emissiveMap; [MeshStandardMaterial.js](materials/map-slots/three-js/src/materials/MeshStandardMaterial.js), [emissivemap_fragment.glsl.js](materials/map-slots/three-js/src/renderers/shaders/ShaderChunk/emissivemap_fragment.glsl.js).

## F51 Механизмы и реквизит

Кандидаты для изучения: [TubeGeometry.js](procedural-generation/tube/three-js/src/geometries/TubeGeometry.js), [LatheGeometry.js](geometry/lathe/three-js/src/geometries/LatheGeometry.js).

Сохранённые материалы: [constraints.js](physics/mechanics/matter-js/examples/constraints.js), [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [physics_ammo_rope.html](physics/rope/three-js/examples/physics_ammo_rope.html), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- вращение шестерён: сопоставлен — mechanism / gear; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- ход поршня: сопоставлен — mechanism / piston; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- колебание подвеса: сопоставлен — mechanism / pendulum; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- вентиляторы: сопоставлен — mechanism / fan; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- кабели: сопоставлен — mechanism / cable; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- трубы: сопоставлен — mechanism / pipe; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- колбы с жидкостью: сопоставлен — mechanism / flask; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- приборные панели: сопоставлен — mechanism / panel; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- сценические конструкции: сопоставлен — mechanism / truss; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F52 Разрушение и сборка

Сохранённые материалы: [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- раскол стекла: сопоставлен — fracture / glass; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- трещина по камню: сопоставлен — fracture / stone; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- крошение края: сопоставлен — fracture / edge; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- разборка на детали: сопоставлен — fracture / disassemble; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- разлёт панелей: сопоставлен — fracture / panels; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- магнитная сборка: сопоставлен — fracture / magnet; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- восстановление формы: сопоставлен — fracture / restore; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F53 Город и транспорт

Сохранённые материалы: [webgl_materials_car.html](environment/vehicles/three-js/examples/webgl_materials_car.html), [car.js](physics/vehicles/matter-js/examples/car.js).

- мокрая ночная улица: сопоставлен — city / wet; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- окна многоэтажек: сопоставлен — city / windows; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- светофоры: сопоставлен — city / traffic; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- поток машин: сопоставлен — city / cars; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- мигающие поворотники: сопоставлен — city / indicator; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- вращение колёс: сопоставлен — city / wheel; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- движение дворников: сопоставлен — city / wiper; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- тоннельные огни: сопоставлен — city / tunnel; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F54 Интерьеры

Кандидаты для изучения: [webgl_panorama_equirectangular.html](environment/panorama/three-js/examples/webgl_panorama_equirectangular.html), [webgl_loader_gltf.html](environment/gltf/three-js/examples/webgl_loader_gltf.html).

Сохранённые материалы: [RoomEnvironment.js](environment/interiors/three-js/examples/jsm/environments/RoomEnvironment.js), [webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- музыкальная студия: сопоставлен — interior / studio; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- комната у окна: сопоставлен — interior / window; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- офис ночью: сопоставлен — interior / office; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- клубная сцена: сопоставлен — interior / club; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- мастерская: сопоставлен — interior / workshop; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- промышленный коридор: сопоставлен — interior / corridor; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- машинный зал: сопоставлен — interior / machine; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- кабина автомобиля: сопоставлен — interior / car; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F55 Природные сцены

Кандидаты для изучения: [HemisphereLight.js](lighting/hemisphere/three-js/src/lights/HemisphereLight.js).

Сохранённые материалы: [webgl_geometry_terrain.html](environment/terrain/three-js/examples/webgl_geometry_terrain.html), [webgl_geometry_minecraft.html](environment/voxel-terrain/three-js/examples/webgl_geometry_minecraft.html), [webgl_geometry_terrain_raycast.html](environment/terrain/three-js/examples/webgl_geometry_terrain_raycast.html), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- горное озеро: сопоставлен — landscape / lake; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- лесная поляна: сопоставлен — landscape / meadow; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- заснеженный лес: сопоставлен — landscape / snowForest; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- тропический берег: сопоставлен — landscape / tropical; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- пустынные дюны: сопоставлен — landscape / dunes; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- скалистое побережье: сопоставлен — landscape / cliffs; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- деревянный пирс: сопоставлен — landscape / pier; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F56 Космос

Сохранённые материалы: [planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js), [sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js), [Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js), [sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js).

- звёздные поля: сопоставлен — cosmos / stars; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- туманности: сопоставлен — cosmos / nebula; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- спиральные галактики: сопоставлен — cosmos / galaxy; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- кольца планет: сопоставлен — cosmos / rings; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- астероидные пояса: сопоставлен — cosmos / asteroids; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- солнечная корона: сопоставлен — cosmos / corona; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- протуберанцы: сопоставлен — cosmos / prominence; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- метеорные следы: сопоставлен — cosmos / meteor; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- затмения: сопоставлен — cosmos / eclipse; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F57 Многослойные фоны

Кандидаты для изучения: [webgl_panorama_equirectangular.html](environment/panorama/three-js/examples/webgl_panorama_equirectangular.html).

Сохранённые материалы: [webgl_materials_cubemap_dynamic.html](environment/panorama/three-js-r150/examples/webgl_materials_cubemap_dynamic.html), [webgl_materials_envmaps.html](environment/panorama/three-js-r150/examples/webgl_materials_envmaps.html).

- параллакс города: сопоставлен — backgroundPose / city; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- дальние горные гряды: сопоставлен — backgroundPose / mountains; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- облака на разных высотах: сопоставлен — backgroundPose / clouds; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- проезжающий пейзаж за окном: сопоставлен — backgroundPose / window; [environment-geometry.mjs](project-examples/environment-geometry.mjs).
- панорама окружения на 360 градусов: сопоставлен — backgroundPose / panorama; [environment-geometry.mjs](project-examples/environment-geometry.mjs).

## F58 Движения камеры

Кандидаты для изучения: [Quaternion.js](motion-math/rotation/three-js/src/math/Quaternion.js), [Spherical.js](motion-math/spherical/three-js/src/math/Spherical.js), [Vector3.js](motion-math/vector/three-js/src/math/Vector3.js), [Matrix4.js](motion-math/matrix/three-js/src/math/Matrix4.js), [CatmullRomCurve3.js](animation/spline/three-js/src/extras/curves/CatmullRomCurve3.js).

Сохранённые материалы: [OrbitControls.js](camera-and-stylization/camera/three-js/examples/jsm/controls/OrbitControls.js), [motion-geometry.mjs](project-examples/motion-geometry.mjs).

- плавный наезд: сопоставлен — cameraPose / push; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- отъезд: сопоставлен — cameraPose / pull; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- облёт вокруг объекта: сопоставлен — cameraPose / orbit; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- боковое сопровождение героя: сопоставлен — cameraPose / follow; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- пролёт над поверхностью: сопоставлен — cameraPose / flyover; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- смена ракурса на удар: сопоставлен — cameraPose / beatAngle; [motion-geometry.mjs](project-examples/motion-geometry.mjs).
- ручное покачивание: сопоставлен — cameraPose / handheld; [motion-geometry.mjs](project-examples/motion-geometry.mjs).

## F59 Оптика

Кандидаты для изучения: [webgl_postprocessing_dof.html](camera-and-stylization/focus/three-js/examples/webgl_postprocessing_dof.html), [Lensflare.js](lighting/lens-flare/three-js/examples/jsm/objects/Lensflare.js), [ConvolutionShader.js](shaders/convolution/three-js/examples/jsm/shaders/ConvolutionShader.js), [VignetteShader.js](shaders/vignette/three-js/examples/jsm/shaders/VignetteShader.js), [BokehShader.js](camera-and-stylization/bokeh/three-js/examples/jsm/shaders/BokehShader.js), [DepthLimitedBlurShader.js](shaders/depth-blur/three-js/examples/jsm/shaders/DepthLimitedBlurShader.js), [HorizontalTiltShiftShader.js](camera-and-stylization/tilt-shift/three-js/examples/jsm/shaders/HorizontalTiltShiftShader.js), [VerticalTiltShiftShader.js](camera-and-stylization/tilt-shift/three-js/examples/jsm/shaders/VerticalTiltShiftShader.js).

Сохранённые материалы: [BokehPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/BokehPass.js), [webgl_lensflares.html](lighting/lens-flares/three-js/examples/webgl_lensflares.html).

- перевод фокуса с ближнего плана на дальний: сопоставлен — optics / focus; [physical-motion.mjs](project-examples/physical-motion.mjs).
- боке: сопоставлен — optics / bokeh; [physical-motion.mjs](project-examples/physical-motion.mjs).
- размытие движения: сопоставлен — optics / motion; [physical-motion.mjs](project-examples/physical-motion.mjs).
- шлейф длинной выдержки: сопоставлен — optics / exposure; [physical-motion.mjs](project-examples/physical-motion.mjs).
- блик объектива: сопоставлен — optics / flare; [physical-motion.mjs](project-examples/physical-motion.mjs).
- искажение «рыбий глаз»: сопоставлен — optics / fisheye; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F60 Рисованная графика

Кандидаты для изучения: [HalftoneShader.js](camera-and-stylization/halftone/three-js/examples/jsm/shaders/HalftoneShader.js), [SobelOperatorShader.js](camera-and-stylization/outline/three-js/examples/jsm/shaders/SobelOperatorShader.js), [DotScreenShader.js](shaders/dot-screen/three-js/examples/jsm/shaders/DotScreenShader.js).

Сохранённые материалы: [ToonShader.js](camera-and-stylization/toon/three-js/examples/jsm/shaders/ToonShader.js), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- аниме-тени: сопоставлен — drawing / cel; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- покадровая анимация: сопоставлен — drawing / frames; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- живая контурная линия: сопоставлен — drawing / outline; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- карандашная штриховка: сопоставлен — drawing / hatch; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- акварель: сопоставлен — drawing / watercolor; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- комиксный растр: сопоставлен — drawing / halftone; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- бумажная перекладка: сопоставлен — drawing / cutout; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- силуэтный театр: сопоставлен — drawing / silhouette; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F61 Ретро и цифровые эффекты

Кандидаты для изучения: [HalftoneShader.js](camera-and-stylization/halftone/three-js/examples/jsm/shaders/HalftoneShader.js), [DotScreenShader.js](shaders/dot-screen/three-js/examples/jsm/shaders/DotScreenShader.js), [VignetteShader.js](shaders/vignette/three-js/examples/jsm/shaders/VignetteShader.js), [TechnicolorShader.js](shaders/color-correction/three-js/examples/jsm/shaders/TechnicolorShader.js), [RenderPixelatedPass.js](shaders/pixelation/three-js/examples/jsm/postprocessing/RenderPixelatedPass.js).

Сохранённые материалы: [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [FilmShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/FilmShader.js), [RGBShiftShader.js](shaders/camera-and-stylization/three-js/examples/jsm/shaders/RGBShiftShader.js).

- плёночное зерно: сопоставлен — retro / grain; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- засветка киноплёнки: сопоставлен — retro / leak; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- дрожание кадра: сопоставлен — retro / jitter; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- VHS-трекинг: сопоставлен — retro / vhs; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- строки ЭЛТ-экрана: сопоставлен — retro / crt; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- смещение цветовых каналов: сопоставлен — retro / rgb; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- пиксельная мозаика: сопоставлен — retro / pixel; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- цифровые сбои: сопоставлен — retro / glitch; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

## F62 Анимация текста

Сохранённые материалы: [webgl_geometry_text.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text.html), [webgl_geometry_text_shapes.html](camera-and-stylization/text/three-js/examples/webgl_geometry_text_shapes.html).

- прорисовка букв: сопоставлен — textMotion / draw; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- появление по слогам: сопоставлен — textMotion / syllable; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- караоке-подсветка: сопоставлен — textMotion / karaoke; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- кинетическая типографика: сопоставлен — textMotion / kinetic; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- бегущий блик по надписи: сопоставлен — textMotion / shine; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- объёмные буквы: сопоставлен — textMotion / extrude; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- подпрыгивание букв в ритм: сопоставлен — textMotion / bounce; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

## F63 Переходы между сценами

Кандидаты для изучения: [BlendShader.js](shaders/blend/three-js/examples/jsm/shaders/BlendShader.js), [CopyShader.js](shaders/compositing/three-js/examples/jsm/shaders/CopyShader.js).

Сохранённые материалы: [webgl_postprocessing_transition.html](camera-and-stylization/transitions/three-js/examples/webgl_postprocessing_transition.html), [webgl_postprocessing_masking.html](camera-and-stylization/masking/three-js/examples/webgl_postprocessing_masking.html).

- чернильная маска: сопоставлен — transition / ink; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- раскрытие по силуэту: сопоставлен — transition / silhouette; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- световая шторка: сопоставлен — transition / light; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- выгорание бумаги: сопоставлен — transition / burn; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- рассыпание на точки: сопоставлен — transition / points; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- переход через отражение: сопоставлен — transition / reflection; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- совмещение по форме: сопоставлен — transition / match; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- бесшовная петля: сопоставлен — transition / loop; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F64 Воздух

Сохранённые материалы: [particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js), [sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js), [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

- ветер: сопоставлен — air / wind; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- порывы: сопоставлен — air / gust; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- сквозняки: сопоставлен — air / draft; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- вихри: сопоставлен — air / eddy; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- смерчи: сопоставлен — air / whirl; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- торнадо: сопоставлен — air / tornado; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- воздушные струи: сопоставлен — air / jet; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- завихрения: сопоставлен — air / turbulence; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- восходящие потоки: сопоставлен — air / updraft; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- ударные волны: сопоставлен — air / shock; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

## F65 Атмосфера

Кандидаты для изучения: [webgl_shaders_sky.html](weather-and-atmosphere/sky-demo/three-js/examples/webgl_shaders_sky.html).

Сохранённые материалы: [Sky.js](procedural-generation/sky/three-js/examples/jsm/objects/Sky.js), [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

- облака: сопоставлен — atmosphere / cloud; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- пар: сопоставлен — atmosphere / steam; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- испарения: сопоставлен — atmosphere / evaporation; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- миражи: сопоставлен — atmosphere / mirage; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- марево: сопоставлен — atmosphere / shimmer; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- облачные воронки: сопоставлен — atmosphere / funnel; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- северное сияние: сопоставлен — atmosphere / aurora; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- метеорные следы: сопоставлен — atmosphere / meteor; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).
- полярные ленты: сопоставлен — atmosphere / ribbon; [actors-and-surfaces.mjs](project-examples/actors-and-surfaces.mjs).

## F66 Жидкости

Кандидаты для изучения: [Water2.js](physics/water-flow/three-js/examples/jsm/objects/Water2.js).

Сохранённые материалы: [fluidsolver.js](physics/fluids/canvas-fluid-solver/src/fluidsolver.js), [Water.js](shaders/water-reflection/three-js/examples/jsm/objects/Water.js), [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

- капли: сопоставлен — liquid / drop; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- струи: сопоставлен — liquid / jet; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- ручьи: сопоставлен — liquid / stream; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- водопады: сопоставлен — liquid / waterfall; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- фонтаны: сопоставлен — liquid / fountain; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- гейзеры: сопоставлен — liquid / geyser; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- водовороты: сопоставлен — liquid / whirlpool; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- воронки: сопоставлен — liquid / funnel; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- рябь: сопоставлен — liquid / ripple; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- зыбь: сопоставлен — liquid / swell; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- прибой: сопоставлен — liquid / surf; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- буруны: сопоставлен — liquid / breaker; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- пена: сопоставлен — liquid / foam; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- пузыри: сопоставлен — liquid / bubble; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

## F67 Густые вещества

Сохранённые материалы: [fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js), [fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js), [sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js), [webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- лава: сопоставлен — viscous / lava; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- магма: сопоставлен — viscous / magma; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- смола: сопоставлен — viscous / resin; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- воск: сопоставлен — viscous / wax; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- мёд: сопоставлен — viscous / honey; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- сироп: сопоставлен — viscous / syrup; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- масло: сопоставлен — viscous / oil; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- гель: сопоставлен — viscous / gel; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- слизь: сопоставлен — viscous / slime; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- ртуть: сопоставлен — viscous / mercury; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- жидкий металл: сопоставлен — viscous / metal; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- магнитная жидкость: сопоставлен — viscous / ferro; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

## F68 Холод

Сохранённые материалы: [particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js), [sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- лёд: сопоставлен — cold / ice; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- иней: сопоставлен — cold / frost; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- изморозь: сопоставлен — cold / rime; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- сосульки: сопоставлен — cold / icicle; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- град: сопоставлен — cold / hail; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- наледь: сопоставлен — cold / glaze; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- ледяные узоры: сопоставлен — cold / pattern; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- ледяные иглы: сопоставлен — cold / needle; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- льдины: сопоставлен — cold / floe; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- ледяная крошка: сопоставлен — cold / chips; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- шуга: сопоставлен — cold / slush; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- лавины: сопоставлен — cold / avalanche; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F69 Жар и тление

Сохранённые материалы: [sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- угли: сопоставлен — thermal / ember; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- головни: сопоставлен — thermal / brand; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- пепел: сопоставлен — thermal / ashAir; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- зола: сопоставлен — thermal / ashBed; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- окалина: сопоставлен — thermal / scale; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- раскалённые трещины: сопоставлен — thermal / cracks; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- обугливание: сопоставлен — thermal / char; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- плавление: сопоставлен — thermal / melt; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- кипение: сопоставлен — thermal / boil; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- испарение: сопоставлен — thermal / evaporate; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- тепловое марево: сопоставлен — thermal / shimmer; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

## F70 Электричество и плазма

Сохранённые материалы: [LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js), [LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js), [webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- электрические дуги: сопоставлен — electric / arc; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- коронные разряды: сопоставлен — electric / corona; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- шаровые разряды: сопоставлен — electric / ball; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- плазменные нити: сопоставлен — electric / filament; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- плазменные сферы: сопоставлен — electric / sphere; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- электрические импульсы: сопоставлен — electric / pulse; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- магнитные поля: сопоставлен — electric / magnetic; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

## F71 Сыпучие материалы

Сохранённые материалы: [sketch.js](physics/granular/coding-train/CodingChallenges/CC_107_sandpiles/P5/sketch.js), [avalanche.js](physics/granular/matter-js/examples/avalanche.js), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- песок: сопоставлен — granular / sand; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- дюны: сопоставлен — granular / dune; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- гравий: сопоставлен — granular / gravel; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- галька: сопоставлен — granular / pebble; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- щебень: сопоставлен — granular / rubble; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- опилки: сопоставлен — granular / sawdust; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- стружка: сопоставлен — granular / shaving; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- гранулы: сопоставлен — granular / pellet; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- крупинки: сопоставлен — granular / grain; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- каменная осыпь: сопоставлен — granular / scree; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- оползни: сопоставлен — granular / slide; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

## F72 Разрушение

Сохранённые материалы: [webgl_points_dynamic.html](demonstrations/particle-morph/three-js/examples/webgl_points_dynamic.html), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- трещины: сопоставлен — fracture / crack; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- разломы: сопоставлен — fracture / fault; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- сколы: сопоставлен — fracture / chip; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- осколки: сопоставлен — fracture / shard; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- обломки: сопоставлен — fracture / fragment; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- обвалы: сопоставлен — fracture / collapse; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- вмятины: сопоставлен — fracture / dent; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- разрывы: сопоставлен — fracture / tear; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- расслоение: сопоставлен — fracture / layers; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- крошение: сопоставлен — fracture / crumble; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- осыпание: сопоставлен — fracture / shed; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F73 Растения

Самостоятельный комплект: [plant-kit.mjs](project-examples/plant-kit.mjs).

Кандидаты для изучения: [sketch.js](procedural-generation/fractal-tree/coding-train/CodingChallenges/CC_014_FractalTree/P5/sketch.js), [sketch.js](procedural-generation/phyllotaxis/coding-train/CodingChallenges/CC_030_Phyllotaxis/P5/sketch.js).

Сохранённые материалы: [tree.html](physics/cloth-hair-rope/verlet-js/examples/tree.html), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- трава: сопоставлен — plant / grass; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- камыши: сопоставлен — plant / reed; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- колосья: сопоставлен — plant / wheat; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- папоротники: сопоставлен — plant / fern; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- ветви: сопоставлен — plant / branch; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- кроны: сопоставлен — plant / crown; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- листья: сопоставлен — plant / leaf; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- лепестки: сопоставлен — plant / petal; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- бутоны: сопоставлен — plant / bud; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- лианы: сопоставлен — plant / vine; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- плющ: сопоставлен — plant / ivy; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- усики: сопоставлен — plant / tendril; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- корни: сопоставлен — plant / root; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- водоросли: сопоставлен — plant / algae; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F74 Органические формы

Самостоятельный комплект: [organic-kit.mjs](project-examples/organic-kit.mjs).

Кандидаты для изучения: [sketch.js](animation/cell-division/coding-train/CodingChallenges/CC_006_Mitosis/P5/sketch.js).

Сохранённые материалы: [webgl_geometry_nurbs.html](geometry/organic/three-js/examples/webgl_geometry_nurbs.html), [blob.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/blob.js), [sketch.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/sketch.js), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- кораллы: сопоставлен — organic / coral; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- грибница: сопоставлен — organic / mycelium; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- споры: сопоставлен — organic / spore; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- пыльца: сопоставлен — organic / pollen; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- семена: сопоставлен — organic / seed; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- пух: сопоставлен — organic / fluff; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- клетки: сопоставлен — organic / cell; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- мембраны: сопоставлен — organic / membrane; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- колонии: сопоставлен — organic / colony; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- щупальца: сопоставлен — organic / tentacle; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F75 Животные и стаи

Сохранённые материалы: [webgl_gpgpu_birds.html](demonstrations/flocking/three-js/examples/webgl_gpgpu_birds.html), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- стаи птиц: сопоставлен — fauna / flock; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- косяки рыб: сопоставлен — fauna / school; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- рои насекомых: сопоставлен — fauna / swarm; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- бабочки: сопоставлен — fauna / butterfly; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- стрекозы: сопоставлен — fauna / dragonfly; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- мотыльки: сопоставлен — fauna / moth; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- светлячки: сопоставлен — fauna / firefly; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- медузы: сопоставлен — fauna / jellyfish; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- скаты: сопоставлен — fauna / ray; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- змеи: сопоставлен — fauna / snake; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

## F76 Персонажи

Кандидаты для изучения: [AnimationAction.js](animation/action-blend/three-js/src/animation/AnimationAction.js), [SkinnedMesh.js](skeletal-animation/skinned-mesh/three-js/src/objects/SkinnedMesh.js), [webgl_animation_skinning_additive_blending.html](human-motion/additive-blend/three-js/examples/webgl_animation_skinning_additive_blending.html).

Сохранённые материалы: [manifest.json](../human-animation/manifest.json), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- дыхание: сопоставлен — character / breath; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- моргание: сопоставлен — character / blink; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- взгляд: сопоставлен — character / gaze; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- мимика: сопоставлен — character / face; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- артикуляция: сопоставлен — character / speech; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- пение: сопоставлен — character / sing; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- жесты: сопоставлен — character / gesture; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- шаги: сопоставлен — character / walk; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- бег: сопоставлен — character / run; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- прыжки: сопоставлен — character / jump; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- повороты: сопоставлен — character / turn; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- перенос веса: сопоставлен — character / weight; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- покачивание: сопоставлен — character / sway; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- танцы: сопоставлен — character / dance; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

Собственный комплект: [MOTION-KIT.md](project-examples/MOTION-KIT.md), [код](project-examples/motion-kit.mjs).

## F77 Волосы и оперение

Сохранённые материалы: [verlet.js](physics/cloth-hair-rope/verlet-js/lib/verlet.js), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- пряди: сопоставлен — strands / strand; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- локоны: сопоставлен — strands / curl; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- чёлки: сопоставлен — strands / bang; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- косы: сопоставлен — strands / braid; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- хвосты: сопоставлен — strands / tail; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- бороды: сопоставлен — strands / beard; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- усы: сопоставлен — strands / moustache; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- грива: сопоставлен — strands / mane; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- шерсть: сопоставлен — strands / fur; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- перья: сопоставлен — strands / feather; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- крылья: сопоставлен — strands / wing; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

Собственный комплект: [TEXTILE-KIT.md](project-examples/TEXTILE-KIT.md), [код](project-examples/textile-kit.mjs).

## F78 Ткань и гибкие предметы

Кандидаты для изучения: [CurveModifier.js](animation/curve-bend/three-js/examples/jsm/modifiers/CurveModifier.js).

Сохранённые материалы: [cloth.html](physics/cloth-hair-rope/verlet-js/examples/cloth.html), [spiderweb.html](physics/cloth-hair-rope/verlet-js/examples/spiderweb.html), [constraint.js](physics/cloth-hair-rope/verlet-js/lib/constraint.js), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- флаги: сопоставлен — flexible / flag; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- знамёна: сопоставлен — flexible / banner; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- паруса: сопоставлен — flexible / sail; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- занавесы: сопоставлен — flexible / curtain; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- шарфы: сопоставлен — flexible / scarf; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- плащи: сопоставлен — flexible / cape; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- ленты: сопоставлен — flexible / ribbon; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- бахрома: сопоставлен — flexible / fringe; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- кисти: сопоставлен — flexible / tassel; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- шнуры: сопоставлен — flexible / cord; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- канаты: сопоставлен — flexible / rope; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- цепи: сопоставлен — flexible / chain; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- кабели: сопоставлен — flexible / cable; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- сети: сопоставлен — flexible / net; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- паутина: сопоставлен — flexible / web; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

Собственный комплект: [TEXTILE-KIT.md](project-examples/TEXTILE-KIT.md), [код](project-examples/textile-kit.mjs).

## F79 Мягкие тела

Сохранённые материалы: [softBody.js](physics/soft-bodies/matter-js/examples/softBody.js), [physics_ammo_volume.html](physics/soft-bodies/three-js/examples/physics_ammo_volume.html), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- желе: сопоставлен — softBody / jelly; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- резина: сопоставлен — softBody / rubber; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- губки: сопоставлен — softBody / sponge; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- подушки: сопоставлен — softBody / pillow; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- воздушные шары: сопоставлен — softBody / balloon; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- мыльные плёнки: сопоставлен — softBody / film; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- эластичные оболочки: сопоставлен — softBody / shell; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- складки: сопоставлен — softBody / fold; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- волны деформации: сопоставлен — softBody / wave; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

## F80 Механика

Сохранённые материалы: [constraints.js](physics/mechanics/matter-js/examples/constraints.js), [newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js), [sketch.js](physics/pendulum/coding-train/CodingChallenges/CC_093_DoublePendulum/P5/sketch.js).

- маятники: сопоставлен — mechanism / pendulum; [physical-motion.mjs](project-examples/physical-motion.mjs).
- пружины: сопоставлен — mechanism / spring; [physical-motion.mjs](project-examples/physical-motion.mjs).
- шестерни: сопоставлен — mechanism / gear; [physical-motion.mjs](project-examples/physical-motion.mjs).
- поршни: сопоставлен — mechanism / piston; [physical-motion.mjs](project-examples/physical-motion.mjs).
- рычаги: сопоставлен — mechanism / lever; [physical-motion.mjs](project-examples/physical-motion.mjs).
- шарниры: сопоставлен — mechanism / hinge; [physical-motion.mjs](project-examples/physical-motion.mjs).
- турбины: сопоставлен — mechanism / turbine; [physical-motion.mjs](project-examples/physical-motion.mjs).
- пропеллеры: сопоставлен — mechanism / propeller; [physical-motion.mjs](project-examples/physical-motion.mjs).
- вентиляторы: сопоставлен — mechanism / fan; [physical-motion.mjs](project-examples/physical-motion.mjs).
- маховики: сопоставлен — mechanism / flywheel; [physical-motion.mjs](project-examples/physical-motion.mjs).
- гусеницы: сопоставлен — mechanism / tracks; [physical-motion.mjs](project-examples/physical-motion.mjs).
- конвейеры: сопоставлен — mechanism / conveyor; [physical-motion.mjs](project-examples/physical-motion.mjs).

## F81 Музыкальные предметы

Сохранённые материалы: [AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts), [StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts), [StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts), [StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts), [StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts).

- струны: сопоставлен — instrument / string; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- камертоны: сопоставлен — instrument / fork; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- колокола: сопоставлен — instrument / bell; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- тарелки: сопоставлен — instrument / cymbal; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- барабанные мембраны: сопоставлен — instrument / drum; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- клавиши: сопоставлен — instrument / key; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- мехи аккордеона: сопоставлен — instrument / bellows; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- диффузоры динамиков: сопоставлен — instrument / speaker; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- виниловые пластинки: сопоставлен — instrument / vinyl; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- катушки магнитофона: сопоставлен — instrument / reel; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- кассетная лента: сопоставлен — instrument / tape; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).
- стрелки индикаторов: сопоставлен — instrument / meter; [atmosphere-and-motion.mjs](project-examples/atmosphere-and-motion.mjs).

Собственный комплект: [OBJECTS-KIT.md](project-examples/OBJECTS-KIT.md), [код](project-examples/objects-kit.mjs).

## F82 Космос

Кандидаты для изучения: [Spherical.js](motion-math/spherical/three-js/src/math/Spherical.js).

Сохранённые материалы: [planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js), [sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js), [Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js), [sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js), [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

- звёзды: сопоставлен — space / star; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- созвездия: сопоставлен — space / constellation; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- кометы: сопоставлен — space / comet; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- астероиды: сопоставлен — space / asteroid; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- метеоры: сопоставлен — space / meteor; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- планетарные кольца: сопоставлен — space / ring; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- туманности: сопоставлен — space / nebula; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- галактики: сопоставлен — space / galaxy; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- пульсары: сопоставлен — space / pulsar; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- протуберанцы: сопоставлен — space / prominence; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- солнечный ветер: сопоставлен — space / solarWind; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).
- аккреционные диски: сопоставлен — space / disk; [world-and-character-motion.mjs](project-examples/world-and-character-motion.mjs).

Собственный комплект: [OBJECTS-KIT.md](project-examples/OBJECTS-KIT.md), [код](project-examples/objects-kit.mjs).

## F83 Превращения материалов

Сохранённые материалы: [Erosion.cs](physics/material-transformation/hydraulic-erosion/Assets/Scripts/Erosion.cs), [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

- кристаллизация: сопоставлен — transform / crystal; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- замерзание: сопоставлен — transform / freeze; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- оттаивание: сопоставлен — transform / thaw; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- конденсация: сопоставлен — transform / condense; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- высыхание: сопоставлен — transform / dry; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- набухание: сопоставлен — transform / swell; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- растворение: сопоставлен — transform / dissolve; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- эрозия: сопоставлен — transform / erode; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- окисление: сопоставлен — transform / oxidize; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).
- отслаивание: сопоставлен — transform / delaminate; [material-and-flex-motion.mjs](project-examples/material-and-flex-motion.mjs).

## F84 Узоры

Кандидаты для изучения: [KaleidoShader.js](shaders/kaleidoscope/three-js/examples/jsm/shaders/KaleidoShader.js), [sketch.js](procedural-generation/phyllotaxis/coding-train/CodingChallenges/CC_030_Phyllotaxis/P5/sketch.js), [sketch.js](motion-math/lorenz/coding-train/CodingChallenges/CC_012_LorenzAttractor/P5/sketch.js).

Сохранённые материалы: [cellular2D.glsl](procedural-generation/noise/webgl-noise/src/cellular2D.glsl), [noise2D.glsl](procedural-generation/noise/webgl-noise/src/noise2D.glsl).

- спирали: сопоставлен — pattern / spiral; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- фракталы: сопоставлен — pattern / fractal; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- калейдоскопы: сопоставлен — pattern / kaleidoscope; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- мандалы: сопоставлен — pattern / mandala; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- муар: сопоставлен — pattern / moire; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- интерференционные полосы: сопоставлен — pattern / interference; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- фигуры Лиссажу: сопоставлен — pattern / lissajous; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- фигуры Хладни: сопоставлен — pattern / chladni; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- ячейки Вороного: сопоставлен — pattern / voronoi; [scene-geometry.mjs](project-examples/scene-geometry.mjs).
- расходящиеся кольца: сопоставлен — pattern / rings; [scene-geometry.mjs](project-examples/scene-geometry.mjs).

## F85 Объёмные формы

Кандидаты для изучения: [Cylindrical.js](motion-math/cylindrical/three-js/src/math/Cylindrical.js), [TubeGeometry.js](procedural-generation/tube/three-js/src/geometries/TubeGeometry.js), [TorusKnotGeometry.js](procedural-generation/torus-knot/three-js/src/geometries/TorusKnotGeometry.js), [PolyhedronGeometry.js](geometry/polyhedra/three-js/src/geometries/PolyhedronGeometry.js), [TorusGeometry.js](geometry/torus/three-js/src/geometries/TorusGeometry.js), [RingGeometry.js](geometry/ring/three-js/src/geometries/RingGeometry.js), [LatheGeometry.js](geometry/lathe/three-js/src/geometries/LatheGeometry.js), [SphereGeometry.js](geometry/sphere/three-js/src/geometries/SphereGeometry.js), [WireframeGeometry.js](geometry/wireframe/three-js/src/geometries/WireframeGeometry.js).

Сохранённые материалы: [webgl_geometry_extrude_shapes.html](geometry/volume/three-js/examples/webgl_geometry_extrude_shapes.html), [VolumeShader.js](geometry/volume/three-js/examples/jsm/shaders/VolumeShader.js), [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

- торы: сопоставлен — volume / torus; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- сферы: сопоставлен — volume / sphere; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- многогранники: сопоставлен — volume / polyhedron; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- каркасы: сопоставлен — volume / wireframe; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- решётки: сопоставлен — volume / lattice; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- соты: сопоставлен — volume / honeycomb; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- тоннели: сопоставлен — volume / tunnel; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- воронки: сопоставлен — volume / funnel; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- двойные спирали: сопоставлен — volume / doubleHelix; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- узлы: сопоставлен — volume / knot; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- ленты Мёбиуса: сопоставлен — volume / mobius; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- сливающиеся капли: сопоставлен — mergedDrops / signed distance; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

## F86 Движения форм

Кандидаты для изучения: [Quaternion.js](motion-math/rotation/three-js/src/math/Quaternion.js), [Interpolant.js](motion-math/interpolant/three-js/src/math/Interpolant.js), [sketch.js](animation/cell-division/coding-train/CodingChallenges/CC_006_Mitosis/P5/sketch.js).

Сохранённые материалы: [Easing.ts](animation/smooth-motion/tween-js/src/Easing.ts), [Interpolation.ts](animation/smooth-motion/tween-js/src/Interpolation.ts), [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

- пульсация: сопоставлен — deform / pulse; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- вибрация: сопоставлен — deform / vibrate; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- колебание: сопоставлен — deform / oscillate; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- вращение: сопоставлен — deform / rotate; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- прецессия: сопоставлен — deform / precess; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- скручивание: сопоставлен — deform / twist; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- изгиб: сопоставлен — deform / bend; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- сжатие: сопоставлен — deform / compress; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- растяжение: сопоставлен — deform / stretch; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- раскачивание: сопоставлен — deform / sway; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- отскок: сопоставлен — deform / bounce; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- дробление: сопоставлен — deform / fragment; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- слияние: сопоставлен — deform / merge; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- распад: сопоставлен — deform / dissolve; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- сборка: сопоставлен — deform / assemble; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

## F87 Цифровая графика

Кандидаты для изучения: [SobelOperatorShader.js](camera-and-stylization/outline/three-js/examples/jsm/shaders/SobelOperatorShader.js), [AfterimageShader.js](shaders/afterimage/three-js/examples/jsm/shaders/AfterimageShader.js), [RenderPixelatedPass.js](shaders/pixelation/three-js/examples/jsm/postprocessing/RenderPixelatedPass.js).

Сохранённые материалы: [GlitchPass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/GlitchPass.js), [AfterimagePass.js](shaders/camera-and-stylization/three-js/examples/jsm/postprocessing/AfterimagePass.js), [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

- воксели: сопоставлен — digital / voxel; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- облака точек: сопоставлен — digital / pointCloud; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- пиксельные потоки: сопоставлен — digital / pixelFlow; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- голограммы: сопоставлен — digital / hologram; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- линии сканирования: сопоставлен — digital / scanlines; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- глитчи: сопоставлен — digital / glitch; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- цифровая мозаика: сопоставлен — digital / mosaic; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- контурные волны: сопоставлен — digital / contour; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- бегущие штрихи: сопоставлен — digital / streak; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- шлейфы: сопоставлен — digital / trail; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).
- послеследы: сопоставлен — digital / afterimage; [flow-and-forms.mjs](project-examples/flow-and-forms.mjs).

## F88 Музыкальные формы

Сохранённые материалы: [curve.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/curve.js), [sketch.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/sketch.js), [app.js](music-and-equalizers/waveform/mdn-webaudio/voice-change-o-matic/scripts/app.js).

- осциллограммы: сопоставлен — musicForm / wave; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- спектрограммы: сопоставлен — musicForm / spectrogram; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- спектральные ленты: сопоставлен — musicForm / ribbon; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- радиальные спектры: сопоставлен — musicForm / radial; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- частотные тоннели: сопоставлен — musicForm / tunnel; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- стереоволны: сопоставлен — musicForm / stereo; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- басовые импульсы: сопоставлен — musicForm / bass; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- ритмические сетки: сопоставлен — musicForm / grid; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).
- звуковой рельеф: сопоставлен — musicForm / relief; [animation-and-materials.mjs](project-examples/animation-and-materials.mjs).

