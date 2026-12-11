# Самостоятельные растровые комплекты F05/F06/F16/F20/F26/F84

Оригинальный справочный код SONOMOTION, без внешних зависимостей, изображений и звука. Использует scene-geometry.mjs, physical-motion.mjs, environment-geometry.mjs. Новая публичная лицензия не назначена; сторонние исходники отдельно с сохранёнными лицензиями. Не включать в установщик.

renderMotion(group,mode,w,h,options) — самостоятельный RGBA Uint8ClampedArray, максимум 262144 пикселей. time в секундах, seed постоянный, level/beat/energy [0,1], wave [-1,1], frequency в Гц, rpm в оборотах/мин.
- F05 light/particles/reveal/paletteMix/opacity: реальные входные rgba, неперекрывающиеся размеченные sections {start,end,kind:build/drop/verse/chorus/pause}. Анализатор поставляет разметку, нет самостоятельного распознавания фраз.
- F06 vinyl/needle/cassette/reels/meter/speaker/keys/string/drum: демонстрационные механизмы с параметрами музыки, не физические симуляторы устройств. Лента меняет радиусы катушек, угловое движение зависит от радиуса.
- F16 grass/canopy/flag/leaf/petal/paper: кинематические линии и формы, не физика ткани или воздуха.
- F20 stream/fall/vortex/fountain/crown/step/wall/edge: траектории и короткие следы капель, не CFD.
- F26 fan/cross/plane/chase/strobe/curtain/disco: независимые световые дорожки. Стробоскоп выключен по умолчанию, только явный allowStrobe=true.
- F84 spiral/fractal/kaleidoscope/mandala/moire/interference/lissajous/chladni/voronoi/rings: поля/кривые, стилизованная визуализация.

Проверка: node references/technical-library/project-examples/test-motion-raster.mjs. 779 изолированных утверждений V8 PASS по 45 режимам, четырём форматам, детерминизму, границам, прозрачности, реакции на музыкальные параметры, обязательным входам и отключению стробоскопа. Этап 3; расширенная приёмка отдельно. Не runtime и не готовые художественные сцены.

## Полная справочная приёмка 11.12.2026

node references/technical-library/project-examples/test-motion-acceptance.mjs: 1208 дополнительных утверждений V8 PASS. Все 45 режимов, четыре формата, перемотка, границы секций, реакция музыкальной техники, сохранение площади ленты и линейной скорости, движение ветра/воды, независимые RGBA. Стробоскоп включается строго булевым true. Этап 4 закрыт для всех шести групп как справочной библиотеки, не runtime и не нативная художественная проверка.
