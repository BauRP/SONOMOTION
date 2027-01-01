import {fireworkAt} from './ice_fireworks.js';
import {strike as stormStrike} from './storm_wave.js';
import {configureMeshGPU} from './expansion_scenes.js';
import {NEW_SCENES} from './new_scenes.js';
import {violetTreeEvents,VIOLET_TREE_HISTORY} from './violet_tree.js';
import {glitchBassEnvelopeAt,GLITCH_BASS_HISTORY_FRAMES} from './engine.js';
import {playbackRenderOptions,choreographyTime,photoTargets,APPEARANCE,render,signalAt,emptySignal,fmtTime,invalidateTextMetrics,layerMedia,stageEventsAt,STAGE_HISTORY_FRAMES,prepareStageTextures,prepareWalkActors,walkMotionImages,releaseWalkMotionImages,walkPreviewClock,prepareCyanCrowdTextures,prepareVinylTextures,prepareEnvironmentTextures,sunsetPulseAt,nightDriveTailLevelsAt,NIGHT_DRIVE_TAIL_HISTORY,neonHexPulseHistory,speakerBurstAt,SPEAKER_HISTORY_FRAMES,desertPulseHistory,dashboardRpmAt,RPM_HISTORY_FRAMES,shapeSpectrum,spectrumHistoryFrames,NEON_HEX_HISTORY_FRAMES,filmDollMotionAt,FILM_DOLL_HISTORY_FRAMES,neonDanceMusicAt,NEON_DANCE_HISTORY_FRAMES,thunderEventsAt,THUNDER_HISTORY_FRAMES} from './engine.js';
import {streamExportFrames,waitForExportValue,confirmExportCancel,boundedExportRequest} from './export-pipeline.js';
import {mixAnalysisChannels} from './audio-mix.js';
import {WALK_SIXTH_ASSETS} from './walk_sixth.js';
import {WALK_MEN_ASSETS} from './walk_men.js';
import {WALK_MOTION_ASSETS,WALK_MOTION} from './walk-motion-data.js';
import {WALK_RIG_ASSETS,walkRigImages,releaseWalkRig} from './walk_rig.js';
const WALK_POSTER='walk-motion-poster.webp';
const $=id=>document.getElementById(id),audio=$('audio'),cv=$('preview'),ctx=cv.getContext('2d',{alpha:false});
audio.volume=.5;
const analysisBlocks=new Map(),analysisPending=new Map(),analysisControllers=new Map();let analysisError=false;
let audioSession=null,candidateSession=null,preparePending=false,playbackSession=null,playbackPending=false,playbackFailed=false;
let seekResume=null;
let readyAssets=false;let info,all=[],selected=null,models=new Map(),images=new Map(),assets=new Map(),data=null,musicFile=null,musicURL=null,analysisWorker=null,loadGeneration=0,exporting=false,abortExport=false,job=null,signature='',frameTime=-1,raf=0,scanBusy=false,assetGen=0,previewStamp=0;

const translations=new Map([["Локальная студия музыкальной визуализации",["Local music visualization studio","Музыканы визуалдауға арналған жергілікті студия"]],["Папка пресетов",["Presets folder","Пресеттер қалтасы"]],["Настройки",["Settings","Баптаулар"]],["Закрыть",["Close","Жабу"]],["Язык",["Language","Тіл"]],["Тема",["Theme","Тақырып"]],["Тёмная",["Dark","Қараңғы"]],["Светлая",["Light","Ашық"]],["Визуализации",["Visualizations","Визуализациялар"]],["＋ Добавить музыку",["＋ Add music","＋ Музыка қосу"]],["Содержимое пресета",["Preset content","Пресет мазмұны"]],["ПРЕДПРОСМОТР",["PREVIEW","АЛДЫН АЛА ҚАРАУ"]],["Загрузка…",["Loading…","Жүктелуде…"]],["Предпросмотр визуализации",["Visualization preview","Визуализацияны алдын ала қарау"]],["Воспроизвести / пауза",["Play / pause","Ойнату / кідірту"]],["Перемотка",["Seek","Айналдыру"]],["Громкость",["Volume","Дыбыс деңгейі"]],["Громкость: ",["Volume: ","Дыбыс деңгейі: "]],["МУЗЫКА",["MUSIC","МУЗЫКА"]],["Выберите аудиофайл",["Choose an audio file","Аудиофайлды таңдаңыз"]],["ФОРМАТ",["FORMAT","ПІШІМ"]],["РАЗРЕШЕНИЕ",["RESOLUTION","АЖЫРАТЫМДЫЛЫҚ"]],["ЭКСПОРТ MP4",["MP4 EXPORT","MP4 ЭКСПОРТЫ"]],["Создать видео",["Create video","Бейне жасау"]],["Отменить",["Cancel","Бас тарту"]],["Куда сохранять видео",["Video save folder","Бейне сақталатын қалта"]],["Готовые видео ↗",["Finished videos ↗","Дайын бейнелер ↗"]],["Загрузка библиотеки…",["Loading library…","Кітапхана жүктелуде…"]],["Исполнитель",["Artist","Орындаушы"]],["Название песни",["Song title","Ән атауы"]],["Главный текст",["Main text","Негізгі мәтін"]],["Дополнительный текст",["Additional text","Қосымша мәтін"]],["Верхняя надпись",["Top text","Жоғарғы жазу"]],["Строки по времени (LRC)",["Timed lyrics (LRC)","Уақыт белгісі бар мәтін (LRC)"]],["Дополнительная подпись",["Additional caption","Қосымша жазу"]],["Фото / обложка",["Photo / cover","Фото / мұқаба"]],["Фоновое фото",["Background photo","Фондық фото"]],["Фото",["Photo","Фото"]],["Выбрать: ",["Choose: ","Таңдау: "]],["Убрать фото",["Remove photo","Фотоны алып тастау"]],["Убрать: ",["Remove: ","Алып тастау: "]],["В этом пресете нет редактируемых полей.",["This preset has no editable fields.","Бұл пресетте өңделетін өрістер жоқ."]],["Добавьте пресет",["Add a preset","Пресет қосыңыз"]],["Нет визуализаций",["No visualizations","Визуализациялар жоқ"]],["01 · Световая сцена",["01 · Light stage","01 · Жарық сахнасы"]],["02 · Тропический закат",["02 · Tropical sunset","02 · Тропикалық күн батуы"]],["03 · Один среди толпы",["03 · Alone in the crowd","03 · Көпшілік арасында жалғыз"]],["04 · Неоновая сцена",["04 · Neon stage","04 · Неон сахнасы"]],["05 · Неоновое кольцо",["05 · Neon ring","05 · Неон сақинасы"]],["06 · Техно-интерфейс",["06 · Tech interface","06 · Техно-интерфейс"]],["07 · Неоновый город",["07 · Neon city","07 · Неон қаласы"]],["08 · Волна и аватар",["08 · Wave and avatar","08 · Толқын және аватар"]],["08.1 · Бумбокс",["08.1 · Boombox","08.1 · Бумбокс"]],["09 · Кассетный вечер",["09 · Cassette evening","09 · Кассеталы кеш"]],["10 · Цветовая волна",["10 · Color wave","10 · Түсті толқын"]],["Тёмная сцена: короткие музыкальные выбросы светящегося пигмента, распад и полное затухание, мягкие белые прожекторы, отражения и линия сигнала.",["Dark stage with musical bursts of glowing pigment, fading particles, soft white spotlights, reflections and a signal line.","Қараңғы сахна: музыкаға сай жарқыраған пигменттің шашырауы мен сөнуі, жұмсақ ақ прожекторлар, шағылысулар және сигнал сызығы."]],["Ретро-магнитофон на фоне заката, движение пальм, частотный индикатор, три редактируемых текста.",["Retro cassette player at sunset, moving palms, frequency meter and three editable texts.","Күн бату аясындағы ретро магнитофон, қозғалған пальмалар, жиілік индикаторы және үш өңделетін мәтін."]],["Оригинальная рисованная сцена: главный персонаж и прохожие, строки текста по времени. Для синхронизации строк введите метки LRC.",["Original illustrated scene with a main character, passersby and timed lyrics. Enter LRC timestamps to synchronize lyrics.","Басты кейіпкер, жолаушылар және уақытқа сай мәтіні бар түпнұсқа суреттелген көрініс. Мәтінді синхрондау үшін LRC белгілерін енгізіңіз."]],["Динамики, прожекторы, обложка, таймер и спектр. Бас управляет мембранами, удары — светом.",["Speakers, spotlights, cover, timer and spectrum. Bass drives the cones; beats drive the lights.","Динамиктер, прожекторлар, мұқаба, таймер және спектр. Бас мембраналарды, соққылар жарықты басқарады."]],["Круговой частотный спектр, двухцветное свечение, центральная обложка и две подписи.",["Circular spectrum, two-color glow, central cover and two captions.","Дөңгелек жиілік спектрі, екі түсті жарық, ортадағы мұқаба және екі жазу."]],["Контурный крупный текст, две фотографии, многослойная спектральная сетка.",["Large outlined text, two photos and a layered spectrum grid.","Ірі контурлы мәтін, екі фото және көпқабатты спектр торы."]],["Пальмы, закат, город, неоновая типографика и мягкая пульсация названия.",["Palms, sunset, city, neon lettering and gentle title pulsing.","Пальмалар, күн батуы, қала, неон жазулары және атаудың жұмсақ пульсациясы."]],["Фото в центре, фоновое фото, зеркальный спектр по бокам и нижняя линия сигнала.",["Central photo, background photo, mirrored side spectrum and lower signal line.","Ортадағы фото, фондық фото, екі жақтағы симметриялы спектр және төменгі сигнал сызығы."]],["Ретро-магнитофон, вставляемая обложка, текст на дисплее, два индикатора громкости и динамики.",["Retro boombox, replaceable cover, display text, two volume meters and speakers.","Ретро магнитофон, ауыстырылатын мұқаба, дисплей мәтіні, екі дыбыс индикаторы және динамиктер."]],["Ретро-комната с кассетным устройством, вращающиеся катушки и текст на корпусе.",["Retro room with cassette player, spinning reels and text on the housing.","Кассеталық құрылғысы, айналатын катушкалары және корпусындағы мәтіні бар ретро бөлме."]],["Многослойный цветовой фон, реакция названия на удары, центральная форма сигнала.",["Layered color background, beat-reactive title and central waveform.","Көпқабатты түсті фон, соққыға жауап беретін атау және орталық сигнал толқыны."]],["Не удалось сохранить настройки.",["Could not save preferences.","Баптауларды сақтау мүмкін болмады."]],["Папка сохранения видео изменена.",["Video save folder changed.","Бейне сақталатын қалта өзгертілді."]],["Укажите полный путь к папке сохранения видео",["Enter the full path to the video save folder","Бейне сақталатын қалтаның толық жолын енгізіңіз"]],["Папка недоступна",["Folder unavailable","Қалта қолжетімсіз"]],["Не получено подтверждение выбора папки. Проверьте текущую папку.",["Folder selection not confirmed. Check the current folder.","Қалта таңдауы расталмады. Ағымдағы қалтаны тексеріңіз."]],["Не удалось сохранить формат и разрешение. Текущий экспорт доступен.",["Could not save format and resolution. Export remains available.","Пішім мен ажыратымдылық сақталмады. Экспорт қолжетімді."]],["Выберите визуализацию и добавьте музыку.",["Choose a visualization and add music.","Визуализацияны таңдап, музыка қосыңыз."]],["Музыка готова",["Music is ready","Музыка дайын"]],[". Выберите пресет и нажмите ▶.",[". Choose a preset and press ▶.",". Пресетті таңдап, ▶ басыңыз."]],[" · Темп меняется: около ",[" · Tempo varies: about "," · Қарқын өзгереді: шамамен "]],[" · Темп около ",[" · Tempo about "," · Қарқын шамамен "]],[" · Темп на отдельных участках: около ",[" · Section tempo: about "," · Бөлік қарқыны: шамамен "]],["Подготовка аудио…",["Preparing audio…","Аудио дайындалуда…"]],["Анализ частот, ритма и музыкальных акцентов…",["Analyzing frequencies, rhythm and accents…","Жиіліктер, ырғақ және музыкалық екпіндер талдануда…"]],["Подготовка световых эффектов…",["Preparing light effects…","Жарық әсерлері дайындалуда…"]],["Восстановление музыкального анализа…",["Restoring music analysis…","Музыка талдауы қалпына келтірілуде…"]],["Подготовка кадра для воспроизведения…",["Preparing playback frame…","Ойнату кадры дайындалуда…"]],["Музыкальный анализ восстановлен.",["Music analysis restored.","Музыка талдауы қалпына келтірілді."]],["Кадр готов к воспроизведению.",["Frame ready for playback.","Кадр ойнатуға дайын."]],["Подготовка совместимого звука для воспроизведения…",["Preparing compatible playback audio…","Үйлесімді дыбыс дайындалуда…"]],["Совместимое воспроизведение готово. Экспорт использует оригинал.",["Compatible playback ready. Export uses the original.","Үйлесімді ойнату дайын. Экспорт түпнұсқаны қолданады."]],["Нажмите ▶ для воспроизведения.",["Press ▶ to play.","Ойнату үшін ▶ басыңыз."]],["Максимальный размер аудио — 512 МБ",["Maximum audio size is 512 MB","Аудионың ең үлкен көлемі — 512 МБ"]],["Пустой аудиофайл",["Empty audio file","Бос аудиофайл"]],["Добавление видео…",["Adding video…","Бейне қосылуда…"]],["Добавление пресета…",["Adding preset…","Пресет қосылуда…"]],["Видео добавлено.",["Video added.","Бейне қосылды."]],["Пресет добавлен.",["Preset added.","Пресет қосылды."]],["Останавливаем экспорт…",["Stopping export…","Экспорт тоқтатылуда…"]],["Подготовка экспорта…",["Preparing export…","Экспорт дайындалуда…"]],["Экспорт: ",["Export: ","Экспорт: "]],["Завершение MP4…",["Finalizing MP4…","MP4 аяқталуда…"]],["Видео сохранено: ",["Video saved: ","Бейне сақталды: "]],["Экспорт отменён",["Export canceled","Экспорт тоқтатылды"]],["Ошибка библиотеки: ",["Library error: ","Кітапхана қатесі: "]],["Ошибка предпросмотра: ",["Preview error: ","Алдын ала қарау қатесі: "]],["Ошибка миниатюры: ",["Thumbnail error: ","Нобай қатесі: "]],["Ошибка изображения: ",["Image error: ","Кескін қатесі: "]],["Не удалось продолжить воспроизведение: ",["Could not resume playback: ","Ойнатуды жалғастыру мүмкін болмады: "]],["Не удалось восстановить анализ: ",["Could not restore analysis: ","Талдауды қалпына келтіру мүмкін болмады: "]],["Не удалось подготовить кадр: ",["Could not prepare frame: ","Кадрды дайындау мүмкін болмады: "]],["Воспроизведение недоступно: ",["Playback unavailable: ","Ойнату қолжетімсіз: "]],["Не удалось открыть аудио: ",["Could not open audio: ","Аудионы ашу мүмкін болмады: "]],["выбор изменён",["selection changed","таңдау өзгерді"]],[". Предыдущая песня сохранена.",[". Previous song retained.",". Алдыңғы ән сақталды."]],[". Нажмите ▶.",[". Press ▶.",". ▶ басыңыз."]],[". Нажмите ▶ для повторной попытки.",[". Press ▶ to retry.",". Қайта көру үшін ▶ басыңыз."]],[". Экспорт исходной музыки доступен.",[". Original audio export is available.",". Түпнұсқа музыканы экспорттау қолжетімді."]],[" Нажмите «Обновить» для повторной загрузки.",[" Press Refresh to reload."," Қайта жүктеу үшін «Жаңарту» түймесін басыңыз."]],["Библиотека не отвечает. Нажмите «Обновить».",["Library is not responding. Press Refresh.","Кітапхана жауап бермейді. «Жаңарту» түймесін басыңыз."]],["Видеофон недоступен.",["Video background unavailable.","Бейнефон қолжетімсіз."]],["Не удалось воспроизвести звук. Экспорт доступен.",["Could not play audio. Export is available.","Дыбысты ойнату мүмкін болмады. Экспорт қолжетімді."]],["Пресет сохранён, но выбранная сцена не загрузилась. Нажмите «Обновить».",["Preset saved, but scene did not load. Press Refresh.","Пресет сақталды, бірақ көрініс жүктелмеді. «Жаңарту» түймесін басыңыз."]],["Пресет сохранён, но каталог не обновлён. Нажмите «Обновить».",["Preset saved, but catalog did not refresh. Press Refresh.","Пресет сақталды, бірақ каталог жаңармады. «Жаңарту» түймесін басыңыз."]],["Предпросмотр доступен. Экспорт недоступен: ",["Preview available. Export unavailable: ","Алдын ала қарау қолжетімді. Экспорт қолжетімсіз: "]],["установите FFmpeg рядом с программой.",["install FFmpeg alongside the application.","FFmpeg бағдарламасын қолданба жанына орнатыңыз."]],["Отмена не подтверждена: ",["Cancellation not confirmed: ","Бас тарту расталмады: "]],[". Проверьте папку готовых видео.",[". Check the finished videos folder.",". Дайын бейнелер қалтасын тексеріңіз."]],["Неверная папка сохранения",["Invalid save folder","Сақтау қалтасы жарамсыз"]],["Выберите полный путь к папке",["Select an absolute folder path","Қалтаның толық жолын таңдаңыз"]],["Папка сохранения недоступна. Выберите другую папку.",["Save folder unavailable. Choose another folder.","Сақтау қалтасы қолжетімсіз. Басқа қалтаны таңдаңыз."]],["Выберите папку вне служебных данных SONOMOTION",["Choose a folder outside SONOMOTION's private data","SONOMOTION қызметтік деректерінен тыс қалтаны таңдаңыз"]],["Нельзя менять папку во время экспорта",["Cannot change folder during export","Экспорт кезінде қалтаны өзгертуге болмайды"]],["Не удалось прочитать музыкальный анализ",["Could not read music analysis","Музыка талдауын оқу мүмкін болмады"]],["Неполный блок анализа",["Incomplete analysis block","Талдау блогы толық емес"]],["Повреждённый музыкальный анализ",["Corrupt music analysis","Музыка талдауы бүлінген"]],["Истекло время чтения музыкального анализа",["Music analysis read timed out","Музыка талдауын оқу уақыты аяқталды"]],["Запрос заменён новой позицией",["Request superseded by a new position","Сұрау жаңа орынмен ауыстырылды"]],["Музыка изменена",["Music changed","Музыка өзгерді"]],["Подготовка кадра отменена",["Frame preparation canceled","Кадрды дайындау тоқтатылды"]],["Не удалось перемотать музыку",["Could not seek audio","Музыканы айналдыру мүмкін болмады"]],["Музыка не отвечает при перемотке",["Audio seek timed out","Музыканы айналдыру уақыты аяқталды"]],["Ресурс не отвечает",["Resource is not responding","Ресурс жауап бермейді"]],["Выбор визуализации изменён",["Visualization selection changed","Визуализация таңдауы өзгерді"]],["Не удалось открыть видеофон",["Could not open video background","Бейнефонды ашу мүмкін болмады"]],["Выберите видео размером до 128 МБ",["Choose a video up to 128 MB","128 МБ дейінгі бейнені таңдаңыз"]],["Некорректная длительность видеофона",["Invalid video background duration","Бейнефон ұзақтығы жарамсыз"]],["Не удалось загрузить ресурс ",["Could not load resource ","Ресурсты жүктеу мүмкін болмады "]],["Видеофон не отвечает при подготовке кадра",["Video background timed out preparing frame","Бейнефон кадрды дайындау кезінде жауап бермеді"]],["Ошибка видеофона",["Video background error","Бейнефон қатесі"]],["Видеофон не отвечает",["Video background not responding","Бейнефон жауап бермейді"]],["Изображение больше 30 МБ",["Image exceeds 30 MB","Кескін 30 МБ-тан үлкен"]],["Не удалось уменьшить фото",["Could not resize photo","Фотоны кішірейту мүмкін болмады"]],["Не получено подтверждение освобождения ресурса",["Resource release was not confirmed","Ресурстың босатылуы расталмады"]],["Не получено подтверждение подготовки совместимого звука",["Compatible audio preparation not confirmed","Үйлесімді дыбыс дайындығы расталмады"]],["Не удалось загрузить совместимый звук",["Could not load compatible audio","Үйлесімді дыбысты жүктеу мүмкін болмады"]],["Браузер не открыл совместимый звук",["Browser could not open compatible audio","Браузер үйлесімді дыбысты ашпады"]],["Неверный результат анализа",["Invalid analysis result","Талдау нәтижесі жарамсыз"]],["Не получено подтверждение подготовки аудио",["Audio preparation not confirmed","Аудио дайындығы расталмады"]],["Без FFmpeg максимальная длительность — 60 минут",["Without FFmpeg the maximum duration is 60 minutes","FFmpeg болмаса ең ұзақ уақыт — 60 минут"]],["Обработчик музыки перестал отвечать",["Music processor stopped responding","Музыка өңдегіші жауап бермейді"]],["Ошибка обработчика музыки",["Music processor error","Музыка өңдегішінің қатесі"]],["Не удалось прочитать результат анализа",["Could not read analysis result","Талдау нәтижесін оқу мүмкін болмады"]],["Подтверждение импорта не получено. Проверьте каталог через «Обновить» перед повторной попыткой.",["Import not confirmed. Refresh the catalog before retrying.","Импорт расталмады. Қайталау алдында каталогты жаңартыңыз."]],["Не удалось получить кадр",["Could not capture frame","Кадрды алу мүмкін болмады"]],["Не удалось создать холст экспорта",["Could not create export canvas","Экспорт кенебін жасау мүмкін болмады"]],["Не удалось загрузить шрифт неоновой сцены",["Could not load the neon scene font","Неон көрінісінің қарпін жүктеу мүмкін болмады"]],["Не получено подтверждение запуска экспорта. Повторите попытку после освобождения предыдущего задания.",["Export start not confirmed. Retry after the previous job finishes.","Экспорттың басталуы расталмады. Алдыңғы тапсырма аяқталған соң қайталаңыз."]],["Не получено подтверждение записи кадров. Экспорт остановлен.",["Frame writing not confirmed. Export stopped.","Кадрларды жазу расталмады. Экспорт тоқтатылды."]],["Не получено подтверждение сохранения MP4. Проверьте папку готовых видео.",["MP4 save not confirmed. Check the finished videos folder.","MP4 сақтау расталмады. Дайын бейнелер қалтасын тексеріңіз."]],["[00:05.20] Первая строка\n[00:10.00] Вторая строка",["[00:05.20] First line\n[00:10.00] Second line","[00:05.20] Бірінші жол\n[00:10.00] Екінші жол"]]]);
for(const [ru,en,kk] of [["Новая работа","New project","Жаңа жұмыс"],["Снимок кадра","Capture frame","Кадрды сақтау"],["На весь экран","Full screen","Толық экран"],["КАЧЕСТВО","QUALITY","САПА"],["Стандартное","Standard","Стандартты"],["Высокое","High","Жоғары"],["Максимальное","Maximum","Ең жоғары"],["Начать новую работу? Текущие несохранённые изменения будут сброшены.","Start a new project? Current unsaved changes will be cleared.","Жаңа жұмысты бастау керек пе? Сақталмаған өзгерістер жойылады."],["Новая работа готова.","New project ready.","Жаңа жұмыс дайын."],["Снимок сохранён: ","Snapshot saved: ","Кадр сақталды: "],["Примерный размер","Estimated size","Болжалды көлем"],["Осталось примерно","Estimated time left","Шамамен қалды"],["Оценка после начала экспорта","Estimate after export begins","Бағалау экспорт басталған соң"],["Не удалось сохранить снимок","Could not save snapshot","Кадрды сақтау мүмкін болмады"],["Не удалось открыть полноэкранный режим","Could not enter full screen","Толық экранды ашу мүмкін болмады"]])translations.set(ru,[en,kk]);
for(const [ru,en,kk] of [["Аппаратное ускорение","Hardware acceleration","Аппараттық жеделдету"],["CPU + GPU (автоматически)","CPU + GPU (automatic)","CPU + GPU (автоматты)"],["Только CPU","CPU only","Тек CPU"],["GPU может быть встроенным. Экспорт проверяет аппаратный кодировщик и при недоступности использует CPU. Для предпросмотра изменение применяется после перезапуска.","Integrated GPU supported. Export tests hardware encoding and falls back to CPU. Restart to apply preview changes.","Кіріктірілген GPU қолданылады. Экспорт аппараттық кодтауды тексереді, қолжетімсіз болса CPU пайдаланады. Алдын ала қарау үшін қайта іске қосыңыз."],["Звук после экспорта","Export completion sound","Экспорт аяқталғандағы дыбыс"],["Выключить ПК после экспорта","Shut down PC after export","Экспорттан кейін компьютерді өшіру"],["Только для следующего успешного экспорта. Потребуется подтверждение.","Next successful export only. Confirmation required.","Тек келесі сәтті экспорт үшін. Растау қажет."],["Горячие клавиши","Keyboard shortcuts","Пернелер тіркесімдері"],["Настроить","Configure","Баптау"],["Проверка обновлений","Check for updates","Жаңартуларды тексеру"],["Проверить","Check","Тексеру"],["О программе","About","Бағдарлама туралы"],["Подробнее","Details","Толығырақ"],["Сбросить по умолчанию","Restore defaults","Әдепкі мәндерді қалпына келтіру"],["Разработчик: BauRP","Developer: BauRP","Әзірлеуші: BauRP"],["Лицензии: FFmpeg — GPL, Bad Script и дополнительные шрифты — SIL OFL, сторонние компоненты — THIRD-PARTY-NOTICES в папке установки. Публичное распространение пока не утверждено.","Licenses: FFmpeg — GPL, Bad Script and additional fonts — SIL OFL; third-party notices are in the installation folder. Public distribution is not approved.","Лицензиялар: FFmpeg — GPL, Bad Script және қосымша қаріптер — SIL OFL; үшінші тарап хабарламалары орнату қалтасында. Жария тарату әлі бекітілмеген."],["Источник обновлений пока не настроен.","Update source is not configured yet.","Жаңарту көзі әлі бапталмаған."],["Версия: ","Version: ","Нұсқа: "],["Выключение компьютера","Computer shutdown","Компьютерді өшіру"],["Отменить выключение","Cancel shutdown","Өшіруден бас тарту"],["Выключить компьютер после следующего успешного экспорта?","Shut down the computer after the next successful export?","Келесі сәтті экспорттан кейін компьютерді өшіру керек пе?"],["Выключение через ","Shutting down in ","Өшіруге дейін "],[" сек."," sec."," сек."],["Нажмите новую комбинацию","Press a new shortcut","Жаңа пернелер тіркесімін басыңыз"],["Эта комбинация уже занята.","This shortcut is already in use.","Бұл тіркесім бос емес."],["Недопустимая комбинация.","Invalid shortcut.","Жарамсыз тіркесім."],["Перемотка на 5 секунд назад","Seek 5 seconds back","5 секунд артқа"],["Перемотка на 5 секунд вперёд","Seek 5 seconds forward","5 секунд алға"],["Увеличить громкость","Increase volume","Дыбысты күшейту"],["Уменьшить громкость","Decrease volume","Дыбысты азайту"],["Выключить / включить звук","Mute / unmute","Дыбысты өшіру / қосу"],["Полноэкранный предпросмотр","Full-screen preview","Толық экранда алдын ала қарау"],["Выход из полноэкранного режима","Exit full screen","Толық экраннан шығу"],["Добавить музыку","Add music","Музыка қосу"],["Отменить изменение","Undo change","Өзгерісті болдырмау"],["Вернуть изменение","Redo change","Өзгерісті қайтару"],["Сохранить проект","Save project","Жобаны сақтау"],["Открыть проект","Open project","Жобаны ашу"],["Новый проект","New project","Жаңа жоба"],["Свет и неон","Light and neon","Жарық және неон"],["Ретро и атмосфера","Retro and atmosphere","Ретро және атмосфера"],["Персонажи и аватары","Characters and avatars","Кейіпкерлер және аватарлар"],["Технологии и волны","Tech and waves","Технологиялар және толқындар"],["Мои пресеты","My presets","Менің пресеттерім"],["Не удалось сохранить настройки.","Could not save preferences.","Баптауларды сақтау мүмкін болмады."]])translations.set(ru,[en,kk]);
for(const [ru,en,kk] of [["Проект сохранён.","Project saved.","Жоба сақталды."],["Проект открыт.","Project opened.","Жоба ашылды."],["Не удалось открыть проект: ","Could not open project: ","Жобаны ашу мүмкін болмады: "],["Не удалось сохранить проект: ","Could not save project: ","Жобаны сақтау мүмкін болмады: "],["Неверный файл проекта","Invalid project file","Жоба файлы жарамсыз"],["Открыть проект? Текущая работа будет заменена.","Open project? Current work will be replaced.","Жобаны ашу керек пе? Ағымдағы жұмыс ауыстырылады."],["Пресет проекта не найден или изменён","Project preset is missing or changed","Жоба пресеті табылмады немесе өзгерді"]])translations.set(ru,[en,kk]);
translations.set('Повтор экспорта через CPU…',['Retrying export on CPU…','Экспорт CPU арқылы қайталануда…']);
let uiLanguage='ru',uiTheme='dark',lastStatus='Загрузка библиотеки…',lastStatusError=false;
function tr(s){return uiLanguage==='ru'?s:translations.get(s)?.[uiLanguage==='en'?0:1]??s;}
translations.set('11 · Бумажный глитч',['11 · Paper glitch','11 · Қағаз глитч']);
translations.set('Фиолетовый бумажный коллаж, рваная светящаяся рамка фото, цветовые вспышки и музыкальная волна.',['Purple paper collage, glowing torn photo frame, color flashes and audio waveform.','Күлгін қағаз коллажы, жарқыраған жыртық фото жақтауы, түрлі түсті жарқылдар және музыкалық толқын.']);
translations.set('12 · Радужный спектр',['12 · Rainbow spectrum','12 · Кемпірқосақ спектрі']);
translations.set('Цветные частотные столбцы, объёмные световые лучи, отражение на волнующейся воде и редактируемый фон.',['Colored frequency pillars, volumetric light beams, reflections on rippling water and an editable background.','Түрлі түсті жиілік бағандары, көлемді жарық сәулелері, толқынды судағы шағылыс және өңделетін фон.']);
translations.set('14 · Дождливое озеро',['14 · Rainy lake','14 · Жаңбырлы көл']);
translations.set('Туманное озеро, лес, дождь, отражения, человек на деревянном причале и тонкая музыкальная волна.',['Misty lake, forest, rain, reflections, a person on a wooden pier and a delicate audio waveform.','Тұманды көл, орман, жаңбыр, шағылыс, ағаш айлақтағы адам және нәзік музыкалық толқын.']);
translations.set('15 · Рождественская ночь',['15 · Christmas night','15 · Рождество түні']);
translations.set('Заснеженный ночной лес, праздничная ель, светящиеся рукописные надписи, снег и музыкальные огни.',['Snowy night forest, festive spruce, glowing handwritten titles, snow and musical lights.','Қарлы түнгі орман, мерекелік шырша, жарқыраған қолжазба мәтіндер, қар және музыкалық шамдар.']);
translations.set('16 · Снежный лес',['16 · Snowy forest','16 · Қарлы орман']);
translations.set('Тёмный зимний лес, многоплановый снег, низкий туман, тонкий частотный спектр и редактируемая подпись.',['Dark winter forest, layered snowfall, low mist, a delicate frequency spectrum and editable caption.','Қараңғы қысқы орман, көп қабатты қар, аласа тұман, нәзік жиілік спектрі және өңделетін мәтін.']);
translations.set('17 · За кулисами',['17 · Backstage','17 · Сахна сыртында']);
translations.set('Тёмная концертная конструкция, крупный двухстрочный текст с реакцией отдельных букв, подписи и таймер.',['Dark concert trusses, large two-line lettering with individual glyph reactions, captions and a timer.','Қараңғы концерттік құрылым, жеке әріптері музыкаға жауап беретін екі жолды ірі мәтін, жазулар және таймер.']);
translations.set('18 · Электрический динамик',['18 · Electric speaker','18 · Электрлік динамик']);
translations.set('Металлический динамик, четыре кабеля с электрическими разрядами, голубой круговой спектр и объёмные надписи.',['Metal loudspeaker, four cables with electrical discharges, a blue circular spectrum and dimensional lettering.','Металл динамик, электр разрядтары бар төрт кабель, көгілдір шеңберлі спектр және көлемді мәтін.']);
translations.set('19 · Тёмные воды',['19 · Dark waters','19 · Қараңғы су']);
translations.set('Холодное туманное озеро, горы, движущиеся волны, одинокая лодка с отражением и тонкий дальний спектр.',['Cold misty lake, mountains, moving waves, a solitary boat with reflection and a subtle distant spectrum.','Салқын тұманды көл, таулар, қозғалған толқындар, шағылысқан жалғыз қайық және алыстағы нәзік спектр.']);
translations.set('20 · Белый рельеф',['20 · White relief','20 · Ақ бедер']);
translations.set('Белый рельефный спектр, мягкий направленный свет, длинные тени, две надписи и таймер.',['White relief spectrum, soft directional light, long shadows, two captions and a timer.','Ақ бедерлі спектр, жұмсақ бағытталған жарық, ұзын көлеңкелер, екі жазу және таймер.']);
translations.set('21 · Янтарный туннель',['21 · Amber tunnel','21 · Кәріптас туннелі']);
translations.set('Янтарный перспективный спектр, размытый диджейский пульт, пульсирующий знак, золотое свечение и две подписи.',['Amber perspective spectrum, defocused DJ desk, pulsing emblem, golden glow and two captions.','Кәріптас перспективалы спектр, бұлдыр диджей пульті, ырғақты белгі, алтын жарқыл және екі жазу.']);
translations.set('22 · Серебряная орбита',['22 · Silver orbit','22 · Күміс орбита']);
translations.set('Серебряный кольцевой спектр, квадратная обложка, тёмный отражающий пол, световой туман и таймер.',['Silver circular spectrum, square cover, dark reflective floor, luminous haze and timer.','Күміс шеңберлі спектр, шаршы мұқаба, қараңғы шағылысатын еден, жарық тұман және таймер.']);
translations.set('Девушка танцует за пультом. Вспышки света и волны частиц реагируют на музыку.',['The DJ dances behind the deck. Lights and particle waves respond to music.','Диджей пульттің артында билейді. Жарық пен бөлшек толқындары музыкаға жауап береді.']);
translations.set('23 · Ночной диджей',['23 · Night DJ','23 · Түнгі диджей']);
translations.set('Анимированный диджей в чёрной коже, музыкальные красные вспышки, синие пространственные частицы, пульт и обложка.',['Animated DJ in black leather, musical red flashes, blue spatial particles, mixing deck and cover.','Қара былғары киімді анимациялық диджей, музыкалық қызыл жарқылдар, көк кеңістіктік бөлшектер, пульт және мұқаба.']);
translations.set('24 · Турбинный коридор',['24 · Turbine corridor','24 · Турбина дәлізі']);
translations.set('Тёмный промышленный коридор, вращающиеся вентиляторы, цветные музыкальные лучи, трубы, мокрый пол и спектр.',['Dark industrial corridor, rotating fans, colored musical light shafts, pipes, wet floor and spectrum.','Қараңғы өндірістік дәліз, айналатын желдеткіштер, түрлі түсті музыкалық сәулелер, құбырлар, дымқыл еден және спектр.']);
translations.set('25 · Ночной разгон',['25 · Night drive','25 · Түнгі жарыс']);
translations.set('Ночная мокрая трасса, ретрофутуристический автомобиль, электрические разряды, отражения фонарей, оранжевая музыкальная волна и объёмные надписи.',['Wet night highway, retro-futuristic car, electrical discharges, streetlight reflections, orange music waveform and dimensional captions.','Түнгі дымқыл тасжол, ретрофутуристік көлік, электр разрядтары, шамдардың шағылысуы, қызғылт сары музыкалық толқын және көлемді жазулар.']);
translations.set('41 · Инопланетная капсула',['41 · Alien chamber','41 · Бөгдеғаламдық капсула']);
translations.set('Взрослая инопланетянка в позе эмбриона внутри жидкостной капсулы, нисходящий пар и симметричный частотный эквалайзер.',['Adult alien woman curled inside a liquid-filled chamber, descending steam and a mirrored spectrum.','Сұйықтық толтырылған капсуладағы ересек бөгдеғаламдық әйел, төмен ағатын бу және симметриялы жиілік эквалайзері.']);
translations.set('42 · Куклы киноплёнки',['42 · Film dolls','42 · Кинотаспадағы қуыршақтар']);
translations.set('46 · Фиолетовое дерево',['46 · Violet tree','46 · Күлгін ағаш']);
translations.set('Фиолетовое цветущее дерево над водой, световая волна от корней к веткам на бас и бит, 15 видов падающих листьев и отражённый эквалайзер.',['Violet blossom tree above water, light travelling from roots to branches on bass and beats, fifteen falling leaf designs and reflected spectrum.','Су үстіндегі күлгін гүлдеген ағаш, бас пен ырғаққа сай тамырдан бұтаққа тарайтын жарық, түсетін жапырақтың 15 түрі және шағылған эквалайзер.']);
translations.set('45 · Световой металл',['45 · Beam metal','45 · Жарық металл']);
translations.set('Объёмные перфорированные буквы, 12 вариантов проходящего света, отражения на фактурном полу и зеркальная частотная волна.',['Perforated three-dimensional letters, twelve transmitted light variations, textured floor reflections and a mirrored frequency wave.','Тесікті көлемді әріптер, өтетін жарықтың 12 түрі, бедерлі едендегі шағылыс және айналы жиілік толқыны.']);
translations.set('44 · Грозовые буквы',['44 · Thunder letters','44 · Найзағайлы әріптер']);
translations.set('43 · Неоновый танец',['43 · Neon dance','43 · Неонды би']);
translations.set('Три шарнирные балерины в старой киноплёнке: средние частоты слева, бас в центре, высокие справа, ступенчатые позы и монохромный спектр рядом с надписями.',['Three jointed ballerinas in old film: mids on the left, bass in the center, highs on the right, stepped poses and monochrome spectrum next to the credits.','Ескі кинотаспаға түскен үш буынды балерина: орта жиіліктер сол жақта, бас ортада, жоғары жиіліктер оң жақта, сатылы қалыптар және жазулар жанындағы монохромды спектр.']);
const stockNames=new Set(['01-stage','02-sunset','03-walk','04-club','05-halo','06-hud','07-miami','08-avatar','08b-boombox','09-cassette','10-glitch','11-paper','12-prism','14-lake','15-christmas','16-snow-forest','17-backstage','18-electric','19-dark-waters','20-white-relief','21-amber-tunnel','22-silver-orbit','23-chrome-dj','24-turbine-corridor','25-night-drive','28-moonlit-resonance','29-alpine-resonance','30-storm-haze','31-mystic-candle','32-blue-rock','33-neon-hex','34-retro-lights','35-sunset-vinyl','36-crimson-vinyl','37-cyan-crowd','38-violet-orbit','39-santa-beat','40-digital-floor','41-alien-chamber','42-film-dolls','43-neon-dance','44-thunder-letters','45-beam-title','46-violet-tree']);
stockNames.add('82-storm-wave');
translations.set('82 · Штормовая волна',['82 · Storm Wave','82 · Дауылды толқын']);
translations.set('Грозовой фронт, ветер, волны и молнии на ударах баса.',['Storm front, wind, waves and lightning on bass hits.','Дауылды аспан, жел, толқындар және бас ырғағымен жарқылдайтын найзағай.']);
stockNames.add('83-echo-woods');
translations.set('83 · Эхо леса',['83 · Echo Woods','83 · Орман жаңғырығы']);
translations.set('Гранёные горы, хвойный лес и золотисто-голубой спектр по изгибу долины.',['Faceted mountains, fir trees and a gold-to-blue spectrum along the valley.','Қырлы таулар, қылқан жапырақты орман және аңғар бойындағы алтын-көк спектр.']);
stockNames.add('84-misty-valley');
translations.set('84 · Туманная долина',['84 · Misty Valley','84 · Тұманды аңғар']);
translations.set('Туман над хвойным лесом, мягкий ветер и светлый спектр в долине.',['Mist over the pines, a gentle breeze and a luminous spectrum in the valley.','Қылқан жапырақты орман үстіндегі тұман, самал жел және аңғардағы жарық спектр.']);
stockNames.add('85-lava-sound');
translations.set('85 · Звук лавы',['85 · Lava Sound','85 · Лава үні']);
translations.set('Поток лавы, клубы вулканического дыма и огненный спектр.',['Molten lava, volcanic smoke and a fiery spectrum.','Лава ағыны, жанартау түтіні және отты спектр.']);
stockNames.add('86-flora-beat');
translations.set('86 · Цветочный ритм',['86 · Flora Beat','86 · Гүл ырғағы']);
translations.set('Лепестки на ветру и розовый спектр по обе стороны стебля.',['Petals in the breeze and a rose spectrum on both sides of the stem.','Самалмен тербелетін күлтелер мен сабақтың екі жағындағы қызғылт спектр.']);
stockNames.add('87-terra-gold');
translations.set('87 · Золотой рельеф',['87 · Terra Gold','87 · Алтын бедер']);
translations.set('Золотой спектр на неподвижной дуге и живые линии рельефа.',['Golden spectrum on a fixed curve with flowing contours.','Тұрақты доғадағы алтын спектр және қозғалатын бедер сызықтары.']);
stockNames.add('88-neon-woods');
translations.set('88 · Неоновый лес',['88 · Neon Woods','88 · Неонды орман']);
translations.set('Светящиеся грибы, спектр вдоль тропы и мягкие вспышки на басах.',['Glowing mushrooms, a spectrum along the trail and gentle bass flashes.','Жарқыраған саңырауқұлақтар, соқпақ бойындағы спектр және бассқа сай жарық.']);
stockNames.add('89-neon-canyon');
translations.set('89 · Неоновый каньон',['89 · Neon Canyon','89 · Неонды шатқал']);
translations.set('Бирюзовый и розовый спектр на склонах ночного каньона.',['Turquoise and rose spectrum along the canyon slopes.','Түнгі шатқалдың беткейлеріндегі көгілдір және қызғылт спектр.']);
stockNames.add('90-aurora-beats');
translations.set('90 · Северное сияние',['90 · Aurora Beats','90 · Солтүстік шұғыласы']);
translations.set('Двенадцать переливов сияния и отражение спектра на льду.',['Twelve auroral forms and a spectrum reflected on ice.','Шұғыланың он екі түрі мен мұздағы спектр шағылысы.']);
stockNames.add('91-jungle-glow');
translations.set('91 · Сияние джунглей',['91 · Jungle Glow','91 · Джунгли шуағы']);
translations.set('Листья на ветру, водопад и спектр вдоль ручья.',['Leaves in the breeze, a waterfall and a spectrum along the stream.','Желмен тербелген жапырақтар, сарқырама және бұлақ бойындағы спектр.']);
stockNames.add('92-neon-cove');
translations.set('92 · Неоновая заводь',['92 · Neon Cove','92 · Неонды шығанақ']);
translations.set('Световой спектр и его отражение на воде.',['A luminous spectrum reflected on the water.','Жарық спектрі және оның судағы шағылысы.']);
stockNames.add('93-bamboo-zen');
translations.set('93 · Бамбуковая тропа',['93 · Bamboo Zen','93 · Бамбук соқпағы']);
translations.set('Бамбук на ветру, солнечные лучи и золотой спектр.',['Swaying bamboo, sunlight and a golden spectrum.','Желмен тербелген бамбук, күн сәулесі және алтын спектр.']);
stockNames.add('94-sakura-lake');
translations.set('94 · Озеро сакуры',['94 · Sakura Lake','94 · Сакура көлі']);
translations.set('Ветки на ветру, лепестки и отражение спектра на озере.',['Swaying branches, petals and a spectrum reflected in the lake.','Тербелген бұтақтар, күлтелер мен көлдегі спектр шағылысы.']);
stockNames.add('95-glow-meadow');
translations.set('95 · Светящаяся поляна',['95 · Glow Meadow','95 · Жарқыраған алаңқай']);
translations.set('Светлячки и цветы вдоль изогнутого спектра.',['Fireflies and flowers along a curved spectrum.','Иілген спектр бойындағы жарық қоңыздар мен гүлдер.']);
stockNames.add('96-hot-spring');
translations.set('96 · Горячий источник',['96 · Hot Spring','96 · Ыстық бұлақ']);
translations.set('Пар над светящейся водой и огненный спектр.',['Steam above glowing water and a fiery spectrum.','Жарқыраған су үстіндегі бу мен отты спектр.']);
stockNames.add('97-neon-summit');
translations.set('97 · Неоновая гора',['97 · Neon Summit','97 · Неонды тау']);
translations.set('Световые линии на склонах пульсируют в такт музыке.',['Light trails on the slopes pulse to the beat.','Тау баурайындағы жарық жолақтар музыкамен бірге соғады.']);
stockNames.add('98-neon-noel');
translations.set('98 · Новогодний город',['98 · Neon Noel','98 · Жаңа жылдық қала']);
translations.set('Неоновые вывески и ёлка в ритме музыки.',['Neon signs and a tree lit to the beat.','Неонды маңдайшалар мен музыка ырғағымен жанатын шырша.']);
stockNames.add('99-snow-globe');
translations.set('99 · Снежный шар',['99 · Snow Globe','99 · Қарлы шар']);
translations.set('Заснеженная деревня и спектр по дуге стеклянного шара.',['A snowy village and spectrum following the glass globe.','Қарлы ауыл және шыны шардың доғасындағы спектр.']);
stockNames.add('100-frost-pines');
translations.set('100 · Ледяной лес',['100 · Frost Pines','100 · Мұзды орман']);
translations.set('Лунный лес и отражение спектра на льду.',['Moonlit forest and a spectrum reflected on ice.','Айлы орман мен мұздағы спектр шағылысы.']);
stockNames.add('101-winter-woofer');
translations.set('101 · Зимняя колонка',['101 · Winter Bass','101 · Қысқы динамик']);
translations.set('Динамик на басах, боковые спектры и снег.',['Bass-driven speaker with side spectra and snow.','Бас ырғағындағы динамик, екі жақтағы спектр мен қар.']);
stockNames.add('102-ginger-cottage');
translations.set('102 · Пряничный домик',['102 · Gingerbread Cottage','102 · Зімбір үйшігі']);
translations.set('Пар над чашкой, дым из трубы и пастельный спектр.',['Hot cocoa, chimney smoke and a pastel spectrum.','Кеседен шыққан бу, мұржа түтіні мен пастель спектрі.']);
stockNames.add('103-spectrum-fir');
translations.set('103 · Ёлка-эквалайзер',['103 · Spectrum Fir','103 · Спектрлі шырша']);
translations.set('Музыкальные ветви, неподвижная звезда и основание.',['Frequency branches with a steady star and base.','Музыкалық бұтақтар мен тұрақты жұлдыз және тұғыр.']);
stockNames.add('104-prism-bauble');
translations.set('104 · Ёлочная игрушка',['104 · Prism Bauble','104 · Шырша ойыншығы']);
translations.set('Радужный спектр внутри стеклянной игрушки.',['A rainbow spectrum inside a glass ornament.','Шыны ойыншық ішіндегі кемпірқосақ спектрі.']);
stockNames.add('105-snow-hamlet');
translations.set('105 · Зимняя деревня',['105 · Winter Village','105 · Қысқы ауыл']);
translations.set('Снег, тёплые окна и огни праздничной ёлки.',['Snow, warm windows and festive tree lights.','Қар, жылы терезелер мен шырша шамдары.']);
stockNames.add('106-luminous-stag');
translations.set('106 · Светящийся олень',['106 · Luminous Stag','106 · Жарқыраған бұғы']);
translations.set('Олень в заснеженном лесу и двухцветный спектр.',['A glowing stag in a snowy forest with a two-tone spectrum.','Қарлы ормандағы бұғы мен қос түсті спектр.']);
stockNames.add('107-ice-fireworks');
translations.set('107 · Фейерверки на льду',['107 · Fireworks on Ice','107 · Мұздағы отшашу']);
translations.set('Редкие залпы на музыкальных акцентах и спектр на льду.',['Occasional fireworks on musical accents and a spectrum on ice.','Музыка ырғағындағы отшашу мен мұздағы спектр.']);
stockNames.add('108-midnight-castle');
translations.set('108 · Полночный замок',['108 · Midnight Castle','108 · Түнгі қамал']);
translations.set('Силуэт в центральном окне и спектр на каменной ограде.',['A silhouette in the central window and spectrum on the stone railing.','Ортаңғы терезедегі сұлба мен тас қоршаудағы спектр.']);
stockNames.add('109-starlit-fir');
translations.set('109 · Звёздная ёлка',['109 · Starlit Fir','109 · Жұлдызды шырша']);
translations.set('Световые ленты и звёзды в ритме музыки.',['Luminous ribbons and stars in time with music.','Музыка ырғағындағы жарық таспалар мен жұлдыздар.']);
stockNames.add('110-paper-winter');
translations.set('110 · Бумажная зима',['110 · Paper Winter','110 · Қағаз қыс']);
translations.set('Два бумажных оленя и спектр на снежном склоне.',['Two paper deer and a spectrum on the snow.','Қос қағаз бұғы мен қарлы беткейдегі спектр.']);
stockNames.add('111-rainbow-pasture');
translations.set('111 · Радужная долина',['111 · Rainbow Valley','111 · Кемпірқосақ аңғары']);
translations.set('Овцы на лугу и радужный спектр вдоль долины.',['Sheep in a meadow and a rainbow spectrum across the valley.','Жайылымдағы қойлар мен аңғар бойындағы түрлі түсті спектр.']);
stockNames.add('112-vector-canyon');
translations.set('112 · Векторный каньон',['112 · Vector Canyon','112 · Векторлық шатқал']);
translations.set('Тёплый спектр на склонах каньона.',['Warm spectrum on canyon slopes.','Шатқал беткейлеріндегі жылы спектр.']);
stockNames.add('113-firefly-grove');
translations.set('113 · Роща светлячков',['113 · Firefly Grove','113 · Жарқырауық қоңыздар тоғайы']);
translations.set('Светлячки и золотой спектр вдоль лесной тропы.',['Fireflies and a golden spectrum on the woodland trail.','Орман жолындағы жарқырауық қоңыздар мен алтын спектр.']);
stockNames.add('114-neon-oasis');
translations.set('114 · Неоновый оазис',['114 · Neon Oasis','114 · Неонды шұрат']);
translations.set('Сияющая вода и неоновые пальмы.',['Glowing water and neon palms.','Жарқыраған су мен неонды пальмалар.']);
stockNames.add('115-paper-autumn');
translations.set('115 · Бумажная осень',['115 · Paper Autumn','115 · Қағаз күз']);
translations.set('Листопад и олень на бумажных холмах.',['Falling leaves and a deer among paper hills.','Қағаз төбелердегі бұғы мен жапырақтар.']);
stockNames.add('116-terra-sound');
translations.set('116 · Волны рельефа',['116 · Terra Sound','116 · Жер бедерінің толқындары']);
translations.set('Музыкальные волны на светящихся хребтах.',['Music waves on luminous ridges.','Жарқыраған жоталардағы музыка толқындары.']);
stockNames.add('117-poly-peak');
translations.set('117 · Многогранный пик',['117 · Poly Peak','117 · Көпқырлы шың']);
translations.set('Гранёные горы и зеркальное озеро.',['Faceted mountains and a mirror lake.','Көпқырлы таулар мен айнадай көл.']);
stockNames.add('118-storm-beacon');
translations.set('118 · Штормовой маяк',['118 · Storm Beacon','118 · Дауылдағы маяк']);
translations.set('Вращающийся луч и прибой у скал.',['Rotating beam and breaking surf.','Айналмалы сәуле мен жартастағы толқындар.']);
for(const scene of NEW_SCENES)stockNames.add(scene.id);
function presetText(p,s){return stockNames.has(p.id)?tr(s):s;}
const statusFragments=[...translations.keys()].sort((a,b)=>b.length-a.length);
function translatedStatus(s){
 if(uiLanguage==='ru'||typeof s!=='string')return s;
 if(translations.has(s))return tr(s);
 const prefix=statusFragments.find(k=>s.startsWith(k)&&(/[: ]$/.test(k)||k==='Музыка готова'));
 if(!prefix)return s;
 let tail=s.slice(prefix.length);
 if(prefix==='Музыка готова'){
  const ending='. Выберите пресет и нажмите ▶.';
  if(tail.endsWith(ending)){let middle=tail.slice(0,-ending.length);const tempo=statusFragments.find(k=>k.startsWith(' · ')&&middle.startsWith(k));if(tempo)middle=tr(tempo)+middle.slice(tempo.length);return tr(prefix)+middle+tr(ending);}
 }
 if(prefix==='Видео сохранено: ')return tr(prefix)+tail;
 for(const ending of ['. Нажмите ▶ для повторной попытки.','. Нажмите ▶.','. Экспорт исходной музыки доступен.','. Предыдущая песня сохранена.','. Проверьте папку готовых видео.']){
  if(tail.endsWith(ending)){tail=tail.slice(0,-ending.length)+tr(ending);break;}
 }
 return tr(prefix)+tail;
}
translations.set('Назад',['Back','Артқа']);
translations.set('26 · Лунный дрифт',['26 · Moonlight drift','26 · Айлы дрифт']);
translations.set("Синий классический автомобиль на ночном повороте, луна, дым шин, объёмная геометрия, смена ракурсов, свет фар и тонкий музыкальный спектр.",['Blue classic coupe on a night bend, moon, tire smoke, dimensional geometry, changing camera angles, headlights and a thin audio spectrum.','Түнгі бұрылыстағы көк классикалық көлік, ай, шина түтіні, көлемді геометрия, ауыспалы ракурстар, фаралар және жіңішке музыкалық спектр.']);
translations.set('27 · Ночные строки',['27 · Midnight lyrics','27 · Түнгі жолдар']);
translations.set("Чёрный автомобиль в ночном городе, мокрый асфальт, отражения фар и вывесок, смена ракурсов, редактируемые строки LRC, тонкая музыкальная волна.",['Black sedan in a night city, wet asphalt, headlight and sign reflections, changing camera angles, editable LRC lyrics and a thin audio waveform.','Түнгі қаладағы қара көлік, дымқыл асфальт, фаралар мен маңдайшалардың шағылысы, ауыспалы ракурстар, өңделетін LRC жолдары және жіңішке музыкалық толқын.']);
translations.set('28 · Лунный резонанс',['28 · Moonlit resonance','28 · Айлы резонанс']);
translations.set("Тёмное лунное море, живое отражение луны, перспективное голубое кольцо спектра, расходящиеся волны, тонкая надпись и время.",['Dark moonlit sea, moving moon reflection, perspective blue spectrum ring, spreading ripples, thin caption and time.','Қараңғы айлы теңіз, айдың қозғалмалы шағылысы, перспективалық көгілдір спектр сақинасы, таралатын толқындар, жіңішке жазу және уақыт.']);
translations.set('29 · Горный резонанс',['29 · Alpine resonance','29 · Тау резонансы']);
translations.set("Горный пейзаж в сине-золотых сумерках, три органических световых контура спектра, локальные музыкальные вспышки, частицы и две тонкие надписи.",['Mountain landscape in blue and golden twilight, three organic luminous spectrum contours, local musical flashes, particles and two thin captions.','Көк және алтын түсті ымырттағы тау көрінісі, үш жарық спектр контуры, жергілікті музыкалық жарқылдар, бөлшектер және екі жіңішке жазу.']);
translations.set('30 · Грозовая дымка',['30 · Storm haze','30 · Найзағайлы тұман']);
translations.set('Тёмно-синяя облачная дымка, локальные голубые вспышки под музыку, объёмный тёмный знак и редактируемая надпись с подсветкой.',['Dark blue cloud haze, local cyan musical flashes, dimensional dark emblem and editable backlit title.','Қою көк бұлтты тұман, музыкаға сай көгілдір жарқылдар, көлемді қараңғы белгі және жарықтандырылған өңделетін жазу.']);
translations.set('31 · Мистическая свеча',['31 · Mystic candle','31 · Тылсым майшам']);
translations.set('Горящая свеча на металлическом подсвечнике, полутёмная комната, город за окном, движущиеся облака, голубые молнии, пыль и редактируемый текст.',['Burning candle on a metal holder, dim room, distant city, moving clouds, blue lightning, dust and editable title.','Металл шамдалдағы жанып тұрған майшам, күңгірт бөлме, терезе сыртындағы қала, қозғалатын бұлттар, көгілдір найзағай, шаң және өңделетін жазу.']);
translations.set('Обновить список визуализаций',['Refresh visualizations','Визуализациялар тізімін жаңарту']);
translations.set('Платная визуализация',['Premium visualization','Ақылы визуализация']);
translations.set('Покупка пока недоступна.',['Purchasing is not available yet.','Сатып алу әзірге қолжетімсіз.']);
translations.set('32 · Синий рок',['32 · Blue rock','32 · Көк рок']);
translations.set('33 · Неоновый резонанс',['33 · Neon resonance','33 · Неондық резонанс']);
translations.set('34 · Ретро-огни',['34 · Retro lights','34 · Ретро шамдар']);
translations.set('35 · Летний винил',['35 · Summer vinyl','35 · Жазғы винил']);
translations.set('36 · Алый винил',['36 · Crimson vinyl','36 · Алқызыл винил']);
translations.set('Подготовка графики винила…',['Preparing vinyl artwork…','Винил графикасы дайындалуда…']);
translations.set('37 · Бирюзовый концерт',['37 · Cyan concert','37 · Көгілдір концерт']);
translations.set('38 · Фиолетовая орбита',['38 · Violet orbit','38 · Күлгін орбита']);
translations.set('40 · Цифровой резонанс',['40 · Digital Resonance','40 · Цифрлық резонанс']);
translations.set('Белый спектр с голубыми цифровыми искажениями, тёмный фактурный пол, музыкальные отражения, название и таймер.',['White spectrum with blue digital distortion, a dark textured floor, music-reactive reflections, title and timer.','Көк цифрлық бұрмалануы бар ақ спектр, қараңғы бедерлі еден, музыкаға жауап беретін шағылысулар, атау және таймер.']);
translations.set('39 · Санта на бите',['39 · Santa on the beat','39 · Ырғақтағы Санта']);
translations.set('Лейбл',['Label','Лейбл']);
translations.set('Дата выпуска',['Release date','Шығарылған күні']);
translations.set('Список треков',['Tracklist','Тректер тізімі']);
translations.set('Неоновый перспективный коридор, зеркальные голубые спектральные панели, розовая шестиугольная рамка с диджеем и две золотистые надписи.',['Neon perspective corridor, mirrored cyan spectrum panels, pink hexagonal DJ frame and two golden captions.','Неонды перспективалы дәліз, айнадай көгілдір спектр панельдері, диджейі бар қызғылт алтыбұрыш және екі алтын түсті жазу.']);
translations.set('Сине-голубой портрет рок-гитариста, концертные прожекторы, технические сетки и полупрозрачные блоки, тонкая музыкальная волна, имя исполнителя и название песни.',['Blue concert portrait of a rock guitarist, stage lights, technical grids and translucent blocks, thin music trace, artist and song title.','Рок гитаристінің көк концерттік портреті, сахна жарықтары, техникалық торлар, мөлдір блоктар, жіңішке музыкалық толқын және ән атауы.']);
for(const [ru,en,kk] of [
 ['Необязательно','Optional','Міндетті емес'],['Отмена','Cancel','Бас тарту'],['Продолжить','Continue','Жалғастыру'],
 ['Новая работа','New project','Жаңа жұмыс'],['Открыть проект','Open project','Жобаны ашу'],
 ['Выключение компьютера','Shut down computer','Компьютерді өшіру'],
 ['Громкость: ','Volume: ','Дыбыс деңгейі: ']
])if(!translations.has(ru))translations.set(ru,[en,kk]);
for(const e of NEW_SCENES)translations.set(e.ru,[e.en,e.kk]);
translations.set("Японская тушь, красное солнце, независимые ветви и цветы, летящие лепестки и каллиграфический спектр.",["Japanese ink, red sun, independent blossom branches, drifting petals and calligraphic spectrum.", "Жапон сиясы, қызыл күн, бөлек бұтақтар, күлте және каллиграфиялық спектр."]);
translations.set("Винтажный кинопроектор, вращающаяся бобина, тёплый свет, летящая пыль и золотой эквалайзер.",["Vintage film projector, spinning reel, warm beam, drifting dust and golden spectrum.", "Көне кинопроектор, айналатын таспа, жылы жарық, шаң және алтын спектр."]);
translations.set("Лунный лес, серебристый волк с мягкими движениями головы и шерсти, голубой спектр.",["Moonlit forest, silver wolf with gentle head and fur motion, blue spectrum.", "Айлы орман, басы мен жүні баяу қозғалатын қасқыр, көк спектр."]);
translations.set("Серебристый восточный дракон, плавное движение головы и дымных прядей, ледяной спектр.",["Silver eastern dragon, gently moving head and smoky wisps, icy spectrum.", "Күміс айдаһар, бас пен түтіннің баяу қозғалысы, мұзды спектр."]);
translations.set("Разрушенная планета с раскалёнными трещинами, независимые вращающиеся осколки и красный спектр.",["Fractured planet with molten cracks, independently rotating debris and red spectrum.", "Жарылған ғаламшар, балқыған жарықтар, бөлек айналатын сынықтар, қызыл спектр."]);
translations.set("Катана, отражающий пол, ветви сакуры, отдельные цветы и лепестки, спектр вдоль лезвия.",["Katana, reflective floor, cherry branches, individual flowers and petals, blade spectrum.", "Катана, шағылысқан еден, сакура бұтақтары, гүлдер мен жүздегі спектр."]);
translations.set("Лунные горы, движущиеся облака, живые отражения на воде и голубой горный спектр.",["Moonlit mountains, moving clouds, animated water reflections and blue mountain spectrum.", "Айлы таулар, қозғалатын бұлттар, судағы шағылыс және көк спектр."]);
translations.set("Женский профиль, плавные серебристые ленты вокруг головы и кольцевой спектр.",["Woman in profile, flowing silver ribbons around her head and circular spectrum.", "Әйел бейнесі, баяу қозғалатын күміс таспалар және шеңбер спектрі."]);
translations.set("Самурай на фоне красного солнца, движение одежды, шарфа и травы, спектр тушью.",["Samurai under a red sun, moving cloth, scarf and grass, ink spectrum.", "Қызыл күн астындағы самурай, қозғалатын киім, шарф, шөп және сия спектрі."]);
translations.set("Аниме-девушка в наушниках SONOMOTION, движение волос, моргание и фиолетовый спектр.",["Anime woman with SONOMOTION headphones, flowing hair, blinking and violet spectrum.", "SONOMOTION құлаққапты аниме қыз, қозғалатын шаш, көз қағуы және күлгін спектр."]);
translations.set("Тории над озером, качающиеся фонари, отражения, ветви сакуры и дальний спектр.",["Torii over a lake, bobbing lanterns, reflections, cherry branches and distant spectrum.", "Көл үстіндегі тории, тербелген шамдар, шағылыс, сакура және алыс спектр."]);
translations.set("Диджейский пульт с вращающимися дисками и независимыми музыкальными огнями кнопок, дальний спектр.",["DJ controller with spinning jog wheels, independent audio-reactive buttons and distant spectrum.", "Айналатын дискілі диджей пульті, музыкаға жауап беретін түймелер және алыс спектр."]);
translations.set("Оригинальное вымышленное купе, неоновый мокрый город, музыкальные огни автомобиля и окон, розовый спектр.",["Original fictional coupe, wet neon city, reactive car lights, changing windows and pink spectrum.", "Ойдан шығарылған купе, неонды ылғал қала, автокөлік шамдары, терезелер және қызғылт спектр."]);
translations.set("Дождливое стекло, стекающие капли, мягко мерцающие тёплые фонари и прохладный спектр.",["Rain on glass, sliding droplets, gently flickering warm lanterns and cool spectrum.", "Жаңбырлы әйнек, аққан тамшылар, жылы шамдар және салқын спектр."]);
translations.set("Алая роза с качающимися листьями, вращающееся световое кольцо, падающие лепестки и красный спектр.",["Crimson rose with swaying leaves, rotating light ring, falling petals and red spectrum.", "Алқызыл раушан, тербелген жапырақтар, айналған жарық шеңбері және қызыл спектр."]);
translations.set('Список визуализаций обновлён.',['Visualization list refreshed.','Визуализациялар тізімі жаңартылды.']);
translations.set('Японская эстетика',['Japanese aesthetic','Жапон эстетикасы']);
translations.set('Фэнтези и космос',['Fantasy and space','Фэнтези және ғарыш']);
translations.set('Природа и животные',['Nature and animals','Табиғат және жануарлар']);
translations.set('Абстракция и частицы',['Abstract and particles','Абстракция және бөлшектер']);

for(const [label,en,kk] of [
 ['Аппаратное ускорение OpenGL ES (WebGL 2)','OpenGL ES acceleration (WebGL 2)','OpenGL ES жеделдетуі (WebGL 2)'],
 ['Кодирование видео','Video encoding','Бейнені кодтау'],
 ['Автоматически','Automatic','Автоматты түрде'],
 ['Потоки кодирования на CPU','CPU encoding threads','CPU кодтау ағындары'],
 ['Потоки фильтра при работе с GPU','Filter threads with GPU','GPU қолданғандағы сүзгі ағындары'],
 ['Потоки CPU при экспорте','Export CPU threads','Экспорттағы CPU ағындары'],
 ['Экономно','Low load','Үнемді'],
 ['Высокая скорость','High speed','Жоғары жылдамдық'],
 ['Видеокарта приложения','Application GPU','Қолданба бейнекартасы'],
 ['Выбрать в Windows','Choose in Windows','Windows жүйесінде таңдау'],
 ['Обычный предпросмотр','Standard preview','Қалыпты алдын ала қарау'],
 ['WebGL 2 недоступен. Обычный предпросмотр.','WebGL 2 unavailable. Standard preview.','WebGL 2 қолжетімсіз. Қалыпты алдын ала қарау.'],
 ['WebGL 2 готов к масштабированию предпросмотра','WebGL 2 ready for preview scaling','WebGL 2 алдын ала қарауды масштабтауға дайын'],
 ['Изменение режима CPU вступит в силу после перезапуска.','CPU mode changes take effect after restart.','CPU режимі қайта іске қосқаннан кейін өзгереді.']
])translations.set(label,[en,kk]);
const staticLocale=[];
function initStaticLocale(){
 for(const selector of ['.brand small','#newProject','#openLib','#videoQuality option','.side-title h2','#catalogAll','#catalogCategories','.section-title','.preview-title .eyebrow','.settings .eyebrow','#chooseMusic','#export','#cancel','#chooseOut','#openOut','#preferencesTitle','#languageLabel','#themeLabel','#uiTheme option','#hardwareLabel','#hardwareMode option','#hardwareHint','#glLabel','#encoderLabel','#threadsLabel','#gpuLabel','#gpuSettings','#cpuMode option','#encoderMode option','#soundLabel','#shutdownLabel','#shutdownHint','#shortcutsLabel','#openShortcuts','#updateLabel','#checkUpdates','#aboutLabel','#openAbout','#shortcutTitle','#resetShortcuts','#aboutTitle','#aboutDeveloper','#aboutLicenses','#shutdownTitle','#cancelShutdown','#confirmCancel','#confirmAccept']){
  for(const el of document.querySelectorAll(selector))staticLocale.push([el,'textContent',el.textContent]);
 }
 for(const id of ['openSettings','closeSettings','refresh','preview','play','seek','volumeSlider','fullPreview','snapshot','closeShortcuts','closeAbout']){
  const el=$(id);for(const attr of ['title','aria-label'])if(el.hasAttribute(attr))staticLocale.push([el,attr,el.getAttribute(attr)]);
 }
}
const photoLabels={
 disc:['Центр пластинки','Record label','Пластинка ортасы'],
 right:['Правая панель','Right panel','Оң жақ панель'],
 behind:['Фото за диском','Behind the record','Диск артындағы фото'],
 sky:['Фон над горизонтом','Above the horizon','Көкжиек үстіндегі фон'],
 blur:['Размытый фон','Blurred background','Бұлыңғыр фон'],
 stage:['Фон концерта','Concert backdrop','Концерт фоны'],
 background:['Фон кадра','Full background','Кадр фоны'],
 display:['Фото на экране','Screen image','Экрандағы фото'],
 avatar:['Фото в круге','Circular photo','Шеңбердегі фото'],
 hud:['Обложка в рамке','Framed cover','Жақтаудағы фото'],
 player:['Фото на магнитоле','Boombox photo','Магнитоладағы фото'],
 cover:['Обложка','Cover','Мұқаба'],
 sleeve:['Конверт пластинки','Record sleeve','Пластинка қабы'],
 wide:['Широкое фото','Wide photo','Кең фото'],
 hex:['Шестиугольник','Hexagon','Алтыбұрыш']
};
function updatePhotoGuides(){
 if(!selected)return;
 const lang=uiLanguage==='en'?1:uiLanguage==='kk'?2:0;
 const [w,h]=dims();
 for(const group of $('fields').querySelectorAll('[data-guide]')){
  const id=group.dataset.guide,f=selected.images?.find(v=>v.id===id);
  if(!f)continue;
  const targets=photoTargets(selected,id,w,h);
  const name=photoLabels[targets[0].role]?.[lang]??presetText(selected,f.label);
  group.querySelector('.photo-name').textContent=name;
  const unit=['пикс.','px','пикс.'][lang];
  const values=[...new Set(targets.map(t=>t.width+' × '+t.height))].join(' / ');
  const size=group.querySelector('.photo-size');
  size.textContent='≈ '+values+' '+unit;
  const note=group.querySelector('.photo-note');
  const round=targets.some(t=>t.shape==='circle'||t.shape==='hex');
  const panel=['right','behind'].includes(targets[0].role);
  note.textContent=round?['Лицо лучше разместить в центре','Keep faces in the centre','Бетті ортаға орналастырыңыз'][lang]:
   panel?['Диск закроет часть фото слева','The record covers part of the left side','Диск фотоның сол жағын жартылай жабады'][lang]:'';
  note.hidden=!note.textContent;
  for(const button of group.querySelectorAll('[data-field-action]')){
   button.setAttribute('aria-label',tr(button.dataset.fieldAction==='choose'?'Выбрать: ':'Убрать: ')+name);
   button.setAttribute('aria-describedby',size.id+(note.hidden?'':' '+note.id));
  }
 }
}
function photoHeading(l,f,index){
 l.dataset.guide=f.id;
 const title=document.createElement('div'),name=document.createElement('strong'),size=document.createElement('small'),note=document.createElement('small');
 title.className='photo-heading';name.className='photo-name';size.className='photo-size';note.className='photo-note';
 size.id='photo-size-'+index;note.id='photo-note-'+index;
 title.append(name,size);l.append(title,note);
}
function localizeFields(){
 for(const el of $('fields').querySelectorAll('[data-ui-text],[data-ui-placeholder],[data-ui-title]')){
  if(el.dataset.uiText!==undefined)el.textContent=tr(el.dataset.uiText);
  if(el.dataset.uiPlaceholder!==undefined)el.placeholder=tr(el.dataset.uiPlaceholder);
  if(el.dataset.uiTitle!==undefined)el.title=tr(el.dataset.uiTitle);
 }
 for(const el of $('fields').querySelectorAll('[data-field-action]'))el.setAttribute('aria-label',tr(el.dataset.fieldAction==='choose'?'Выбрать: ':'Убрать: ')+(selected?presetText(selected,el.dataset.fieldLabel):el.dataset.fieldLabel));
 updatePhotoGuides();
 if(!$('fields').children.length&&$('fields').textContent)$('fields').textContent=tr(selected?'В этом пресете нет редактируемых полей.':'Нет визуализаций');
}
function applyPreferences(value){
 uiLanguage=['ru','en','kk'].includes(value?.language)?value.language:'ru';
 uiTheme=value?.theme==='light'?'light':'dark';
 document.documentElement.lang=uiLanguage;document.documentElement.dataset.theme=uiTheme;
 $('uiLanguage').value=uiLanguage;$('uiTheme').value=uiTheme;
 for(const [el,attr,source] of staticLocale){if(attr==='textContent')el.textContent=tr(source);else el.setAttribute(attr,tr(source));}
 if(selected){$('sceneName').textContent=presetText(selected,selected.name);$('description').textContent=presetText(selected,selected.description||'');}
 else $('sceneName').textContent=tr(all.length?'Загрузка…':'Нет визуализаций');
 if(!musicFile)$('trackFile').textContent=tr('Выберите аудиофайл');
 for(const button of $('catalog').querySelectorAll('button[data-id]')){const p=all.find(x=>x.id===button.dataset.id);if(p){const label=button.querySelector('span');label.textContent=presetText(p,p.name);label.title=label.textContent;syncPresetAccess(button,p);}}
 renderStore();localizeFields();status(lastStatus,lastStatusError);syncPreviewVolume();updateEstimate();localizeCategories();renderShortcuts();
 $('preferencesStatus').textContent='';
 hardwareStatus();
}
function status(s,error=false){lastStatus=s;lastStatusError=error;const display=translatedStatus(s);$('status').textContent=display;$('status').title=display;$('status').className=error?'error':'';}
function playbackClock(t){return fmtTime(t);}
function tempoDescription(d){
 const reliable=x=>x&&x.confidence>=.65&&Number.isFinite(x.bpm)&&x.bpm>0;
 const sections=d.tempoSections?.sections?.filter(reliable)||[];
 const values=sections.flatMap(x=>x.trend?[3600/x.trend.startPeriodFrames,3600/x.trend.endPeriodFrames]:x.change?[3600/x.change.beforePeriodFrames,3600/x.change.afterPeriodFrames]:Array.isArray(x.changes)?x.changes.flatMap(c=>[3600/c.beforePeriodFrames,3600/c.afterPeriodFrames]):[x.bpm]).filter(Number.isFinite);
 if(values.length>1){const lo=Math.min(...values),hi=Math.max(...values);if(hi-lo>=10||sections.some(x=>x.trend||x.change||x.changes?.length))return ' · Темп меняется: около '+Math.round(lo)+'–'+Math.round(hi)+' BPM';}
 if(reliable(d.tempo))return ' · Темп около '+Math.round(d.tempo.bpm)+' BPM';
 if(values.length)return ' · Темп на отдельных участках: около '+Math.round(values.reduce((a,b)=>a+b,0)/values.length)+' BPM';
 return '';
}
function progress(v){$('progressBox').hidden=v===null;$('progress').value=v||0;}
async function api(path,body,signal){let opt=body===undefined?{}:{method:'POST',headers:{'X-MVS-Token':info.token},body};if(signal)opt.signal=signal;let r=await fetch(path,opt);let j=await r.json();if(!r.ok)throw Object.assign(Error(j.error||`HTTP ${r.status}`),{code:j.code});return j;}
function url(path,q){return path+'?'+new URLSearchParams(q)}
// Bound individual local API waits with budgets appropriate to the operation.
// A timeout on a mutating request is an unknown outcome, never a retry.
async function libraryRequest(path,body,timeout,message){
 const controller=new AbortController();let timer;
 const deadline=new Promise((resolve,reject)=>{
  timer=setTimeout(()=>{reject(Error(message));controller.abort();},timeout);
 });
 try{return await Promise.race([api(path,body,controller.signal),deadline]);}
 finally{clearTimeout(timer);}
}
// The local server uses a different port at each launch, so persist only
// the two existing output choices in its private application directory.
function outputSettingsWriter(send,onError){
 let pending=null,running=false;
 return async function save(value){
  pending=value;
  if(running)return;
  running=true;
  try{
   while(pending){
    const next=pending;pending=null;
    try{await send(next)}catch(e){if(!pending)onError(e);}
   }
  }finally{running=false;}
 };
}
const saveOutputSettings=outputSettingsWriter(async value=>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{await api(url('/api/output-settings',value),new Blob(),controller.signal)}
 finally{clearTimeout(timer);}
},()=>status('Не удалось сохранить формат и разрешение. Текущий экспорт доступен.',true));
const savePreferences=outputSettingsWriter(async value=>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{await api(url('/api/ui-preferences',value),new Blob(),controller.signal)}
 finally{clearTimeout(timer);}
},()=>{$('preferencesStatus').textContent=tr('Не удалось сохранить настройки.');});

let lastPreviewVolume=null;
const savePreviewVolume=outputSettingsWriter(async value=>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{await api(url('/api/preview-volume',value),new Blob(),controller.signal);}
 finally{clearTimeout(timer);}
},()=>{lastPreviewVolume=null;status('Не удалось сохранить настройки.',true);});
function rememberPreviewVolume(){
 if(!info)return;
 const value=Math.round(audio.volume*100);
 if(value===lastPreviewVolume)return;
 lastPreviewVolume=value;void savePreviewVolume({volume:value});
}
function restorePreviewVolume(value){
 const stored=Number.isInteger(value)&&value>=0&&value<=100?value:50;
 // A user adjustment while loading the initial info takes precedence.
 if(audio.volume!==.5){lastPreviewVolume=stored;rememberPreviewVolume();return;}
 lastPreviewVolume=stored;audio.volume=stored/100;syncPreviewVolume();
}
function confirmAction(title,message){
 const dialog=$('confirmDialog');if(dialog.open)return Promise.resolve(false);
 $('confirmTitle').textContent=tr(title);$('confirmMessage').textContent=tr(message);
 dialog.returnValue='cancel';
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'),{once:true});
  dialog.showModal();$('confirmCancel').focus({preventScroll:true});
 });
}
const shortcutDefinitions=[["play","Воспроизведение / пауза","Space"],["back","Перемотка на 5 секунд назад","ArrowLeft"],["forward","Перемотка на 5 секунд вперёд","ArrowRight"],["volumeUp","Увеличить громкость","ArrowUp"],["volumeDown","Уменьшить громкость","ArrowDown"],["mute","Выключить / включить звук","KeyM"],["fullscreen","Полноэкранный предпросмотр","F11"],["exitFullscreen","Выход из полноэкранного режима","Escape"],["music","Добавить музыку","Ctrl+KeyM"],["export","Создать видео","Ctrl+KeyE"],["undo","Отменить изменение","Ctrl+KeyZ"],["redo","Вернуть изменение","Ctrl+Shift+KeyZ"],["save","Сохранить проект","Ctrl+KeyS"],["open","Открыть проект","Ctrl+KeyO"],["new","Новый проект","Ctrl+KeyN"]];
const defaultShortcuts=Object.freeze({"play":"Space","back":"ArrowLeft","forward":"ArrowRight","volumeUp":"ArrowUp","volumeDown":"ArrowDown","mute":"KeyM","fullscreen":"F11","exitFullscreen":"Escape","music":"Ctrl+KeyM","export":"Ctrl+KeyE","undo":"Ctrl+KeyZ","redo":"Ctrl+Shift+KeyZ","save":"Ctrl+KeyS","open":"Ctrl+KeyO","new":"Ctrl+KeyN"});
let advanced={hardware:'auto',webgl:false,encoder:'auto',threads:'auto',sound:false,shortcuts:{...defaultShortcuts}},capturingShortcut=null,shutdownTimer=null,shutdownRequested=false;
function shortcutValid(value){return typeof value==='string'&&/^(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2])|Space|Arrow(?:Up|Down|Left|Right)|Escape|Home|End|PageUp|PageDown|Insert|Delete|Backspace)$/.test(value)&&!['Alt+F4','Ctrl+Alt+Delete','Ctrl+Shift+Escape','Ctrl+KeyW','Ctrl+KeyR','Ctrl+F4','F5'].includes(value);}
function shortcutValue(e){if(e.metaKey||e.isComposing||e.code==='Unidentified')return null;const value=(e.ctrlKey?'Ctrl+':'')+(e.altKey?'Alt+':'')+(e.shiftKey?'Shift+':'')+e.code;return shortcutValid(value)?value:null;}
function shortcutLabel(value){return value.replace(/Key([A-Z])/g,'$1').replace(/Digit([0-9])/g,'$1').replace('ArrowLeft','←').replace('ArrowRight','→').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('Escape','Esc').replaceAll('+',' + ');}
function renderShortcuts(){
 const root=$('shortcutList');root.replaceChildren();
 for(const [id,label] of shortcutDefinitions){const row=document.createElement('div'),name=document.createElement('span'),button=document.createElement('button');row.className='preference-row shortcut-row';name.textContent=tr(label);button.type='button';button.className='secondary';button.dataset.shortcut=id;button.textContent=capturingShortcut===id?tr('Нажмите новую комбинацию'):shortcutLabel(advanced.shortcuts[id]);button.onclick=()=>{capturingShortcut=id;$('shortcutStatus').textContent='';renderShortcuts();root.querySelector('[data-shortcut="'+id+'"]').focus();};row.append(name,button);root.append(row);}
}
const saveAdvanced=outputSettingsWriter(async value=>{await libraryRequest('/api/advanced-preferences',JSON.stringify(value),10000,'Не удалось сохранить настройки.');},()=>{$('preferencesStatus').textContent=tr('Не удалось сохранить настройки.');$('shortcutStatus').textContent=tr('Не удалось сохранить настройки.');});
function restoreAdvanced(value){const keys=value?.shortcuts;if(keys&&Object.keys(defaultShortcuts).every(k=>shortcutValid(keys[k]))&&new Set(Object.values(keys)).size===15)advanced.shortcuts={...keys};advanced.hardware=value?.hardware==='cpu'?'cpu':'auto';advanced.sound=value?.sound===true;
 advanced.webgl=value?.webgl===true;
 advanced.encoder=value?.encoder||'auto';advanced.threads=value?.threads||'auto';
 $('encoderMode').value=advanced.encoder;$('cpuMode').value=advanced.threads;
 $('gpuRow').hidden=!desktopBridge;
 syncHardware();$('hardwareMode').value=advanced.hardware;$('exportSound').checked=advanced.sound;$('shutdownAfter').disabled=!desktopBridge;renderShortcuts();}
function rememberAdvanced(){if(info)void saveAdvanced({webgl:advanced.webgl,encoder:advanced.encoder,threads:advanced.threads,hardware:advanced.hardware,sound:advanced.sound,shortcuts:{...advanced.shortcuts}});}
$('hardwareMode').onchange=()=>{advanced.hardware=$('hardwareMode').value;syncHardware();rememberAdvanced();};
$('encoderMode').onchange=()=>{advanced.encoder=$('encoderMode').value;hardwareStatus();rememberAdvanced();};
$('cpuMode').onchange=()=>{advanced.threads=$('cpuMode').value;hardwareStatus();rememberAdvanced();};
$('glMode').onchange=()=>{advanced.webgl=$('glMode').checked;syncHardware();rememberAdvanced();};
$('gpuSettings').onclick=()=>desktopBridge?.postMessage('open-graphics-settings');
$('exportSound').onchange=()=>{advanced.sound=$('exportSound').checked;rememberAdvanced();};
let preferencesPage='main',preferencesMainScroll=0;
function showPreferencesPage(page,focus=true){
 const scroll=$('preferencesScroll'),previous=preferencesPage;
 if(previous==='main'&&page!=='main')preferencesMainScroll=scroll.scrollTop;
 capturingShortcut=null;preferencesPage=page;
 for(const [name,section,title] of [['main','preferencesMain','preferencesTitle'],['shortcuts','shortcutDialog','shortcutTitle'],['about','aboutDialog','aboutTitle']]){
  $(section).hidden=name!==page;$(title).hidden=name!==page;
  if(name===page)$('preferences').setAttribute('aria-labelledby',title);
 }
 $('closeShortcuts').hidden=page!=='shortcuts';$('closeAbout').hidden=page!=='about';
 if(page==='shortcuts'){renderShortcuts();$('shortcutStatus').textContent='';}
 scroll.scrollTop=page==='main'&&previous!=='main'?preferencesMainScroll:0;
 if(focus){const target=page==='shortcuts'?'closeShortcuts':page==='about'?'closeAbout':previous==='shortcuts'?'openShortcuts':previous==='about'?'openAbout':'closeSettings';$(target).focus({preventScroll:true});}
}
$('openShortcuts').onclick=()=>showPreferencesPage('shortcuts');
$('closeShortcuts').onclick=()=>showPreferencesPage('main');
$('resetShortcuts').onclick=()=>{capturingShortcut=null;advanced.shortcuts={...defaultShortcuts};renderShortcuts();rememberAdvanced();$('shortcutStatus').textContent='';};
$('checkUpdates').onclick=()=>{$('preferencesStatus').textContent=tr('Источник обновлений пока не настроен.');};
$('openAbout').onclick=()=>{$('aboutVersion').textContent=tr('Версия: ')+(info?.version||'0.2');showPreferencesPage('about');};
$('closeAbout').onclick=()=>showPreferencesPage('main');
$('shutdownAfter').onchange=async()=>{if($('shutdownAfter').checked&&!await confirmAction('Выключение компьютера','Выключить компьютер после следующего успешного экспорта?'))$('shutdownAfter').checked=false;};
$('cancelShutdown').onclick=()=>{clearInterval(shutdownTimer);shutdownTimer=null;$('shutdownDialog').close();};
$('shutdownDialog').addEventListener('cancel',()=>{clearInterval(shutdownTimer);shutdownTimer=null;});
function finishExportNotification(){
 if(advanced.sound&&desktopBridge)desktopBridge.postMessage('export-complete-sound');
 if(shutdownRequested&&desktopBridge){shutdownRequested=false;let remaining=30;$('shutdownDialog').showModal();const display=()=>{$('shutdownCountdown').textContent=tr('Выключение через ')+remaining+tr(' сек.');};display();shutdownTimer=setInterval(()=>{remaining--;display();if(remaining<=0){clearInterval(shutdownTimer);shutdownTimer=null;$('shutdownDialog').close();desktopBridge.postMessage('shutdown-after-export');}},1000);}
}
function clickControl(id){const el=$(id);if(!el.disabled)el.click();}
function runShortcut(id){switch(id){
 case 'play':clickControl('play');break;case 'back':seekPreview(audio.currentTime-5,true);break;case 'forward':seekPreview(audio.currentTime+5,true);break;
 case 'volumeUp':audio.volume=Math.min(1,audio.volume+.05);break;case 'volumeDown':audio.volume=Math.max(0,audio.volume-.05);break;case 'mute':audio.muted=!audio.muted;break;
 case 'fullscreen':void toggleFullscreen();break;case 'exitFullscreen':if(document.fullscreenElement)void document.exitFullscreen();break;case 'music':clickControl('chooseMusic');break;case 'export':clickControl('export');break;
 case 'undo':undoEdit(false);break;case 'redo':undoEdit(true);break;case 'save':void saveProject();break;case 'open':clickControl('projectFile');break;case 'new':clickControl('newProject');break;}}
document.addEventListener('keydown',e=>{
 if($('preferences').open&&preferencesPage==='shortcuts'&&capturingShortcut){if(['Control','Alt','Shift','Meta'].includes(e.key))return;e.preventDefault();e.stopPropagation();const value=shortcutValue(e);if(!value){$('shortcutStatus').textContent=tr('Недопустимая комбинация.');return;}if(Object.entries(advanced.shortcuts).some(([k,v])=>k!==capturingShortcut&&v===value)){$('shortcutStatus').textContent=tr('Эта комбинация уже занята.');return;}advanced.shortcuts={...advanced.shortcuts,[capturingShortcut]:value};capturingShortcut=null;renderShortcuts();rememberAdvanced();$('shortcutStatus').textContent='';return;}
 if(e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]'))return;
 const value=shortcutValue(e),id=Object.keys(advanced.shortcuts).find(k=>advanced.shortcuts[k]===value);if(!id)return;
 if(e.target?.closest?.('input:not([type=range]):not([type=checkbox]),textarea,[contenteditable="true"]')&&(!['undo','redo'].includes(id)||(!e.ctrlKey&&!e.altKey)))return;
 if(e.target?.closest?.('button,select,input[type=range],input[type=checkbox]')&&!e.ctrlKey&&!e.altKey&&['play','back','forward','volumeUp','volumeDown'].includes(id))return;
 if(e.repeat&&!['back','forward','volumeUp','volumeDown'].includes(id)){e.preventDefault();return;}
 e.preventDefault();runShortcut(id);
},true);

function rememberPreferences(){
 const value={language:$('uiLanguage').value,theme:$('uiTheme').value};
 applyPreferences(value);if(info)void savePreferences(value);
}
$('openSettings').onclick=()=>{if(!$('preferences').open){showPreferencesPage('main',false);preferencesMainScroll=0;$('preferencesScroll').scrollTop=0;$('preferences').showModal();$('closeSettings').focus({preventScroll:true});}};
$('closeSettings').onclick=()=>$('preferences').close();
$('preferences').addEventListener('cancel',e=>{if(preferencesPage!=='main'){e.preventDefault();showPreferencesPage('main');}});
$('preferences').addEventListener('close',()=>{if($('preferences').open)return;for(const v of $('storeItems').querySelectorAll('video'))v.pause();showPreferencesPage('main',false);preferencesMainScroll=0;$('preferencesScroll').scrollTop=0;$('openSettings').focus({preventScroll:true});});
$('uiLanguage').onchange=rememberPreferences;$('uiTheme').onchange=rememberPreferences;
function rememberOutputSettings(){
 if(info&&!exporting)void saveOutputSettings({aspect:$('aspect').value,resolution:$('res').value,fps:$('fps').value,quality:$('videoQuality').value});
}
function restoreOutputSettings(value){
 if(['landscape','portrait','square','social'].includes(value?.aspect))$('aspect').value=value.aspect;
 if(['720','1080'].includes(value?.resolution))$('res').value=value.resolution;
 if(['30','60'].includes(value?.fps))$('fps').value=value.fps;
 if(['standard','high','maximum'].includes(value?.quality))$('videoQuality').value=value.quality;
}
let choosingOutputFolder=false,openingOutputFolder=false;
function showOutputFolder(path){
 $('outputPath').textContent=path||'';
 $('outputPath').title=path||'';
 $('openOut').title=path||'';
}
async function applyOutputFolder(path){
 try{
  if(path){
   const result=await libraryRequest('/api/output-folder',JSON.stringify({path}),30000,'Не получено подтверждение выбора папки. Проверьте текущую папку.');
   info.output=result.output;showOutputFolder(info.output);
   status('Папка сохранения видео изменена.');
  }
 }catch(e){
  // Read the committed preference if the response was interrupted.
  try{const current=await libraryRequest('/api/info',undefined,10000,'Папка недоступна');info.output=current.output;showOutputFolder(info.output);}catch{}
  status(e.message,true);
 }finally{choosingOutputFolder=false;updateControls();}
}
// Coalesce copy/rename bursts. A change arriving during scan or export
// must survive until that operation releases the catalog.
let libraryDirty=false,libraryTimer=null,watchActive=false;
function libraryChanged(){
 libraryDirty=true;clearTimeout(libraryTimer);
 libraryTimer=setTimeout(flushLibrary,450);
}
async function flushLibrary(){
 if(!libraryDirty||!info||exporting||resettingProject||document.hidden)return;
 if(scanTask){await scanTask;return libraryChanged();}
 libraryDirty=false;
 if(!await scan())libraryDirty=true;
}
window.addEventListener('focus',()=>{if(info&&(!desktopBridge||!watchActive))libraryChanged();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&info&&(libraryDirty||!watchActive))libraryChanged();});
const desktopBridge=window.chrome?.webview;
for(const [label,en,kk] of [
 ['Паки визуализаторов','Visualizer packs','Визуализаторлар топтамалары'],
 ['Для активации подключитесь к интернету и восстановите покупки.','Connect to the internet and restore purchases to activate.','Іске қосу үшін интернетке қосылып, сатып алуларды қалпына келтіріңіз.'],
 ['Восстановить покупки','Restore purchases','Сатып алғандарды қалпына келтіру'],
 ['Купить в магазине','Buy in store','Дүкеннен сатып алу'],
 ['Установить пак','Install pack','Топтаманы орнату'],
 ['Установлено','Installed','Орнатылды'],
 ['Проверьте файлы в магазине','Verify files in the store','Файлдарды дүкенде тексеріңіз'],
 ['Проверяем покупки…','Checking purchases…','Сатып алулар тексерілуде…'],
 ['Магазин недоступен. Повторите проверку.','Store unavailable. Try again.','Дүкен қолжетімсіз. Қайталап көріңіз.'],
 ['После загрузки восстановите покупки. Если пак не появился, перезапустите приложение.','Restore purchases after downloading. Restart the app if the pack is missing.','Жүктегеннен кейін сатып алуларды қалпына келтіріңіз. Топтама көрінбесе, қолданбаны қайта іске қосыңыз.']
])translations.set(label,[en,kk]);
let storeData=null,storePending=false,storeError=false;
function renderStore(){
 if(!storeData&&!storeError)return;
 $('storePanel').hidden=false;
 $('storeLabel').textContent=tr('Паки визуализаторов')+(storeData?.channel?' · '+storeData.channel:'');
 $('storeRestore').textContent=tr('Восстановить покупки');
 $('storeRestore').disabled=storePending;
 $('storeHint').textContent=tr(storePending?'Проверяем покупки…':storeError?'Магазин недоступен. Повторите проверку.':'После загрузки восстановите покупки. Если пак не появился, перезапустите приложение.');
 const items=$('storeItems');items.replaceChildren();
 for(const p of storeData?.packs||[]){
  const row=document.createElement('div'),name=document.createElement('span'),action=document.createElement('button');
  row.className='preference-row';name.textContent=p.name;
  action.type='button';action.className='secondary';
  action.textContent=tr(({activation:'Для активации подключитесь к интернету и восстановите покупки.',available:'Купить в магазине',download:'Установить пак',installed:'Установлено',invalid:'Проверьте файлы в магазине'})[p.status]);
  action.disabled=storePending||!['available','download'].includes(p.status);
  action.onclick=()=>requestStore((p.status==='available'?'buy:':'install:')+p.id);
  row.append(name,action);items.append(row);
  if(p.preview){
   const video=document.createElement('video');video.controls=true;video.muted=true;video.preload='none';
   video.width=240;video.src='/api/store-preview/'+encodeURIComponent(p.id);items.append(video);
  }
 }
}
function requestStore(command){
 if(storePending||!desktopBridge)return;
 storePending=true;renderStore();desktopBridge.postMessage('store:'+command);
}
async function receiveStore(failed){
 try{storeData=failed?null:await api('/api/store');storeError=failed;}
 catch{storeData=null;storeError=true;}
 finally{storePending=false;renderStore();libraryChanged();}
}
$('storeRestore').onclick=()=>requestStore('restore');
window.addEventListener('focus',()=>{if(storeData||storeError)requestStore('refresh');});
if(desktopBridge)desktopBridge.addEventListener('message',event=>{
 if(event.data==='store:updated'||event.data==='store:error'){void receiveStore(event.data==='store:error');return;}
 if(event.data==='watch-active'){watchActive=true;return;}
 if(event.data==='watch-failed'){watchActive=false;return;}
 if(event.data==='library-changed'){libraryChanged();return;}
 if(!choosingOutputFolder||typeof event.data!=='string')return;
 if(event.data.startsWith('output-folder:'))void applyOutputFolder(event.data.slice('output-folder:'.length));
 else if(event.data.startsWith('output-folder-error:')){
  choosingOutputFolder=false;updateControls();status(event.data.slice('output-folder-error:'.length),true);
 }
});
$('chooseOut').onclick=()=>{
 if(!info||exporting||choosingOutputFolder||openingOutputFolder)return;
 choosingOutputFolder=true;updateControls();
 try{
  if(desktopBridge){desktopBridge.postMessage('choose-output-folder:'+uiLanguage);return;}
  // Standalone source/browser mode has no native WebView host.
  void applyOutputFolder(window.prompt(tr('Укажите полный путь к папке сохранения видео'),info.output));
 }catch(e){choosingOutputFolder=false;updateControls();status(e.message,true);}
};
const textEdits=new Map();
function fieldKey(f){return (f.type||'text')+':'+f.id}
// A valid v1 text may have explicit line breaks even when it is not LRC.
// A single-line HTML input silently strips them from the visible value.
function multilineField(f,value){
 return f.type==='lyrics'||/[\r\n]/.test(value)||/[\r\n]/.test(f.default||'');
}
const appearances=new Map(),loadedFonts=new Map();let fontPending=0;
for(const [ru,en,kk] of [['Шрифт','Font','Қаріп'],['Исходный','Original','Бастапқы'],['Размер текста','Text size','Мәтін өлшемі'],['Положение по X','Horizontal position','Көлденең орналасуы'],['Положение по Y','Vertical position','Тік орналасуы'],['Прозрачность','Opacity','Мөлдірлік'],['Не удалось загрузить шрифт','Could not load font','Қаріпті жүктеу мүмкін болмады']])translations.set(ru,[en,kk]);
const styleDefaults={font:'original',size:100,x:0,y:0,opacity:100};
function availableFonts(){return info?.fontCatalog||[{id:'bad-script',name:'Bad Script'}];}
function ensureFont(id){
 if(!id||id==='original')return Promise.resolve();
 if(!availableFonts().some(f=>f.id===id))return Promise.reject(Error(tr('Не удалось загрузить шрифт')));
 if(!loadedFonts.has(id)){
  fontPending++;updateControls();
  const controller=new AbortController();
  const promise=(async()=>{if(id==='bad-script'){await waitAsset(document.fonts.load('24px "Bad Script"'),controller.signal);}
  else{const font=new FontFace('SonoFont-'+id,'url(/fonts/'+encodeURIComponent(id)+'.ttf)');await waitAsset(font.load(),controller.signal);document.fonts.add(font);}
  invalidateTextMetrics();catalogFontVersion++;})().catch(e=>{loadedFonts.delete(id);throw e;}).finally(()=>{controller.abort();fontPending--;updateControls();});
  loadedFonts.set(id,promise);
 }
 return loadedFonts.get(id);
}
function readStyle(p,kind,key){return appearances.get(p.id)?.[kind]?.[key]||{};}
function setStyle(p,kind,key,value,record=true,gesture=null){
 const before={...readStyle(p,kind,key)},after={...value};
 for(const k of Object.keys(after))if(after[k]===styleDefaults[k])delete after[k];
 if(JSON.stringify(before)===JSON.stringify(after))return;
 if(record)recordHistory({id:p.id,kind,key,before,after,gesture});
 let entry=appearances.get(p.id);if(!entry){entry={text:Object.create(null),photo:Object.create(null)};appearances.set(p.id,entry);}
 if(Object.keys(after).length)entry[kind][key]=after;else delete entry[kind][key];
 if(!Object.keys(entry.text).length&&!Object.keys(entry.photo).length)appearances.delete(p.id);
 model(p)[APPEARANCE]=appearances.get(p.id);
}
function appearanceControls(p,f,kind){
 const root=document.createElement('div');root.className='appearance-controls';const current=()=>readStyle(p,kind,f.id);
 const add=(key,label,min,max)=>{
  const row=document.createElement('label');row.className='appearance-row';const name=document.createElement('span');name.dataset.uiText=label;name.textContent=tr(label);row.append(name);
  const input=document.createElement(key==='font'?'select':'input');input.dataset.appearanceKey=key;input.dataset.appearanceField=f.id;input.dataset.appearanceKind=kind;
  if(key==='font'){const opt=document.createElement('option');opt.value='original';opt.dataset.uiText='Исходный';opt.textContent=tr('Исходный');input.append(opt);for(const f of availableFonts()){const opt=document.createElement('option');opt.value=f.id;opt.textContent=f.name;input.append(opt);}}
  else{input.type='range';input.min=min;input.max=max;input.step=1;}
  input.value=current()[key]??styleDefaults[key];row.append(input);
  if(key==='font'){
   input.onchange=async()=>{const value=input.value;try{await ensureFont(value);if(exporting||resettingProject||selected?.id!==p.id||selected?._revision!==p._revision||!input.isConnected)return;setStyle(p,kind,f.id,{...current(),[key]:value});refreshEditedPreset();}catch(e){input.value=current()[key]??styleDefaults[key];status('Не удалось загрузить шрифт',true);}};
  }else{
   const out=document.createElement('output');out.value=input.value+'%';row.append(out);
   let gesture=null;
   const apply=()=>{
    if(exporting||resettingProject||selected?.id!==p.id||selected?._revision!==p._revision||!input.isConnected)return false;
    const value=Number(input.value);out.value=value+'%';
    gesture??={};setStyle(p,kind,f.id,{...current(),[key]:value},true,gesture);
    refreshEditedPreset(true);return true;
   };
   const finish=()=>{if(gesture){gesture=null;refreshEditedPreset();}};
   // Input is emitted throughout pointer/keyboard interaction. Change is
   // only the end of a gesture, not the point at which preview is updated.
   input.oninput=apply;
   input.onchange=()=>{apply();finish();};
   input.addEventListener('blur',finish);
   input.addEventListener('pointercancel',finish);
  }
  root.append(row);
 };
 if(kind==='text'){add('font','Шрифт');add('size','Размер текста',50,200);add('x','Положение по X',-100,100);add('y','Положение по Y',-100,100);}
 add('opacity','Прозрачность',0,100);return root;
}
function syncAppearanceControls(p){for(const input of $('fields').querySelectorAll('[data-appearance-key]')){const key=input.dataset.appearanceKey;input.value=readStyle(p,input.dataset.appearanceKind,input.dataset.appearanceField)[key]??styleDefaults[key];const out=input.parentElement.querySelector('output');if(out)out.value=input.value+'%';}}
function model(p){
 let cached=models.get(p.id);
 if(!cached||cached.revision!==p._revision){
  const edits=textEdits.get(p.id),values=Object.create(null);
  for(const f of p.texts||[])values[f.id]=edits?.get(fieldKey(f))??f.default??'';
  cached={revision:p._revision,values};models.set(p.id,cached);
 }
 cached.values[APPEARANCE]=appearances.get(p.id);
 return cached.values;
}
const undoStack=[],redoStack=[],historyPhotos=new Map();
let lastProjectOptions=null;

function sweepHistoryPhotos(){
 const live=new Set();
 for(const entry of images.values())for(const im of Object.values(entry))if(im?.src)live.add(im.src);
 for(const entry of [...undoStack,...redoStack])if(entry.action==='photo')for(const im of [entry.before,entry.after])if(im?.src)live.add(im.src);
 for(const [src] of historyPhotos)if(!live.has(src)){URL.revokeObjectURL(src);historyPhotos.delete(src);}
}
function historyMediaBytes(){
 const photos=new Set(),music=new Set();
 for(const e of [...undoStack,...redoStack]){
  if(e.action==='photo')for(const im of [e.before,e.after])if(im)photos.add(im);
  if(e.action==='music')for(const file of [e.before,e.after])if(file)music.add(file);
 }
 return [...photos].reduce((n,im)=>n+im.naturalWidth*im.naturalHeight*4,0)+[...music].reduce((n,file)=>n+file.size,0);
}
function recordHistory(entry){
 if(entry.before===entry.after)return;
 if(entry.id&&!entry.revision)entry.revision=all.find(p=>p.id===entry.id)?._revision;
 redoStack.length=0;
 const previous=undoStack.at(-1);
 // A continuous typed word is one edit, not an entire stack of keystrokes.
 if(entry.gesture&&previous?.gesture===entry.gesture&&previous.id===entry.id&&previous.kind===entry.kind&&previous.key===entry.key&&previous.revision===entry.revision){previous.after=entry.after;previous.when=performance.now();if(JSON.stringify(previous.before)===JSON.stringify(previous.after))undoStack.pop();}
 else if(!entry.action&&!entry.kind&&previous&&!previous.action&&!previous.kind&&previous.id===entry.id&&previous.key===entry.key&&previous.revision===entry.revision&&performance.now()-previous.when<650&&previous.after===entry.before){previous.after=entry.after;previous.when=performance.now();}
 else undoStack.push({...entry,when:performance.now()});
 while(undoStack.length>200||(undoStack.length>1&&historyMediaBytes()>1024*1024*1024))undoStack.shift();
 sweepHistoryPhotos();
}
function clearHistory(){undoStack.length=redoStack.length=0;sweepHistoryPhotos();lastProjectOptions=projectOptions();}
function changePhoto(p,key,next,record=true){
 const entry=imgs(p),before=entry[key]||null;
 if(before===next)return;
 for(const im of [before,next])if(im?.src?.startsWith('blob:'))historyPhotos.set(im.src,im);
 if(next)entry[key]=next;else delete entry[key];
 if(record)recordHistory({action:'photo',id:p.id,key,before,after:next});else sweepHistoryPhotos();
 if(selected?.id===p.id){for(const thumb of $('fields').querySelectorAll('[data-photo-field]'))if(thumb.dataset.photoField===key){if(next)thumb.src=next.src;else thumb.removeAttribute('src');}}
 refreshEditedPreset();
}
function recordOutputChange(){
 const next=projectOptions(),before=lastProjectOptions||next;lastProjectOptions=next;
 if(JSON.stringify(before)!==JSON.stringify(next))recordHistory({action:'options',before,after:next});
 rememberOutputSettings();resize();updateEstimate();
}
async function clearMusicForHistory(){
 audio.pause();++loadGeneration;seekResume=null;selectionResume=null;cancelPreviewRecovery();resetPreviewVideoWaits();
 audio.removeAttribute('src');audio.load();if(musicURL)URL.revokeObjectURL(musicURL);
 musicURL=null;musicFile=null;data=null;await releasePlayback();await releaseAudio();resetAnalysisCache();
 $('trackFile').textContent=tr('Выберите аудиофайл');$('seek').value=0;$('seek').max=0;$('elapsed').textContent=$('duration').textContent='0:00';progress(null);frameTime=-1;draw(true);
}

function editText(p,f,value,record=true){
 const before=model(p)[f.id];if(before===value)return;
 if(record)recordHistory({id:p.id,key:fieldKey(f),before,after:value});
 if(!textEdits.has(p.id))textEdits.set(p.id,new Map());
 textEdits.get(p.id).set(fieldKey(f),value);model(p)[f.id]=value;
}
async function undoEdit(redo){
 if(projectBusy()||fontPending>0)return;
 const source=redo?redoStack:undoStack,target=redo?undoStack:redoStack,entry=source.at(-1);if(!entry)return;
 const value=redo?entry.after:entry.before,p=entry.id?all.find(x=>x.id===entry.id&&x._revision===entry.revision):null;
 if(entry.id&&!p){source.pop();sweepHistoryPhotos();return;}
 const focus=document.activeElement,selection=focus?.selectionStart;
 resettingProject=true;updateControls();
 try{
  if(entry.action==='music'){if(value){if(!await loadMusicFile(value,false))return;}else await clearMusicForHistory();}
  else if(entry.action==='selection'){const preset=all.find(x=>x.id===value.id&&x._revision===value.revision);if(!preset)return;await select(preset);if(!readyAssets)return;}
  else if(entry.action==='options'){restoreOutputSettings(value);lastProjectOptions=projectOptions();rememberOutputSettings();resize();}
  else if(entry.action==='photo'){changePhoto(p,entry.key,value,false);}
  else if(entry.kind){setStyle(p,entry.kind,entry.key,value,false);if(selected?.id===p.id)syncAppearanceControls(p);}
  else {const field=p?.texts?.find(x=>fieldKey(x)===entry.key);if(!field)return;editText(p,field,value,false);if(selected?.id===p.id)for(const input of $('fields').querySelectorAll('[data-field]'))if(input.dataset.field===field.id)input.value=model(p)[field.id];}
  source.pop();target.push(entry);sweepHistoryPhotos();refreshEditedPreset();
 }catch(e){status(e.message,true);}finally{resettingProject=false;if(libraryDirty)libraryChanged();updateControls();if(focus?.isConnected&&focus!==document.body){focus.focus({preventScroll:true});if(Number.isInteger(selection)&&typeof focus.setSelectionRange==='function')try{const pos=Math.min(selection,focus.value.length);focus.setSelectionRange(pos,pos);}catch{}}}
}
function imgs(p){if(!images.has(p.id))images.set(p.id,Object.create(null));return images.get(p.id)}
function sceneImages(p){
 const a=assets.get(p.id),photos=imgs(p),result=Object.assign(Object.create(null),a?.revision===p._revision?a.items:{});
 for(const f of p.images||[])if(Object.hasOwn(photos,f.id))result[f.id]=photos[f.id];
 return result;
}
// Match renderer layer selection and field precedence, so inactive orientation
// video assets cannot block a current frame. Resources remain preloaded.
function sceneVideoSources(p,im,portrait){
 const values=p.scene==='layers'?(p.layers||[]).map(l=>{
  const a={...l,...(portrait?l.portrait:l.landscape)};
  return a.type==='image'||a.type==='video'?layerMedia(a,im):null;
 }):Object.values(im);
 return [...new Set(values.filter(v=>v instanceof HTMLVideoElement))];
}
function dims(preview=false){const short=preview?540:Number($('res').value),long=Math.round(short*16/9);switch($('aspect').value){case 'portrait':return [short,long];case 'square':return [short,short];case 'social':return [short,Math.round(short*5/4)];default:return [long,short];}}
function updateEstimate(){const el=$('exportEstimate');if(!el||exporting)return;if(!data){el.textContent='';el.removeAttribute('title');return;}const [w,h]=dims(),fps=Number($('fps').value),seconds=data.n/60,rate={standard:4,high:8,maximum:15}[$('videoQuality').value]*(w*h/(1920*1080))*(fps/60),mb=seconds*(rate+.192)/8;el.textContent=tr('Примерный размер')+': '+Math.max(1,Math.round(mb*.55))+'–'+Math.max(2,Math.round(mb*1.8))+' MB · '+tr('Оценка после начала экспорта');el.title=el.textContent;}
async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen();}catch(e){status('Не удалось открыть полноэкранный режим',true);}}
$('fullPreview').onclick=toggleFullscreen;
let snapshotPending=false;
$('snapshot').onclick=async()=>{
 if(snapshotPending||!info||!selected||!readyAssets||exporting||resettingProject)return;
 snapshotPending=true;updateControls();const controller=new AbortController();
 try{
  draw(true);
  const blob=await waitAsset(new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('Не удалось сохранить снимок')),'image/png')),controller.signal,15000);
  const result=await libraryRequest('/api/snapshot',blob,30000,'Не удалось сохранить снимок');
  if(!exporting&&!resettingProject)status('Снимок сохранён: '+result.file);
 }catch(e){if(!exporting&&!resettingProject)status(e.message,true);}
 finally{controller.abort();snapshotPending=false;updateControls();}
};
let resettingProject=false;
function selectionIsReady(p){return readyAssets&&selected?.id===p.id&&selected?._revision===p._revision;}
async function newProject(){if(projectBusy())return;if((musicFile||textEdits.size||appearances.size||[...images.values()].some(x=>Object.keys(x).length))&&!await confirmAction('Новая работа','Начать новую работу? Текущие несохранённые изменения будут сброшены.'))return;
 if(projectBusy())return;
 resettingProject=true;updateControls();try{audio.pause();++loadGeneration;seekResume=null;selectionResume=null;cancelPreviewRecovery();resetPreviewVideoWaits();audio.removeAttribute('src');audio.load();if(musicURL)URL.revokeObjectURL(musicURL);musicURL=null;musicFile=null;data=null;await releasePlayback();await releaseAudio();for(const entry of images.values())for(const im of Object.values(entry))if(im?.src)URL.revokeObjectURL(im.src);images.clear();models.clear();textEdits.clear();appearances.clear();clearHistory();$('trackFile').textContent=tr('Выберите аудиофайл');$('seek').value=0;$('seek').max=0;$('elapsed').textContent=$('duration').textContent='0:00';progress(null);const first=all[0];if(first)await select(first);if(!first||selectionIsReady(first))status('Новая работа готова.');}finally{resettingProject=false;if(libraryDirty)libraryChanged();updateControls();}}
$('newProject').onclick=newProject;

const PROJECT_MAGIC='SONOPROJECT1\n',PROJECT_LIMIT=768*1024*1024;
function projectBusy(){return exporting||resettingProject||preparePending||playbackPending||pendingPhoto()||fontPending>0;}
function projectOptions(){return {aspect:$('aspect').value,resolution:$('res').value,fps:$('fps').value,quality:$('videoQuality').value};}
function projectFailure(){return Error('Неверный файл проекта');}
// A stalled file read or photo decode must not leave the whole project UI locked.
async function projectMediaOperation(work){
 const controller=new AbortController();
 try{return await waitAsset(Promise.resolve().then(()=>work(controller.signal)),controller.signal,60000);}
 finally{controller.abort();}
}
async function saveProject(){
 if(projectBusy()||!selected)return;
 resettingProject=true;updateControls();
 try{
  const manifest={version:1,preset:selected.id,revision:selected._revision,options:projectOptions(),texts:[],media:[],appearance:[]},chunks=[];
  for(const [id,edits] of textEdits){const p=all.find(x=>x.id===id);if(p)manifest.texts.push({id,revision:p._revision,values:[...edits]});}
  for(const [id,style] of appearances){const p=all.find(x=>x.id===id);if(p)manifest.appearance.push({id,revision:p._revision,style});}
  if(musicFile){manifest.media.push({kind:'audio',name:musicFile.name,type:musicFile.type,size:musicFile.size});chunks.push(musicFile);}
  for(const [id,entry] of images){const p=all.find(x=>x.id===id);if(!p)continue;for(const [field,im] of Object.entries(entry)){if(!im?.src?.startsWith('blob:'))continue;const blob=await projectMediaOperation(async signal=>{const response=await fetch(im.src,{signal});if(!response.ok)throw projectFailure();return response.blob();});manifest.media.push({kind:'photo',id,revision:p._revision,field,type:blob.type,size:blob.size});chunks.push(blob);}}
  const header=new TextEncoder().encode(JSON.stringify(manifest));if(header.length>2*1024*1024)throw projectFailure();const length=new Uint8Array(4);new DataView(length.buffer).setUint32(0,header.length);
  const blob=new Blob([PROJECT_MAGIC,length,header,...chunks],{type:'application/octet-stream'});if(blob.size>PROJECT_LIMIT)throw projectFailure();
  const address=URL.createObjectURL(blob),link=document.createElement('a');link.href=address;link.download='SONOMOTION-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sonoproject';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(address),60000);
  status('Проект сохранён.');
 }catch(e){status('Не удалось сохранить проект: '+e.message,true);}finally{resettingProject=false;if(libraryDirty)libraryChanged();updateControls();}
}
async function parseProject(file){
 if(file.size>PROJECT_LIMIT||file.size<PROJECT_MAGIC.length+4)throw projectFailure();
 const magic=await projectMediaOperation(()=>file.slice(0,PROJECT_MAGIC.length).text());if(magic!==PROJECT_MAGIC)throw projectFailure();
 const length=new DataView(await projectMediaOperation(()=>file.slice(PROJECT_MAGIC.length,PROJECT_MAGIC.length+4).arrayBuffer())).getUint32(0);if(length<2||length>2*1024*1024||PROJECT_MAGIC.length+4+length>file.size)throw projectFailure();
 let offset=PROJECT_MAGIC.length+4+length;const m=JSON.parse(await projectMediaOperation(()=>file.slice(PROJECT_MAGIC.length+4,offset).text()));
 if(!m||m.version!==1||!Array.isArray(m.texts)||!Array.isArray(m.media)||m.texts.length>500||m.media.length>501)throw projectFailure();
 const preset=all.find(p=>p.id===m.preset&&p._revision===m.revision);if(!preset)throw Error('Пресет проекта не найден или изменён');
 const o=m.options;if(!o||!['landscape','portrait','square','social'].includes(o.aspect)||!['720','1080'].includes(o.resolution)||!['30','60'].includes(o.fps)||!['standard','high','maximum'].includes(o.quality))throw projectFailure();
 const restoredTexts=new Map(),restoredPhotos=new Map(),restoredAppearance=new Map();let restoredMusic=null;
 try{
  for(const record of m.texts){const p=all.find(x=>x.id===record.id&&x._revision===record.revision);if(!p||restoredTexts.has(p.id)||!Array.isArray(record.values))throw projectFailure();const edits=new Map();for(const pair of record.values){if(!Array.isArray(pair)||pair.length!==2)throw projectFailure();const [key,value]=pair,f=p.texts?.find(x=>fieldKey(x)===key);if(!f||edits.has(key)||typeof value!=='string'||value.length>(f.maxLength||(f.type==='lyrics'?30000:160)))throw projectFailure();edits.set(key,value);}restoredTexts.set(p.id,edits);}
  const records=m.appearance??[];if(!Array.isArray(records)||records.length>500)throw projectFailure();
  for(const record of records){const p=all.find(x=>x.id===record.id&&x._revision===record.revision);if(!p||restoredAppearance.has(p.id)||!record.style||typeof record.style!=='object')throw projectFailure();
   const entry={text:Object.create(null),photo:Object.create(null)};
   for(const kind of ['text','photo']){const group=record.style[kind]||{};if(typeof group!=='object'||Array.isArray(group))throw projectFailure();
    for(const [key,style] of Object.entries(group)){if(!(kind==='text'?p.texts:p.images)?.some(f=>f.id===key)||!style||typeof style!=='object'||Array.isArray(style))throw projectFailure();const safe={};
     for(const [k,v] of Object.entries(style)){if(k==='font'&&kind==='text'&&typeof v==='string'&&(v==='original'||availableFonts().some(f=>f.id===v))){await ensureFont(v);safe[k]=v;}
      else if(typeof v==='number'&&Number.isFinite(v)&&((k==='opacity'&&v>=0&&v<=100)||(kind==='text'&&k==='size'&&v>=50&&v<=200)||(kind==='text'&&(k==='x'||k==='y')&&v>=-100&&v<=100)))safe[k]=v;else throw projectFailure();}
     entry[kind][key]=safe;
    }
   }restoredAppearance.set(p.id,entry);
  }
  for(const item of m.media){if(!item||!Number.isInteger(item.size)||item.size<=0||offset+item.size>file.size||typeof item.type!=='string'||item.type.length>100)throw projectFailure();const bytes=file.slice(offset,offset+item.size,item.type);offset+=item.size;
   if(item.kind==='audio'){if(restoredMusic||item.size>512*1024*1024||typeof item.name!=='string'||!item.name||item.name.length>255||/[\\/\u0000]/.test(item.name))throw projectFailure();restoredMusic=new File([bytes],item.name,{type:item.type});}
   else if(item.kind==='photo'){const p=all.find(x=>x.id===item.id&&x._revision===item.revision);if(!p||!p.images?.some(x=>x.id===item.field)||item.size>30*1024*1024||!['image/png','image/jpeg','image/webp'].includes(item.type))throw projectFailure();let entry=restoredPhotos.get(p.id);if(!entry){entry=Object.create(null);restoredPhotos.set(p.id,entry);}if(entry[item.field])throw projectFailure();const im=new Image();im.src=URL.createObjectURL(bytes);entry[item.field]=im;await projectMediaOperation(()=>im.decode());if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>16000000)throw projectFailure();}
   else throw projectFailure();
  }
  if(offset!==file.size)throw projectFailure();return {preset,options:o,texts:restoredTexts,photos:restoredPhotos,music:restoredMusic,appearance:restoredAppearance};
 }catch(e){for(const entry of restoredPhotos.values())for(const im of Object.values(entry))URL.revokeObjectURL(im.src);throw e;}
}
async function openProject(file){
 if(!file||projectBusy())return;
 if((musicFile||textEdits.size||appearances.size||[...images.values()].some(x=>Object.keys(x).length))&&!await confirmAction('Открыть проект','Открыть проект? Текущая работа будет заменена.'))return;
 if(projectBusy())return;
 resettingProject=true;updateControls();let parsed=null,adopted=false;
 try{
  parsed=await parseProject(file);
  // Audio preparation preserves the previous source until all analysis is ready.
  if(parsed.music){if(!await loadMusicFile(parsed.music,false))throw projectFailure();}
  else{audio.pause();++loadGeneration;audio.removeAttribute('src');audio.load();if(musicURL)URL.revokeObjectURL(musicURL);musicFile=null;musicURL=null;data=null;await releasePlayback();await releaseAudio();$('trackFile').textContent=tr('Выберите аудиофайл');$('seek').value=0;$('seek').max=0;$('elapsed').textContent=$('duration').textContent='0:00';}
  for(const entry of images.values())for(const im of Object.values(entry))if(im?.src)URL.revokeObjectURL(im.src);
  images.clear();models.clear();textEdits.clear();appearances.clear();clearHistory();
  for(const [k,v] of parsed.texts)textEdits.set(k,v);for(const [k,v] of parsed.appearance)appearances.set(k,v);for(const [k,v] of parsed.photos)images.set(k,v);adopted=true;
  restoreOutputSettings(parsed.options);lastProjectOptions=projectOptions();rememberOutputSettings();resize();await select(parsed.preset);if(selectionIsReady(parsed.preset))status('Проект открыт.');
 }catch(e){status('Не удалось открыть проект: '+e.message,true);}finally{if(parsed&&!adopted)for(const entry of parsed.photos.values())for(const im of Object.values(entry))URL.revokeObjectURL(im.src);resettingProject=false;if(libraryDirty)libraryChanged();updateControls();}
}
$('projectFile').onchange=()=>{const file=$('projectFile').files[0];$('projectFile').value='';void openProject(file);};

function resize(){
 updatePhotoGuides();
 const [w,h]=dims(true),changed=cv.width!==w||cv.height!==h;
 if(changed){resetPreviewScale();seekResume=null;cancelPreviewRecovery();resetPreviewVideoWaits();cv.width=w;cv.height=h;}
 $('shapeTag').textContent={landscape:'16:9',portrait:'9:16',square:'1:1',social:'4:5'}[$('aspect').value];frameTime=-1;updateEstimate();
 if(changed&&!audio.paused&&data&&readyAssets&&!playbackPending&&!preparePending&&!exporting){
  void resumeBufferedPreview(data);buildCatalog();return;
 }
 if(changed)buildCatalog();
 draw(true);
}
function resetAnalysisCache(){for(const controller of analysisControllers.values())controller.abort();analysisControllers.clear();analysisBlocks.clear();analysisPending.clear();analysisError=false;frameTime=-1;}
function frameIndex(d,t){return Math.max(0,Math.min(d.n-1,Math.round(t*60)))}
function analysisBlockStart(d,t){return Math.floor(frameIndex(d,t)/600)*600;}
async function readAnalysisBlock(d,start,id,controller=new AbortController()){
 const count=Math.min(600,d.n-start);
 const timer=setTimeout(()=>controller.abort(),30000);
 try{
  const r=await fetch(url('/api/audio/analysis/read',{id,phase:'normalized',start,count}),{method:'POST',headers:{'X-MVS-Token':info.token},signal:controller.signal});
  if(!r.ok)throw Error('Не удалось прочитать музыкальный анализ');
  const buf=await r.arrayBuffer();if(buf.byteLength!==count*135*4)throw Error('Неполный блок анализа');
  const values=new Float32Array(buf);
  for(const value of values)if(!Number.isFinite(value))throw Error('Повреждённый музыкальный анализ');
  return {n:count,stride:71,tempo:d.tempo,tempoSections:d.tempoSections,frameOffset:start,timelineFrames:d.n,frames:values.subarray(0,count*71),wave:values.subarray(count*71)};
 }catch(e){if(controller.signal.aborted)throw Error('Истекло время чтения музыкального анализа');throw e;}
 finally{clearTimeout(timer);}
}
function getBlock(d,start){
 if(analysisBlocks.has(start)){const b=analysisBlocks.get(start);analysisBlocks.delete(start);analysisBlocks.set(start,b);return Promise.resolve(b)}
 if(analysisPending.has(start))return analysisPending.get(start);
 const id=audioSession,controller=new AbortController();
 analysisControllers.set(start,controller);
 const request=(async()=>{
  let block;
  try{block=await readAnalysisBlock(d,start,id,controller);}
  catch(e){if(controller.obsolete)throw Object.assign(Error('Запрос заменён новой позицией'),{name:'ObsoleteAnalysisRead'});throw e;}
  if(controller.obsolete)throw Object.assign(Error('Запрос заменён новой позицией'),{name:'ObsoleteAnalysisRead'});
  if(controller.signal.aborted||id!==audioSession||data!==d)throw Error('Музыка изменена');
  analysisBlocks.set(start,block);while(analysisBlocks.size>3)analysisBlocks.delete(analysisBlocks.keys().next().value);
  return block;
 })();
 analysisPending.set(start,request);
 const clear=()=>{if(analysisPending.get(start)===request)analysisPending.delete(start);if(analysisControllers.get(start)===controller)analysisControllers.delete(start)};
 request.then(clear,clear);
 return request;
}
// A rapid seek must not wait behind two obsolete prefetch/read requests.
function prioritizePreviewBlock(start){
 if(exporting||analysisPending.has(start)||analysisPending.size<2)return;
 const stale=[...analysisControllers.keys()].filter(key=>key!==start).sort((a,b)=>Math.abs(b-start)-Math.abs(a-start))[0];
 const controller=analysisControllers.get(stale);
 if(!controller)return;
 controller.obsolete=true;analysisControllers.delete(stale);analysisPending.delete(stale);controller.abort();
}
// Keep sound and frame time together when the next analysis block is late.
async function resumeBufferedPreview(d){
 if(data!==d||exporting||playbackPending||preparePending||analysisError||!readyAssets||audio.paused)return;
 const generation=assetGen,portrait=cv.width<cv.height;
 audio.pause();
 if(!await recoverPreviewAnalysis())return;
 if(data!==d||generation!==assetGen||(cv.width<cv.height)!==portrait||exporting||!readyAssets||audio.seeking||analysisError||frameTime!==audio.currentTime)return;
 try{await audio.play()}catch(e){status('Не удалось продолжить воспроизведение: '+e.message+'. Нажмите ▶.',true);}
}
// A range drag can emit many input events. Hold the song once, prepare
// the final real position on change, and never resume an obsolete scene.
async function finishPreviewSeek(intent){
 const current=()=>data===intent.data&&assetGen===intent.generation&&loadGeneration===intent.load&&(cv.width<cv.height)===intent.portrait&&!exporting&&readyAssets;
 if(!current()||!await recoverPreviewAnalysis()||!current()||audio.seeking||analysisError||frameTime!==audio.currentTime)return;
 try{await audio.play()}catch(e){status('Не удалось продолжить воспроизведение: '+e.message+'. Нажмите ▶.',true);}
}
function seekPreview(t,commit=false){
 if(!data||!readyAssets||exporting||resettingProject||preparePending||playbackPending||!Number.isFinite(t))return;
 if(!audio.paused&&!seekResume){
  seekResume={data,generation:assetGen,load:loadGeneration,portrait:cv.width<cv.height};
  audio.pause();
 }
 analysisError=false;frameTime=-1;
 audio.currentTime=Math.max(0,Math.min(Number.isFinite(audio.duration)?audio.duration:t,t));
 draw(true);
 if(commit){const intent=seekResume;seekResume=null;if(intent)void finishPreviewSeek(intent);}
}
function stageSignal(d,t,previous=null){
 const s=signalAt(d,t);s.stageEvents=stageEventsAt(d,t,previous);return s;
}
function stagePreviousStart(d,t,history=STAGE_HISTORY_FRAMES){
 const f=frameIndex(d,t),start=analysisBlockStart(d,t);
 return start>0&&f-start<history?start-600:null;
}
function nightDriveSignal(d,t,previous=null){
 const s=signalAt(d,t);s.nightDriveTailLevels=nightDriveTailLevelsAt(d,t,previous);return s;
}
function sceneHistoryFrames(scene){
 if(scene==='iceFireworks')return 240;
 if(scene==='stormWave')return 60;
 if(scene==='dashboardPulse')return RPM_HISTORY_FRAMES;
 const tail=spectrumHistoryFrames(scene);
 if(tail&&scene!=='desertResonance'&&scene!=='blueSpeaker')return tail;
 return scene==='blueSpeaker'?SPEAKER_HISTORY_FRAMES:scene==='desertResonance'?98:scene==='glitch'?GLITCH_BASS_HISTORY_FRAMES:scene==='stage'?STAGE_HISTORY_FRAMES:scene==='nightDrive'?NIGHT_DRIVE_TAIL_HISTORY:scene==='neonHex'?NEON_HEX_HISTORY_FRAMES:scene==='filmDolls'?FILM_DOLL_HISTORY_FRAMES:scene==='neonDance'?NEON_DANCE_HISTORY_FRAMES:scene==='thunderLetters'?THUNDER_HISTORY_FRAMES:scene==='violetTree'?VIOLET_TREE_HISTORY:0;
}
function sceneAnalysisSignal(d,t,scene,previous=null,reactivity=null){
 if(scene==='glitch'){const s=signalAt(d,t);s.glitchBassEnvelope=glitchBassEnvelopeAt(d,t,previous,reactivity);return s;}
 if(scene==='violetTree'){const s=signalAt(d,t);s.violetTreeEvents=violetTreeEvents(d,t,previous);return s;}
 if(scene==='iceFireworks'){const s=signalAt(d,t);s.firework=fireworkAt(d,t+(d?.frameOffset||0)/60,previous);return s;}
 if(scene==='stormWave'){
  const s=signalAt(d,t);
  s.stormStrike=stormStrike(d,t+(d.frameOffset||0)/60,previous);
  return s;
 }
 if(scene==='thunderLetters'){const s=signalAt(d,t);s.thunderEvents=thunderEventsAt(d,t,previous);return s;}
 if(scene==='neonDance'){const s=signalAt(d,t);s.neonDanceMusic=neonDanceMusicAt(d,t,previous);return s;}
 if(scene==='filmDolls'){const s=signalAt(d,t);s.filmDollMotion=filmDollMotionAt(d,t,previous);return s;}
 if(scene==='blueSpeaker'){const s=signalAt(d,t);s.speakerBurst=speakerBurstAt(d,t,previous);return shapeSpectrum(s,scene,d,t,previous);}
 if(scene==='dashboardPulse'){const s=signalAt(d,t);s.dashboardRpm=dashboardRpmAt(d,t,previous);return s;}
 if(scene==='desertResonance'){const s=signalAt(d,t);s.desertRings=desertPulseHistory(d,t,previous);return shapeSpectrum(s,scene,d,t,previous);}
 if(scene==='neonHex'){const s=signalAt(d,t);s.neonHexHistory=neonHexPulseHistory(d,t,previous);return s;}
 return scene==='stage'?stageSignal(d,t,previous):scene==='nightDrive'?nightDriveSignal(d,t,previous):shapeSpectrum(signalAt(d,t),scene,d,t,previous);
}
function sunsetCameraSignal(s,d,t,scene){
 if(scene==='neonDance'||scene==='cyanCrowd'||scene==='santaBeat'||scene==='neonHex')s.choreographyTime=choreographyTime(d,t,scene);
 if(scene==='sunset')s.sunsetPulse=sunsetPulseAt(d,t);
 if(scene==='club')s.clubBassPulse=sunsetPulseAt(d,t);
 if(scene==='avatar')s.avatarBassPulse=sunsetPulseAt(d,t);
 return s;
}
function previewSignal(d,t){
 const scene=selected?.scene,history=sceneHistoryFrames(scene);
 if(!d?.disk)return sunsetCameraSignal(sceneAnalysisSignal(d,t,scene,null,selected?.reactivity),d,t,scene);
 const f=frameIndex(d,t),start=analysisBlockStart(d,t),block=analysisBlocks.get(start);
 const previous=history?stagePreviousStart(d,t,history):null;
 const missing=!block?start:previous!==null&&!analysisBlocks.has(previous)?previous:null;
 if(missing!==null){frameTime=-1;if(!analysisError&&!audio.paused&&!playbackPending){void resumeBufferedPreview(d);return null;}if(!analysisError)prioritizePreviewBlock(missing);if(!analysisError&&!analysisPending.has(missing)&&analysisPending.size<2)getBlock(d,missing).then(()=>{if(data===d&&!exporting){frameTime=-1;draw(true)}}).catch(e=>{if(e.name!=='ObsoleteAnalysisRead'&&data===d&&!exporting&&analysisBlockStart(d,audio.currentTime||0)===start){analysisError=true;audio.pause();status(e.message,true)}});return null;}
 analysisBlocks.delete(start);analysisBlocks.set(start,block);if(f-start>=480&&start+600<d.n&&!analysisBlocks.has(start+600)&&!analysisPending.has(start+600)&&analysisPending.size<2)getBlock(d,start+600).catch(()=>{});
 return sunsetCameraSignal(sceneAnalysisSignal(block,(scene==='stage'||scene==='neonHex')?t-start/60:(f-start)/60,scene,previous===null?null:analysisBlocks.get(previous),selected?.reactivity),d,t,scene);
}
// Media seeking can outlive currentTime's synchronous update.
function waitPreviewAudioSeek(media,signal){
 if(signal?.aborted)return Promise.reject(Error('Подготовка кадра отменена'));
 if(!media.seeking)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  let done=false,timer;
  function finish(err){if(done)return;done=true;clearTimeout(timer);media.removeEventListener('seeked',check);media.removeEventListener('error',bad);media.removeEventListener('emptied',bad);signal?.removeEventListener('abort',cancel);err?reject(err):resolve();}
  function check(){if(!media.seeking)finish();}
  function bad(){finish(Error('Не удалось перемотать музыку'));}
  function cancel(){finish(Error('Подготовка кадра отменена'));}
  timer=setTimeout(()=>finish(Error('Музыка не отвечает при перемотке')),8000);
  media.addEventListener('seeked',check);media.addEventListener('error',bad);media.addEventListener('emptied',bad);
  signal?.addEventListener('abort',cancel,{once:true});if(signal?.aborted)cancel();else if(media.error)bad();else check();
 });
}
// The selection owns its recovery, so disposal cannot leave a pending media wait.
let previewRecovery=null;
function cancelPreviewRecovery(){previewRecovery?.abort();}
async function recoverPreviewAnalysis(){
 const d=data,preset=selected,g=assetGen,portrait=cv.width<cv.height;let t=audio.currentTime||0;
 if(!d||!preset||exporting||playbackPending||preparePending||!readyAssets)return false;
 let start=d.disk?analysisBlockStart(d,t):null;
 const videos=()=>sceneVideoSources(preset,sceneImages(preset),portrait);
 if(!analysisError&&!audio.seeking&&frameTime===t&&(!d.disk||analysisBlocks.has(start))&&previewVideosReady(videos(),t))return true;
 const recovering=analysisError;
 const controller=new AbortController();previewRecovery=controller;const signal=controller.signal;
 const sameScene=()=>!signal.aborted&&data===d&&g===assetGen&&(cv.width<cv.height)===portrait&&!exporting&&readyAssets&&selected?.id===preset.id&&selected?._revision===preset._revision;
 const current=()=>sameScene()&&audio.currentTime===t;
 // Keep the failed state until the requested analysis and video frames are ready.
 playbackPending=true;updateControls();
 status(recovering?'Восстановление музыкального анализа…':'Подготовка кадра для воспроизведения…');
 try{
  if(audio.seeking)await waitPreviewAudioSeek(audio,signal);
  if(!sameScene()||audio.seeking)return false;
  // The browser may clamp the requested seek to a real decodable position.
  t=audio.currentTime||0;start=d.disk?analysisBlockStart(d,t):null;
  if(d.disk){prioritizePreviewBlock(start);await waitForExportValue(getBlock(d,start),signal);const history=sceneHistoryFrames(preset.scene),previous=history?stagePreviousStart(d,t,history):null;if(previous!==null){prioritizePreviewBlock(previous);await waitForExportValue(getBlock(d,previous),signal);}}
  if(!current()||audio.seeking)return false;
  await seekExportVideos(videos(),t,signal);
  if(!current())return false;
  analysisError=false;frameTime=-1;draw(true);
  if(!current()||audio.seeking||analysisError||frameTime!==t||!previewVideosReady(videos(),t)){if(current())analysisError=true;return false;}
  status(recovering?'Музыкальный анализ восстановлен.':'Кадр готов к воспроизведению.');
  return true;
 }catch(e){if(current()){analysisError=true;audio.pause();status((recovering?'Не удалось восстановить анализ: ':'Не удалось подготовить кадр: ')+e.message+'. Нажмите ▶ для повторной попытки.',true);}return false;}
 finally{if(previewRecovery===controller)previewRecovery=null;playbackPending=false;updateControls();}
}
function createExportSignal(d,signal,scene,reactivity=null){
 const history=sceneHistoryFrames(scene);
 let currentStart=-1,currentBlock=null,previousBlock=null;
 return async t=>{
  if(signal?.aborted)throw Error('Экспорт отменён');
  if(!d.disk)return sunsetCameraSignal(sceneAnalysisSignal(d,t,scene,null,reactivity),d,t,scene);
  const f=frameIndex(d,t),start=Math.floor(f/600)*600;
  if(start!==currentStart){
   previousBlock=history&&currentStart===start-600?currentBlock:null;
   currentBlock=await waitForExportValue(getBlock(d,start),signal);currentStart=start;
   if(history&&start>0&&!previousBlock)previousBlock=await waitForExportValue(getBlock(d,start-600),signal);
   // Prefetch exactly one next block; failure is retried at its actual boundary.
   if(start+600<d.n)getBlock(d,start+600).catch(()=>{});
  }
  return sunsetCameraSignal(sceneAnalysisSignal(currentBlock,(scene==='stage'||scene==='neonHex')?t-start/60:(f-start)/60,scene,previousBlock,reactivity),d,t,scene);
 };
}
// Reset the bitmap and entire context state after a failed render.
// A scene can throw after an inner save(), leaving a clip/transform on the stack.
function resetFailedCanvas(canvas){canvas.width=canvas.width;}
function failPreview(message){
 resetPreviewScale();resetFailedCanvas(cv);readyAssets=false;frameTime=-1;audio.pause();updateControls();
 status(message+' Нажмите «Обновить» для повторной загрузки.',true);
}
let editedPreviewDirty=false,walkClock=null,walkClockKey=null;
// Canvas2D remains the scene renderer. On sustained slow playback only,
// lower the intermediate resolution and upscale without a GPU readback.
// Export, snapshots, paused frames and project dimensions stay full size.
let scaler=null,smallPreview=null,slowFrames=0,fastFrames=0,reduced=false,lastPaint=0,previewTier=0;
function hardwareStatus(){
 const restart=desktopBridge&&info?.advancedPreferences?.hardware!==advanced.hardware;
 const msg=restart?'Изменение режима CPU вступит в силу после перезапуска.':
  !advanced.webgl?'Обычный предпросмотр':
  scaler?'WebGL 2 готов к масштабированию предпросмотра':'WebGL 2 недоступен. Обычный предпросмотр.';
 $('glStatus').textContent=tr(msg);
 const limits=info?.threadBudgets?.[advanced.threads];
 if(limits)$('cpuHint').textContent=tr('Потоки кодирования на CPU')+' '+limits[0]+
  (advanced.hardware==='cpu'||advanced.encoder==='cpu'?'':' · '+tr('Потоки фильтра при работе с GPU')+' '+limits[1]);
}
function showOriginal(){
 cv.style.display='';
 if(scaler)scaler.canvas.style.display='none';
}
function freeScaler(){
 showOriginal();
 if(!scaler)return;
 const {gl,canvas,texture,buffer}=scaler;scaler=null;
 canvas.remove();
 if(!gl.isContextLost()){
  gl.deleteFramebuffer(buffer);gl.deleteTexture(texture);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
 }
}
function openScaler(){
 const canvas=document.createElement('canvas');
 canvas.style.display='none';canvas.setAttribute('aria-hidden','true');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'default',failIfMajorPerformanceCaveat:advanced.hardware!=='cpu'});
 if(!gl)return;
 const texture=gl.createTexture(),buffer=gl.createFramebuffer();
 scaler={canvas,gl,texture,buffer};
 if(!texture||!buffer){freeScaler();return;}
 canvas.addEventListener('webglcontextlost',()=>{
  if(scaler?.canvas!==canvas)return;
  freeScaler();hardwareStatus();frameTime=-1;editedPreviewDirty=true;
 });
 gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,buffer);
 gl.framebufferTexture2D(gl.READ_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
 cv.after(canvas);
}
function syncHardware(){
 const cpu=advanced.hardware==='cpu';
 configureMeshGPU(advanced.webgl&&!cpu);
 $('encoderMode').disabled=cpu;$('glMode').checked=advanced.webgl;
 $('encoderMode').value=cpu?'cpu':advanced.encoder;
 const software=desktopBridge&&info?.advancedPreferences?.hardware==='cpu';
 if(!advanced.webgl||(cpu&&!software))freeScaler();
 else if(!scaler)try{openScaler();}catch{freeScaler();}
 hardwareStatus();
}
function presentScaled(source){
 if(scaler){
  const {gl,canvas}=scaler;
  try{
   if(canvas.width!==cv.width||canvas.height!==cv.height){canvas.width=cv.width;canvas.height=cv.height;}
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
   if(!scaler.ready){
    if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error();
    scaler.ready=true;
   }
   gl.blitFramebuffer(0,0,source.width,source.height,0,cv.height,cv.width,0,gl.COLOR_BUFFER_BIT,gl.LINEAR);
   if(gl.isContextLost()||(!scaler.checked&&gl.getError()!==gl.NO_ERROR))throw Error();
   scaler.checked=true;cv.style.display='none';canvas.style.display='block';return;
  }catch{freeScaler();hardwareStatus();}
 }
 ctx.drawImage(source,0,0,cv.width,cv.height);
}
function resetPreviewScale(){
 showOriginal();slowFrames=fastFrames=lastPaint=previewTier=0;reduced=false;
 if(smallPreview){smallPreview.width=smallPreview.height=1;smallPreview=null;}
}
const heavyPreviews=new Set(['cyanCrowd','santaBeat','neonDance','alienChamber','neonWanderer','pigmentTide','smokeCircle']);
function previewTarget(precise){
 if(precise||snapshotPending){showOriginal();lastPaint=0;return ctx;}
 const now=performance.now(),gap=now-lastPaint;lastPaint=now;
 if(gap>0&&gap<500){
  slowFrames=gap>(previewTier===1?37:46)?slowFrames+1:Math.max(0,slowFrames-1);
  // A stable 30 Hz display should not keep bouncing between tiers.
  fastFrames=gap<26?fastFrames+1:0;
  // Step down again only after sustained stalls on the smaller canvas.
  const cap=heavyPreviews.has(selected?.scene)?2:1;
  if(slowFrames>=10&&previewTier<cap){
   previewTier++;slowFrames=fastFrames=0;
  }else if(fastFrames>=150&&previewTier>0){
   previewTier--;slowFrames=fastFrames=0;
  }
  reduced=previewTier>0;
 }
 if(!reduced){showOriginal();return ctx;}
 smallPreview??=document.createElement('canvas');
 const scale=previewTier===2?(['smokeCircle','santaBeat','pigmentTide','cyanCrowd'].includes(selected?.scene)?.5:.6):.8;
 const w=Math.round(cv.width*scale),h=Math.round(cv.height*scale);
 if(smallPreview.width!==w||smallPreview.height!==h){smallPreview.width=w;smallPreview.height=h;}
 return smallPreview.getContext('2d',{alpha:false});
}
audio.addEventListener('pause',()=>{
 if(reduced)resetPreviewScale();
 frameTime=-1;editedPreviewDirty=true;
});

function draw(force=false,media=null){
 if(!selected||exporting||!readyAssets)return;const audioTime=audio.currentTime||0,t=media?.walkTime??audioTime;
 const im=media?.im??sceneImages(selected),videos=media?.videos??sceneVideoSources(selected,im,cv.width<cv.height);
 if(videos.some(v=>v.error)){
  disposeAssets(selected.id);failPreview('Видеофон недоступен.');return;
 }
 if(force||editedPreviewDirty||t!==frameTime){
  const signal=previewSignal(data,audioTime);
  if(signal){
   const precise=audio.paused||audio.seeking;
   try{if(syncPreviewVideos(videos,audioTime,precise)){const target=previewTarget(precise);render(target,selected,model(selected),(selected.scene==='club'||selected.scene==='halo'||selected.scene==='paper'||selected.scene==='prism'||selected.scene==='backstage'||selected.scene==='sunsetVinyl'||selected.scene==='crimsonVinyl'||selected.scene==='filmDolls')?{...signal,duration:data?Number($('seek').max):undefined}:signal,t,target.canvas.width,target.canvas.height,im,playbackRenderOptions(precise,snapshotPending,target===ctx?0:previewTier));if(target!==ctx)presentScaled(target.canvas);frameTime=t;editedPreviewDirty=false;}
   else frameTime=-1;}catch(e){failPreview('Ошибка предпросмотра: '+e.message);return;}
  }
 }
 const elapsed=$('elapsed'),clock=playbackClock(audioTime);if(elapsed.textContent!==clock)elapsed.textContent=clock;
 const seek=$('seek');if(Number.isFinite(audio.duration)&&Math.abs(Number(seek.value)-audioTime)>=.01)seek.value=audioTime;
}
function loop(ms){
 const walking=!exporting&&readyAssets&&selected?.id==='03-walk'&&selected.scene==='walk';
 if(walking){
  const key=assetGen+':'+loadGeneration;
  if(key!==walkClockKey){walkClock=null;walkClockKey=key;}
  walkClock=walkPreviewClock(walkClock,audio.currentTime,ms,!audio.paused&&!audio.seeking&&!audio.ended&&audio.readyState>=3,audio.playbackRate,audio.duration);
 }else{walkClock=null;walkClockKey=null;}
 if(!exporting&&selected&&readyAssets&&(!audio.paused||editedPreviewDirty||audio.seeking||frameTime!==audio.currentTime)&&(editedPreviewDirty||selected.scene==='stage'||(selected.id==='03-walk'&&selected.scene==='walk')||ms-previewStamp>=(NEW_SCENES.some(e=>e.scene===selected.scene)?15:32))){
  previewStamp=ms;
  const im=sceneImages(selected),videos=sceneVideoSources(selected,im,cv.width<cv.height);
  const videoError=videos.some(v=>v.error);
  if(videoError||(!analysisError&&(editedPreviewDirty||!audio.paused||audio.seeking||frameTime!==audio.currentTime)))draw(false,{im,videos,walkTime:walking&&videos.length===0?walkClock.time:undefined});
 }
 raf=requestAnimationFrame(loop);
}
// A thumbnail caches identity, never a strong reference to a decoded media resource.
const mediaIdentities=new WeakMap();let mediaSequence=0;
function mediaIdentity(value){if(!mediaIdentities.has(value))mediaIdentities.set(value,++mediaSequence);return mediaIdentities.get(value);}
function requiredPresetAssets(p){
 const declared=p.assets||[];
 // Built-in scene implementations may address their own declared resources.
 if(p.scene!=='layers')return declared;
 const used=new Set(Object.keys(p.fonts||{}));
 for(const layer of p.layers||[]){
  for(const overlay of [{},layer.landscape||{},layer.portrait||{}]){
   const a={...layer,...overlay};
   if((a.type==='image'||a.type==='video'||a.type==='model3d')&&a.asset)used.add(a.asset);
  }
 }
 return declared.filter(name=>used.has(name));
}
const borrowedStockImages=new WeakSet();
function isVinylStockAsset(p,name){
 return p.id==='35-sunset-vinyl'&&p.scene==='sunsetVinyl'&&['sunset-vinyl-cover.webp','sunset-vinyl-sleeve.webp','sunset-vinyl-record.webp'].includes(name)||
        p.id==='36-crimson-vinyl'&&p.scene==='crimsonVinyl'&&['crimson-vinyl-record.webp','crimson-vinyl-label.webp','crimson-vinyl-portrait.webp'].includes(name);
}
function releaseMedia(obj){
 releaseWalkMotionImages(obj);
 releaseWalkRig(Object.fromEntries(Object.entries(obj).filter(([,v])=>v&&!borrowedStockImages.has(v))));
 for(const v of Object.values(obj)){
  v?.disposeModel3D?.();
  if(v instanceof HTMLVideoElement){cancelVideoRefresh(v);v.onseeked=null;v.pause();v.removeAttribute('src');v.load();}
  else if(v instanceof HTMLImageElement&&!borrowedStockImages.has(v))v.removeAttribute('src');
 }
}
function disposeAssets(id){const old=assets.get(id);if(old){releaseMedia(old.items);for(const f of old.fonts||[])document.fonts.delete(f);if(old.fonts?.length){invalidateTextMetrics();catalogFontVersion++;}assets.delete(id)}}
let assetLoad=null;const photoLoads=new Set();
function pendingPhoto(){return [...photoLoads].some(x=>x.generation===assetGen&&!x.controller.signal.aborted);}
function cancelPhotoLoads(){for(const pending of photoLoads)pending.controller.abort();}
function cancelAssetLoad(){assetLoad?.controller.abort();assetLoad=null;}
function waitAsset(promise,signal,ms=15000){
 return new Promise((resolve,reject)=>{
  let done=false;
  const timer=setTimeout(()=>finish(Error('Ресурс не отвечает')),ms);
  function finish(err,value){if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);err?reject(err):resolve(value);}
  function cancel(){finish(Error('Выбор визуализации изменён'));}
  // Always observe the underlying promise, even if the selection is already obsolete.
  Promise.resolve(promise).then(v=>finish(null,v),finish);
  signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)cancel();
 });
}
function loadVideoAsset(v,src,signal){
 let ok,bad;
 const loaded=new Promise((resolve,reject)=>{ok=resolve;bad=()=>reject(Error('Не удалось открыть видеофон'));v.addEventListener('loadeddata',ok);v.addEventListener('error',bad);});
 const waiting=waitAsset(loaded,signal);
 try{v.src=src;v.load();}catch(e){bad();}
 return waiting.finally(()=>{v.removeEventListener('loadeddata',ok);v.removeEventListener('error',bad);});
}
function loadAssets(p){
 if(assets.get(p.id)?.revision===p._revision)return Promise.resolve();
 const key=p.id+'\u0000'+p._revision;
 if(assetLoad?.key===key&&!assetLoad.controller.signal.aborted)return assetLoad.promise;
 cancelAssetLoad();const controller=new AbortController();
 const task={key,controller,promise:null};
 task.promise=loadAssetsOnce(p,controller.signal);assetLoad=task;
 const clear=()=>{if(assetLoad===task)assetLoad=null;};task.promise.then(clear,clear);
 return task.promise;
}
function isWalkSixthAsset(p,name){return p.id==='03-walk'&&p.scene==='walk'&&(WALK_SIXTH_ASSETS.includes(name)||WALK_MEN_ASSETS.includes(name)||WALK_MOTION_ASSETS.includes(name)||WALK_RIG_ASSETS.includes(name)||name===WALK_POSTER);}
async function loadAssetsOnce(p,signal){
 let obj=Object.create(null),fonts=[];
 try{
  if(p.scene==='stage'){status('Подготовка световых эффектов…');await prepareStageTextures(ctx,signal);if(signal.aborted)throw Error('Выбор визуализации изменён');}
  const declared=requiredPresetAssets(p),stockWalk=p.id==='03-walk'&&p.scene==='walk';
  async function loadOne(name){
   if(signal.aborted)throw Error('Выбор визуализации изменён');
   try{
    const src='/asset/'+encodeURIComponent(p.id)+'/'+name.split('/').map(encodeURIComponent).join('/')+'?rev='+encodeURIComponent(p._revision);
    if(/\.glb$/i.test(name)){
     const {loadModel3D}=await import('./model3d.js');
     const response=await fetch(src,{signal});
     if(!response.ok)throw Error('GLB '+response.status);
     const actor=obj[name]=await loadModel3D(await response.arrayBuffer(),signal);
     for(const layer of p.layers||[])for(const override of [{},layer.portrait,layer.landscape]){
      const a={...layer,...override};
      if(a.type==='model3d'&&a.asset===name&&(a.clip??0)>=Math.max(1,actor.clipCount))throw Error('Анимация отсутствует в GLB');
     }
    }else if(/\.(png|jpg|jpeg|webp)$/i.test(name)){
     const cached=stockThumbnails.get(p.id+'/'+name);
     // Reuse only the exact revision of a catalog-approved stock asset.
     // All stock scenes, not only vinyl, share the in-flight decode.
     if(cached?.revision===p._revision&&!cached.settled&&cached.promise)await waitAsset(cached.promise,signal);
     if(cached?.revision===p._revision&&cached.ready){obj[name]=cached.image;borrowedStockImages.add(cached.image);}
     else{const i=new Image();obj[name]=i;i.src=src;await waitAsset(i.decode(),signal);}
    }else if(/\.(mp4|webm)$/i.test(name)){
     const v=document.createElement('video');v.preload='auto';v.muted=true;v.playsInline=true;obj[name]=v;
     await loadVideoAsset(v,src,signal);
     if(!Number.isFinite(v.duration)||v.duration<=0||!v.videoWidth||!v.videoHeight)throw Error('Некорректная длительность видеофона');
    }else if(/\.(ttf|otf|woff2)$/i.test(name)){
     const family=(p.fonts||{})[name];
     if(family){const font=new FontFace(family,`url("${src}")`);await waitAsset(font.load(),signal);fonts.push(font);}
    }
   }catch(e){
    // A missing optional sixth-character layer must not disable the whole stock scene.
    if(!signal.aborted&&isWalkSixthAsset(p,name)){releaseMedia({[name]:obj[name]});delete obj[name];return;}
    throw Error('Не удалось загрузить ресурс '+name+': '+e.message);
   }
  }
  if(stockWalk&&WALK_RIG_ASSETS.every(name=>declared.includes(name))){
   // Cold selection needs just the eight small anatomical atlases. Start or
   // reuse the exact-revision preload even if the user clicks immediately.
   for(const name of WALK_RIG_ASSETS)stockThumbnail(p,name);
   const loaded=await Promise.allSettled(WALK_RIG_ASSETS.map(loadOne)),bad=loaded.find(r=>r.status==='rejected');
   if(bad)throw bad.reason;
   if(!walkRigImages(obj)){
    for(const name of WALK_RIG_ASSETS){releaseMedia({[name]:obj[name]});delete obj[name];}
    // A damaged or older custom stock revision still has the original art.
    for(const name of declared.filter(name=>name!==WALK_POSTER&&!WALK_RIG_ASSETS.includes(name)&&!WALK_MOTION_ASSETS.includes(name)))await loadOne(name);
   }
  }else if(stockWalk&&WALK_MOTION.every(v=>declared.includes(v.name))){
   // The catalogue requests only the tiny poster. Decode bodies in bounded
   // batches after selection; do not prepare or decode the obsolete rig.
   const primary=declared.filter(name=>name!==WALK_POSTER&&!WALK_SIXTH_ASSETS.includes(name));
   for(let i=0;i<primary.length;i+=4){
    const results=await Promise.allSettled(primary.slice(i,i+4).map(loadOne)),bad=results.find(r=>r.status==='rejected');
    if(bad)throw bad.reason;
   }
   if(!walkMotionImages(obj)){
    for(const name of WALK_MOTION_ASSETS){releaseMedia({[name]:obj[name]});delete obj[name];}
    for(const name of declared.filter(name=>WALK_SIXTH_ASSETS.includes(name)))await loadOne(name);
   }
  }else for(const name of declared)if(name!==WALK_POSTER||!stockWalk)await loadOne(name);
  if(stockWalk)for(const group of [WALK_SIXTH_ASSETS,WALK_MEN_ASSETS])if(group.some(name=>!obj[name])){
   for(const name of group){releaseMedia({[name]:obj[name]});delete obj[name];}
  }
  if(stockWalk){status('Загрузка…');await prepareWalkActors(ctx,obj,signal);}
  if(p.scene==='cyanCrowd'){status('Подготовка концертной графики…');await prepareCyanCrowdTextures(ctx,obj,signal);}
  if(p.scene==='sunsetVinyl'||p.scene==='crimsonVinyl'){status('Подготовка графики винила…');await prepareVinylTextures(ctx,p.scene,obj,signal);}
  if(['sunset','cassette','electric','snowForest','darkWaters','moonlitResonance','stormHaze','mysticCandle','alpineResonance','nightDrive','digitalFloor'].includes(p.scene)){status('Подготовка графических текстур…');await prepareEnvironmentTextures(ctx,p.scene,obj,signal);}
  if(!signal.aborted&&selected?.id===p.id&&selected?._revision===p._revision&&all.some(x=>x.id===p.id&&x._revision===p._revision)){
   disposeAssets(p.id);for(const f of fonts)document.fonts.add(f);
   if(fonts.length){invalidateTextMetrics();catalogFontVersion++;}
   assets.set(p.id,{revision:p._revision,items:obj,fonts});
  }
 }finally{if(assets.get(p.id)?.items!==obj)releaseMedia(obj);}
}
function videoTime(v,t){return Number.isFinite(v.duration)&&v.duration>0?Math.max(0,Math.min(v.duration-.001,Math.max(0,t%v.duration))):0;}
function previewVideosReady(videos,t){
 return videos.every(v=>!v.error&&v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-videoTime(v,t))<.002);
}
// Track decoder inactivity, not total playback time. Reset on successful
// decoding, explicit recovery, or a new layout/selection.
let previewVideoWaits=new WeakMap();
// A completed native seek is not necessarily a newly presented video
// texture. Redraw once on presentation and once on the next paint for
// a paused preview. Neither callback changes the clock or seeks again.
const previewVideoRefresh=new WeakMap();
function cancelVideoRefresh(v){
 const old=previewVideoRefresh.get(v);if(!old)return;
 previewVideoRefresh.delete(v);
 if(old.frame!=null)cancelAnimationFrame(old.frame);
 if(old.media!=null&&typeof v.cancelVideoFrameCallback==='function')v.cancelVideoFrameCallback(old.media);
}
function refreshDecodedPreview(v,target,generation,portrait){
 cancelVideoRefresh(v);
 const pending={frame:null,media:null};previewVideoRefresh.set(v,pending);
 const current=()=>previewVideoRefresh.get(v)===pending&&!exporting&&generation===assetGen&&(cv.width<cv.height)===portrait&&audio.paused&&readyAssets&&!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target)<.002&&Math.abs(videoTime(v,audio.currentTime||0)-target)<.002;
 const redraw=()=>{if(current()){frameTime=-1;draw(true);}};
 pending.frame=requestAnimationFrame(()=>{pending.frame=null;redraw();});
 if(typeof v.requestVideoFrameCallback==='function'){
  pending.media=v.requestVideoFrameCallback(()=>{pending.media=null;redraw();});
 }
}
function resetPreviewVideoWaits(){previewVideoWaits=new WeakMap();}
function pendingPreviewVideo(v,now){
 const started=previewVideoWaits.get(v);
 if(started===undefined)previewVideoWaits.set(v,now);
 else if(now-started>=8000)throw Error('Видеофон не отвечает при подготовке кадра');
}
function syncPreviewVideos(videos,t,precise=false){
 let ready=true;const now=performance.now();
 for(const v of videos){
  const target=videoTime(v,t),tolerance=precise?.002:.055;
  // Metadata is sufficient to request a new position. A decoder with no
  // current frame must not wait indefinitely for the previous position.
  if(v.error)throw Error('Ошибка видеофона');
  if(v.readyState<1||v.seeking){pendingPreviewVideo(v,now);ready=false;continue;}
  if(v.readyState<2){pendingPreviewVideo(v,now);ready=false;}
  else previewVideoWaits.delete(v);
  if(Math.abs(v.currentTime-target)>tolerance){
   // currentTime changes synchronously, but the decoded pixels do not.
   // Keep the last complete composition until all active videos are ready.
   ready=false;pendingPreviewVideo(v,now);
   const generation=assetGen,portrait=cv.width<cv.height;
   cancelVideoRefresh(v);
   v.onseeked=()=>{v.onseeked=null;if(!exporting&&generation===assetGen&&(cv.width<cv.height)===portrait){
    frameTime=-1;draw(true);
    if(audio.paused&&!v.seeking&&Math.abs(v.currentTime-target)<.002)refreshDecodedPreview(v,target,generation,portrait);
   }};
   v.currentTime=target;
  }
 }
 return ready;
}
function seekVideoFrame(v,target,signal){
 const ready=()=>!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target)<.002;
 if(signal?.aborted)return Promise.reject(Error('Экспорт отменён'));
 if(v.error)return Promise.reject(Error('Ошибка видеофона'));
 if(ready())return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>finish(Error('Видеофон не отвечает')),8000);
  let done=false;
  function finish(err){if(done)return;done=true;clearTimeout(timer);for(const event of ['seeked','loadeddata','canplay'])v.removeEventListener(event,check);v.removeEventListener('error',bad);v.removeEventListener('emptied',bad);signal?.removeEventListener('abort',cancel);err?reject(err):resolve();}
  function cancel(){finish(Error('Экспорт отменён'));}
  function check(){if(v.error)bad();else if(ready())finish();}
  function bad(){finish(Error('Ошибка видеофона'))}
  for(const event of ['seeked','loadeddata','canplay'])v.addEventListener(event,check);
  v.addEventListener('error',bad);v.addEventListener('emptied',bad);
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted){cancel();return;}
  try{if(Math.abs(v.currentTime-target)>=.002)v.currentTime=target;check();}catch(e){finish(e)}
 });
}
async function seekExportVideos(videos,t,signal){if(!videos.length)return;await Promise.all(videos.map(v=>{previewVideoWaits.delete(v);cancelVideoRefresh(v);v.onseeked=null;return seekVideoFrame(v,videoTime(v,t),signal)}));}

translations.set('Все',['All','Барлығы']);
translations.set('Категории',['Categories','Санаттар']);
const categoryDefinitions=[['neon','Свет и неон',['stage','club','halo','miami','stormHaze','neonHex','cyanCrowd','violetOrbit','thunderLetters','beamTitle']],['retro','Ретро и атмосфера',['sunset','boombox','cassette','lake','christmas','snowForest','darkWaters','nightDrive','moonlitResonance','alpineResonance','mysticCandle','retroLights','sunsetVinyl','crimsonVinyl','violetTree']],['characters','Персонажи и аватары',['walk','avatar','silverOrbit','chromeDj','blueRock','santaBeat','alienChamber','filmDolls','neonDance']],['tech','Технологии и волны',['hud','glitch','paper','prism','backstage','electric','whiteRelief','amberTunnel','turbineCorridor','digitalFloor']],['custom','Мои пресеты',[]]];
categoryDefinitions.splice(categoryDefinitions.length-1,0,['japan','Японская эстетика',[]],['fantasy','Фэнтези и космос',[]],['nature','Природа и животные',['stormBeacon','polyPeak','paperAutumn','neonOasis','fireflyGrove','vectorCanyon','rainbowPasture','paperWinter','starlitFir','midnightCastle','iceFireworks','luminousStag','snowHamlet','prismBauble','spectrumFir','gingerCottage','winterWoofer','frostPines','snowGlobe','neonNoel','hotSpring','glowMeadow','sakuraLake','bambooZen','neonCove','jungleGlow','auroraBeats','neonCanyon','neonWoods','stormWave','echoWoods','mistyValley','lavaSound','floraBeat']],['abstract','Абстракция и частицы',['terraSound','neonSummit','terraGold']]);
for(const scene of NEW_SCENES)categoryDefinitions.find(x=>x[0]===scene.category)[2].push(scene.scene);
const categoryElements=new Map();let catalogMode='categories';const catalogScroll={all:0,categories:0};
function categoryOf(p){return categoryDefinitions.find(x=>x[2].includes(p.scene)&&stockNames.has(p.id))?.[0]||'custom';}
function localizeCategories(){for(const [id,entry] of categoryElements){entry.label.textContent=tr(categoryDefinitions.find(x=>x[0]===id)[1]);entry.toggle.setAttribute('aria-label',entry.label.textContent);}}
function categoryGrid(p){
 const id=categoryOf(p);
 if(!categoryElements.has(id)){
  const section=document.createElement('section'),body=document.createElement('div'),toggle=document.createElement('button'),label=document.createElement('span'),arrow=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');
  section.className='catalog-category';section.dataset.category=id;body.className='category-grid';body.id='category-'+id;body.hidden=true;toggle.className='secondary category-toggle';toggle.type='button';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',body.id);label.className='category-heading';label.textContent=tr(categoryDefinitions.find(x=>x[0]===id)[1]);
  arrow.setAttribute('class','category-arrow');arrow.setAttribute('viewBox','0 0 16 16');arrow.setAttribute('width','16');arrow.setAttribute('height','16');arrow.setAttribute('aria-hidden','true');arrow.setAttribute('focusable','false');path.setAttribute('d','M4 6l4 4 4-4');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');arrow.append(path);
  toggle.append(label,arrow);section.append(toggle,body);toggle.setAttribute('aria-label',label.textContent);
  // Only this category changes. The same SVG rotates around its fixed centre.
  toggle.onclick=()=>{body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden));};
  categoryElements.set(id,{section,body,toggle,label});$('catalog').append(section);
 }
 return categoryElements.get(id).body;
}
function setCatalogMode(mode){
 if(mode===catalogMode)return;
 const cat=$('catalog');catalogScroll[catalogMode]=cat.scrollTop;catalogMode=mode;
 $('catalogAll').setAttribute('aria-pressed',String(mode==='all'));$('catalogCategories').setAttribute('aria-pressed',String(mode==='categories'));
 // Reparent existing cards, preserving thumbnail identity, selection and editor state.
 buildCatalog();cat.scrollTop=catalogScroll[mode];
}
$('catalogAll').onclick=()=>setCatalogMode('all');
$('catalogCategories').onclick=()=>setCatalogMode('categories');

// Catalog classification only. No pricing, payment, or entitlement enforcement yet.
// The owner will explicitly choose which stock IDs to add here. Empty by default.
const premiumPresetIds=new Set();
function isPremiumPreset(p){return stockNames.has(p.id)&&premiumPresetIds.has(p.id);}
function makePresetCrown(){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');
 svg.setAttribute('class','preset-crown');svg.setAttribute('viewBox','0 0 20 20');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('hidden','');
 path.setAttribute('d','M2 5l4.2 3.8L10 3l3.8 5.8L18 5l-2 9H4L2 5zm2 11h12v1H4z');path.setAttribute('fill','currentColor');svg.append(path);return svg;
}
function syncPresetAccess(button,p){
 const premium=isPremiumPreset(p),crown=button.querySelector('.preset-crown');
 crown.toggleAttribute('hidden',!premium);button.dataset.access=premium?'premium':'free';
 if(premium)button.setAttribute('aria-label',presetText(p,p.name)+' · '+tr('Платная визуализация'));else button.removeAttribute('aria-label');
}
function requestPremiumPreset(p){
 // A future purchase flow can consume this event. Until then it never opens
 // a payment site, takes money, or changes the current selection.
 const handled=!document.dispatchEvent(new CustomEvent('sonomotion:premium-request',{detail:{presetId:p.id},cancelable:true}));
 if(!handled)status('Покупка пока недоступна.');
}
const catalogEntries=new Map();let catalogFontVersion=0;
// Revision-specific decoded stock thumbnail assets.
const stockThumbnails=new Map();
let artworkRefreshTimer=null,artworkRefreshPending=false;
function scheduleArtworkRefresh(){
 artworkRefreshPending=true;
 flushArtworkRefresh();
}
function flushArtworkRefresh(){
 if(!artworkRefreshPending||artworkRefreshTimer!==null||exporting||!audio.paused)return;
 artworkRefreshTimer=setTimeout(()=>{
  artworkRefreshTimer=null;
  if(exporting||!audio.paused)return;
  artworkRefreshPending=false;
  buildCatalog();
 },120);
}
function pruneStockThumbnails(){
 const revisions=new Map(all.map(p=>[p.id,p._revision]));
 for(const [key,entry] of stockThumbnails){
  const id=key.slice(0,key.indexOf('/'));
  if(revisions.get(id)!==entry.revision){
   stockThumbnails.delete(key);
   entry.controller?.abort();
   if(!borrowedStockImages.has(entry.image))entry.image.removeAttribute('src');
  }
 }
}
function stockThumbnail(p,asset){
 if(!(isCatalogStockAsset(p,asset)||(p.id==='03-walk'&&p.scene==='walk'&&WALK_RIG_ASSETS.includes(asset)))||!p.assets?.includes(asset))return null;
 const key=p.id+'/'+asset,old=stockThumbnails.get(key);
 if(old?.revision===p._revision)return old.ready?old.image:null;
 const image=new Image(),entry={revision:p._revision,image,ready:false,settled:false};stockThumbnails.set(key,entry);
 image.src='/asset/'+encodeURIComponent(p.id)+'/'+encodeURIComponent(asset)+'?rev='+encodeURIComponent(p._revision);
 const settled=ok=>{
  if(stockThumbnails.get(key)!==entry||!all.some(x=>x.id===p.id&&x._revision===entry.revision))return;
  entry.ready=ok;entry.settled=true;
  // Wait for the exact revision's requested stock layers, including failures.
  // A failed decode must also refresh the thumbnail so its fallback can render.
  if(p.assets.some(name=>{if(!isCatalogStockAsset(p,name))return false;const x=stockThumbnails.get(p.id+'/'+name);return x?.revision===p._revision&&!x.settled;}))return;
  scheduleArtworkRefresh();
 };
 const decodeController=new AbortController();
 entry.controller=decodeController;entry.promise=waitAsset(image.decode(),decodeController.signal).then(()=>{settled(true);return true;},()=>{image.removeAttribute('src');settled(false);return false;});
 return null;
}
function catalogDimensions(portrait){return portrait?[135,240]:[240,135];}
function currentCatalogDimensions(){return $('aspect').value==='square'?[180,180]:$('aspect').value==='social'?[160,200]:catalogDimensions($('aspect').value==='portrait');}
const catalogStockAssets=new Map([
 ["118-storm-beacon",{scene:"stormBeacon",assets:new Set(['beacon.webp'])}],
 ["117-poly-peak",{scene:"polyPeak",assets:new Set(['poly.webp'])}],
 ["116-terra-sound",{scene:"terraSound",assets:new Set([])}],
 ["115-paper-autumn",{scene:"paperAutumn",assets:new Set(['autumn.webp'])}],
 ["114-neon-oasis",{scene:"neonOasis",assets:new Set(['oasis.webp'])}],
 ["113-firefly-grove",{scene:"fireflyGrove",assets:new Set(['firefly-canopy.webp'])}],
 ["112-vector-canyon",{scene:"vectorCanyon",assets:new Set(['mesa.webp'])}],
 ["111-rainbow-pasture",{scene:"rainbowPasture",assets:new Set(['pasture.webp'])}],
 ["110-paper-winter",{scene:"paperWinter",assets:new Set(['paper-hills.webp'])}],
 ["109-starlit-fir",{scene:"starlitFir",assets:new Set([])}],
 ["108-midnight-castle",{scene:"midnightCastle",assets:new Set(['keep-night.webp'])}],
 ["107-ice-fireworks",{scene:"iceFireworks",assets:new Set(['frozen-dusk.webp'])}],
 ["106-luminous-stag",{scene:"luminousStag",assets:new Set(['stag-woods.webp'])}],
 ["105-snow-hamlet",{scene:"snowHamlet",assets:new Set(['hamlet.webp'])}],
 ["104-prism-bauble",{scene:"prismBauble",assets:new Set(['bauble.webp'])}],
 ["103-spectrum-fir",{scene:"spectrumFir",assets:new Set([])}],
 ["102-ginger-cottage",{scene:"gingerCottage",assets:new Set(['cookie-house.webp'])}],
 ["101-winter-woofer",{scene:"winterWoofer",assets:new Set(['holiday-snow.webp'])}],
 ["100-frost-pines",{scene:"frostPines",assets:new Set(['frozen-pond.webp'])}],
 ["99-snow-globe",{scene:"snowGlobe",assets:new Set(['globe-village.webp'])}],
 ["98-neon-noel",{scene:"neonNoel",assets:new Set(['avenue.webp'])}],
 ["97-neon-summit",{scene:"neonSummit",assets:new Set([])}],
 ["96-hot-spring",{scene:"hotSpring",assets:new Set(['thermal.webp'])}],
 ["95-glow-meadow",{scene:"glowMeadow",assets:new Set(['glade.webp'])}],
 ["94-sakura-lake",{scene:"sakuraLake",assets:new Set(['fuji.webp'])}],
 ["93-bamboo-zen",{scene:"bambooZen",assets:new Set(['grove-path.webp'])}],
 ["92-neon-cove",{scene:"neonCove",assets:new Set(['inlet.webp'])}],
 ["91-jungle-glow",{scene:"jungleGlow",assets:new Set(['jungle.webp'])}],
 ["90-aurora-beats",{scene:"auroraBeats",assets:new Set(['arctic.webp'])}],
 ["89-neon-canyon",{scene:"neonCanyon",assets:new Set(['canyon.webp'])}],
 ["88-neon-woods",{scene:"neonWoods",assets:new Set(['grove.webp'])}],
 ["87-terra-gold",{scene:"terraGold",assets:new Set([])}],
 ["86-flora-beat",{scene:"floraBeat",assets:new Set()}],
 ["85-lava-sound",{scene:"lavaSound",assets:new Set(["caldera.webp"])}],
 ["84-misty-valley",{scene:"mistyValley",assets:new Set(["valley.webp","valley-firs.webp"])}],
 ["83-echo-woods",{scene:"echoWoods",assets:new Set()}],
 ["82-storm-wave",{scene:"stormWave",assets:new Set(["squall.webp","thunder-cloud.webp"])}],
 ...NEW_SCENES.map(e=>[e.id,{scene:e.scene,assets:new Set([e.id+'-poster.webp'])}]),
 ["02-sunset", {scene:"sunset",assets:new Set(["sunset-water.jpg"])}],
 ["03-walk", {scene:"walk",assets:new Set([...["walk-hero.webp","walk-collared-male.webp","walk-bob-girl.webp","walk-sweater-male.webp","walk-bag-girl.webp","walk-ponytail-girl.webp"],...WALK_SIXTH_ASSETS,...WALK_MEN_ASSETS])}],
 ["04-club", {scene:"club",assets:new Set(["club-driver.jpg"])}],
 ["06-hud", {scene:"hud",assets:new Set(["hud-generated.jpg"])}],
 ["09-cassette", {scene:"cassette",assets:new Set(["cassette-art.webp"])}],
 ["14-lake", {scene:"lake",assets:new Set(["lake-person.webp"])}],
 ["15-christmas", {scene:"christmas",assets:new Set(["christmas-art.webp"])}],
 ["17-backstage", {scene:"backstage",assets:new Set(["backstage-generated.jpg"])}],
 ["19-dark-waters", {scene:"darkWaters",assets:new Set(["dark-sky.jpg","dark-boat.webp"])}],
 ["22-silver-orbit", {scene:"silverOrbit",assets:new Set(["silver-orbit-cover.webp"])}],
 ["23-chrome-dj", {scene:"chromeDj",assets:new Set(["chrome-dj-art.webp","dj-dance-0.webp","dj-dance-1.webp"])}],
 ["24-turbine-corridor", {scene:"turbineCorridor",assets:new Set(["turbine-atlas.webp"])}],
 ["25-night-drive", {scene:"nightDrive",assets:new Set(["night-drive-art.webp"])}],
 ["28-moonlit-resonance", {scene:"moonlitResonance",assets:new Set(["moonlit-art.webp"])}],
 ["29-alpine-resonance", {scene:"alpineResonance",assets:new Set(["alpine-art.webp"])}],
 ["30-storm-haze", {scene:"stormHaze",assets:new Set(["storm-art.webp"])}],
 ["31-mystic-candle", {scene:"mysticCandle",assets:new Set(["mystic-room.webp","mystic-objects.webp","mystic-weather.webp"])}],
 ["32-blue-rock", {scene:"blueRock",assets:new Set(["blue-rock-art.webp"])}],
 ["33-neon-hex", {scene:"neonHex",assets:new Set(["neon-hex-dj.webp","neon-hex-effects.webp"])}],
 ["34-retro-lights", {scene:"retroLights",assets:new Set(["retro-art.webp"])}],
 ["35-sunset-vinyl", {scene:"sunsetVinyl",assets:new Set(["sunset-vinyl-cover.webp","sunset-vinyl-sleeve.webp","sunset-vinyl-record.webp"])}],
 ["36-crimson-vinyl", {scene:"crimsonVinyl",assets:new Set(["crimson-vinyl-record.webp","crimson-vinyl-label.webp","crimson-vinyl-portrait.webp"])}],
 ["37-cyan-crowd", {scene:"cyanCrowd",assets:new Set(["cyan-crowd-art.webp","cyan-crowd-people.webp","cyan-crowd-detail.webp","live-dj.webp","live-arm.webp","live-fans.webp","live-gestures.webp"])}],
 ["38-violet-orbit", {scene:"violetOrbit",assets:new Set(["violet-orbit-puck.webp","violet-orbit-atmosphere.webp","violet-orbit-optics.webp"])}],
 ["39-santa-beat", {scene:"santaBeat",assets:new Set(["santa-art.webp","santa-dance.webp","santa-sleeve.webp"])}],
 ["40-digital-floor", {scene:"digitalFloor",assets:new Set(["digital-floor-art.webp"])}],
 ["41-alien-chamber", {scene:"alienChamber",assets:new Set(["alien-chamber-liquid.webp","alien-chamber-person.webp","alien-chamber-room.webp","alien-chamber-shell.webp","alien-chamber-steam-left.webp","alien-chamber-steam-right.webp","pod-dream.webp"])}],
 ["42-film-dolls", {scene:"filmDolls",assets:new Set(["film-doll-bass.webp","film-doll-high.webp","film-doll-mid.webp","film-stage-bass.webp","film-stage-high.webp","film-stage-mid.webp"])}],
 ["43-neon-dance", {scene:"neonDance",assets:new Set(["neon-dance-city.webp","neon-dance-floor.webp","neon-dance-rig.webp","neon-dance-spectrum.webp","dance-star.webp","dance-arm.webp","dance-leg.webp"])}],
 ["44-thunder-letters", {scene:"thunderLetters",assets:new Set(["thunder-artist.webp","thunder-bolts.webp","thunder-cloud.webp","thunder-sky.webp","thunder-title.webp"])}],
 ["45-beam-title", {scene:"beamTitle",assets:new Set(["beam-title-floor.png","beam-title-metal.png","beam-title-rays.png","beam-title-spectrum.png","beam-stage.webp"])}],
 ["46-violet-tree", {scene:"violetTree",assets:new Set(["violet-tree-leaves.png","violet-tree-water.webp","violet-tree-art.webp","violet-tree-roots.webp","violet-tree-core.webp","violet-tree-arms.webp"])}],
]);
function isCatalogStockAsset(p,asset){if(p.id==='03-walk'&&p.scene==='walk'&&p.assets?.includes(WALK_POSTER))return asset===WALK_POSTER;const stock=catalogStockAssets.get(p.id);return stock?.scene===p.scene&&stock.assets.has(asset);}
function buildCatalog(){
 const [tw,th]=currentCatalogDimensions();
 const cat=$('catalog'),flat=$('catalogFlat'),live=new Set(all.map(p=>p.id)),count=$('count');flat.hidden=catalogMode!=='all';if(count.textContent!==String(all.length))count.textContent=String(all.length);
 for(const [id,e] of catalogEntries)if(!live.has(id)){e.thumb.width=e.thumb.height=1;e.button.remove();catalogEntries.delete(id);models.delete(id);}
 for(let index=0;index<all.length;index++){
  const p=all[index];let e=catalogEntries.get(p.id);
  if(!e){const button=document.createElement('button'),thumb=document.createElement('canvas'),label=document.createElement('span');thumb.width=tw;thumb.height=th;button.dataset.id=p.id;button.append(thumb,label,makePresetCrown());e={button,thumb,label,key:null,refs:[]};catalogEntries.set(p.id,e);}
  const {button,thumb,label}=e,pressed=String(selected?.id===p.id),className='preset'+(pressed==='true'?' selected':'');if(button.className!==className)button.className=className;if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);if(button.disabled!==(exporting||resettingProject))button.disabled=exporting||resettingProject;const localizedName=presetText(p,p.name);if(label.textContent!==localizedName)label.textContent=localizedName;label.title=localizedName;syncPresetAccess(button,p);button.onclick=async()=>{if(exporting||resettingProject||fontPending>0)return;if(isPremiumPreset(p)){requestPremiumPreset(p);return;}if(readyAssets&&selected?.id===p.id&&selected?._revision===p._revision)return;const before=selected?{id:selected.id,revision:selected._revision}:null;await select(p);if(before&&before.id!==p.id&&selected?.id===p.id)recordHistory({action:'selection',before,after:{id:p.id,revision:p._revision}});};
  const grid=catalogMode==='all'?$('catalogFlat'):categoryGrid(p);if(button.parentNode!==grid)grid.append(button);
  const m=model(p),im=sceneImages(p);
  if(p.id==='03-walk'&&p.scene==='walk'&&WALK_RIG_ASSETS.every(name=>p.assets?.includes(name)))for(const name of WALK_RIG_ASSETS)stockThumbnail(p,name);
  for(const asset of p.assets||[])if(isCatalogStockAsset(p,asset)&&!im[asset]){const photo=stockThumbnail(p,asset);if(photo)im[asset]=photo;}
  // Do not draw expensive procedural fallbacks while real stock images decode.
  // Keep the thumbnail dimensions correct even during an aspect-ratio change.
  if(thumb.width!==tw||thumb.height!==th){thumb.width=tw;thumb.height=th;e.key=null;e.refs=[];}
  if(p.assets?.some(name=>{if(!isCatalogStockAsset(p,name)||im[name])return false;const x=stockThumbnails.get(p.id+'/'+name);return x?.revision===p._revision&&!x.settled;}))continue;
  const refs=Object.entries(im).map(([k,v])=>[k,mediaIdentity(v)]).sort(([a],[b])=>a.localeCompare(b)),key=JSON.stringify([p._revision,p.scene,m,m[APPEARANCE],catalogFontVersion,tw,th]);
  const same=e.key===key&&e.refs.length===refs.length&&refs.every(([k,v],i)=>e.refs[i][0]===k&&e.refs[i][1]===v);
  if(same)continue;
  const s=emptySignal();s.bass=.54;s.mid=.43;s.high=.48;s.energy=.5;s.beat=.35;s.bands=Float32Array.from({length:64},(_,i)=>.15+.46*Math.abs(Math.sin(i*.34))*Math.exp(-i/95));s.wave=Float32Array.from({length:64},(_,i)=>Math.sin(i*.65)*.23);
  try{
   const collection=NEW_SCENES.find(e=>e.id===p.id&&e.scene===p.scene),poster=collection&&im[p.id+'-poster.webp'];
   if(poster&&!collection.parts.every(n=>im[p.id+'-'+n+'.webp'])){const g=thumb.getContext('2d'),scale=Math.max(tw/poster.width,th/poster.height),pw=poster.width*scale,ph=poster.height*scale;g.drawImage(poster,(tw-pw)/2,(th-ph)/2,pw,ph);}
   else if(p.id==='03-walk'&&p.scene==='walk'&&p.assets?.includes(WALK_POSTER)&&!walkRigImages(im)&&!walkMotionImages(im)&&im[WALK_POSTER]){
    const g=thumb.getContext('2d'),poster=im[WALK_POSTER],scale=Math.max(tw/poster.width,th/poster.height),pw=poster.width*scale,ph=poster.height*scale;
    g.drawImage(poster,(tw-pw)/2,(th-ph)/2,pw,ph);
   }else render(thumb.getContext('2d'),p,m,s,p.scene==='sunsetVinyl'?3.2:1.4,tw,th,im,{preview:true});button.removeAttribute('title');e.key=key;e.refs=refs;}catch(err){resetFailedCanvas(thumb);button.title=tr('Ошибка миниатюры: ')+err.message;e.key=null;e.refs=[];}
 }
 // Remove empty groups from view and keep their independent expanded state for later refreshes.
 for(const {section,body} of categoryElements.values())section.hidden=catalogMode==='all'||!body.childElementCount;
}
let catalogUpdateTimer=null;
function refreshEditedPreset(dragging=false){
 // The next animation frame renders the latest model once, even at a
 // stationary audio time; no timer or thumbnail work is on this path.
 editedPreviewDirty=true;
 clearTimeout(catalogUpdateTimer);catalogUpdateTimer=null;
 if(!dragging)catalogUpdateTimer=setTimeout(()=>{catalogUpdateTimer=null;scheduleArtworkRefresh()},160);
}
// Preserve a running song across a scene load, never play an obsolete scene.
let selectionResume=null;
async function resumeScenePlayback(intent,g){
 const current=()=>selectionResume===intent&&g===assetGen&&intent.data===data&&intent.load===loadGeneration;
 if(!current())return;
 if(preparePending||playbackPending||exporting||!readyAssets){selectionResume=null;return;}
 const ok=await recoverPreviewAnalysis();
 if(!current())return;
 selectionResume=null;
 if(!ok||!readyAssets||exporting||audio.seeking||analysisError||frameTime!==audio.currentTime)return;
 try{await audio.play()}catch(e){status('Не удалось продолжить воспроизведение: '+e.message+'. Нажмите ▶.',true);}
}
async function select(p){if(exporting)return;resetPreviewScale();resetPreviewVideoWaits();cancelPhotoLoads();seekResume=null;cancelPreviewRecovery();if(!audio.paused)selectionResume={data,load:loadGeneration};const resume=selectionResume;if(selected?.id!==p.id||selected?._revision!==p._revision)cancelAssetLoad();let g=++assetGen;if(selected?.id===p.id&&!readyAssets)disposeAssets(p.id);readyAssets=false;if(!audio.paused)audio.pause();selected=p;for(const id of [...assets.keys()])if(id!==p.id)disposeAssets(id);frameTime=-1;ctx.clearRect(0,0,cv.width,cv.height);if(NEW_SCENES.some(e=>e.id===p.id&&e.scene===p.scene)){const cached=stockThumbnails.get(p.id+'/'+p.id+'-poster.webp');if(cached?.ready&&cached.revision===p._revision){const im=cached.image,r=Math.max(cv.width/im.width,cv.height/im.height),w=im.width*r,h=im.height*r;ctx.drawImage(im,(cv.width-w)/2,(cv.height-h)/2,w,h);}}else if(p.id==='03-walk'&&p.scene==='walk'){const cached=stockThumbnails.get(p.id+'/'+WALK_POSTER);if(cached?.ready&&cached.revision===p._revision){const im=cached.image,r=Math.max(cv.width/im.width,cv.height/im.height),w=im.width*r,h=im.height*r;ctx.drawImage(im,(cv.width-w)/2,(cv.height-h)/2,w,h);}}updateControls();buildCatalog();$('sceneName').textContent=presetText(p,p.name);$('description').textContent=presetText(p,p.description||'');let el=$('fields');el.textContent='';let m=model(p),im=imgs(p);for(let f of p.texts||[]){let l=document.createElement('label');l.className='field';let title=document.createElement('span');title.textContent=f.label;if(stockNames.has(p.id))title.dataset.uiText=f.label;l.append(title);const value=m[f.id]||'',sunsetTitle=p.scene==='sunset'&&f.id==='title',multiline=sunsetTitle||multilineField(f,value),inp=document.createElement(multiline?'textarea':'input');if(f.type==='lyrics'||sunsetTitle){inp.dataset.uiPlaceholder='[00:05.20] Первая строка\n[00:10.00] Вторая строка';inp.maxLength=f.maxLength||30000;}else{if(multiline)inp.className='multiline-text';else inp.type='text';inp.maxLength=f.maxLength||160;}if(p.id==='46-violet-tree'&&p.scene==='violetTree')inp.dataset.uiPlaceholder='Необязательно';inp.value=value;inp.dataset.field=f.id;inp.oninput=()=>{editText(p,f,inp.value);refreshEditedPreset()};l.append(inp);el.append(l,appearanceControls(p,f,'text'))}for(let f of p.images||[]){let l=document.createElement('div');l.className='field';photoHeading(l,f,el.children.length);let row=document.createElement('div');row.className='image-field';let thumb=document.createElement('img');thumb.alt='';thumb.dataset.photoField=f.id;if(im[f.id])thumb.src=im[f.id].src;let input=document.createElement('input');input.type='file';input.accept='image/png,image/jpeg,image/webp';input.hidden=true;input.id='img_'+f.id;let choose=document.createElement('button');choose.type='button';choose.className='button secondary';choose.dataset.uiText='Фото';choose.textContent=tr('Фото');choose.dataset.fieldLabel=f.label;choose.dataset.fieldAction='choose';choose.onclick=()=>{if(!input.disabled)input.click()};let photoVersion=0,photoController=null;let remove=document.createElement('button');remove.className='secondary';remove.textContent='×';remove.dataset.uiTitle='Убрать фото';remove.dataset.fieldLabel=f.label;remove.dataset.fieldAction='remove';remove.onclick=()=>{if(exporting)return;photoVersion++;photoController?.abort();input.value='';changePhoto(p,f.id,null);updateControls()};input.onchange=async()=>{let file=input.files[0];if(!file||exporting)return;input.value='';const version=++photoVersion;photoController?.abort();const controller=new AbortController();photoController=controller;const signal=controller.signal,pending={generation:g,controller};photoLoads.add(pending);updateControls();try{if(file.size>30*1024*1024)throw Error('Изображение больше 30 МБ');let i=new Image();i.src=URL.createObjectURL(file);try{await waitAsset(i.decode(),signal,60000)}catch(e){URL.revokeObjectURL(i.src);throw e}if(g!==assetGen||exporting||version!==photoVersion){URL.revokeObjectURL(i.src);return}if(i.naturalWidth*i.naturalHeight>16000000){const ratio=Math.sqrt(16000000/(i.naturalWidth*i.naturalHeight));const scaled=document.createElement('canvas');scaled.width=Math.max(1,Math.floor(i.naturalWidth*ratio));scaled.height=Math.max(1,Math.floor(i.naturalHeight*ratio));try{scaled.getContext('2d').drawImage(i,0,0,scaled.width,scaled.height);const b=await waitAsset(new Promise((resolve,reject)=>scaled.toBlob(v=>v?resolve(v):reject(Error('Не удалось уменьшить фото')),'image/png')),signal,60000);const reduced=new Image();reduced.src=URL.createObjectURL(b);try{await waitAsset(reduced.decode(),signal,60000)}catch(e){URL.revokeObjectURL(reduced.src);throw e}URL.revokeObjectURL(i.src);i=reduced;}catch(e){URL.revokeObjectURL(i.src);throw e}finally{scaled.width=1;scaled.height=1;}if(g!==assetGen||exporting||version!==photoVersion){URL.revokeObjectURL(i.src);return}}changePhoto(p,f.id,i)}catch(e){if(g===assetGen&&version===photoVersion)status('Ошибка изображения: '+e.message,true)}finally{photoLoads.delete(pending);if(photoController===controller)photoController=null;if(version===photoVersion)input.value='';updateControls()}};row.append(thumb,choose,remove,input);l.append(row);el.append(l,appearanceControls(p,f,'photo'))}if(!el.children.length)el.textContent='В этом пресете нет редактируемых полей.';localizeFields();draw(true);try{if(p.scene==='thunderLetters')await ensureFont('notoserifdisplay');if(p.scene==='beamTitle')await ensureFont('oswald');await loadAssets(p);if(g===assetGen){readyAssets=true;for(const id of [...assets.keys()])if(id!==p.id)disposeAssets(id);buildCatalog();draw(true);if(resume)await resumeScenePlayback(resume,g)}}catch(e){if(g===assetGen){selectionResume=null;readyAssets=false;status(e.message,true)}}finally{updateControls()}}
// A burst of manual refreshes during the automatic scan needs at most one forced follow-up.
let scanTask=null,scanForced=false,forcedScanTask=null;
function scan(force=false){
 if(exporting||resettingProject)return Promise.resolve(false);
 if(scanTask){
  if(!force||scanForced)return scanTask;
  if(!forcedScanTask){const follow=()=>{forcedScanTask=null;return scan(true);};forcedScanTask=scanTask.then(follow,follow);}
  return forcedScanTask;
 }
 scanForced=force;const task=scanOnce(force);scanTask=task;
 const clear=()=>{if(scanTask===task){scanTask=null;scanForced=false;}};task.then(clear,clear);return task;
}
async function scanOnce(force=false){if(scanBusy||exporting||resettingProject)return false;const recovering=force&&!readyAssets;scanBusy=true;try{let r=await libraryRequest('/api/presets',undefined,30000,'Библиотека не отвечает. Нажмите «Обновить».');if(exporting||resettingProject){libraryDirty=true;return false;}let next=JSON.stringify(r);if(next!==signature||force){if(all.length&&JSON.stringify(all.map(p=>[p.id,p._revision]))!==JSON.stringify(r.presets.map(p=>[p.id,p._revision])))clearHistory();signature=next;let current=selected?.id;for(let p of r.presets){let old=all.find(x=>x.id===p.id);if(old&&old._revision!==p._revision){disposeAssets(p.id);models.delete(p.id)}}for(const id of assets.keys())if(!r.presets.some(p=>p.id===id))disposeAssets(id);all=r.presets;pruneStockThumbnails();$('presetErrors').textContent=r.errors.map(x=>x.file+': '+x.error).join(' · ');let p=all.find(x=>x.id===current)||all[0];if(p){if(selected?.id!==p.id||selected?._revision!==p._revision||!readyAssets){await select(p)}else{selected=p;buildCatalog()}}else{cancelPhotoLoads();++assetGen;selectionResume=null;seekResume=null;cancelPreviewRecovery();cancelAssetLoad();readyAssets=false;selected=null;frameTime=-1;audio.pause();$('description').textContent='';ctx.clearRect(0,0,cv.width,cv.height);buildCatalog();$('fields').textContent=tr('Нет визуализаций');$('sceneName').textContent=tr('Нет визуализаций')};}if(recovering&&readyAssets&&lastStatusError)status('Список визуализаций обновлён.');return true;}catch(e){if(!exporting)status('Ошибка библиотеки: '+e.message,true);return false}finally{scanBusy=false;updateControls()}}
function updateControls(){for(const name of ['hardwareMode','cpuMode','gpuSettings','glMode'])$(name).disabled=exporting;
 $('encoderMode').disabled=exporting||advanced.hardware==='cpu';
 let ready=!!data&&!!musicFile&&!!selected&&readyAssets&&!preparePending;$('play').disabled=!ready||exporting||playbackPending||resettingProject;$('seek').disabled=!ready||exporting||playbackPending||resettingProject;$('export').disabled=!ready||!info?.ffmpeg||resettingProject||exporting||playbackPending||pendingPhoto()||fontPending>0||choosingOutputFolder;$('chooseOut').disabled=!info||exporting||choosingOutputFolder||openingOutputFolder;$('openOut').disabled=!info||choosingOutputFolder||openingOutputFolder;$('cancel').hidden=!exporting;$('music').disabled=exporting||preparePending||playbackPending||resettingProject;$('chooseMusic').disabled=$('music').disabled;$('aspect').disabled=exporting||resettingProject||!info;$('res').disabled=exporting||resettingProject||!info;$('fps').disabled=exporting||resettingProject||!info;$('videoQuality').disabled=exporting||resettingProject||!info;$('shutdownAfter').disabled=!desktopBridge||exporting;$('projectFile').disabled=projectBusy();$('newProject').disabled=!info||projectBusy();$('snapshot').disabled=snapshotPending||!info||!selected||!readyAssets||exporting||resettingProject;updateEstimate();document.querySelectorAll('#fields input,#fields textarea,#fields button,#fields select,#catalog button').forEach(x=>x.disabled=exporting||resettingProject||fontPending>0);$('refresh').disabled=exporting||resettingProject;}
// Cleanup is idempotent; do not lock the UI on a lost response.
async function releaseSession(path,id){if(id)try{await libraryRequest(url(path,{id}),new Blob(),10000,'Не получено подтверждение освобождения ресурса')}catch{}}
async function releaseAudioId(id){await releaseSession('/api/audio/release',id)}
async function releaseAudio(){const id=audioSession;audioSession=null;resetAnalysisCache();await releaseAudioId(id)}
async function releasePlayback(){const id=playbackSession;playbackSession=null;await releaseSession('/api/playback/release',id)}
async function fallbackPlayback(resume=false){
 if(!musicFile||preparePending||!(info?.audioDecode??info?.ffmpeg)||playbackPending||playbackFailed||playbackSession||exporting)return false;
 const gen=loadGeneration,f=musicFile,t=audio.currentTime||0;
 playbackPending=true;playbackFailed=true;updateControls();status('Подготовка совместимого звука для воспроизведения…');
 try{
  const cached=audioSession&&data?.disk;
  const r=await libraryRequest(cached?url('/api/playback/prepare',{audio_session:audioSession}):'/api/playback/prepare',cached?new Blob():f,2400000,'Не получено подтверждение подготовки совместимого звука');
  if(gen!==loadGeneration){await releaseSession('/api/playback/release',r.id);return false}
  playbackSession=r.id;audio.pause();audio.src=r.url;
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>done(Error('Не удалось загрузить совместимый звук')),15000);
   function done(err){clearTimeout(timer);audio.removeEventListener('loadedmetadata',ok);audio.removeEventListener('error',bad);err?reject(err):resolve()}
   function ok(){done()}function bad(){done(Error('Браузер не открыл совместимый звук'))}
   audio.addEventListener('loadedmetadata',ok,{once:true});audio.addEventListener('error',bad,{once:true});audio.load();
  });
  if(gen!==loadGeneration)return false;
  if(t>0)audio.currentTime=Math.min(t,audio.duration||t);
  frameTime=-1;
  status('Совместимое воспроизведение готово. Экспорт использует оригинал.');
 }catch(e){audio.removeAttribute('src');audio.load();await releasePlayback();status('Воспроизведение недоступно: '+e.message+'. Экспорт исходной музыки доступен.',true);return false}
 finally{playbackPending=false;updateControls()}
 // Keep the compatible source even if preparing the current frame fails.
 if(resume&&await recoverPreviewAnalysis()){
  try{await audio.play()}catch{status('Нажмите ▶ для воспроизведения.')}
 }
 return true;
}
$('chooseMusic').onclick=()=>{if(!$('music').disabled)$('music').click()};
$('music').onchange=()=>{const f=$('music').files[0];$('music').value='';void loadMusicFile(f);};
// Native browser decoding is a fallback, not a reason to lock the editor forever.
// A browser Blob read/decode cannot be cancelled; ignore late completion.
async function decodeLocalAudio(file){
 const controller=new AbortController();
 try{
  const bytes=await waitAsset(Promise.resolve().then(()=>file.arrayBuffer()),controller.signal,120000);
  const decoder=new OfflineAudioContext(1,1,24000);
  return await waitAsset(Promise.resolve().then(()=>decoder.decodeAudioData(bytes)),controller.signal,300000);
 }finally{controller.abort();}
}
async function loadMusicFile(f,record=true){
 if(!f||exporting||preparePending||playbackPending)return;
 if(!f.size||f.size>512*1024*1024){status(f.size?'Максимальный размер аудио — 512 МБ':'Пустой аудиофайл',true);return;}
 selectionResume=null;seekResume=null;const gen=++loadGeneration;let candidate=null,worker=null,finished=false,newURL=null,analysisTimer=null,settle;const complete=new Promise(resolve=>{settle=resolve;});
 audio.pause();preparePending=true;updateControls();status('Подготовка аудио…');progress(0);
 async function finish(error,result,duration){
  if(finished)return;finished=true;clearTimeout(analysisTimer);
  if(worker)worker.terminate();analysisWorker=null;
  let first=null;
  try{
   if(!error){
    if(!result||!Number.isInteger(result.n)||result.n<1)throw Error('Неверный результат анализа');
    if(result.disk)first=await readAnalysisBlock(result,0,candidate);
    newURL=URL.createObjectURL(f);
   }
  }catch(e){error=e.message;}
  if(error||gen!==loadGeneration){
   if(newURL)URL.revokeObjectURL(newURL);
   await releaseAudioId(candidate);candidateSession=null;preparePending=false;progress(null);updateControls();
   status('Не удалось открыть аудио: '+(error||'выбор изменён')+(musicFile?'. Предыдущая песня сохранена.':''),true);
   settle(false);return;
  }
  // Commit only after analysis and first block have succeeded. Old playback and source stay intact until this point.
  const oldSession=audioSession,oldURL=musicURL,oldFile=musicFile;
  audio.removeAttribute('src');audio.load();
  await releasePlayback();
  resetAnalysisCache();audioSession=candidate;candidateSession=null;data=result;musicFile=f;musicURL=newURL;
  if(first)analysisBlocks.set(0,first);
  playbackFailed=false;$('trackFile').textContent=f.name;$('seek').value=0;$('seek').max=duration;
  $('elapsed').textContent='0:00';$('duration').textContent=playbackClock(duration);
  audio.src=musicURL;audio.load();if(oldURL)URL.revokeObjectURL(oldURL);
  await releaseAudioId(oldSession);
  if(record)recordHistory({action:'music',before:oldFile,after:f});
  preparePending=false;progress(null);status('Музыка готова'+tempoDescription(result)+'. Выберите пресет и нажмите ▶.');updateControls();draw(true);if(audio.error)void fallbackPlayback();settle(true);
 }
 try{
  let payload,transfer=[],duration;
  if(info.audioDecode??info.ffmpeg){
   const path=audioSession?url('/api/audio/prepare',{replace:audioSession}):'/api/audio/prepare';
   // Allow the native decoder and its optional phase-cancellation rescue
   // their full server budgets, but do not wait forever for a lost reply.
   const r=await libraryRequest(path,f,4200000,'Не получено подтверждение подготовки аудио');candidate=r.id;candidateSession=candidate;duration=r.duration;
   payload={remote:{id:candidate,samples:r.samples,token:info.token,disk:true},rate:r.rate,duration};
  }else{
   // Analysis does not need a playback device. The decoder resamples at
   // 24 kHz and retains the source channels for the analysis mix.
   const decoded=await decodeLocalAudio(f);
   duration=decoded.duration;if(duration>3600)throw Error('Без FFmpeg максимальная длительность — 60 минут');
   const rate=decoded.sampleRate,mono=mixAnalysisChannels(decoded);
   payload={samples:mono,rate,duration};transfer=[mono.buffer];
  }
  status('Анализ частот, ритма и музыкальных акцентов…');worker=new Worker('audio-worker.js');analysisWorker=worker;
  // Inactivity deadline, not a total song duration limit.
  function armAnalysisTimeout(){clearTimeout(analysisTimer);analysisTimer=setTimeout(()=>void finish('Обработчик музыки перестал отвечать',null,duration),120000);}
  worker.onerror=e=>finish(e.message||'Ошибка обработчика музыки',null,duration);
  worker.onmessageerror=()=>finish('Не удалось прочитать результат анализа',null,duration);
  worker.onmessage=({data:r})=>{if(finished||gen!==loadGeneration)return;if(r.error)return finish(r.error,null,duration);if(r.progress!==undefined){if(Number.isFinite(r.progress)&&r.progress>=0&&r.progress<=1){armAnalysisTimeout();progress(r.progress);}return;}if(r.done)void finish(null,r,duration);};
  armAnalysisTimeout();worker.postMessage(payload,transfer);
 }catch(e){await finish(e.message,null,0);}
 return complete;
}
$('play').onclick=async()=>{seekResume=null;if(audio.paused){if(!await recoverPreviewAnalysis())return;try{await audio.play()}catch(e){if(audio.error||e.name==='NotSupportedError'){if(!await fallbackPlayback(true)&&!playbackPending)status('Не удалось воспроизвести звук. Экспорт доступен.',true)}else status(e.message,true)}}else audio.pause()};audio.onplay=()=>{$('play').textContent='Ⅱ'};audio.onpause=()=>{$('play').textContent='▶';draw(true);flushArtworkRefresh()};audio.onended=()=>{audio.pause();draw(true)};audio.onerror=()=>{if(musicFile&&!exporting&&!playbackPending&&!playbackFailed)void fallbackPlayback();};$('seek').oninput=()=>seekPreview(Number($('seek').value));$('seek').onchange=()=>seekPreview(Number($('seek').value),true);audio.onseeked=()=>draw(true);$('aspect').onchange=$('res').onchange=$('fps').onchange=$('videoQuality').onchange=recordOutputChange;

 // Preview volume is deliberately independent of the source PCM and MP4 export.
 const volumeControl=$('volumeControl'),volumeButton=$('volumeButton'),volumePopup=$('volumePopup'),volumeSlider=$('volumeSlider');
 function syncPreviewVolume(){
  const value=Math.round(audio.volume*100);
  volumeSlider.value=String(value);$('volumeValue').textContent=value+'%';
  volumeButton.title=tr('Громкость: ')+value+'%';volumeButton.setAttribute('aria-label',volumeButton.title);
  volumeButton.dataset.silent=String(value===0||audio.muted);
 }
 function setVolumeOpen(open,restoreFocus=false){
  volumePopup.hidden=!open;volumeButton.setAttribute('aria-expanded',String(open));
  if(open)volumeSlider.focus({preventScroll:true});else if(restoreFocus)volumeButton.focus({preventScroll:true});
 }
 volumeButton.addEventListener('click',()=>setVolumeOpen(volumePopup.hidden));
 volumeSlider.addEventListener('input',()=>{audio.volume=Number(volumeSlider.value)/100;syncPreviewVolume();});
 audio.addEventListener('volumechange',()=>{syncPreviewVolume();rememberPreviewVolume();});
 document.addEventListener('pointerdown',e=>{if(!volumePopup.hidden&&!volumeControl.contains(e.target))setVolumeOpen(false);});
 volumeControl.addEventListener('keydown',e=>{if(e.key==='Escape'&&!volumePopup.hidden){e.preventDefault();e.stopPropagation();setVolumeOpen(false,true);}});
 volumeControl.addEventListener('focusout',e=>{if(!volumePopup.hidden&&e.relatedTarget&&!volumeControl.contains(e.relatedTarget))setVolumeOpen(false);});
 syncPreviewVolume();

$('refresh').onclick=()=>scan(true);$('openLib').onclick=()=>api('/api/open-folder',new Blob()).catch(e=>status(e.message,true));$('openOut').onclick=async()=>{if(!info||choosingOutputFolder||openingOutputFolder)return;openingOutputFolder=true;updateControls();try{const result=await libraryRequest('/api/open-folder?kind=output',new Blob(),10000,'Папка недоступна');if(typeof result.output==='string'&&!choosingOutputFolder){info.output=result.output;showOutputFolder(info.output);}}catch(e){status(e.message,true);}finally{openingOutputFolder=false;updateControls();}};
function blobFrame(canvas,signal,quality=.94){return waitAsset(new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('Не удалось получить кадр')),'image/jpeg',quality)),signal,60000)}
function exportAudioRequest(params,source,d,session){
 if(d?.disk&&session)return {path:url('/api/export/start',{...params,audio_session:session}),body:new Blob()};
 return {path:url('/api/export/start',params),body:source};
}
let cancelRequest=null,exportAbortController=null;
function requestExportCancel(){
 if(!job)return Promise.resolve(false);
 if(!cancelRequest){const id=job;cancelRequest=confirmExportCancel(signal=>api(url('/api/export/cancel',{id}),new Blob(),signal));}
 return cancelRequest;
}
$('cancel').onclick=()=>{abortExport=true;exportAbortController?.abort();$('cancel').disabled=true;status('Останавливаем экспорт…');void requestExportCancel();};
$('export').onclick=async()=>{if(exporting||resettingProject||choosingOutputFolder||preparePending||playbackPending||pendingPhoto()||fontPending>0||!data||!musicFile||!selected||!readyAssets)return;seekResume=null;shutdownRequested=$('shutdownAfter').checked&&!!desktopBridge;$('shutdownAfter').checked=false;exporting=true;abortExport=false;cancelRequest=null;exportAbortController=new AbortController();$('cancel').disabled=false;let can=null;try{audio.pause();updateControls();let [w,h]=dims(),fps=Number($('fps').value),quality=$('videoQuality').value,n=Math.ceil(data.n*fps/60),started=performance.now();can=document.createElement('canvas');can.width=w;can.height=h;let cx=can.getContext('2d',{alpha:false});if(!cx)throw Error('Не удалось создать холст экспорта');let p=selected,m=Object.assign(Object.create(null),model(p)),im=Object.assign(Object.create(null),sceneImages(p)),f=musicFile;progress(0);status('Подготовка экспорта…');if(p.scene==='miami'||p.scene==='sunset'){const loaded=await waitAsset(document.fonts.load('400 32px "Bad Script"','Artist ӘҒҚҢӨҰҮҺІ Русский'),exportAbortController.signal);if(!loaded.some(font=>font.status==='loaded'))throw Error('Не удалось загрузить шрифт неоновой сцены');invalidateTextMetrics();}const threadMode=advanced.threads;let encoderMode=advanced.hardware==='cpu'?'cpu':advanced.encoder;for(let attempt=0;attempt<2;attempt++){try{const request=exportAudioRequest({preset:p.id,w,h,frames:n,fps,quality,encoder:encoderMode,threads:threadMode,title:(m.track||m.title||f.name.replace(/\.[^.]+$/,''))},f,data,audioSession);let r=await boundedExportRequest(s=>api(request.path,request.body,s),600000,'Не получено подтверждение запуска экспорта. Повторите попытку после освобождения предыдущего задания.');job=r.id;const encoderName=({h264_qsv:'Intel Quick Sync',h264_nvenc:'NVIDIA NVENC',h264_amf:'AMD AMF',h264_mf:'Windows GPU',libx264:'CPU'})[r.encoder]||'CPU';if(abortExport){await requestExportCancel();throw Error('Экспорт отменён');}const signal=exportAbortController.signal,frameSignal=createExportSignal(data,signal,p.scene,p.reactivity),exportId=job,videos=sceneVideoSources(p,im,w<h);started=performance.now();
await streamExportFrames(n,async index=>{const t=index/fps;if(videos.length)await seekExportVideos(videos,t,signal);const values=await frameSignal(t);if(signal.aborted)throw Error('Экспорт отменён');render(cx,p,m,(p.scene==='club'||p.scene==='halo'||p.scene==='paper'||p.scene==='prism'||p.scene==='backstage'||p.scene==='sunsetVinyl'||p.scene==='crimsonVinyl'||p.scene==='filmDolls')?{...values,duration:Number($('seek').max)}:values,t,w,h,im);return blobFrame(can,signal,{standard:.88,high:.94,maximum:.98}[quality]);},(start,batch)=>boundedExportRequest(s=>api(url('/api/export/frames',{id:exportId,start,count:batch.length}),new Blob(batch,{type:'application/octet-stream'}),s),420000,'Не получено подтверждение записи кадров. Экспорт остановлен.',signal),()=>abortExport,written=>{progress(written/n);const elapsed=(performance.now()-started)/1000,eta=written>0?elapsed*(n-written)/written:0;status(`Экспорт: ${Math.floor(written/n*100)}% · ${playbackClock(written/fps)} / ${playbackClock(n/fps)} · ${w}×${h}, ${fps} FPS · ${encoderName}`);$('exportEstimate').textContent=tr('Осталось примерно')+': '+playbackClock(eta);$('exportEstimate').title=$('exportEstimate').textContent;},signal);if(abortExport)throw Error('Экспорт отменён');status('Завершение MP4…');let res=await boundedExportRequest(s=>api(url('/api/export/finish',{id:exportId}),new Blob(),s),2400000,'Не получено подтверждение сохранения MP4. Проверьте папку готовых видео.',signal);job=null;status('Видео сохранено: '+res.file);progress(1);finishExportNotification();break;}catch(e){if(e.code!=='hardware_encode_failed'||attempt!==0||abortExport||encoderMode==='cpu')throw e;job=null;cancelRequest=null;encoderMode='cpu';progress(0);status('Повтор экспорта через CPU…');}}}catch(e){exportAbortController?.abort();let cancelled=false;if(job)cancelled=await requestExportCancel();job=null;status(abortExport?(cancelled?'Экспорт отменён':'Отмена не подтверждена: '+e.message+'. Проверьте папку готовых видео.'):e.message,!abortExport||!cancelled);progress(null)}finally{exportAbortController?.abort();exportAbortController=null;cancelRequest=null;if(can){can.width=1;can.height=1;}exporting=false;if(libraryDirty)libraryChanged();$('cancel').disabled=false;frameTime=-1;updateControls();draw(true);flushArtworkRefresh()}};
window.addEventListener('pagehide',e=>{if(!e.persisted&&job)fetch(url('/api/export/cancel',{id:job}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{});if(!e.persisted&&candidateSession)fetch(url('/api/audio/release',{id:candidateSession}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{});if(!e.persisted&&audioSession)fetch(url('/api/audio/release',{id:audioSession}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{});if(!e.persisted&&playbackSession)fetch(url('/api/playback/release',{id:playbackSession}),{method:'POST',headers:{'X-MVS-Token':info.token},keepalive:true}).catch(()=>{})});
window.addEventListener('beforeunload',e=>{if(exporting){e.preventDefault();e.returnValue='';}});
document.fonts?.addEventListener('loadingdone',()=>{invalidateTextMetrics();catalogFontVersion++;if(!exporting)buildCatalog();frameTime=-1;draw(true)});
initStaticLocale();
(async()=>{try{info=await libraryRequest('/api/info',undefined,30000,'Библиотека не отвечает. Нажмите «Обновить».');applyPreferences(info.uiPreferences);restoreAdvanced(info.advancedPreferences);restorePreviewVolume(info.previewVolume);
 // Preload the bundled multilingual scene-07 font before the catalog renders.
 try{await waitAsset(document.fonts.load('400 32px "Bad Script"','Artist ӘҒҚҢӨҰҮҺІ Русский'),new AbortController().signal);invalidateTextMetrics();}catch{}
 restoreOutputSettings(info.outputSettings);lastProjectOptions=projectOptions();showOutputFolder(info.output);updateControls();resize();desktopBridge?.postMessage('library-watch-status');desktopBridge?.postMessage('store:refresh');const scanned=await scan();loop();if(scanned&&(!selected||readyAssets))status(info.ffmpeg?'Выберите визуализацию и добавьте музыку.':'Предпросмотр доступен. Экспорт недоступен: '+(info.ffmpegError||'установите FFmpeg рядом с программой.'));setInterval(()=>{const touch=(path,id)=>libraryRequest(url(path,{id}),new Blob(),10000,'Сервер не отвечает').catch(()=>{});if(exporting&&job)touch('/api/export/touch',job);if(candidateSession)touch('/api/audio/touch',candidateSession);if(audioSession&&audioSession!==candidateSession)touch('/api/audio/touch',audioSession);if(playbackSession)touch('/api/playback/touch',playbackSession)},60000)}catch(e){status(e.message,true)}})();
