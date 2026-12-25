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
('23-chrome-dj','23 · Ночной диджей','chromeDj',[],[],{},'Анимированная девушка-диджей в чёрной коже, музыкальные красные вспышки, синие пространственные частицы и светящийся пульт.','13.mp4'),
('24-turbine-corridor','24 · Турбинный коридор','turbineCorridor',[A,T],[],{},'Тёмный промышленный коридор, вращающиеся вентиляторы, цветные музыкальные лучи, трубы, мокрый пол и спектр.','14.mp4'),
('25-night-drive','25 · Ночной разгон','nightDrive',[A,T],[],{},'Ночная мокрая трасса, ретрофутуристический автомобиль, электрические разряды, отражения фонарей, оранжевая музыкальная волна и объёмные надписи.','15.mp4'),
('26-moon-drift','26 · Лунный дрифт','moonDrift',[A,T],[],{},'Синий классический автомобиль на ночном повороте, луна, дым шин, объёмная геометрия, смена ракурсов, свет фар и тонкий музыкальный спектр.','16.mp4'),
('27-midnight-lyrics','27 · Ночные строки','midnightLyrics',[A,T,H,field('lyrics','Строки по времени (LRC)','',type='lyrics')],[],{},'Чёрный автомобиль в ночном городе, мокрый асфальт, отражения фар и вывесок, смена ракурсов, редактируемые строки LRC, тонкая музыкальная волна.','17.mp4'),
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
 ('45-beam-title','45 · Световой металл','beamTitle',[field('artist','Исполнитель','Artist Name'),field('title','Главный текст','SONOMOTION')],[],{},'Объёмные перфорированные буквы, 12 вариантов проходящего света, отражения на фактурном полу и зеркальная частотная волна.','Screen7000.mp4'),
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
]

COLLECTION_ASSETS = {
    'inkSakura': ['47-ink-sakura-bg.webp', '47-ink-sakura-hero.webp', '47-ink-sakura-branch.webp', '47-ink-sakura-flower.webp', '47-ink-sakura-petal.webp', '47-ink-sakura-petals.webp', '47-ink-sakura-sprigs.webp', '47-ink-sakura-poster.webp'],
    'filmProjector': ['48-film-projector-bg.webp', '48-film-projector-hero.webp', '48-film-projector-reel.webp', '48-film-projector-poster.webp'],
    'moonWolf': ['49-moon-wolf-bg.webp', '49-moon-wolf-hero.webp', '49-moon-wolf-detail.webp', '49-moon-wolf-poster.webp'],
    'iceDragon': ['50-ice-dragon-bg.webp', '50-ice-dragon-hero.webp', '50-ice-dragon-detail.webp', '50-ice-dragon-detail2.webp', '50-ice-dragon-detail3.webp', '50-ice-dragon-poster.webp'],
    'shatteredWorld': ['51-shattered-world-bg.webp', '51-shattered-world-hero.webp', '51-shattered-world-fragment.webp', '51-shattered-world-fragment2.webp', '51-shattered-world-fragment3.webp', '51-shattered-world-fragment4.webp', '51-shattered-world-rocks.webp', '51-shattered-world-poster.webp'],
    'sakuraKatana': ['52-sakura-katana-bg.webp', '52-sakura-katana-hero.webp', '52-sakura-katana-branch.webp', '52-sakura-katana-flower.webp', '52-sakura-katana-flower2.webp', '52-sakura-katana-flower3.webp', '52-sakura-katana-petal.webp', '52-sakura-katana-petal2.webp', '52-sakura-katana-floor.webp', '52-sakura-katana-petals.webp', '52-sakura-katana-sprigs.webp', '52-sakura-katana-poster.webp'],
    'moonMountains': ['53-moon-mountains-bg.webp', '53-moon-mountains-cloud.webp', '53-moon-mountains-cloud2.webp', '53-moon-mountains-cloud3.webp', '53-moon-mountains-water.webp', '53-moon-mountains-portrait.webp', '53-moon-mountains-poster.webp'],
    'silkEcho': ['54-silk-echo-bg.webp', '54-silk-echo-hero.webp', '54-silk-echo-ribbon.webp', '54-silk-echo-ribbon2.webp', '54-silk-echo-poster.webp'],
    'inkSamurai': ['55-ink-samurai-bg.webp', '55-ink-samurai-hero.webp', '55-ink-samurai-scarf.webp', '55-ink-samurai-grass.webp', '55-ink-samurai-grass2.webp', '55-ink-samurai-cloak.webp', '55-ink-samurai-grasses.webp', '55-ink-samurai-poster.webp'],
    'violetHeadphones': ['56-violet-headphones-bg.webp', '56-violet-headphones-hero.webp', '56-violet-headphones-hair.webp', '56-violet-headphones-logo.webp', '56-violet-headphones-poster.webp'],
    'lanternLake': ['57-lantern-lake-bg.webp', '57-lantern-lake-lantern.webp', '57-lantern-lake-lantern2.webp', '57-lantern-lake-lantern3.webp', '57-lantern-lake-branch.webp', '57-lantern-lake-branch2.webp', '57-lantern-lake-branch3.webp', '57-lantern-lake-branch4.webp', '57-lantern-lake-flower.webp', '57-lantern-lake-water.webp', '57-lantern-lake-lights.webp', '57-lantern-lake-petals.webp', '57-lantern-lake-sprigs.webp', '57-lantern-lake-portrait.webp', '57-lantern-lake-poster.webp'],
    'djDeck': ['58-dj-deck-bg.webp', '58-dj-deck-hero.webp', '58-dj-deck-wheel.webp', '58-dj-deck-wheel2.webp', '58-dj-deck-button.webp', '58-dj-deck-button2.webp', '58-dj-deck-button3.webp', '58-dj-deck-knob.webp', '58-dj-deck-fader.webp', '58-dj-deck-controls.webp', '58-dj-deck-poster.webp'],
    'neonCoupe': ['59-neon-coupe-bg.webp', '59-neon-coupe-hero.webp', '59-neon-coupe-lamp.webp', '59-neon-coupe-building.webp', '59-neon-coupe-building2.webp', '59-neon-coupe-building3.webp', '59-neon-coupe-building4.webp', '59-neon-coupe-floor.webp', '59-neon-coupe-lamp2.webp', '59-neon-coupe-window-mask.webp', '59-neon-coupe-window-mask2.webp', '59-neon-coupe-window-mask3.webp', '59-neon-coupe-window-mask4.webp', '59-neon-coupe-poster.webp'],
    'rainWindow': ['60-rain-window-bg.webp', '60-rain-window-lantern.webp', '60-rain-window-lantern2.webp', '60-rain-window-lantern3.webp', '60-rain-window-drop.webp', '60-rain-window-floor.webp', '60-rain-window-lights.webp', '60-rain-window-poster.webp'],
    'crimsonRose': ['61-crimson-rose-bg.webp', '61-crimson-rose-hero.webp', '61-crimson-rose-leaf.webp', '61-crimson-rose-leaf2.webp', '61-crimson-rose-petal.webp', '61-crimson-rose-petal2.webp', '61-crimson-rose-petal3.webp', '61-crimson-rose-floor.webp', '61-crimson-rose-petals.webp', '61-crimson-rose-leaves.webp', '61-crimson-rose-poster.webp'],
}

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
                    archive.writestr(picture, (ROOT / 'web' / picture.filename).read_bytes())
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(pending, target)
    finally:
        pending.unlink(missing_ok=True)


def build_presets(destination):
    destination.mkdir(exist_ok=True)
    retired = destination / '13-skull.mvpreset'
    # The generator's output directory contains generated stock packages.
    if retired.is_file() and not retired.is_symlink():
        with zipfile.ZipFile(retired) as archive:
            manifest = json.loads(archive.read('manifest.json'))
        if manifest.get('id') == '13-skull' and manifest.get('scene') == 'skull':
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
        elif scene == 'chromeDj':
            manifest['assets'] = ['chrome-dj-art.webp']
            manifest['status'] = 'original generated articulated DJ and controller with procedural audio effects'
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
        elif scene == 'midnightLyrics':
            manifest['assets'] = ['midnight-lyrics-art.webp']
            manifest['status'] = 'original generated multi-view car, moving wheels, cabin, wet road and city layers'
        elif scene == 'moonDrift':
            manifest['assets'] = ['moon-drift-art.webp']
            manifest['status'] = 'original generated coupe and separate moving wheels, optics, road, fog and lightning'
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
            manifest['assets'] = ['violet-tree-leaves.png', 'violet-tree-water.webp', 'violet-tree-art.webp', 'violet-tree-roots.webp']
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
        write_stock_package(destination, manifest)


if __name__ == '__main__':
    build_presets(ROOT / 'Визуализации')
    print(len(rows), 'presets')
