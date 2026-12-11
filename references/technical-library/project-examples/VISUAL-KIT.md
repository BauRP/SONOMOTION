# Самостоятельные комплекты F25/F32/F34/F47/F53/F57

Оригинальный справочный код SONOMOTION, без стороннего кода, зависимостей, картинок или звуков. visual-raster.mjs использует scene-geometry.mjs и environment-geometry.mjs. Новая публичная лицензия не назначена; внешние материалы отдельно со своими лицензиями. Не включать в установщик.

renderVisual(group,mode,w,h,options) возвращает независимый RGBA Uint8ClampedArray, максимум 262144 пикселей. time — секунды, seed — постоянный ID, progress [0,1], angle/heading — радианы, depth>0.
- F25 neon/led/bulb/sign/headlights/beacon/window: геометрические модели источников света, не физический световой решатель.
- F32 portrait/break/letters/morph/edge: настоящие нормированные точки from, для portrait/letters/morph обязательны согласованные точки to (1–2048); морфинг, разлёт, опадание. Не распознаёт лица или буквы самостоятельно.
- F34 polyhedron/rings/torus/stairs/voronoi/hex/cloud: проволочная геометрия, 2D-проекция 3D, мозаика и облако точек.
- F47 window/frosted/stained/condensed/scratched/resin: настоящие rgba и reflection одинакового размера, mask [0,1] по пикселям; приближённая передача, отражение, размытие и цвет, с учётом альфа. Не физически точный PBR.
- F53 wet/windows/traffic/cars/indicator/wheel/wiper/tunnel: отдельные стилизованные демонстрации городской геометрии, не готовая сцена.
- F57 city/mountains/clouds/window/panorama: настоящая текстура rgba, горизонтальная циклическая выборка по depth/time/heading, передавать бесшовные исходники; не включает художественные фоны.

Проверка: node references/technical-library/project-examples/test-visual-raster.mjs. 780 утверждений V8 PASS по 38 режимам, четырём форматам, перемотке, обязательным входам, маскам и независимым данным. Этап 4: node references/technical-library/project-examples/test-visual-acceptance.mjs — 44855 дополнительных утверждений V8 PASS. Проверены перемотка, прозрачность, парные точки, три фазы светофора, выборка исходной текстуры, ограничения размера, четыре формата. 361548 точных сравнений RGBA оптимизированных путей со старым кодом PASS. Не runtime.
