# Программные алгоритмы движения, пакет 2 — 11.12.2026

Все 13 направлений 22,9% (99/432), +6,0 п.п.; библиотека №1–12 23,2% (91/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 101/108 (93,5%), остаток 7; 52 новых исходника, 4 лицензии (506163 байт), всего 156+17=173.

- Все 13 направлений 22,9% (99/432), +6,0 п.п.; библиотека №1–12 23,2% (91/392); №13 20,0% (8/40), полное внедрение 0/10. Начальное наличие 101/108 (93,5%), остаток 7; 52 новых исходника, 4 лицензии (506163 байт), всего 156+17=173.
- Новые первые материалы: F02, F03, F04, F05, F08, F10, F11, F12, F16, F18, F22, F24, F51, F53, F56, F57, F64, F67, F68, F69, F70, F71, F79, F80, F82, F88. Источники: Three.js (включая архивную версию r150, отдельная лицензия), Matter.js, Coding Train (MIT), MDN Web Audio (CC0), librosa (ISC); точные upstream SHA, blob SHA, лицензии и объём сохранены. Никакие сторонние движки, библиотеки, модели, изображения, звуки не включены в приложение. Примеры с внешними ресурсами и зависимостями предназначены для изучения, не являются готовыми сценами. Из аудиопримеров брать только анализ, не микрофон, фильтры, синтез или изменение музыки. Для льда, тепла и жидкости примеры ограничены указанной моделью; полное покрытие не подтверждено.
- №13 O02: в тяжёлом поле частиц Glitch повторно используются до 15 записей и их эллипсов на группу, массивы групп и суммы; рабочие записи локальны одному вызову, без разделения между кадрами или вложенными вызовами. Сохранены исходные формулы, порядок рисования, публичное поведение функций. V8: 1152507 утверждений PASS, включая сравнение команд и чисел 24 вариантов отрисовки со старым кодом на имитации Canvas, синтаксис движка PASS. Добавлена штатная регрессия изоляции и повторного кадра. Это не нативный растровый тест и не замер FPS; O02 остаётся 25%, №13 остаётся 20% до полного этапа. Установщик последним. Ещё не всё сделано.
- Без первых материалов: F06 Музыкальная техника; F21 Подводная сцена; F37 Бесконечные сцены; F48 Мягкие и природные поверхности; F54 Интерьеры; F81 Музыкальные предметы; F83 Превращения материалов. История ниже не является текущей шкалой.

## Исходники

- [Разлёт и жизнь частиц взрыва — firework.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/firework.js) — F11; MIT.
- [Разлёт и жизнь частиц взрыва — particle.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/particle.js) — F11; MIT.
- [Разлёт и жизнь частиц взрыва — sketch.js](energy/fireworks/coding-train/CodingChallenges/CC_027_FireWorks/P5/sketch.js) — F11; MIT.
- [Поле нагрева и охлаждения; не физически полный огонь — sketch.js](energy/heat/coding-train/CodingChallenges/CC_103_Flames/P5/sketch.js) — F08, F69; MIT.
- [Ветвящиеся разряды, дуги и их жизненный цикл — LightningStrike.js](energy/lightning/three-js-r150/examples/jsm/geometries/LightningStrike.js) — F10, F70; MIT.
- [Ветвящиеся разряды, дуги и их жизненный цикл — LightningStorm.js](energy/lightning/three-js-r150/examples/jsm/objects/LightningStorm.js) — F10, F70; MIT.
- [Ветвящиеся разряды, дуги и их жизненный цикл — webgl_lightningstrike.html](energy/lightning/three-js-r150/examples/webgl_lightningstrike.html) — F10, F70, F12; MIT.
- [Карты предварительного освещения; не готовый интерьер — webgl_materials_lightmap.html](environment/interiors/three-js-r150/examples/webgl_materials_lightmap.html) — вспомогательный пример; MIT.
- [Сферическая и кубическая панорама; не все виды параллакса — webgl_materials_cubemap_dynamic.html](environment/panorama/three-js-r150/examples/webgl_materials_cubemap_dynamic.html) — F57; MIT.
- [Сферическая и кубическая панорама; не все виды параллакса — webgl_materials_envmaps.html](environment/panorama/three-js-r150/examples/webgl_materials_envmaps.html) — F57; MIT.
- [Управление орбитами — planet.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/planet.js) — F56, F82; MIT.
- [Управление орбитами — sketch.js](environment/planetary-orbits/coding-train/CodingChallenges/CC_007_SolarSystemGenerator/P5/sketch.js) — F56, F82; MIT.
- [Звёздное поле, движение по глубине — Star.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/Star.js) — F56, F82; MIT.
- [Звёздное поле, движение по глубине — sketch.js](environment/stars/coding-train/CodingChallenges/CC_001_StarField/P5/sketch.js) — F56, F82; MIT.
- [Вращение колёс; не копировать модель автомобиля — webgl_materials_car.html](environment/vehicles/three-js/examples/webgl_materials_car.html) — F53; MIT.
- [Органические контуры — blob.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/blob.js) — F74; MIT.
- [Органические контуры — sketch.js](geometry/metaballs/coding-train/CodingChallenges/CC_028_MetaBalls/P5/sketch.js) — F74; MIT.
- [Слоистые материалы — webgl_materials_physical_clearcoat.html](materials/layered/three-js-r150/examples/webgl_materials_physical_clearcoat.html) — F46; MIT.
- [Карты нормалей — webgl_materials_normalmap.html](materials/surfaces/three-js-r150/examples/webgl_materials_normalmap.html) — F50; MIT.
- [Преломление прозрачного материала; не симуляция жидкости — webgl_materials_physical_transmission_alpha.html](materials/transparent-liquid/three-js/examples/webgl_materials_physical_transmission_alpha.html) — F47; MIT.
- [Частотные признаки; не готовые визуальные реакции — spectral.py](music-and-equalizers/frequency-features/librosa/librosa/feature/spectral.py) — F04; ISC.
- [Геометрия Лиссажу, без готовой аудиосвязи — curve.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/curve.js) — F02, F88; MIT.
- [Геометрия Лиссажу, без готовой аудиосвязи — sketch.js](music-and-equalizers/lissajous/coding-train/CodingChallenges/CC_116_Lissajous/P5/sketch.js) — F02, F88; MIT.
- [Анализ атак и ударов — beat.py](music-and-equalizers/onsets/librosa/librosa/beat.py) — F03; ISC.
- [Анализ атак и ударов — onset.py](music-and-equalizers/onsets/librosa/librosa/onset.py) — F03; ISC.
- [Сегментация музыки; не распознавание куплетов — segment.py](music-and-equalizers/phrases/librosa/librosa/segment.py) — F05; ISC.
- [Ритмические признаки и темп — rhythm.py](music-and-equalizers/rhythm/librosa/librosa/feature/rhythm.py) — F03; ISC.
- [Временной спектральный анализ — spectrum.py](music-and-equalizers/spectrum/librosa/librosa/core/spectrum.py) — F01, F04; ISC.
- [Осциллограмма и чтение сигнала; не применять звуковые фильтры или микрофон — index.html](music-and-equalizers/waveform/mdn-webaudio/audio-analyser/index.html) — F02; CC0-1.0.
- [Осциллограмма и чтение сигнала; не применять звуковые фильтры или микрофон — app.js](music-and-equalizers/waveform/mdn-webaudio/voice-change-o-matic/scripts/app.js) — F02, F88; CC0-1.0.
- [Осыпание и столкновения гранул — sketch.js](physics/granular/coding-train/CodingChallenges/CC_107_sandpiles/P5/sketch.js) — F71; MIT.
- [Осыпание и столкновения гранул — avalanche.js](physics/granular/matter-js/examples/avalanche.js) — F71; MIT.
- [Связи и механика — constraints.js](physics/mechanics/matter-js/examples/constraints.js) — F51, F80; MIT.
- [Связи и механика — newtonsCradle.js](physics/mechanics/matter-js/examples/newtonsCradle.js) — F51, F80; MIT.
- [Двойной маятник — sketch.js](physics/pendulum/coding-train/CodingChallenges/CC_093_DoublePendulum/P5/sketch.js) — F80; MIT.
- [Связи и тросы — physics_ammo_rope.html](physics/rope/three-js/examples/physics_ammo_rope.html) — F51; MIT.
- [Сетка мягкого тела — softBody.js](physics/soft-bodies/matter-js/examples/softBody.js) — F79; MIT.
- [Колёса и подвеска — car.js](physics/vehicles/matter-js/examples/car.js) — F53; MIT.
- [Диффузия, перенос и вязкость жидкости — fluid.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid.js) — F24, F67; MIT.
- [Диффузия, перенос и вязкость жидкости — fluid_utils.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/fluid_utils.js) — F24, F67; MIT.
- [Диффузия, перенос и вязкость жидкости — sketch.js](physics/viscous-fluid/coding-train/CodingChallenges/CC_132_FluidSimulation/P5/sketch.js) — F24, F67; MIT.
- [Водная рябь — sketch.js](physics/water-ripples/coding-train/CodingChallenges/CC_102_WaterRipples/P5/sketch.js) — F19; MIT.
- [Деформация ткани; ветер учитывается отдельно — physics_ammo_cloth.html](physics/wind-cloth/three-js/examples/physics_ammo_cloth.html) — F43; MIT.
- [Реакционно-диффузионный узор, не превращение материалов — sketch.js](procedural-generation/reaction-diffusion/coding-train/CodingChallenges/CC_013_ReactionDiffusion/P5/sketch.js) — D08; MIT.
- [Стилизованный рост снежинки, не полная физика льда — particle.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/particle.js) — F22, F68; MIT.
- [Стилизованный рост снежинки, не полная физика льда — sketch.js](weather-and-atmosphere/ice-growth/coding-train/CodingChallenges/CC_127_Snowflake_Brownian/P5/sketch.js) — F22, F68; MIT.
- [Падение капель — drop.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/drop.js) — F18; MIT.
- [Падение капель — sketch.js](weather-and-atmosphere/rain/coding-train/CodingChallenges/CC_004_PurpleRain/P5/sketch.js) — F18; MIT.
- [Снег, силы и сопротивление — sketch.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/sketch.js) — F18; MIT.
- [Снег, силы и сопротивление — snowflake.js](weather-and-atmosphere/snowfall/coding-train/CodingChallenges/CC_088_snowfall/P5/snowflake.js) — F18; MIT.
- [Поле потока и движение частиц — particle.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/particle.js) — F16, F64; MIT.
- [Поле потока и движение частиц — sketch.js](weather-and-atmosphere/wind-flow/coding-train/CodingChallenges/CC_024_PerlinNoiseFlowField/P5/sketch.js) — F16, F64; MIT.

## Новые лицензии

- [CodingTrain/website-archive — MIT](licenses/coding-train/coding-train/LICENSE), исходный blob 44f8f810bbf2a43e2eed579973ab293da164cc09.
- [librosa/librosa — ISC](licenses/librosa/librosa/LICENSE.md), исходный blob 411cf1d10c431eea48f5a50d1b85387a16e35eda.
- [mdn/webaudio-examples — CC0-1.0](licenses/mdn-webaudio/mdn-webaudio/LICENSE), исходный blob 670154e3538863b2d9891fd5483160fbdfc89164.
- [mrdoob/three.js — MIT](licenses/three-js-r150/three-js-r150/LICENSE), исходный blob d07e209686512b9ac93d7df5481a4a6f622093e7.
