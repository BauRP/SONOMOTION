# Программные алгоритмы — пакет 3

- Все 13 направлений 24,8% (107/432), +1,9 п.п.; библиотека №1–12 25,0% (98/392); №13 22,5% (9/40), +2,5 п.п., полное внедрение 0/10. Начальное наличие 108/108 (100,0%), остаток 0; 21 новых исходник, 2 лицензии (154888 байт), всего 177+17=194.
- Закрыт первый этап семи последних групп: F06, F21, F37, F48, F54, F81, F83. Сохранены исходники Three.js и Coding Train (MIT), myPhysicsLab (Apache-2.0), Sebastian Lague Hydraulic Erosion (MIT) с точными SHA и оригинальными лицензиями. Струна, каустики под водой, отражения и фракталы, материалы кожи/ткани, процедурная комната, эрозия; также лава, океан, мягкие тела, скелетное смешивание и маски переходов. Это справочные выборки, не полные комплекты и не интеграция сторонних движков. Не импортировать внешние модели, звуки, картинки или зависимости. Все 98 тематических групп получили первый материал, не все подэффекты; полный этап №1–12 ещё не завершён ни для одной группы.
- №13 O08: впервые выделена графическая CPU-тяжёлая задача в отдельный Web Worker, подготовка 200 текстур Stage при остановленном воспроизведении. Один ImageBitmap 384×384 в полёте, тот же детерминированный рисовальщик, без замены Canvas, отмена, тайм-аут, освобождение bitmap, fallback на прежний путь. Worker добавлен в разрешённые серверные JS и обязательный состав Windows-пакета. V8: синтаксис движка/worker и 13 адресных утверждений протокола на имитации worker PASS (порядок, ошибки, отмена, поздний ответ, тайм-аут, очистка). Добавлен штатный тест. Настоящий worker/WebView и нативные растры/FPS не проверены в этой среде. O08 0→25%, №13 20→22,5%, остальные методы без прироста. Установщик последним. Ещё не всё сделано.

- [Маска перехода: webgl_postprocessing_masking.html](camera-and-stylization/masking/three-js/examples/webgl_postprocessing_masking.html) — mrdoob/three.js, MIT, F63.
- [Движение и вид лавы: webgl_shader_lava.html](energy/lava/three-js/examples/webgl_shader_lava.html) — mrdoob/three.js, MIT, F24, F67.
- [Процедурная комната и локальное освещение: RoomEnvironment.js](environment/interiors/three-js/examples/jsm/environments/RoomEnvironment.js) — mrdoob/three.js, MIT, F54.
- [Процедурная комната и локальное освещение: webgl_mirror.html](environment/interiors/three-js/examples/webgl_mirror.html) — mrdoob/three.js, MIT, F54, F37.
- [Фрактал; основа для рекурсивного приближения: sketch.js](geometry/fractal-zoom/coding-train/CodingChallenges/CC_021_Mandelbrot/P5/sketch.js) — CodingTrain/website-archive, MIT, F37.
- [Смешивание анимаций ходьбы и бега: webgl_animation_skinning_blending.html](human-motion/skin-blending/three-js/examples/webgl_animation_skinning_blending.html) — mrdoob/three.js, MIT, F38, D06.
- [Скелетная анимация и морфинг; не запись реального человека: webgl_animation_skinning_morph.html](human-motion/skin-morph/three-js/examples/webgl_animation_skinning_morph.html) — mrdoob/three.js, MIT, D06.
- [Оригинальная лицензия: LICENSE](licenses/hydraulic-erosion/hydraulic-erosion/LICENSE) — SebLague/Hydraulic-Erosion, MIT, лицензия.
- [Оригинальная лицензия: LICENSE](licenses/myphysicslab/myphysicslab/LICENSE) — myphysicslab/myphysicslab, Apache-2.0, лицензия.
- [Радужная интерференция: webgl_loader_gltf_iridescence.html](materials/iridescence/three-js/examples/webgl_loader_gltf_iridescence.html) — mrdoob/three.js, MIT, F30.
- [Подповерхностное рассеяние и sheen ткани: webgl_loader_gltf_sheen.html](materials/soft-surfaces/three-js/examples/webgl_loader_gltf_sheen.html) — mrdoob/three.js, MIT, F48.
- [Подповерхностное рассеяние и sheen ткани: webgl_materials_subsurface_scattering.html](materials/soft-surfaces/three-js/examples/webgl_materials_subsurface_scattering.html) — mrdoob/three.js, MIT, F48.
- [Подповерхностное рассеяние и sheen ткани: webgpu_materials_sss.html](materials/soft-surfaces/three-js/examples/webgpu_materials_sss.html) — mrdoob/three.js, MIT, F48.
- [Математика колебания натянутой струны, не синтез звука: AbstractStringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/AbstractStringShape.ts) — myphysicslab/myphysicslab, Apache-2.0, F06, F81.
- [Математика колебания натянутой струны, не синтез звука: StringAdvance.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringAdvance.ts) — myphysicslab/myphysicslab, Apache-2.0, F06, F81.
- [Математика колебания натянутой струны, не синтез звука: StringShape.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShape.ts) — myphysicslab/myphysicslab, Apache-2.0, F06, F81.
- [Математика колебания натянутой струны, не синтез звука: StringShapes.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringShapes.ts) — myphysicslab/myphysicslab, Apache-2.0, F06, F81.
- [Математика колебания натянутой струны, не синтез звука: StringSim.ts](music-and-equalizers/string-vibration/myphysicslab/src/sims/pde/StringSim.ts) — myphysicslab/myphysicslab, Apache-2.0, F06, F81.
- [Гидравлическая эрозия и испарение: Erosion.cs](physics/material-transformation/hydraulic-erosion/Assets/Scripts/Erosion.cs) — SebLague/Hydraulic-Erosion, MIT, F83.
- [Движение океанической поверхности: webgl_shaders_ocean.html](physics/ocean/three-js/examples/webgl_shaders_ocean.html) — mrdoob/three.js, MIT, F19.
- [Объёмная деформация мягких тел: physics_ammo_volume.html](physics/soft-bodies/three-js/examples/physics_ammo_volume.html) — mrdoob/three.js, MIT, F79.
- [Световые каустики и объёмные лучи, не полноценная подводная сцена: webgpu_caustics.html](physics/underwater/three-js/examples/webgpu_caustics.html) — mrdoob/three.js, MIT, F21.
- [Световые каустики и объёмные лучи, не полноценная подводная сцена: webgpu_volume_caustics.html](physics/underwater/three-js/examples/webgpu_volume_caustics.html) — mrdoob/three.js, MIT, F21.
