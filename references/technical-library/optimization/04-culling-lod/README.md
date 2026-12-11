# O04. Умная отрисовка объектов

Приоритет 9/10 — экспертная оценка применимости, не замер FPS.

Не рисовать полностью невидимые объекты; учитывать радиус свечения, тени и шлейфы. Для дальнего плана применять детализацию с гистерезисом/плавным переходом, не менять физику движения.

## Реальные исходники
- [Culler.ts](pixijs/src/culling/Culler.ts)

## Уже сохранённые связанные материалы
- [LOD.js](../three-js/src/objects/LOD.js)
- [Frustum.js](../three-js/src/math/Frustum.js)
- [Octree.js](../spatial-index/three-js/examples/jsm/math/Octree.js)

## Проверка при внедрении
Проверить проход через край кадра, отсутствие скачков, одинаковые фазы preview/export; измерить стоимость проверки.

Справочный код может зависеть от отсутствующих модулей; не подключать напрямую. [Главный раздел](../README.md), [manifest](../../manifest.json). Лицензии: [PixiJS](../licenses/pixijs/LICENSE), [Matter.js](../licenses/matter-js/LICENSE), [Three.js](../../licenses/three-js/three-js/LICENSE).
