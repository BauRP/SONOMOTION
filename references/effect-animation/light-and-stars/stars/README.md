# Звёзды — программные алгоритмы движения

Движение, вращение, мерцание и затухание стилизованных частиц. Для небесного звёздного фона нужны отдельные медленный параллакс и слабое мерцание; не использовать падение конфетти для небесных звёзд.

## Фактические исходники (не ссылки на внешний сайт)
- [star.html — proton](proton/example/behaviour/force/star.html)
- [Alpha.js — proton](proton/src/behaviour/Alpha.js)
- [RandomDrift.js — proton](proton/src/behaviour/RandomDrift.js)
- [Scale.js — proton](proton/src/behaviour/Scale.js)
- [Life.js — proton](proton/src/initialize/Life.js)
- [confetti.js — canvas-confetti](canvas-confetti/src/confetti.js)

Общие механизмы частиц: [shared](../../shared/README.md); [manifest](../../manifest.json). Лицензии: [proton](../../licenses/proton/LICENSE), [canvas-confetti](../../licenses/canvas-confetti/LICENSE). Исходники сохранены без изменений; выборочные примеры могут требовать отсутствующие зависимости. Не запускать как готовую часть SONOMOTION. При использовании адаптировать к существующему Canvas, времени, музыкальным частотам, одинаковому предпросмотру/экспорту и ограниченному числу частиц. Без посторонних звуков.
