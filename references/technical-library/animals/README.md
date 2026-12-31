# Движения четвероногих · 31.12.2026

Для фото 26, 30, 31, 35 из [очереди](../../temp-visuals-37/). В №25 оленей не рисовать. Это отдельные учебные исходники вне сборки приложения.

- Blender Foundation, Rigify, GPL-2.0-or-later, копия лицензии [GPL-2.txt](GPL-2.txt). [horse.py](https://github.com/blender/blender-addons/blob/main/rigify/metarigs/Animals/horse.py) задаёт суставы, шею, голову и копыта. В [rigs/limbs](https://github.com/blender/blender-addons/tree/main/rigify/rigs/limbs) см. paw.py, front_paw.py и rear_paw.py. Это части дополнения Blender, не самостоятельные программы. Не импортировать их в SonoMotion.
- [Fox](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/Fox) · glTF-Binary/Fox.glb без изменений. PixelMannen (модель CC0), tomkranis (скелет и анимация CC BY 4.0), AsoboStudio и scurest (преобразование CC BY 4.0). См. Fox-LICENSE.md и Fox-metadata.json. Проверены 24 сустава и три клипа Survey, Walk, Run. Survey полезен для наблюдения за паузами и поворотами головы. Не переносить походку лисы напрямую на копытных.

Перед постановкой сравнить переднюю и заднюю цепи. При переносе веса удерживать опорные копыта на земле. Задать поворот шеи до головы, раздельные задержки ушей, шаг через разгрузку, подъём и постановку копыта. В середине проверить длины костей, сторону сгиба, сохранность контакта и разные фазы у соседних животных. В конце просмотреть целый цикл и возврат в покой. Для овец отдельно сделать лежачую позу и наклон за травой. Здесь нет готовых клипов оленя и овцы.
