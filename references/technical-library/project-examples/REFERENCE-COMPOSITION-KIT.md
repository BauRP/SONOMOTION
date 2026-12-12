# D03/D09/D10 и F64–F71/D01 — справочные комплекты

- F64–F71/D01: test-field-physics-acceptance.mjs — 1523192 независимых утверждения V8 PASS: вложенные сетки, диапазоны, контуры, префиксы траекторий, детерминизм, импульс и энергия, собственные моды волны и ограниченный перенос. Исправлена устойчивость демпфированной волны: множитель лапласиана (1-damping/2) при Courant² ≤ .5. Не полноценный физический движок.
- D03: reference-composition-kit.mjs — CPU-эталоны материала, PCF-теней, отражения по Шлику, тональной компрессии и мягкой частицы. Не GLSL и не PBR; перенос в GPU отдельно.
- D09: reference-demo.mjs — demoFrame(time,bands) и drawDemo(ctx,w,h,frame): 64 нормированных значений спектра, перенос, волна, вода, частицы, движение между ключевыми точками, цвет. Не генерация музыки или готовая сцена.
- D10: LRU, пул Float64Array (не удерживать после callback), границы, LOD, группировка соседних элементов, фиксированный шаг, очередь с отменой, worker job. Worker: new Worker(new URL('./reference-composition-worker.mjs', import.meta.url), {type:'module'}); вход {id,values:Float64Array,gain}, ответ {id,result} или {id,error}. Нативный Worker не проверен.
- node references/technical-library/project-examples/test-reference-composition.mjs — 13845 утверждений V8 PASS, Canvas mock. D03/D09/D10 частично дополнены, полные комплекты ещё не приняты. Не включать в runtime автоматически.
