# O10. Предварительная подготовка графики

Приоритет 10/10 — экспертная оценка применимости, не замер FPS.

Заранее декодировать и подготовить только нужные ресурсы выбранного визуализатора, ограничивать объём и разбивать работу на порции. Отменять устаревшую подготовку при переключении. Не задерживать музыкальную синхронизацию.

## Реальные исходники
- [PrepareSystem.ts](pixijs/src/prepare/PrepareSystem.ts)
- [PrepareBase.ts](pixijs/src/prepare/PrepareBase.ts)
- [PrepareQueue.ts](pixijs/src/prepare/PrepareQueue.ts)
- [PrepareUpload.ts](pixijs/src/prepare/PrepareUpload.ts)

## Уже сохранённые связанные материалы
—

## Проверка при внедрении
Проверить первый кадр, старт музыки, переключение, повторный запуск и память; не загружать все сцены одновременно.

Справочный код может зависеть от отсутствующих модулей; не подключать напрямую. [Главный раздел](../README.md), [manifest](../../manifest.json). Лицензии: [PixiJS](../licenses/pixijs/LICENSE), [Matter.js](../licenses/matter-js/LICENSE), [Three.js](../../licenses/three-js/three-js/LICENSE).
