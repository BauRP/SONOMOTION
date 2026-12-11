# O08. Распределение работы между ядрами процессора

Приоритет 9/10 — экспертная оценка применимости, не замер FPS.

Выносить измеренные CPU-тяжёлые независимые задачи в ограниченное число Web Workers; передавать компактные буферы, учитывать стоимость копирования. Нужен fallback и проверка доступности OffscreenCanvas/worker в Windows-среде; не конкурировать с кодированием MP4.

## Реальные исходники
- [webgl_worker_offscreencanvas.html](three-js/examples/webgl_worker_offscreencanvas.html)
- [jank.js](three-js/examples/jsm/offscreen/jank.js)
- [offscreen.js](three-js/examples/jsm/offscreen/offscreen.js)
- [scene.js](three-js/examples/jsm/offscreen/scene.js)

## Уже сохранённые связанные материалы
—

## Проверка при внедрении
Проверить завершение воркеров при смене сцены, порядок результатов, отсутствие зависания интерфейса, одинаковое состояние кадра.

Справочный код может зависеть от отсутствующих модулей; не подключать напрямую. [Главный раздел](../README.md), [manifest](../../manifest.json). Лицензии: [PixiJS](../licenses/pixijs/LICENSE), [Matter.js](../licenses/matter-js/LICENSE), [Three.js](../../licenses/three-js/three-js/LICENSE).
