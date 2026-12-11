# O03. Уменьшение нагрузки тяжёлых эффектов

Приоритет 10/10 — экспертная оценка применимости, не замер FPS.

Мягкий дым, туман, свечение и размытие рисовать в меньшем разрешении локального слоя; текст, контуры героя и выходное видео оставить в целевом разрешении. 960×540 — 25% пикселей слоя 1920×1080; это не прирост FPS всего приложения.

## Реальные исходники
- [HorizontalBlurShader.js](three-js/examples/jsm/shaders/HorizontalBlurShader.js)
- [VerticalBlurShader.js](three-js/examples/jsm/shaders/VerticalBlurShader.js)

## Уже сохранённые связанные материалы
- [UnrealBloomPass.js](../../shaders/glow/three-js/examples/jsm/postprocessing/UnrealBloomPass.js)

## Проверка при внедрении
Проверить границы, ореолы, цвет, качество при 720p/1080p и разных пропорциях; масштаб выбирать по измерениям.

Справочный код может зависеть от отсутствующих модулей; не подключать напрямую. [Главный раздел](../README.md), [manifest](../../manifest.json). Лицензии: [PixiJS](../licenses/pixijs/LICENSE), [Matter.js](../licenses/matter-js/LICENSE), [Three.js](../../licenses/three-js/three-js/LICENSE).
