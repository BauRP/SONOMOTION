# Самостоятельный комплект природных эффектов F07/F09/F12/F13/F14/F17/F19/F28/F33/F45

Собственные справочные алгоритмы SONOMOTION, без внешнего кода, звуков, изображений и зависимостей. Модули environment-geometry.mjs, physical-motion.mjs, atmosphere-and-motion.mjs, motion-geometry.mjs, nature-raster.mjs. Оригинальные внешние источники остаются с собственными лицензиями; новой публичной лицензии не назначено. Не включать в установщик.

`renderNature(group,mode,width,height,{time,seed,mask,depth,emitter})` возвращает новый RGBA Uint8ClampedArray, до 262144 пикселей. time — абсолютное время в секундах, seed — стабильное число. Можно показать через ImageData. Маски — по одному числу [0,1] на пиксель, обязательны для forest/gaps/spot/fan. depth — неотрицательная относительная глубина. Для F33 emitter(t) возвращает реальную нормированную позицию источника в заданный момент. Формы и поля берутся из существующих алгоритмов; растеризация и альфа-композиция самостоятельны.
- F07: candle, torch, campfire, gas, jet, ring, edge
- F09: weld, friction, bounce, fountain, sparkler, trail
- F12: filament, sphere, core, portal, dome, field
- F13: wick, cloud, ring, stage, pipe, cup, breath
- F14: ground, forest, water, mountain, smog, gaps
- F17: cirrus, cumulus, storm, gap, shadow, dawn, dusk, aurora
- F19: drop, ripple, cross, lake, surf, foam, wake
- F28: contact, window, spot, leaves, fan
- F33: comet, stroke, ribbon, doubleHelix, afterglow, headlights
- F45: grass, branch, leaf, bud, root, vein

Стилизованные примеры, не точные CFD/PBR/физические модели, не готовые художественные сцены. Вода — приближение градиента высот, растительность — кривые. Для переноса нужны масштаб, реальные маски/геометрия, реакция на музыку, одинаковые preview/export. F33 требует фактическую траекторию.

Проверка: `node references/technical-library/project-examples/test-nature-raster.mjs`. 64 режимов, 1473 изолированных утверждений V8 PASS: четыре формата, детерминизм, временные изменения для динамических групп, независимость, маски и входы. Этап 3; расширенная проверка полного комплекта остаётся. Нативная отрисовка и производительность не заявлены.

## Полная справочная приёмка 11.12.2026

`node references/technical-library/project-examples/test-kit-acceptance.mjs`: 1885 новых утверждений по всем 94 режимам обоих комплектов, сверка режимов с адресным реестром, 4 формата, перемотка, независимость, маски, тишина, прозрачность и граничные размеры. Исправлено сохранение RGB при нулевой округлённой альфе в растровых аудиоэффектах. Этап 4 закрыт для перечисленных групп как справочной библиотеки, не runtime или художественной приёмки.
