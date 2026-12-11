# O09. Компактное хранение данных объектов

Приоритет 9/10 — экспертная оценка применимости, не замер FPS.

Хранить массовые координаты, скорости, возраст и размер в TypedArray с заранее выделенной ёмкостью; использовать совместно с пулом, избегать преобразований каждый кадр. Не менять точность расчёта без проверки.

## Реальные исходники
- [BufferAttribute.js](three-js/src/core/BufferAttribute.js)
- [webgl_buffergeometry_custom_attributes_particles.html](three-js/examples/webgl_buffergeometry_custom_attributes_particles.html)

## Уже сохранённые связанные материалы
—

## Проверка при внедрении
Проверить численные границы, воспроизводимость, рост памяти и время расчёта на больших сценах.

Справочный код может зависеть от отсутствующих модулей; не подключать напрямую. [Главный раздел](../README.md), [manifest](../../manifest.json). Лицензии: [PixiJS](../licenses/pixijs/LICENSE), [Matter.js](../licenses/matter-js/LICENSE), [Three.js](../../licenses/three-js/three-js/LICENSE).
