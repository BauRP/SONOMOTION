# Пыль — программные алгоритмы движения

Выброс частиц, сила тяжести, ветер, оседание и изменение прозрачности. Это общие алгоритмы для собственной модели пыли, не готовое отдельное демо пыли.

## Фактические исходники (не ссылки на внешний сайт)
- [Alpha.js — proton](proton/src/behaviour/Alpha.js)
- [Gravity.js — proton](proton/src/behaviour/Gravity.js)
- [RandomDrift.js — proton](proton/src/behaviour/RandomDrift.js)
- [Scale.js — proton](proton/src/behaviour/Scale.js)
- [Life.js — proton](proton/src/initialize/Life.js)
- [Rate.js — proton](proton/src/initialize/Rate.js)
- [Integration.js — proton](proton/src/math/Integration.js)
- [spxparticles.js — spxparticles](spxparticles/js/spxparticles.js)

Общие механизмы частиц: [shared](../../shared/README.md); [manifest](../../manifest.json). Лицензии: [proton](../../licenses/proton/LICENSE), [spxparticles](../../licenses/spxparticles/LICENSE). Исходники сохранены без изменений; выборочные примеры могут требовать отсутствующие зависимости. Не запускать как готовую часть SONOMOTION. При использовании адаптировать к существующему Canvas, времени, музыкальным частотам, одинаковому предпросмотру/экспорту и ограниченному числу частиц. Без посторонних звуков.
