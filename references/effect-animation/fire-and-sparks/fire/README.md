# Огонь — программные алгоритмы движения

Пример пламени и общие алгоритмы роста, подъёма, цвета и угасания. Не физический симулятор горения; форму языков, горячее ядро и связь с освещением нужно адаптировать.

## Фактические исходники (не ссылки на внешний сайт)
- [bigfire.html — proton](proton/example/sparks/bigfire/bigfire.html)
- [Alpha.js — proton](proton/src/behaviour/Alpha.js)
- [Color.js — proton](proton/src/behaviour/Color.js)
- [RandomDrift.js — proton](proton/src/behaviour/RandomDrift.js)
- [Scale.js — proton](proton/src/behaviour/Scale.js)
- [Life.js — proton](proton/src/initialize/Life.js)
- [Rate.js — proton](proton/src/initialize/Rate.js)
- [Integration.js — proton](proton/src/math/Integration.js)

Общие механизмы частиц: [shared](../../shared/README.md); [manifest](../../manifest.json). Лицензии: [proton](../../licenses/proton/LICENSE). Исходники сохранены без изменений; выборочные примеры могут требовать отсутствующие зависимости. Не запускать как готовую часть SONOMOTION. При использовании адаптировать к существующему Canvas, времени, музыкальным частотам, одинаковому предпросмотру/экспорту и ограниченному числу частиц. Без посторонних звуков.
