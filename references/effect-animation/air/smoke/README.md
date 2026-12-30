# Дым — программные алгоритмы движения

[Примеры студий и игровых движков](../../../technical-library/studio-examples/README.md) · плечи, опора, волосы, дым, частицы и свет. Исследование от 29.12.2026.

Подъём тёплого воздуха, ветер, завихрения, расширение и затухание. SPX показывает движение дымовых спрайтов; Proton даёт общие силы и жизненный цикл. Не является полной газовой симуляцией.

## Фактические исходники (не ссылки на внешний сайт)
- [Alpha.js — proton](proton/src/behaviour/Alpha.js)
- [RandomDrift.js — proton](proton/src/behaviour/RandomDrift.js)
- [Scale.js — proton](proton/src/behaviour/Scale.js)
- [Life.js — proton](proton/src/initialize/Life.js)
- [Rate.js — proton](proton/src/initialize/Rate.js)
- [Integration.js — proton](proton/src/math/Integration.js)
- [demo-5.html — spxparticles](spxparticles/demo-5.html)
- [spxparticles.js — spxparticles](spxparticles/js/spxparticles.js)

Общие механизмы частиц: [shared](../../shared/README.md); [manifest](../../manifest.json). Лицензии: [proton](../../licenses/proton/LICENSE), [spxparticles](../../licenses/spxparticles/LICENSE). Исходники сохранены без изменений; выборочные примеры могут требовать отсутствующие зависимости. Не запускать как готовую часть SONOMOTION. При использовании адаптировать к существующему Canvas, времени, музыкальным частотам, одинаковому предпросмотру/экспорту и ограниченному числу частиц. Без посторонних звуков.
