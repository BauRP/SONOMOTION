# Самостоятельный комплект F11/F18/F23/F24/F29/F56/F61
Оригинальный код SONOMOTION, без сторонних зависимостей, картинок и звука. Использует atmosphere-and-motion.mjs; не включать в установщик. Новая лицензия не назначается.
renderAtmosphere(group,mode,w,h,{time,seed,rgba}) возвращает независимый RGBA Uint8ClampedArray; максимум 262144 пикселя; абсолютные секунды и стабильный seed. F11 distortion, F29 и F61 требуют настоящий входной RGBA-кадр.
- F11 fireball/pressure/dust/shards/debris/distortion: художественные шар, фронт, частицы и искажение кадра, не физический решатель.
- F18 drizzle/rain/headlights/glass/flakes/graupel/blizzard/footprint: стилизованные частицы и следы.
- F23 ink/wash/paper/drip/brush/spray/mix/marble: пигментные маски и смешение.
- F24 resin/wax/lava/metal/ferro/oil/bubble: визуальные модели вязкости и поверхностей, не CFD/PBR.
- F29 neon/moon/metal/window/thick/prism: выборка предоставленного кадра, приближённая оптика, не трассировка лучей.
- F56 stars/nebula/galaxy/rings/asteroids/corona/prominence/meteor/eclipse: стилизованный космос, не научная симуляция.
- F61 grain/leak/jitter/vhs/crt/rgb/pixel/glitch: обработка исходного кадра.
Проверка: node references/technical-library/project-examples/test-atmosphere-raster.mjs. 1591 утверждений V8 PASS: четыре формата, размер, повтор/перемотка, прозрачность, обязательные кадры, лимит и неизменность входа. Дополнительно 1×1, 1×17, 17×1: корректная выборка крайних пикселей и сохранение постоянного кадра. Этап 3, расширенная приёмка отдельно. Не готовые сцены или runtime.

Этап 4: node references/technical-library/project-examples/test-material-atmosphere-acceptance.mjs — 77446 совместных дополнительных утверждений V8 PASS для 98 режимов; четыре формата и однопиксельные оси, реальные маски/кадры, выборка цвета/альфа, перемотка, входные ограничения. Справочная приёмка, не готовые сцены. 
