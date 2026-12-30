# Плечо, локоть, кисть и пальцы

Материал для изучения перед постановкой поз и проверки на готовом видео. Исходники хранятся отдельно от сборки.

* [ozz-animation 0.16.0](https://github.com/guillaumeblanc/ozz-animation/blob/0.16.0/src/animation/runtime/ik_two_bone_job.cc) · [локальная копия](ozz/src/animation/runtime/ik_two_bone_job.cc) · [MIT](ozz/LICENSE.md). Проверить ось сгиба mid_axis и направление pole_vector. В №77 проверить знак угла между плечом и предплечьем с каждой стороны во всём цикле. В №43 следить за выносом колена вперёд при неподвижной опоре.
* [Godot 4.4-stable](https://github.com/godotengine/godot/tree/4.4-stable/scene) · [профиль скелета](godot/scene/resources/skeleton_profile.cpp) · [суставы кисти](godot/scene/3d/xr_hand_modifier_3d.cpp) · [MIT](godot/LICENSE.txt). Различать ключицу и плечевую кость, запястье и суставы пальцев. У №23 сравнить пальцы в момент нажатия и отпускания. Захват XR не подключён.
* [Unreal Engine Two Bone IK](https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprint-two-bone-ik-in-unreal-engine) и [Unity Hint](https://docs.unity3d.com/ja/Packages/com.unity.animation.rigging%401.2/api/UnityEngine.Animations.Rigging.TwoBoneIKConstraintData.html). При перемещении кисти задать сторону сгиба локтя отдельно. Сравнить поднятие руки с нейтральной позой, исключить скачки и растяжение.
* [Студийные примеры](../studio-examples/README.md). Проверять видимые стыки после наложения текстур. Для фиксированного вида №37 используются цельные фигуры, у №41 пряди движутся с задержкой к концам. Это ограничения текущего ракурса.

### Подготовка движений рук

[arm_cues.py](arm_cues.py) использует записи CMU Graphics Lab из [локального каталога с атрибуцией и происхождением](../../human-animation/manifest.json). Запустить из корня проекта командой `python references/technical-library/anatomy/arm_cues.py` с NumPy и SciPy. Входные файлы BVH в этой подборке используют порядок вращений ZYX. На выходе шесть строк для armCues в web/expansion_scenes.js. Каждая пара содержит левую и правую стороны исполнителя. Берутся только низкочастотные изменения высоты руки и угла локтя, без исходного маршрута и размеров тела. Позы, сила акцентов и контакт с пультом задаются в сцене.
