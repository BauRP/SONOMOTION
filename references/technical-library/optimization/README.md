# Улучшение графики и оптимизация — направление №13

**Реальная оценка внедрения: 25,0% (10/40 этапов), 0/10 полностью завершены.** Скачанные исходники не дают процентов внедрения. [Главный график и все десять методов](../READINESS.md).


Согласованы все 10 методов. Справочные исходники 10/10, подтверждённое внедрение полного набора 0/10 (не означает отсутствие уже работающих частичных оптимизаций). 21 новый исходник, 2 новые лицензии; 181162 байт кода, 183346 байт с лицензиями. Существующие материалы сохранены. Все источники и SHA в [manifest](../manifest.json).

| № | Метод | Приоритет | Исходники | Внедрение |
|---|---|---:|---:|---|
| 1 | [Кэширование графики](01-cache/README.md) | 10/10 | 1 | Частично (25%) |
| 2 | [Повторное использование частиц](02-object-pool/README.md) | 10/10 | 1 | Частично (25%) |
| 3 | [Уменьшение нагрузки тяжёлых эффектов](03-multi-resolution/README.md) | 10/10 | 2 | Частично (25%) |
| 4 | [Умная отрисовка объектов](04-culling-lod/README.md) | 9/10 | 1 | Частично (25%) |
| 5 | [Групповая отрисовка графики](05-batching/README.md) | 9/10 | 4 | Частично (25%) |
| 6 | [Локальная обработка графических эффектов](06-local-effects/README.md) | 10/10 | 1 | Частично (25%) |
| 7 | [Раздельный расчёт движения и отрисовки](07-fixed-timestep/README.md) | 10/10 | 1 | Частично (25%) |
| 8 | [Распределение работы между ядрами процессора](08-workers/README.md) | 9/10 | 4 | Частично (25%) |
| 9 | [Компактное хранение данных объектов](09-typed-arrays/README.md) | 9/10 | 2 | Частично (25%) |
| 10 | [Предварительная подготовка графики](10-prewarming/README.md) | 10/10 | 4 | Частично (25%) |


O07: медленный ветер 420 снежинок теперь рассчитывается на сетке 30 Гц, рендер интерполирует. Две Float64Array, прямой публичный расчёт сохранён. O08: графический worker подготовки Stage. Это частичные рабочие пути, не полный физический движок или измеренный FPS.


11.12.2026: O02/O09 — ограниченный пул двух буферов 420×3 Float64Array, отрисовка снежинок без 420 временных объектов, исходная публичная геометрия сохранена. 828037 адресных проверок V8 PASS, не нативный рендер и не измерение FPS. Готовность методов пока 25%.

## Обязательный порядок совместной работы
При команде продолжать все направления вести №13 вместе с другими открытыми направлениями, выделять реальную работу на применимые оптимизации. Сначала измерить узкое место, затем использовать подходящий метод в текущем Canvas. Все десять дополняют друг друга, но не обязательны одновременно в каждой сцене. Не подключать PixiJS/Three.js/Matter.js целиком, не менять движок без поручения. Сначала безопасные кэши, пулы, локальные слои, уменьшение разрешения мягких эффектов, подготовка; далее видимость/LOD, шаг и массивы; GPU batching и воркеры — после проверки пользы и совместимости. Цель i3-8100/UHD 630, 720p/1080p 60 FPS; бюджет кадра 16,67 мс. Не обещать прирост без замеров. Сохранять качество, тайминг музыки, детерминированность и одинаковый preview/export. Отдельно учитывать загрузку материалов и реализацию, не снижать программную готовность из-за недоступной ручной проверки. 80% разработка, 20% обязательные проверки, один итоговый push визуализатора, установщик последним. Не запускать CI ради справочника.

## Документация
- [MDN: Optimizing canvas](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)
- [MDN: WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
- [MDN: OffscreenCanvas](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas)
- [MDN: Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers)

## Прежние материалы (сохранены)
## Файлы
- [webgl_instancing_performance.html](instancing/three-js/examples/webgl_instancing_performance.html) — mrdoob/three.js (MIT)
- [Octree.js](spatial-index/three-js/examples/jsm/math/Octree.js) — mrdoob/three.js (MIT)
- [LOD.js](three-js/src/objects/LOD.js) — mrdoob/three.js (MIT)
- [Frustum.js](three-js/src/math/Frustum.js) — mrdoob/three.js (MIT)

## Дополнительные связанные материалы
- [optimization/instancing/three-js/examples/webgl_instancing_performance.html](../optimization/instancing/three-js/examples/webgl_instancing_performance.html)
- [optimization/spatial-index/three-js/examples/jsm/math/Octree.js](../optimization/spatial-index/three-js/examples/jsm/math/Octree.js)
- [optimization/three-js/src/objects/LOD.js](../optimization/three-js/src/objects/LOD.js)
- [optimization/three-js/src/math/Frustum.js](../optimization/three-js/src/math/Frustum.js)



## Практическая реализация — 11.12.2026

Частично O02/O09: ограниченный пул временных Float32Array спектра (до 16 размеров, до 180 ячеек) используется при отрисовке полос и частиц. Публичный spectrumLevels возвращает независимый массив. Не полный пул объектов частиц. Проверено точное совпадение чисел, вложенные вызовы, очистка, исключения.
1520 адресных утверждений V8 PASS, нативный CI отдельно. FPS не измерен.

## 11.12.2026 — O08: первый рабочий путь графического worker

web/engine.js: prepareStageTextures, requestStageAtlasFrames, stageAtlasWorkerFrame; web/stage-atlas-worker.js: preparation of 200 stage atlas textures with same OffscreenCanvas painter, one transferred ImageBitmap at a time, termination/abort/timeout/fallback. server.py and package_inventory.py include worker. V8 isolated fake-worker protocol 13 assertions PASS; real Windows WebView/bitmap raster and benefit not yet verified.
Готовность направления: 9/40, 22,5%; полных методов 0/10.
