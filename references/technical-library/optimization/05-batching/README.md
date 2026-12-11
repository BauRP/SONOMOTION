# O05. Групповая отрисовка графики

Приоритет 9/10 — экспертная оценка применимости, не замер FPS.

В Canvas группировать совместимые операции и состояние, сохраняя порядок слоёв, прозрачность и смешивание. GPU batching/instancing изучать по исходникам; полноценный WebGL требует отдельной реализации, не переходить на новый движок без разрешения.

## Реальные исходники
- [Batcher.ts](pixijs/src/rendering/batcher/shared/Batcher.ts)
- [ParticleContainer.ts](pixijs/src/scene/particle-container/shared/ParticleContainer.ts)
- [ParticleBuffer.ts](pixijs/src/scene/particle-container/shared/ParticleBuffer.ts)
- [GlParticleContainerAdaptor.ts](pixijs/src/scene/particle-container/gl/GlParticleContainerAdaptor.ts)

## Уже сохранённые связанные материалы
- [webgl_instancing_performance.html](../instancing/three-js/examples/webgl_instancing_performance.html)

## Проверка при внедрении
Проверить порядок прозрачных объектов, цвет и время кадра. Не считать Canvas-группировку равной GPU batching.

Справочный код может зависеть от отсутствующих модулей; не подключать напрямую. [Главный раздел](../README.md), [manifest](../../manifest.json). Лицензии: [PixiJS](../licenses/pixijs/LICENSE), [Matter.js](../licenses/matter-js/LICENSE), [Three.js](../../licenses/three-js/three-js/LICENSE).
