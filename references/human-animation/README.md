# Библиотека движений человека SONOMOTION

Исходные справочные ресурсы для офлайн-подготовки анимации. Не подключены к текущим пресетам и не предназначены для автоматической упаковки в установщик. Файл manifest.json содержит путь, источник, лицензию, хеш и описание каждого ресурса.

## Источники
- ACCAD / The Ohio State University, Open Motion Project, CC BY 3.0: https://accad.ohio-state.edu/research/motion-lab/mocap-system-and-data ; https://creativecommons.org/licenses/by/3.0/. Swagger.bvh получен из документированного примера SheffieldML/GPmat, где указан источник ACCAD. Без изменений при переносе. При адаптации сохранить авторство, ссылку, лицензию и описание изменений.
- CMU Graphics Lab Motion Capture Database, NSF EIA-0196217: https://mocap.cs.cmu.edu/. Университет разрешает включать данные в коммерческие продукты, но не продавать сами данные (даже преобразованные). Конвертация BVH Bruce Hahn / cgspeed: https://mocap.cs.cmu.edu/resources.php. Копии из una-dinosauria/cmu-mocap, описания движений сверены по Shriinivas/cmubvh. Не считать CC0; соблюдать условия CMU, указывать авторство. 
- KayKit Character Animations 1.1, Kay Lousberg, CC0: https://kaylousberg.com/game-assets/character-animations ; оригинальная лицензия в kaykit/LICENSE.txt. Стилизованные скелетные клипы, не реальные записи MoCap.
- Mixamo исключён по распоряжению владельца.

## Использование
Выбирать клип по manifest.json, проверять движение визуально при работе над конкретным персонажем; переназначать скелет, сохранять опорные контакты, исправлять дрожание, делать плавные циклы, запекать компактные данные для существующего движка. BVH содержит позу тела, не полноценную мимику или точный захват всех пальцев. Исходные файлы не декодировать на каждом кадре. Правила Human Motion Standard v1.0 закреплены в AGENTS2.md, PROGRESS.md и ARCHITECTURE.md.

- [DFKI](dfki/README.md): 6000 кадров реального захвата кисти/пальцев, 21 маркер, 100 Гц, проверяемый преобразователь локальной системы кисти. Отдельно от прежнего BVH/GLB manifest; только офлайн. Не полный набор мимики/ракурсов.
- [Live Link Face](livelink-face/README.md): 7839 кадров двух реальных записей мимики, 61 канал, оригинальные CSV и лицензия; ограничения в реестре.
- [Pose2Sim](pose2sim/manifest.json): три бесшумных ракурса одного упражнения.
