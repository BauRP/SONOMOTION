# Самостоятельный комплект F10/F63

Оригинальные справочные алгоритмы SONOMOTION, без внешнего кода, звуков, ресурсов и зависимостей. Модули scene-raster.mjs, scene-geometry.mjs. Новая публичная лицензия не назначена; оригинальные upstream-источники отдельно. Не включать в установщик.

- F10 renderLightning(mode,w,h,{time,seed,a,b,guide,mask}): branch/cloud/arc/wire/letters/corona. Нормированные реальные контакты a,b; для wire обязательна траектория 2–256 точек, для cloud маска [0,1] каждого пикселя; letters использует переданные контакты букв. Стилизованное свечение, не электрофизическая модель.
- F63 mixTransition(mode,w,h,from,to,{progress,mask,seed}): ink/silhouette/light/burn/points/reflection/match/loop. Реальные исходные RGBA кадры, прогресс [0,1], для silhouette/match маска формы обязательна. Смешивание с учётом альфа, точные крайние кадры, loop: from→to→from. Не автоматическое сопоставление геометрии.

Результат — отдельный RGBA Uint8ClampedArray, максимум 262144 пикселей. Проверка: node references/technical-library/project-examples/test-scene-raster.mjs. 261 изолированных утверждений PASS: четыре формата, границы, перемотка, контакты, маски, независимость кадров. Этап 3, расширенная приёмка отдельно. Не нативный рендер и не внедрение.
