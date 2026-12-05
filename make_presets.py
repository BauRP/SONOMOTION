"""Build original procedural preset manifests. No assets copied from reference videos."""
from pathlib import Path
import json, zipfile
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
('13-skull','13 · Красный череп','skull',[A,T],[],{},'Объёмный красно-серебристый череп, вращающиеся световые каркасы, красные лучи и пространственное музыкальное поле.','3(7).mp4'),
('14-lake','14 · Дождливое озеро','lake',[A,T],[],{},'Туманное озеро, лес, дождь, отражения, человек на деревянном причале и тонкая музыкальная волна.','4(6).mp4'),
('15-christmas','15 · Рождественская ночь','christmas',[field('title','Главный текст','Christmas'),field('subtitle','Дополнительный текст','Wish')],[],{},'Заснеженный ночной лес, праздничная ель, светящиеся рукописные надписи, снег и музыкальные огни.','5(6).mp4'),
('16-snow-forest','16 · Снежный лес','snowForest',[field('title','Главный текст','Snow - Lofi Chill Viz')],[],{},'Тёмный зимний лес, многоплановый снег, низкий туман, тонкий частотный спектр и редактируемая подпись.','6(7).mp4'),
('17-backstage','17 · За кулисами','backstage',[field('artist','Исполнитель','AUTHOR NAME'),field('title','Главный текст','SONG NAME'),field('extra','Дополнительная подпись','REMIX')],[],{},'Тёмная концертная конструкция, крупный двухстрочный текст с реакцией отдельных букв, подписи и таймер.','7(5).mp4'),
('18-electric','18 · Электрический динамик','electric',[field('title','Главный текст','SONOMOTION'),field('subtitle','Дополнительный текст','VISUALIZER')],[],{},'Металлический динамик, четыре кабеля с электрическими разрядами, голубой круговой спектр и объёмные надписи.','8(6).mp4'),
('19-dark-waters','19 · Тёмные воды','darkWaters',[field('title','Главный текст','DARK WATERS'),field('subtitle','Дополнительный текст','MUSIC VISUALIZER')],[],{},'Холодное туманное озеро, горы, движущиеся волны, одинокая лодка с отражением и тонкий дальний спектр.','9(8).mp4'),
('20-white-relief','20 · Белый рельеф','whiteRelief',[field('title','Название песни','SONG NAME'),field('artist','Исполнитель','ARTIST NAME')],[],{},'Белый рельефный спектр, мягкий направленный свет, длинные тени, две надписи и таймер.','10(7).mp4'),
('21-amber-tunnel','21 · Янтарный туннель','amberTunnel',[field('artist','Исполнитель','AUTHOR NAME'),field('track','Название песни','SONG NAME')],[],{},'Янтарный перспективный спектр, размытый диджейский пульт, пульсирующий знак, золотое свечение и две подписи.','11.mp4'),
('22-silver-orbit','22 · Серебряная орбита','silverOrbit',[A,T],[C,BG],{},'Серебряный кольцевой спектр, квадратная обложка, тёмный отражающий пол, световой туман и таймер.','12.mp4'),
('23-chrome-dj','23 · Ночной диджей','chromeDj',[A,T],[C],{},'Анимированный диджей в чёрной коже, музыкальные красные вспышки, синие пространственные частицы, пульт и обложка.','13.mp4'),
('24-turbine-corridor','24 · Турбинный коридор','turbineCorridor',[A,T],[],{},'Тёмный промышленный коридор, вращающиеся вентиляторы, цветные музыкальные лучи, трубы, мокрый пол и спектр.','14.mp4'),
('25-night-drive','25 · Ночной разгон','nightDrive',[A,T,field('extra','Дополнительная подпись','SONOMOTION')],[],{},'Ночная мокрая трасса, ретрофутуристический автомобиль, электрические разряды, отражения фонарей, оранжевая музыкальная волна и объёмные надписи.','15.mp4'),
]

def build_presets(destination):
    destination.mkdir(exist_ok=True)
    for preset_id, name, scene, texts, images, bindings, description, reference in rows:
        manifest = {
            'version': 1, 'id': preset_id, 'name': name, 'scene': scene,
            'texts': texts, 'images': images, 'bindings': bindings,
            'reactivity': {'sub': 1, 'bass': 1, 'mid': 1, 'high': 1, 'energy': 1, 'onset': 1, 'beat': 1},
            'description': description, 'reference': reference,
            'status': 'original procedural prototype', 'assets': [],
        }
        # Fixed metadata keeps unchanged stock packages byte-identical.
        info = zipfile.ZipInfo('manifest.json', date_time=(2026, 1, 1, 0, 0, 0))
        info.create_system = 3
        info.external_attr = 0o100644 << 16
        info.compress_type = zipfile.ZIP_STORED
        with zipfile.ZipFile(destination / (preset_id + '.mvpreset'), 'w') as archive:
            archive.writestr(info, json.dumps(manifest, ensure_ascii=False, indent=2).encode('utf-8'))


if __name__ == '__main__':
    build_presets(ROOT / 'Визуализации')
    print(len(rows), 'presets')
