"""Build original stock presets and assets. No media copied from reference videos."""
from pathlib import Path
import json, zipfile, os, tempfile
ROOT=Path(__file__).resolve().parent
def field(id,label,default='',**kw):return dict(id=id,label=label,default=default,**kw)
def image(id,label):return dict(id=id,label=label)
A=field('artist','Исполнитель','Имя исполнителя'); T=field('track','Название песни','Название песни'); H=field('title','Главный текст','Название песни'); S=field('subtitle','Дополнительный текст','Музыкальная визуализация'); C=image('cover','Фото / обложка'); BG=image('background','Фоновое фото')
def bind(channel,gain=1):return dict(channel=channel,gain=gain)
rows=[
('01-stage','01 · Световая сцена','stage',[H,S],[],{'burst':bind('onset',1.1),'lights':bind('beat',.9)},'Тёмная сцена: короткие музыкальные выбросы светящегося пигмента, распад и полное затухание, мягкие белые прожекторы, отражения и линия сигнала.','1.mp4'),
('02-sunset','02 · Тропический закат','sunset',[field('title','Верхняя надпись','Летний закат'),A,T],[],{'speaker':bind('bass',1.1)},'Ретро-магнитофон на фоне заката, движение пальм, частотный индикатор, три редактируемых текста.','2.mp4'),
('03-walk','03 · Один среди толпы','walk',[H,A,T,field('lyrics','Строки по времени (LRC)','',type='lyrics')],[],{'walk':bind('beat',.6)},'Оригинальная рисованная сцена: главный персонаж и прохожие, строки текста по времени. Для синхронизации строк введите метки LRC.','3.mp4'),
('04-club','04 · Неоновая сцена','club',[A,T],[C],{'speaker':bind('bass',1),'lights':bind('beat',1.1)},'Динамики, прожекторы, обложка, таймер и спектр. Бас управляет мембранами, удары — светом.','4.mp4'),
('05-halo','05 · Неоновое кольцо','halo',[A,T],[C],{'ring':bind('bass',1.0)},'Круговой частотный спектр, двухцветное свечение, центральная обложка и две подписи.','5.mp4'),
('06-hud','06 · Техно-интерфейс','hud',[A,T,field('extra','Дополнительная подпись','AUDIO SYSTEM')],[C,BG],{},'Контурный крупный текст, две фотографии, многослойная спектральная сетка.','6.mp4'),
('07-miami','07 · Неоновый город','miami',[A,T],[],{'title':bind('bass',.8),'glow':bind('energy',.9)},'Пальмы, закат, город, неоновая типографика и мягкая пульсация названия.','7.mp4'),
('08-avatar','08 · Волна и аватар','avatar',[A,T],[C,BG],{'avatar':bind('bass',1),'camera':bind('beat',.7)},'Фото в центре, фоновое фото, зеркальный спектр по бокам и нижняя линия сигнала.','8.mp4'),
('08b-boombox','08.1 · Бумбокс','boombox',[A,T],[C],{'speaker':bind('bass',1.15)},'Ретро-магнитофон, вставляемая обложка, текст на дисплее, два индикатора громкости и динамики.','8_1.mp4'),
('09-cassette','09 · Кассетный вечер','cassette',[A,T],[],{'light':bind('bass',.65)},'Ретро-комната с кассетным устройством, вращающиеся катушки и текст на корпусе.','9.mp4'),
('10-glitch','10 · Цветовая волна','glitch',[H,A,T],[],{'glitch':bind('beat',.8)},'Многослойный цветовой фон, реакция названия на удары, центральная форма сигнала.','10.mp4'),
('11-paper','11 · Бумажный глитч','paper',[A,T],[C],{},'Фиолетовый бумажный коллаж, рваная светящаяся рамка фото, цветовые вспышки и музыкальная волна.','1(20261204-182438).mp4'),
('12-prism','12 · Радужный спектр','prism',[field('title','Главный текст','MUSIC'),A,T],[BG],{},'Цветные частотные столбцы, объёмные световые лучи, отражение на волнующейся воде и редактируемый фон.','2(7).mp4'),
('14-lake','14 · Дождливое озеро','lake',[A,T],[],{},'Туманное озеро, лес, дождь, отражения, человек на деревянном причале и тонкая музыкальная волна.','4(6).mp4'),
('15-christmas','15 · Рождественская ночь','christmas',[field('title','Главный текст','Christmas'),field('subtitle','Дополнительный текст','Wish')],[],{},'Заснеженный ночной лес, праздничная ель, светящиеся рукописные надписи, снег и музыкальные огни.','5(6).mp4'),
('16-snow-forest','16 · Снежный лес','snowForest',[field('title','Главный текст','Snow - Lofi Chill Viz')],[],{},'Тёмный зимний лес, многоплановый снег, низкий туман, тонкий частотный спектр и редактируемая подпись.','6(7).mp4'),
('17-backstage','17 · За кулисами','backstage',[field('artist','Исполнитель','AUTHOR NAME'),field('title','Главный текст','SONG NAME'),field('extra','Дополнительная подпись','REMIX')],[],{},'Тёмная концертная конструкция, крупный двухстрочный текст с реакцией отдельных букв, подписи и таймер.','7(5).mp4'),
('18-electric','18 · Электрический динамик','electric',[field('title','Главный текст','SONOMOTION'),field('subtitle','Дополнительный текст','VISUALIZER')],[],{},'Металлический динамик, четыре кабеля с электрическими разрядами, голубой круговой спектр и объёмные надписи.','8(6).mp4'),
('19-dark-waters','19 · Тёмные воды','darkWaters',[field('title','Главный текст','DARK WATERS'),field('subtitle','Дополнительный текст','MUSIC VISUALIZER')],[],{},'Холодное туманное озеро, горы, движущиеся волны, одинокая лодка с отражением и тонкий дальний спектр.','9(8).mp4'),
('20-white-relief','20 · Белый рельеф','whiteRelief',[field('title','Название песни','SONG NAME'),field('artist','Исполнитель','ARTIST NAME')],[],{},'Белый рельефный спектр, мягкий направленный свет, длинные тени, две надписи и таймер.','10(7).mp4'),
('21-amber-tunnel','21 · Янтарный туннель','amberTunnel',[field('artist','Исполнитель','AUTHOR NAME'),field('track','Название песни','SONG NAME')],[],{},'Янтарный перспективный спектр, размытый диджейский пульт, пульсирующий знак, золотое свечение и две подписи.','11.mp4'),
('22-silver-orbit','22 · Серебряная орбита','silverOrbit',[A,T],[C,BG],{},'Серебряный кольцевой спектр, квадратная обложка, тёмный отражающий пол, световой туман и таймер.','12.mp4'),
('24-turbine-corridor','24 · Турбинный коридор','turbineCorridor',[A,T],[],{},'Тёмный промышленный коридор, вращающиеся вентиляторы, цветные музыкальные лучи, трубы, мокрый пол и спектр.','14.mp4'),
('25-night-drive','25 · Ночной разгон','nightDrive',[A,T],[],{},'Ночная мокрая трасса, ретрофутуристический автомобиль, электрические разряды, отражения фонарей, оранжевая музыкальная волна и объёмные надписи.','15.mp4'),
('28-moonlit-resonance','28 · Лунный резонанс','moonlitResonance',[H],[],{},'Тёмное лунное море, живое отражение луны, перспективное голубое кольцо спектра, расходящиеся волны, тонкая надпись и время.','18.mp4'),
('29-alpine-resonance','29 · Горный резонанс','alpineResonance',[H,S],[],{},'Горный пейзаж в сине-золотых сумерках, три органических световых контура спектра, локальные музыкальные вспышки, частицы и две тонкие надписи.','19.mp4'),
 ('30-storm-haze','30 · Грозовая дымка','stormHaze',[field('title','Главный текст','SONOMOTION')],[],{},'Тёмно-синяя облачная дымка, локальные голубые вспышки под музыку, объёмный тёмный знак и редактируемая надпись с подсветкой.','20.mp4'),
 ('31-mystic-candle','31 · Мистическая свеча','mysticCandle',[field('title','Главный текст','SONOMOTION - MYSTIC CANDLE')],[],{},'Горящая свеча на металлическом подсвечнике, полутёмная комната, город за окном, движущиеся облака, голубые молнии, пыль и редактируемый текст.','21.mp4'),
 ('32-blue-rock','32 · Синий рок','blueRock',[field('artist','Исполнитель','AUTHOR NAME'),field('track','Название песни','SONG NAME')],[C],{},'Сине-голубой портрет рок-гитариста, концертные прожекторы, технические сетки и полупрозрачные блоки, тонкая музыкальная волна, имя исполнителя и название песни.','22.mp4'),
 ('33-neon-hex','33 · Неоновый резонанс','neonHex',[field('track','Название песни','SONG NAME'),field('artist','Исполнитель','ARTIST NAME')],[C],{},'Неоновый перспективный коридор, зеркальные голубые спектральные панели, розовая шестиугольная рамка с диджеем и две золотистые надписи.','23.mp4'),
 ('34-retro-lights','34 · Ретро-огни','retroLights',[field('track','Название песни','RETRO LIGHTS'),field('artist','Исполнитель','Music Visualizer')],[],{},'Ночная дорога, фактурная луна, ретроавтомобиль, тонкий спектр и голубые вспышки фар.','24.mp4'),
 ('35-sunset-vinyl','35 · Летний винил','sunsetVinyl',[field('artist','Исполнитель','Author Name'),field('track','Название песни','Song Name')],[C],{},'Тёплый оранжевый фон, бумажный конверт с пальмами, вращающаяся виниловая пластинка, время и выраженный музыкальный спектр.','25.mp4'),
 ('36-crimson-vinyl','36 · Алый винил','crimsonVinyl',[field('artist','Исполнитель','Author Name'),field('track','Название песни','SONG NAME')],[C,BG],{},'Белая панель, красный портрет, вращающийся чёрный винил, выразительный двусторонний спектр и время.','26.mp4'),
 ('37-cyan-crowd','37 · Бирюзовый концерт','cyanCrowd',[field('artist','Исполнитель','AUTHOR NAME'),field('track','Название песни','Song Name')],[BG],{},'Чёрно-белый концертный зал, полупрозрачный бирюзовый диск, белый круговой спектр, контур, внешний эквалайзер, знак, таймер и две подписи.','27.mp4'),
 ('38-violet-orbit','38 · Фиолетовая орбита','violetOrbit',[field('artist','Исполнитель','Author Name'),field('track','Название песни','Song Name')],[],{},'Фиолетовая объёмная орбита: наклонный тёмный диск с золотой кромкой, голубая эмблема, вращающиеся надписи, световые волны, кольца и музыкальный спектр.','28.mp4'),
 ('39-santa-beat','39 · Санта на бите','santaBeat',[field('title','Главный текст','AUTHOR NAME - SONG NAME')],[],{},'Танцующий Санта в наушниках и тёмных очках, красный фон, жёлтые прожекторы, объёмная борода, золотой спектр и частицы.','29(1).mp4'),
 ('40-digital-floor','40 · Цифровой резонанс','digitalFloor',[field('track','Название песни','Song Name')],[],{},'Белые основания, оранжево-красные языки пламени, усиленные средние и высокие частоты, сгенерированный мокрый пол с живым отражением, название и таймер.','30(1).mp4'),
 ('41-alien-chamber','41 · Инопланетная капсула','alienChamber',[],[],{},'Взрослая инопланетянка в позе эмбриона внутри жидкостной капсулы, нисходящий пар и симметричный частотный эквалайзер.','Screenshot_15(2).webp'),
 ('42-film-dolls','42 · Куклы киноплёнки','filmDolls',[field('track','Название песни','SONG NAME'),field('artist','Исполнитель','Artist')],[],{},'Три шарнирные балерины в старой киноплёнке: средние частоты слева, бас в центре, высокие справа, ступенчатые позы и монохромный спектр рядом с надписями.','Screenshot_36.webp'),
 ('43-neon-dance','43 · Неоновый танец','neonDance',[field('artist','Исполнитель','Author Name')],[],{},'Взрослая аниме-танцовщица, 30 танцевальных связок, 10 движений головы, волосы с инерцией, ночной неоновый город, отражения и живой симметричный спектр.','Screen5000.mp4'),
 ('44-thunder-letters','44 · Грозовые буквы','thunderLetters',[field('title','Главный текст','SONOMOTION'),field('artist','Исполнитель','Artist Name')],[],{},'Грозовое небо, десять вариантов молний, локальные удары и отскоки по буквам SONOMOTION, гаснущая при разряде подпись и живая электрическая волна.','Screen6000.mp4'),
 ('45-beam-title','45 · Световой металл','beamTitle',[field('artist','Исполнитель','Artist Name'),field('title','Главный текст','SonoMotion')],[],{},'Объёмные перфорированные буквы, 12 вариантов проходящего света, отражения на фактурном полу и зеркальная частотная волна.','Screen7000.mp4'),
 ('46-violet-tree','46 · Фиолетовое дерево','violetTree',[field('artist','Исполнитель'),field('track','Название песни')],[],{},'Фиолетовое цветущее дерево над водой, световая волна от корней к веткам на бас и бит, 15 видов падающих листьев и отражённый эквалайзер.','Screenshot_6(3).webp'),
 ('47-ink-sakura','47 · Сакура тушью','inkSakura',[field('track','Название песни','Song Name'),field('artist','Исполнитель','Artist')],[],{},'Японская тушь, красное солнце, независимые ветви и цветы, летящие лепестки и каллиграфический спектр.','Screenshot_1 (owner reference, original generated art)'),
 ('48-film-projector','48 · Луч киноплёнки','filmProjector',[field('track','Название песни','Song Name'),field('artist','Исполнитель','Artist')],[],{},'Винтажный кинопроектор, вращающаяся бобина, тёплый свет, летящая пыль и золотой эквалайзер.','Screenshot_2 (owner reference, original generated art)'),
 ('49-moon-wolf','49 · Лунный волк','moonWolf',[],[],{},'Лунный лес, серебристый волк с мягкими движениями головы и шерсти, голубой спектр.','Screenshot_3 (owner reference, original generated art)'),
 ('50-ice-dragon','50 · Ледяной дракон','iceDragon',[],[],{},'Серебристый восточный дракон, плавное движение головы и дымных прядей, ледяной спектр.','Screenshot_4 (owner reference, original generated art)'),
 ('51-shattered-world','51 · Расколотая планета','shatteredWorld',[],[],{},'Разрушенная планета с раскалёнными трещинами, независимые вращающиеся осколки и красный спектр.','Screenshot_5 (owner reference, original generated art)'),
 ('52-sakura-katana','52 · Катана сакуры','sakuraKatana',[],[],{},'Катана, отражающий пол, ветви сакуры, отдельные цветы и лепестки, спектр вдоль лезвия.','Screenshot_7 (owner reference, original generated art)'),
 ('53-moon-mountains','53 · Горы под луной','moonMountains',[],[],{},'Лунные горы, движущиеся облака, живые отражения на воде и голубой горный спектр.','Screenshot_8 (owner reference, original generated art)'),
 ('54-silk-echo','54 · Шёлковое эхо','silkEcho',[],[],{},'Женский профиль, плавные серебристые ленты вокруг головы и кольцевой спектр.','Screenshot_9 (owner reference, original generated art)'),
 ('55-ink-samurai','55 · Путь самурая','inkSamurai',[],[],{},'Самурай на фоне красного солнца, движение одежды, шарфа и травы, спектр тушью.','Screenshot_10 (owner reference, original generated art)'),
 ('56-violet-headphones','56 · Фиолетовый ритм','violetHeadphones',[],[],{},'Аниме-девушка в наушниках SONOMOTION, движение волос, моргание и фиолетовый спектр.','Screenshot_11 (owner reference, original generated art)'),
 ('57-lantern-lake','57 · Озеро фонарей','lanternLake',[],[],{},'Тории над озером, качающиеся фонари, отражения, ветви сакуры и дальний спектр.','Screenshot_12 (owner reference, original generated art)'),
 ('58-dj-deck','58 · Синий диджей-пульт','djDeck',[],[],{},'Диджейский пульт с вращающимися дисками и независимыми музыкальными огнями кнопок, дальний спектр.','Screenshot_13 (owner reference, original generated art)'),
 ('59-neon-coupe','59 · Неоновое купе','neonCoupe',[],[],{},'Оригинальное вымышленное купе, неоновый мокрый город, музыкальные огни автомобиля и окон, розовый спектр.','Screenshot_14 (owner reference, original generated art)'),
 ('60-rain-window','60 · Дождь за стеклом','rainWindow',[],[],{},'Дождливое стекло, стекающие капли, мягко мерцающие тёплые фонари и прохладный спектр.','Screenshot_16 (owner reference, original generated art)'),
 ('61-crimson-rose','61 · Алая роза','crimsonRose',[],[],{},'Алая роза с качающимися листьями, вращающееся световое кольцо, падающие лепестки и красный спектр.','Screenshot_17 (owner reference, original generated art)'),
 ('62-clay-lofi','62 · Уютный лоу-фай','clayLofi',[field('title','Главный текст','Suno Motion')],[],{},'Керамические предметы, пять вариантов пара, движущееся облако и глиняный спектр.','Screenshot_19 (owner reference, original generated art)'),
 ('63-neon-wanderer','63 · Неоновый странник','neonWanderer',[],[],{},'Неоновая улица, независимые вывески, персонаж с поворотами головы, кольцевой спектр и отражения.','Screenshot_20 (owner reference, original generated art)'),
 ('64-sakura-night','64 · Лунная сакура','sakuraNight',[],[],{},'Лунное озеро, сакура и пять качающихся ветвей, падающие лепестки и волны.','Screenshot_21 (owner reference, original generated art)'),
 ('65-amber-turntable','65 · Янтарный винил','amberTurntable',[],[],{},'Янтарная пластинка, вращение, тонарм и спектр по ободу.','Screenshot_22 (owner reference, original generated art)'),
 ('66-blue-speaker','66 · Синий бас','blueSpeaker',[],[],{},'Динамик с пульсирующей мембраной, независимые камни, дым и голубое свечение.','Screenshot_23 (owner reference, original generated art)'),
 ('67-monochrome-rain','67 · Чёрно-белый дождь','monochromeRain',[],[],{},'Дождливая улица, человек под зонтом, фонари, дождь и мокрые отражения.','Screenshot_24 (owner reference, original generated art)'),
 ('68-amber-owl','68 · Янтарная сова','amberOwl',[],[],{},'Реалистичная сова, моргание, повороты головы, ушные перья и янтарный спектр.','Screenshot_25 (owner reference, original generated art)'),
 ('69-pigment-tide','69 · Прилив красок','pigmentTide',[],[],{},'Человек в воде, движение рукавов, красочные частицы, водные круги.','Screenshot_26 (owner reference, original generated art)'),
 ('70-smoke-circle','70 · Дымовой резонанс','smokeCircle',[],[],{},'Тридцать разных красных, белых и чёрных дымовых спрайтов, светящееся кольцо.','Screenshot_27 (owner reference, original generated art)'),
 ('71-palm-sunset','71 · Пальмовый ретро-закат','palmSunset',[],[],{},'Пальмы с движением, ретро-закат, отражающий пол и розовый спектр.','Screenshot_28 (owner reference, original generated art)'),
 ('72-neon-piano','72 · Неоновая симфония','neonPiano',[field('title','Главный текст','AI Symphony'),field('artist','Исполнитель','Cinematic')],[],{},'Неоновые клавиши без руки, индивидуальная музыкальная реакция, ноты и две верхние надписи.','Screenshot_35 (owner reference, original generated art)'),
 ('73-ink-dragon','73 · Дракон тушью','inkDragon',[],[],{},'Дракон тушью с отдельной головой и ветвями, светящимися глазами.','Screenshot_37 (owner reference, original generated art)'),
 ('74-desert-resonance','74 · Резонанс пустыни','desertResonance',[],[],{},'Парящие камни, независимая левитация и кольца под бас.','Screenshot_38 (owner reference, original generated art)'),
 ('75-cellular-wave','75 · Переливы клеток','cellularWave',[],[],{},'Деформирующиеся переливающиеся пузыри со спектром внутри.','Screenshot_39 (owner reference, original generated art)'),
 ('76-mobius-loop','76 · Лента Мёбиуса','mobiusLoop',[],[],{},'Золотая лента Мёбиуса, светящиеся частицы и отражающий пол.','Screenshot_40 (owner reference, original generated art)'),
 ('77-ballet-light','77 · Балет света','balletLight',[],[],{},'Балерина, движение ткани, ленты и световые частицы.','Screenshot_50 (owner reference, original generated art)'),
 ('78-lightning-wave','78 · Волна молний','lightningWave',[],[],{},'Пятнадцать разных облаков, спектр-молния и голубая подсветка.','Screenshot_325 (owner reference, original generated art)'),
 ('79-retro-mountains','79 · Закат над горами','retroMountains',[],[],{},'Ретро-закат над горами, солнце, вода и отражение спектра.','Screenshot_336 (owner reference, original generated art)'),
 ('80-dashboard-pulse','80 · Пульс приборной панели','dashboardPulse',[],[],{},'Спектр в форме шкалы спидометра, руль, без кнопки play.','Screenshot_347 (owner reference, original generated art)'),
 ('81-vinyl-spectrum','81 · Виниловый спектр','vinylSpectrum',[],[],{},'Вращающийся винил с дугой спектра и оригинальным логотипом.','Screenshot_358 (owner reference, original generated art)'),
 ('82-storm-wave','82 · Штормовая волна','stormWave',[field('artist','Исполнитель','STORM'),field('track','Название песни','WAVE')],[],{},'Грозовой фронт, ветер, волны и молнии на ударах баса.','Owner photo 1, original storm plate and procedural sea'),
 ('83-echo-woods','83 · Эхо леса','echoWoods',[field('title','Заголовок','ECHO WOODS')],[],{},'Гранёные горы, хвойный лес и золотисто-голубой спектр по изгибу долины.','Owner photo 2, original procedural landscape'),
 ('84-misty-valley','84 · Туманная долина','mistyValley',[field('title','Заголовок','MISTY VALLEY')],[],{},'Туман над хвойным лесом, мягкий ветер и светлый спектр в долине.','Owner photo 3, original forest plate and independent foreground pines'),
 ('85-lava-sound','85 · Звук лавы','lavaSound',[field('title','Заголовок','LAVA SOUND')],[],{},'Поток лавы, клубы вулканического дыма и огненный спектр.','Owner photo 4, original volcanic landscape'),
 ('86-flora-beat','86 · Цветочный ритм','floraBeat',[field('artist','Исполнитель','FLORA'),field('track','Название песни','BEAT')],[],{},'Лепестки на ветру и розовый спектр по обе стороны стебля.','Owner photo 5, procedural botanical illustration'),
 ('87-terra-gold','87 · Золотой рельеф','terraGold',[field('title','Заголовок','TERRA GOLD')],[],{},'Золотой спектр на неподвижной дуге и живые линии рельефа.','Owner photo 6, Terra Gold'),
 ('88-neon-woods','88 · Неоновый лес','neonWoods',[field('title','Заголовок','NEON WOODS')],[],{},'Светящиеся грибы, спектр вдоль тропы и мягкие вспышки на басах.','Owner photo 8, Neon Woods'),
 ('89-neon-canyon','89 · Неоновый каньон','neonCanyon',[field('title','Заголовок','NEON CANYON')],[],{},'Бирюзовый и розовый спектр на склонах ночного каньона.','Owner photo 9, Neon Canyon'),
 ('90-aurora-beats','90 · Северное сияние','auroraBeats',[field('title','Заголовок','AURORA BEATS')],[],{},'Двенадцать переливов сияния и отражение спектра на льду.','Owner photo 10, Aurora Beats'),
 ('91-jungle-glow','91 · Сияние джунглей','jungleGlow',[field('title','Заголовок','JUNGLE GLOW')],[],{},'Листья на ветру, водопад и спектр вдоль ручья.','Owner photo 11, Jungle Glow'),
 ('92-neon-cove','92 · Неоновая заводь','neonCove',[field('title','Заголовок','NEON COVE')],[],{},'Световой спектр и его отражение на воде.','Owner photo 12, Neon Cove'),
 ('93-bamboo-zen','93 · Бамбуковая тропа','bambooZen',[field('title','Заголовок','BAMBOO ZEN')],[],{},'Бамбук на ветру, солнечные лучи и золотой спектр.','Owner photo 13, Bamboo Zen'),
 ('94-sakura-lake','94 · Озеро сакуры','sakuraLake',[field('title','Заголовок','SAKURA LAKE')],[],{},'Ветки на ветру, лепестки и отражение спектра на озере.','Owner photo 14, Sakura Lake'),
 ('95-glow-meadow','95 · Светящаяся поляна','glowMeadow',[field('title','Заголовок','GLOW MEADOW')],[],{},'Светлячки и цветы вдоль изогнутого спектра.','Owner photo 15, Glow Meadow'),
 ('96-hot-spring','96 · Горячий источник','hotSpring',[field('title','Заголовок','VOLCANIC ECHO')],[],{},'Пар над светящейся водой и огненный спектр.','Owner photo 16, Hot Spring'),
 ('97-neon-summit','97 · Неоновая гора','neonSummit',[field('title','Заголовок','TERRA GRID')],[],{},'Световые линии на склонах пульсируют в такт музыке.','Owner photo 17, Neon Summit'),
 ('98-neon-noel','98 · Новогодний город','neonNoel',[field('title','Заголовок','NEON NOEL')],[],{},'Неоновые вывески и ёлка в ритме музыки.','Owner photo 18, Neon Noel'),
 ('99-snow-globe','99 · Снежный шар','snowGlobe',[field('title','Заголовок','SNOW GLOBE')],[],{},'Заснеженная деревня и спектр по дуге стеклянного шара.','Owner photo 19, Snow Globe'),
 ('100-frost-pines','100 · Ледяной лес','frostPines',[field('title','Заголовок','FROST PINES')],[],{},'Лунный лес и отражение спектра на льду.','Owner photo 20, Frost Pines'),
 ('101-winter-woofer','101 · Зимняя колонка','winterWoofer',[field('title','Заголовок','WINTER BASS')],[],{},'Динамик на басах, боковые спектры и снег.','Owner photo 21, Winter Bass'),
 ('102-ginger-cottage','102 · Пряничный домик','gingerCottage',[field('title','Заголовок','GINGERBREAD')],[],{},'Пар над чашкой, дым из трубы и пастельный спектр.','Owner photo 22, Gingerbread Cottage'),
 ('103-spectrum-fir','103 · Ёлка-эквалайзер','spectrumFir',[field('title','Заголовок','SPECTRUM FIR')],[],{},'Музыкальные ветви, неподвижная звезда и основание.','Owner photo 23, Spectrum Fir'),
 ('104-prism-bauble','104 · Ёлочная игрушка','prismBauble',[field('title','Заголовок','PRISM')],[],{},'Радужный спектр внутри стеклянной игрушки.','Owner photo 24, Prism Bauble'),
 ('105-snow-hamlet','105 · Зимняя деревня','snowHamlet',[field('title','Заголовок','WINTER NIGHT')],[],{},'Снег, тёплые окна и огни праздничной ёлки.','Owner photo 25, Winter Village'),
 ('106-luminous-stag','106 · Светящийся олень','luminousStag',[field('title','Заголовок','LUMINOUS STAG')],[],{},'Олень в заснеженном лесу и двухцветный спектр.','Owner photo 26, Luminous Stag'),
 ('107-ice-fireworks','107 · Фейерверки на льду','iceFireworks',[field('title','Заголовок','FIREWORKS')],[],{},'Редкие залпы на музыкальных акцентах и спектр на льду.','Owner photo 27, Fireworks on Ice'),
 ('108-midnight-castle','108 · Полночный замок','midnightCastle',[field('title','Заголовок','MIDNIGHT')],[],{},'Силуэт в центральном окне и спектр на каменной ограде.','Owner photo 28, Midnight Castle'),
 ('109-starlit-fir','109 · Звёздная ёлка','starlitFir',[field('title','Заголовок','STARLIGHT')],[],{},'Световые ленты и звёзды в ритме музыки.','Owner photo 29, Starlit Fir'),
 ('110-paper-winter','110 · Бумажная зима','paperWinter',[field('title','Заголовок','PAPER NATURE')],[],{},'Два бумажных оленя и спектр на снежном склоне.','Owner photo 30, Paper Winter'),
 ('111-rainbow-pasture','111 · Радужная долина','rainbowPasture',[field('title','Заголовок','RAINBOW VALLEY')],[],{},'Овцы на лугу и радужный спектр вдоль долины.','Owner photo 31, Rainbow Valley'),
 ('112-vector-canyon','112 · Векторный каньон','vectorCanyon',[field('title','Заголовок','VECTOR CANYON')],[],{},'Тёплый спектр на склонах каньона.','Owner photo 32, Vector Canyon'),
 ('113-firefly-grove','113 · Роща светлячков','fireflyGrove',[field('title','Заголовок','FIREFLY GROVE')],[],{},'Светлячки и золотой спектр вдоль лесной тропы.','Owner photo 33, Firefly Grove'),
 ('114-neon-oasis','114 · Неоновый оазис','neonOasis',[field('title','Заголовок','NEON OASIS')],[],{},'Сияющая вода и неоновые пальмы.','Owner photo 34, Neon Oasis'),
 ('115-paper-autumn','115 · Бумажная осень','paperAutumn',[field('title','Заголовок','PAPER AUTUMN')],[],{},'Листопад и олень на бумажных холмах.','Owner photo 35, Paper Autumn'),
 ('116-terra-sound','116 · Волны рельефа','terraSound',[field('title','Заголовок','TERRA SOUND')],[],{},'Музыкальные волны на светящихся хребтах.','Owner photo 36, Terra Sound'),
 ('117-poly-peak','117 · Многогранный пик','polyPeak',[field('title','Заголовок','POLY PEAK')],[],{},'Гранёные горы и зеркальное озеро.','Owner photo 37, Poly Peak'),
 ('118-storm-beacon','118 · Штормовой маяк','stormBeacon',[field('title','Заголовок','STORM BEACON')],[],{},'Вращающийся луч и прибой у скал.','Owner photo 38, Storm Beacon'),
]

COLLECTION_ASSETS = {
    'inkSakura': ['47-ink-sakura-bg.webp', '47-ink-sakura-hero.webp', '47-ink-sakura-branch.webp', '47-ink-sakura-flower.webp', '47-ink-sakura-petal.webp', '47-ink-sakura-petals.webp', '47-ink-sakura-sprigs.webp', '47-ink-sakura-ink-art.webp', '47-ink-sakura-poster.webp'],
    'filmProjector': ['48-film-projector-bg.webp', '48-film-projector-hero.webp', '48-film-projector-reel.webp', '48-film-projector-light-art.webp', '48-film-projector-poster.webp'],
    'moonWolf': ['49-moon-wolf-bg.webp', '49-moon-wolf-hero.webp', '49-moon-wolf-detail.webp', '49-moon-wolf-frost-art.webp', '49-moon-wolf-forest.webp', '49-moon-wolf-poster.webp'],
    'iceDragon': ['50-ice-dragon-bg.webp', '50-ice-dragon-hero.webp', '50-ice-dragon-detail.webp', '50-ice-dragon-detail2.webp', '50-ice-dragon-detail3.webp', '50-ice-dragon-detail4.webp', '50-ice-dragon-crystal-art.webp', '50-ice-dragon-poster.webp'],
    'shatteredWorld': ['51-shattered-world-bg.webp', '51-shattered-world-hero.webp', '51-shattered-world-fragment.webp', '51-shattered-world-fragment2.webp', '51-shattered-world-fragment3.webp', '51-shattered-world-fragment4.webp', '51-shattered-world-rocks.webp', '51-shattered-world-debris.webp', '51-shattered-world-crack-mask.webp', '51-shattered-world-magma-art.webp', '51-shattered-world-poster.webp'],
    'sakuraKatana': ['52-sakura-katana-bg.webp', '52-sakura-katana-hero.webp', '52-sakura-katana-branch.webp', '52-sakura-katana-flower.webp', '52-sakura-katana-flower2.webp', '52-sakura-katana-flower3.webp', '52-sakura-katana-petal.webp', '52-sakura-katana-petal2.webp', '52-sakura-katana-floor.webp', '52-sakura-katana-petals.webp', '52-sakura-katana-sprigs.webp', '52-sakura-katana-optics.webp', '52-sakura-katana-poster.webp'],
    'moonMountains': ['53-moon-mountains-bg.webp', '53-moon-mountains-cloud.webp', '53-moon-mountains-cloud2.webp', '53-moon-mountains-cloud3.webp', '53-moon-mountains-cloud4.webp', '53-moon-mountains-water.webp', '53-moon-mountains-portrait.webp', '53-moon-mountains-medium-portrait.webp', '53-moon-mountains-moonlight.webp', '53-moon-mountains-poster.webp'],
    'silkEcho': ['54-silk-echo-bg.webp', '54-silk-echo-hero.webp', '54-silk-echo-ribbon.webp', '54-silk-echo-ribbon2.webp', '54-silk-echo-ribbon3.webp', '54-silk-echo-ribbon4.webp', '54-silk-echo-silk-optics.webp', '54-silk-echo-poster.webp'],
    'inkSamurai': ['55-ink-samurai-bg.webp', '55-ink-samurai-hero.webp', '55-ink-samurai-portrait.webp', '55-ink-samurai-scarf.webp', '55-ink-samurai-scarf2.webp', '55-ink-samurai-cloak.webp', '55-ink-samurai-cloak2.webp', '55-ink-samurai-ink-wave.webp', '55-ink-samurai-ink-field.webp', '55-ink-samurai-poster.webp'],
    'violetHeadphones': ['56-violet-headphones-bg.webp', '56-violet-headphones-hero.webp', '56-violet-headphones-hair.webp', '56-violet-headphones-hair2.webp', '56-violet-headphones-hair3.webp', '56-violet-headphones-hair4.webp', '56-violet-headphones-logo.webp', '56-violet-headphones-violet-optics.webp', '56-violet-headphones-poster.webp'],
    'lanternLake': ['57-lantern-lake-bg.webp', '57-lantern-lake-lantern.webp', '57-lantern-lake-lantern2.webp', '57-lantern-lake-lantern3.webp', '57-lantern-lake-branch.webp', '57-lantern-lake-branch2.webp', '57-lantern-lake-branch3.webp', '57-lantern-lake-branch4.webp', '57-lantern-lake-flower.webp', '57-lantern-lake-water.webp', '57-lantern-lake-lights.webp', '57-lantern-lake-petals.webp', '57-lantern-lake-sprigs.webp', '57-lantern-lake-portrait.webp', '57-lantern-lake-lake-optics.webp', '57-lantern-lake-poster.webp'],
    'djDeck': ['58-dj-deck-bg.webp', '58-dj-deck-hero.webp', '58-dj-deck-wheel.webp', '58-dj-deck-wheel2.webp', '58-dj-deck-button.webp', '58-dj-deck-button2.webp', '58-dj-deck-button3.webp', '58-dj-deck-knob.webp', '58-dj-deck-fader.webp', '58-dj-deck-controls.webp', '58-dj-deck-deck-optics.webp', '58-dj-deck-poster.webp'],
    'neonCoupe': ['59-neon-coupe-bg.webp', '59-neon-coupe-hero.webp', '59-neon-coupe-lamp.webp', '59-neon-coupe-building.webp', '59-neon-coupe-building2.webp', '59-neon-coupe-building3.webp', '59-neon-coupe-building4.webp', '59-neon-coupe-floor.webp', '59-neon-coupe-lamp2.webp', '59-neon-coupe-window-mask.webp', '59-neon-coupe-window-mask2.webp', '59-neon-coupe-window-mask3.webp', '59-neon-coupe-window-mask4.webp', '59-neon-coupe-coupe-optics.webp', '59-neon-coupe-sun.webp', '59-neon-coupe-poster.webp'],
    'rainWindow': ['60-rain-window-bg.webp', '60-rain-window-lantern.webp', '60-rain-window-lantern2.webp', '60-rain-window-lantern3.webp', '60-rain-window-drop.webp', '60-rain-window-floor.webp', '60-rain-window-lights.webp', '60-rain-window-beads.webp', '60-rain-window-rain-optics.webp', '60-rain-window-poster.webp'],
    'crimsonRose': ['61-crimson-rose-bg.webp', '61-crimson-rose-hero.webp', '61-crimson-rose-leaf.webp', '61-crimson-rose-leaf2.webp', '61-crimson-rose-petal.webp', '61-crimson-rose-petal2.webp', '61-crimson-rose-petal3.webp', '61-crimson-rose-floor.webp', '61-crimson-rose-petals.webp', '61-crimson-rose-leaves.webp', '61-crimson-rose-stem.webp', '61-crimson-rose-orb.webp', '61-crimson-rose-rose-optics.webp', '61-crimson-rose-poster.webp'],
    'clayLofi': ['62-clay-lofi-bg.webp', '62-clay-lofi-floor.webp', '62-clay-lofi-atlas.webp', '62-clay-lofi-fx.webp', '62-clay-lofi-sticks.webp', '62-clay-lofi-hill.webp', '62-clay-lofi-poster.webp'],
    'neonWanderer': ['63-neon-wanderer-bg.webp', '63-neon-wanderer-facade.webp', '63-neon-wanderer-floor.webp', '63-neon-wanderer-atlas.webp', '63-neon-wanderer-gate.webp', '63-neon-wanderer-tubes.webp', '63-neon-wanderer-figure.webp', '63-neon-wanderer-sleeve.webp', '63-neon-wanderer-poster.webp'],
    'sakuraNight': ['64-sakura-night-bg.webp', '64-sakura-night-floor.webp', '64-sakura-night-atlas.webp', '64-sakura-night-fx.webp', '64-sakura-night-trunk.webp', '64-sakura-night-moon-rays.webp', '64-sakura-night-poster.webp'],
    'amberTurntable': ['65-amber-turntable-bg.webp', '65-amber-turntable-atlas.webp', '65-amber-turntable-record.webp', '65-amber-turntable-fire.webp', '65-amber-turntable-poster.webp'],
    'blueSpeaker': ['66-blue-speaker-bg.webp', '66-blue-speaker-atlas.webp', '66-blue-speaker-fx.webp', '66-blue-speaker-vapour.webp', '66-blue-speaker-shards.webp', '66-blue-speaker-rays.webp', '66-blue-speaker-poster.webp'],
    'monochromeRain': ['67-monochrome-rain-bg.webp', '67-monochrome-rain-facade.webp', '67-monochrome-rain-floor.webp', '67-monochrome-rain-atlas.webp', '67-monochrome-rain-walker.webp', '67-monochrome-rain-silver.webp', '67-monochrome-rain-poster.webp'],
    'amberOwl': ['68-amber-owl-bg.webp', '68-amber-owl-atlas.webp', '68-amber-owl-face.webp', '68-amber-owl-chest.webp', '68-amber-owl-embers.webp', '68-amber-owl-eyes.webp', '68-amber-owl-poster.webp'],
    'pigmentTide': ['69-pigment-tide-bg.webp', '69-pigment-tide-brush.webp', '69-pigment-tide-figure.webp', '69-pigment-tide-sleeve.webp', '69-pigment-tide-poster.webp'],
    'smokeCircle': ['70-smoke-circle-bg.webp', '70-smoke-circle-fx.webp', '70-smoke-circle-atlas.webp', '70-smoke-circle-jets.webp', '70-smoke-circle-poster.webp'],
    'palmSunset': ['71-palm-sunset-bg.webp', '71-palm-sunset-floor.webp', '71-palm-sunset-atlas.webp', '71-palm-sunset-sun.webp', '71-palm-sunset-city.webp', '71-palm-sunset-beams.webp', '71-palm-sunset-poster.webp'],
    'neonPiano': ['72-neon-piano-bg.webp', '72-neon-piano-keys.webp', '72-neon-piano-atlas.webp', '72-neon-piano-logo.webp', '72-neon-piano-pipes.webp', '72-neon-piano-poster.webp'],
    'inkDragon': ['73-ink-dragon-bg.webp', '73-ink-dragon-atlas.webp', '73-ink-dragon-logo.webp', '73-ink-dragon-neck.webp', '73-ink-dragon-tail.webp', '73-ink-dragon-seal.webp', '73-ink-dragon-strokes.webp', '73-ink-dragon-poster.webp'],
    'desertResonance': ['74-desert-resonance-bg.webp', '74-desert-resonance-atlas.webp', '74-desert-resonance-logo.webp', '74-desert-resonance-stone.webp', '74-desert-resonance-lava.webp', '74-desert-resonance-poster.webp'],
    'cellularWave': ['75-cellular-wave-bg.webp', '75-cellular-wave-atlas.webp', '75-cellular-wave-logo.webp', '75-cellular-wave-orb.webp', '75-cellular-wave-prism.webp', '75-cellular-wave-poster.webp'],
    'mobiusLoop': ['76-mobius-loop-bg.webp', '76-mobius-loop-floor.webp', '76-mobius-loop-atlas.webp', '76-mobius-loop-fx.webp', '76-mobius-loop-logo.webp', '76-mobius-loop-gold.webp', '76-mobius-loop-poster.webp'],
    'balletLight': ['77-ballet-light-bg.webp', '77-ballet-light-rig.webp', '77-ballet-light-atlas.webp', '77-ballet-light-fx.webp', '77-ballet-light-skirt.webp', '77-ballet-light-poster.webp'],
    'lightningWave': ['78-lightning-wave-bg.webp', '78-lightning-wave-atlas.webp', '78-lightning-wave-logo.webp', '78-lightning-wave-poster.webp'],
    'retroMountains': ['79-retro-mountains-bg.webp', '79-retro-mountains-floor.webp', '79-retro-mountains-atlas.webp', '79-retro-mountains-logo.webp', '79-retro-mountains-ridge.webp', '79-retro-mountains-poster.webp'],
    'dashboardPulse': ['80-dashboard-pulse-bg.webp', '80-dashboard-pulse-atlas.webp', '80-dashboard-pulse-poster.webp'],
    'vinylSpectrum': ['81-vinyl-spectrum-bg.webp', '81-vinyl-spectrum-atlas.webp', '81-vinyl-spectrum-logo.webp', '81-vinyl-spectrum-poster.webp'],
}

def dance_tracks(asset, raw):
    """Bind two additional stock dance takes by bone name, never by node index."""
    import struct
    if asset not in ('santa.glb', 'dancer.glb'):
        return raw

    def unpack(data):
        end = 20 + struct.unpack_from('<I', data, 12)[0]
        return json.loads(data[20:end]), bytearray(data[end+8:])

    model, payload = unpack(raw)
    nodes = {node['name']: i for i, node in enumerate(model['nodes'])}
    # Leave support feet, pelvis and accessories on the original track.
    bones = {'Chest','Spine','Neck','Head'} | {
        side + part for side in 'LR' for part in ('Clavicle','Arm','Forearm','Hand')}
    takes = [('08-avatar','fan.glb'), ('43-neon-dance','dancer.glb')
             if asset == 'santa.glb' else ('39-santa-beat','santa.glb')]
    for source, member in takes:
        with zipfile.ZipFile(ROOT/'experimental'/(source+'-3d.mvpreset')) as pack:
            donor, binary = unpack(pack.read(member))
        clip = donor['animations'][0]
        output = dict(name='Phrase-'+source, channels=[], samplers=[])
        copied = {}

        def transfer(index):
            if index not in copied:
                acc = donor['accessors'][index].copy()
                view = donor['bufferViews'][acc['bufferView']].copy()
                start = view.get('byteOffset', 0)
                payload.extend(bytes(-len(payload) % 4))
                view['byteOffset'] = len(payload)
                payload.extend(binary[start:start+view['byteLength']])
                acc['bufferView'] = len(model['bufferViews'])
                model['bufferViews'].append(view)
                copied[index] = len(model['accessors'])
                model['accessors'].append(acc)
            return copied[index]

        for channel in clip['channels']:
            target = channel['target']
            name = donor['nodes'][target['node']]['name']
            if name not in bones or target['path'] != 'rotation':
                continue
            sampler = clip['samplers'][channel['sampler']].copy()
            for key in ('input','output'):
                sampler[key] = transfer(sampler[key])
            output['channels'].append(dict(sampler=len(output['samplers']),
                                           target=dict(node=nodes[name], path='rotation')))
            output['samplers'].append(sampler)
        if len(output['channels']) != len(bones):
            raise ValueError('Incomplete dance take '+source)
        model['animations'].append(output)
    model['buffers'][0]['byteLength'] = len(payload)
    doc = json.dumps(model, separators=(',', ':')).encode()
    doc += b' ' * (-len(doc) % 4)
    payload.extend(bytes(-len(payload) % 4))
    return (struct.pack('<4sIIII', b'glTF', 2, 28+len(doc)+len(payload), len(doc), 0x4e4f534a)
            + doc + struct.pack('<II', len(payload), 0x004e4942) + payload)


def write_stock_package(destination, manifest):
    target = destination / (manifest['id'] + '.mvpreset')
    fd, name = tempfile.mkstemp(prefix='.stock-build-', suffix='.tmp', dir=destination)
    pending = Path(name)
    try:
        with os.fdopen(fd, 'wb') as stream:
            with zipfile.ZipFile(stream, 'w') as archive:
                info = zipfile.ZipInfo('manifest.json', date_time=(2026, 1, 1, 0, 0, 0))
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                info.compress_type = zipfile.ZIP_STORED
                archive.writestr(info, json.dumps(manifest, ensure_ascii=False, indent=2).encode('utf-8'))
                for asset in manifest['assets']:
                    picture = zipfile.ZipInfo(asset, date_time=(2026, 1, 1, 0, 0, 0))
                    picture.create_system = 3
                    picture.external_attr = 0o100644 << 16
                    picture.compress_type = zipfile.ZIP_STORED
                    if asset.endswith('.glb'):
                        # Reuse just the skinned model, without shipping duplicate presets.
                        source = ROOT / 'experimental' / (manifest['id'] + '-3d.mvpreset')
                        with zipfile.ZipFile(source) as bundle:
                            archive.writestr(picture, dance_tracks(asset, bundle.read(asset)))
                    else:
                        archive.writestr(picture, (ROOT / 'web' / picture.filename).read_bytes())
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(pending, target)
    finally:
        pending.unlink(missing_ok=True)


def build_presets(destination):
    destination.mkdir(exist_ok=True)
    for key,scene in [('13-skull','skull'),('23-chrome-dj','chromeDj'),('26-moon-drift','moonDrift'),('27-midnight-lyrics','midnightLyrics')]:
        retired=destination/(key+'.mvpreset')
        if retired.is_file() and not retired.is_symlink():
            with zipfile.ZipFile(retired) as archive:
                m=json.loads(archive.read('manifest.json'))
            if m.get('id')==key and m.get('scene')==scene:
                retired.unlink()
    for preset_id, name, scene, texts, images, bindings, description, reference in rows:
        manifest = {
            'version': 1, 'id': preset_id, 'name': name, 'scene': scene,
            'texts': texts, 'images': images, 'bindings': bindings,
            'reactivity': {'sub': 1, 'bass': 1, 'mid': 1, 'high': 1, 'energy': 1, 'onset': 1, 'beat': 1},
            'description': description, 'reference': reference,
            'status': 'original procedural prototype', 'assets': [],
        }
        if scene in COLLECTION_ASSETS:
            manifest['assets'] = COLLECTION_ASSETS[scene]
            manifest['status'] = 'original generated independent artwork layers, deterministic audio-reactive motion and offline catalog poster'
        elif scene == 'echoWoods':
            manifest['status'] = 'Layered fir valley with a terrain-following frequency spectrum'
        elif scene == 'mistyValley':
            manifest['assets'] = ['valley.webp', 'valley-firs.webp']
            manifest['status'] = 'Layered fog, six independent firs and valley spectrum'
        elif scene == 'lavaSound':
            manifest['assets'] = ['caldera.webp']
            manifest['status'] = 'Molten current, volcanic ash, rising sparks and ember spectrum'
        elif scene == 'floraBeat':
            manifest['status'] = 'Hinged petals, intermittent breeze and split curved spectrum'
        elif scene == 'terraGold':
            manifest['assets'] = []
            manifest['status'] = 'Golden spectrum on a fixed curve with flowing contours.'
        elif scene == 'neonWoods':
            manifest['assets'] = ['grove.webp']
            manifest['status'] = 'Glowing mushrooms, a spectrum along the trail and gentle bass flashes.'
        elif scene == 'neonCanyon':
            manifest['assets'] = ['canyon.webp']
            manifest['status'] = 'Turquoise and rose spectrum along the canyon slopes.'
        elif scene == 'auroraBeats':
            manifest['assets'] = ['arctic.webp']
            manifest['status'] = 'Twelve auroral forms and a spectrum reflected on ice.'
        elif scene == 'jungleGlow':
            manifest['assets'] = ['jungle.webp']
            manifest['status'] = 'Leaves in the breeze, a waterfall and a spectrum along the stream.'
        elif scene == 'neonCove':
            manifest['assets'] = ['inlet.webp']
            manifest['status'] = 'A luminous spectrum reflected on the water.'
        elif scene == 'bambooZen':
            manifest['assets'] = ['grove-path.webp']
            manifest['status'] = 'Swaying bamboo, sunlight and a golden spectrum.'
        elif scene == 'sakuraLake':
            manifest['assets'] = ['fuji.webp']
            manifest['status'] = 'Swaying branches, petals and a spectrum reflected in the lake.'
        elif scene == 'glowMeadow':
            manifest['assets'] = ['glade.webp']
            manifest['status'] = 'Fireflies and flowers along a curved spectrum.'
        elif scene == 'hotSpring':
            manifest['assets'] = ['thermal.webp']
            manifest['status'] = 'Steam above glowing water and a fiery spectrum.'
        elif scene == 'neonSummit':
            manifest['assets'] = []
            manifest['status'] = 'Light trails on the slopes pulse to the beat.'
        elif scene == 'neonNoel':
            manifest['assets'] = ['avenue.webp']
            manifest['status'] = 'Neon signs and a tree lit to the beat.'
        elif scene == 'snowGlobe':
            manifest['assets'] = ['globe-village.webp']
            manifest['status'] = 'A snowy village and spectrum following the glass globe.'
        elif scene == 'frostPines':
            manifest['assets'] = ['frozen-pond.webp']
            manifest['status'] = 'Moonlit forest and a spectrum reflected on ice.'
        elif scene == 'winterWoofer':
            manifest['assets'] = ['holiday-snow.webp']
            manifest['status'] = 'Bass-driven speaker with side spectra and snow.'
        elif scene == 'gingerCottage':
            manifest['assets'] = ['cookie-house.webp']
            manifest['status'] = 'Hot cocoa, chimney smoke and a pastel spectrum.'
        elif scene == 'spectrumFir':
            manifest['assets'] = []
            manifest['status'] = 'Frequency branches with a steady star and base.'
        elif scene == 'prismBauble':
            manifest['assets'] = ['bauble.webp']
            manifest['status'] = 'A rainbow spectrum inside a glass ornament.'
        elif scene == 'snowHamlet':
            manifest['assets'] = ['hamlet.webp']
            manifest['status'] = 'Snow, warm windows and festive tree lights.'
        elif scene == 'luminousStag':
            manifest['assets'] = ['stag-woods.webp']
            manifest['status'] = 'A glowing stag in a snowy forest with a two-tone spectrum.'
        elif scene == 'iceFireworks':
            manifest['assets'] = ['frozen-dusk.webp']
            manifest['status'] = 'Occasional fireworks on musical accents and a spectrum on ice.'
        elif scene == 'midnightCastle':
            manifest['assets'] = ['keep-night.webp']
            manifest['status'] = 'A silhouette in the central window and spectrum on the stone railing.'
        elif scene == 'starlitFir':
            manifest['assets'] = []
            manifest['status'] = 'Luminous ribbons and stars in time with music.'
        elif scene == 'paperWinter':
            manifest['assets'] = ['paper-hills.webp']
            manifest['status'] = 'Two paper deer and a spectrum on the snow.'
        elif scene == 'rainbowPasture':
            manifest['assets'] = ['pasture.webp']
            manifest['status'] = 'Sheep in a meadow and a rainbow spectrum across the valley.'
        elif scene == 'vectorCanyon':
            manifest['assets'] = ['mesa.webp']
            manifest['status'] = 'Warm spectrum on canyon slopes.'
        elif scene == 'fireflyGrove':
            manifest['assets'] = ['firefly-canopy.webp']
            manifest['status'] = 'Fireflies and a golden spectrum on the woodland trail.'
        elif scene == 'neonOasis':
            manifest['assets'] = ['oasis.webp']
            manifest['status'] = 'Glowing water and neon palms.'
        elif scene == 'paperAutumn':
            manifest['assets'] = ['autumn.webp']
            manifest['status'] = 'Falling leaves and a deer among paper hills.'
        elif scene == 'terraSound':
            manifest['assets'] = []
            manifest['status'] = 'Music waves on luminous ridges.'
        elif scene == 'polyPeak':
            manifest['assets'] = ['poly.webp']
            manifest['status'] = 'Faceted mountains and a mirror lake.'
        elif scene == 'stormBeacon':
            manifest['assets'] = ['beacon.webp']
            manifest['status'] = 'Rotating beam and breaking surf.'
        elif scene == 'stormWave':
            manifest['assets'] = ['squall.webp', 'thunder-cloud.webp']
            manifest['status'] = 'Original storm sky, wind-driven banks, projected waves and bass-triggered lightning'
        elif scene == 'backstage':
            manifest['assets'] = ['backstage-generated.jpg']
            manifest['status'] = 'original generated background with procedural animation'
        elif scene == 'darkWaters':
            manifest['assets'] = ['dark-sky.jpg', 'dark-boat.webp']
            manifest['status'] = 'original generated landscape and boat with procedural animation'
        elif scene == 'cassette':
            manifest['assets'] = ['cassette-art.webp']
            manifest['status'] = 'original generated cartoon props with procedural animation'
        elif scene == 'lake':
            manifest['assets'] = ['lake-person.webp']
            manifest['status'] = 'original generated articulated seated figure with procedural environment'
        elif scene == 'christmas':
            manifest['assets'] = ['christmas-art.webp']
            manifest['status'] = 'original generated winter sprites with procedural animation'
        elif scene == 'santaBeat':
            manifest['assets'] = ['santa-art.webp']
            manifest['status'] = 'original articulated Santa, animated stage lights and optical particles'
        elif scene == 'sunset':
            manifest['assets'] = ['sunset-water.jpg']
            manifest['status'] = 'three separate animated water pools with original generated diffuse texture'
        elif scene == 'walk':
            manifest['assets'] = ["walk-hero.webp","walk-collared-male.webp","walk-bob-girl.webp","walk-sweater-male.webp","walk-bag-girl.webp","walk-ponytail-girl.webp","walk-sixth-0.png","walk-sixth-1.png","walk-sixth-2.png","walk-sixth-3.png","walk-sixth-expression.png","walk-male-1.webp","walk-male-2.webp"] + [f"walk-rig-{i}.webp" for i in range(8)] + ["walk-motion-poster.webp"]
            manifest['status'] = 'eight compact original-art articulated sprites with continuous joint positions, equal fixed-length paired bones, rigid shoes and independent blink timing; instant lightweight catalog preload, retained legacy fallback and editable lyrics'
        elif scene == 'hud':
            manifest['assets'] = ['hud-generated.jpg']
            manifest['status'] = 'original generated concert portrait with live atmospheric and spectral animation'
        elif scene == 'sunsetVinyl':
            manifest['assets'] = ['sunset-vinyl-cover.webp', 'sunset-vinyl-sleeve.webp', 'sunset-vinyl-record.webp']
            manifest['status'] = 'separate generated summer sleeves and spinning record, centered composition and 128 live spectrum bars'
        elif scene == 'crimsonVinyl':
            manifest['assets'] = ['crimson-vinyl-record.webp', 'crimson-vinyl-label.webp', 'crimson-vinyl-portrait.webp']
            manifest['status'] = 'separate generated portrait, spinning record and label, live spectrum without release metadata'
        elif scene == 'cyanCrowd':
            manifest['assets'] = ['cyan-crowd-art.webp','cyan-crowd-people.webp','cyan-crowd-detail.webp']
            manifest['status'] = 'twenty unique generated spectators with continuous articulated gestures, moving DJ and live cyan optics'
        elif scene == 'retroLights':
            manifest['assets'] = ['retro-art.webp']
            manifest['status'] = 'original generated retro coupe, sky, moon, road and traffic light with live musical optics'
        elif scene == 'neonHex':
            manifest['assets'] = ['neon-hex-dj.webp', 'neon-hex-effects.webp']
            manifest['status'] = 'generated replaceable DJ portrait, optical textures and delayed musical pulses'
        elif scene == 'violetOrbit':
            manifest['assets'] = ['violet-orbit-puck.webp', 'violet-orbit-atmosphere.webp', 'violet-orbit-optics.webp']
            manifest['status'] = 'original generated center, diffuse atmosphere and independent optical palette; live 192-point spectrum with soft mid/high gain'
        elif scene == 'blueRock':
            manifest['assets'] = ['blue-rock-art.webp']
            manifest['status'] = 'original generated replaceable concert portrait with beat-responsive full scene and bright local musical waveform; no badge'
        elif scene == 'mysticCandle':
            manifest['assets'] = ['mystic-room.webp', 'mystic-objects.webp', 'mystic-weather.webp']
            manifest['status'] = 'generated dim interior, independent candle and holder, flame, window and twelve lightning shapes with moving clouds; no apparition'
        elif scene == 'stormHaze':
            manifest['assets'] = ['storm-art.webp']
            manifest['status'] = 'original generated storm cloud and twenty branching discharges behind animated cloud layers'
        elif scene == 'alpineResonance':
            manifest['assets'] = ['alpine-art.webp']
            manifest['status'] = 'original generated mountain, sky, clouds, descending fog and solar backlight with three responsive contours'
        elif scene == 'moonlitResonance':
            manifest['assets'] = ['moonlit-art.webp']
            manifest['status'] = 'original generated night sky, moon, moving sea and reflected moonlight'
        elif scene == 'nightDrive':
            manifest['assets'] = ['night-drive-art.webp']
            manifest['status'] = 'six original generated night driving layers and directional tail-light spectrum'
        elif scene == 'turbineCorridor':
            manifest['assets'] = ['turbine-atlas.webp']
            manifest['status'] = 'six original generated industrial materials, rotating fans and transient-only light'
        elif scene == 'silverOrbit':
            manifest['assets'] = ['silver-orbit-cover.webp']
            manifest['status'] = 'original generated replaceable photographic cover with live silver spectrum'
        elif scene == 'digitalFloor':
            manifest['assets'] = ['digital-floor-art.webp']
            manifest['status'] = 'original generated atmospheric wet floor with independently animated fire spectrum and projected reflections'
        elif scene == 'alienChamber':
            manifest['assets'] = ["alien-chamber-liquid.webp","alien-chamber-person.webp","alien-chamber-room.webp","alien-chamber-shell.webp","alien-chamber-steam-left.webp","alien-chamber-steam-right.webp"]
            manifest['status'] = 'original generated room, vessel, liquid, adult alien and two steam layers; deterministic mesh and mirrored spectrum'
        elif scene == 'violetTree':
            manifest['assets'] = ['violet-tree-leaves.png', 'violet-tree-water.webp', 'violet-tree-art.webp', 'violet-tree-roots.webp','violet-tree-core.webp','violet-tree-arms.webp']
            manifest['status'] = 'original neural-generated tree cutout, separately generated luminous root texture and water surface, transparent atlas of fifteen leaf sprites; image-aligned root and branch conductors, travelling wave with interpolated root texture delays, independent sky and spectrum, live reflections, procedural fallback'
        elif scene == 'beamTitle':
            manifest['assets'] = ["beam-title-floor.png","beam-title-metal.png","beam-title-rays.png","beam-title-spectrum.png"]
            manifest['status'] = 'original generated concrete, perforated metal, twelve optical profiles, spectrum texture and editable multilingual titles'
        elif scene == 'thunderLetters':
            manifest['assets'] = ['thunder-artist.webp','thunder-bolts.webp','thunder-cloud.webp','thunder-sky.webp','thunder-title.webp']
            manifest['status'] = 'original generated storm layers, ten discharge variants, editable multilingual metallic title with alpha-sampled contacts, generated main filaments, rapid measured transients and dimmed editable artist caption'
        elif scene == 'neonDance':
            manifest['assets'] = ['neon-dance-city.webp','neon-dance-floor.webp','neon-dance-rig.webp','neon-dance-spectrum.webp']
            manifest['status'] = 'original generated articulated adult anime dancer, independent city and floor, 30 choreographic phrases, 10 head patterns and measured music response'
        elif scene == 'filmDolls':
            manifest['assets'] = ["film-doll-bass.webp","film-doll-high.webp","film-doll-mid.webp","film-stage-bass.webp","film-stage-high.webp","film-stage-mid.webp"]
            manifest['status'] = 'original generated three articulated dolls and three film stages; independent measured frequency cues and 15 stop-motion poses each'
        elif scene == 'club':
            manifest['assets'] = ['club-driver.jpg']
            manifest['status'] = 'original generated speaker surface with independently animated cones and stage lighting'
        layers = {
            'alienChamber': 'pod-dream',
            'santaBeat': 'santa-dance santa-sleeve',
            'neonDance': 'dance-star dance-arm dance-leg',
            'beamTitle': 'beam-stage',
        }
        if scene in layers:
            manifest['assets'] += [k+'.webp' for k in layers[scene].split()]
        actor = {'christmas':'winter.glb','santaBeat':'santa.glb','neonDance':'dancer.glb'}.get(scene)
        if actor:
            manifest['assets'].append(actor)
        if scene == 'cyanCrowd':
            manifest['assets'] = ['cyan-crowd-art.webp']
            manifest['status'] = 'single replaceable concert photo with live spectrum'
        if scene == 'neonHex':
            manifest['status'] = 'static DJ cover with independent reactive light grid'
        write_stock_package(destination, manifest)


if __name__ == '__main__':
    build_presets(ROOT / 'Визуализации')
    print(len(rows), 'presets')
