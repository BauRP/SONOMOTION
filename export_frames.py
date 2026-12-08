"""Validate the exact JPEG frame sequence before sending it to FFmpeg."""

from heapq import merge


def validate_frames(data, count, width, height):
    pos = 0
    size = len(data)
    for _ in range(count):
        if data[pos:pos+2] != b'\xff\xd8':
            raise ValueError('Неверное начало JPEG-кадра')
        pos += 2
        seen_size = seen_scan = False
        in_scan = False
        while pos < size:
            if in_scan:
                pos = data.find(b'\xff', pos)
                if pos < 0:
                    raise ValueError('Незавершённый JPEG-кадр')
            if data[pos] != 255:
                raise ValueError('Неверная структура JPEG')
            while pos < size and data[pos] == 255:
                pos += 1
            if pos == size:
                raise ValueError('Незавершённый JPEG-маркер')
            marker = data[pos]
            pos += 1
            if in_scan and (marker == 0 or 0xd0 <= marker <= 0xd7):
                continue
            in_scan = False
            if marker == 0xd9:
                if not seen_size or not seen_scan:
                    raise ValueError('Пустой JPEG-кадр')
                break
            if marker in (0, 1, 0xd8) or 0xd0 <= marker <= 0xd7 or pos + 2 > size:
                raise ValueError('Неверный JPEG-маркер')
            length = int.from_bytes(data[pos:pos+2], 'big')
            if length < 2 or pos + length > size:
                raise ValueError('Неверная длина JPEG-сегмента')
            if marker in (0xc0, 0xc1, 0xc2):
                if length < 8 or seen_size:
                    raise ValueError('Неверный заголовок JPEG')
                h = int.from_bytes(data[pos+3:pos+5], 'big')
                w = int.from_bytes(data[pos+5:pos+7], 'big')
                if (w, h) != (width, height):
                    raise ValueError('Размер JPEG-кадра не совпадает с экспортом')
                seen_size = True
            if marker == 0xda:
                if not seen_size or length < 6:
                    raise ValueError('Неверный JPEG-скан')
                seen_scan = in_scan = True
            pos += length
        else:
            raise ValueError('Незавершённый JPEG-кадр')
    if pos != size:
        raise ValueError('Количество JPEG-кадров не совпадает')

def ffmpeg_error_tail(path):
    """Read only a bounded UTF-8 diagnostic tail, even for a huge encoder log."""
    try:
        with path.open('rb') as stream:
            stream.seek(0, 2)
            stream.seek(max(0, stream.tell() - 8192))
            data = stream.read(8192)
    except OSError:
        return ''
    return data.decode('utf-8', errors='replace').replace('\r\n', '\n').replace('\r', '\n')[-1200:]


def verify_encoded_frames(path, expected):
    """Require a final FFmpeg progress record with the expected encoded frame count."""
    try:
        with path.open('rb') as stream:
            stream.seek(0,2)
            size=stream.tell()
            start=max(0,size-65536)
            stream.seek(start)
            data=stream.read()
        # The writer terminates every progress line with a newline. Only the
        # final complete record is evidence; earlier records may be outside
        # the bounded read or begin with a truncated line.
        if not data.endswith(b'\n'):
            raise ValueError('Неполная запись FFmpeg')
        lines=data.splitlines()
        if not lines or lines[-1]!=b'progress=end':
            raise ValueError('Отсутствует итоговая запись FFmpeg')
        boundary=next((i for i in range(len(lines)-2,-1,-1)
                       if lines[i]==b'progress=continue'),None)
        if boundary is None and start:
            raise ValueError('Не найдена граница итоговой записи FFmpeg')
        final={}
        for line in lines[0 if boundary is None else boundary+1:]:
            key,sep,value=line.decode('ascii').partition('=')
            key=key.strip()
            if not sep or not key or key in final:
                raise ValueError('Повреждена итоговая запись FFmpeg')
            final[key]=value.strip()
        frame=final.get('frame','')
        if not frame.isdecimal() or int(frame)!=expected:
            raise ValueError('Количество закодированных кадров не совпадает')
    except (OSError,ValueError) as exc:
        raise ValueError('Не подтверждена целостность кадров MP4') from exc

# Read bounded MP4 metadata before publication; no full-file decoding.

def boxes(stream,start,end):
    while start<end:
        if end-start<8: raise ValueError('Неполный заголовок MP4')
        stream.seek(start)
        header=stream.read(8)
        size=int.from_bytes(header[:4],'big'); kind=header[4:8]; offset=start+8
        if size==1:
            if end-offset<8: raise ValueError('Неполный размер MP4')
            size=int.from_bytes(stream.read(8),'big'); offset+=8
        elif size==0: size=end-start
        if size<offset-start or size>end-start: raise ValueError('Повреждённый блок MP4')
        yield kind,(offset,start+size)
        start+=size


def one(stream,area,kind):
    found=None
    for name,span in boxes(stream,*area):
        if name==kind:
            if found is not None: raise ValueError('Повторный блок MP4')
            found=span
    if found is None: raise ValueError('Отсутствует блок MP4: '+kind.decode('ascii'))
    return found


def read(stream,area,n):
    if area[1]-area[0]<n: raise ValueError('Неполные метаданные MP4')
    stream.seek(area[0]); data=stream.read(n)
    if len(data)!=n: raise ValueError('Неполные метаданные MP4')
    return data


def number(data,start,count=4):
    return int.from_bytes(data[start:start+count],'big')


def clock(stream,area):
    version=read(stream,area,1)[0]
    if version==0:
        data=read(stream,area,20); scale=number(data,12); duration=number(data,16)
    elif version==1:
        data=read(stream,area,32); scale=number(data,20); duration=number(data,24,8)
    else: raise ValueError('Неизвестная версия времени MP4')
    if not scale or not duration: raise ValueError('Неверная длительность MP4')
    return scale,duration


def track_duration(stream,area):
    version=read(stream,area,1)[0]
    if version==0: return number(read(stream,area,24),20)
    if version==1: return number(read(stream,area,36),28,8)
    raise ValueError('Неизвестная версия дорожки MP4')


def verify_video_timing(stream,area,frames,scale,fps=60):
    header=read(stream,area,8)
    entries=number(header,4)
    if header[:4]!=b'\0\0\0\0' or not 1<=entries<=frames or area[1]-area[0]!=8+8*entries:
        raise ValueError('Неверная таблица времени кадров MP4')
    total=0
    for offset in range(0,entries,4096):
        n=min(4096,entries-offset)
        start=area[0]+8+offset*8
        data=read(stream,(start,area[1]),n*8)
        for i in range(0,len(data),8):
            count,delta=number(data,i),number(data,i+4)
            if not count or delta*fps!=scale: raise ValueError(f'Видео не имеет постоянных {fps} FPS')
            total+=count
            if total>frames: raise ValueError('Неверное количество кадров MP4')
    if total!=frames: raise ValueError('Неверное количество кадров MP4')


def verify_audio_timing(stream,area,samples,duration):
    # AAC has a variable final packet duration and encoder priming. Its
    # decode-time table must still account for every packet and the media
    # clock, independently of the track's presentation edit list.
    header=read(stream,area,8)
    entries=number(header,4)
    if header[:4]!=b'\0\0\0\0' or not 1<=entries<=samples:
        raise ValueError('Неверная таблица времени звука MP4')
    count=total=0
    for row in table_rows(stream,area,8,entries,8):
        amount,delta=number(row,0),number(row,4)
        if not amount or not delta: raise ValueError('Неверная длительность аудиоотсчёта MP4')
        count+=amount; total+=amount*delta
        if count>samples or total>duration: raise ValueError('Лишние аудиоотсчёты MP4')
    if count!=samples or total!=duration: raise ValueError('Неполная временная шкала звука MP4')


def verify_audio_edits(stream,area,movie_scale,track_ticks,media_scale,media_ticks):
    header=read(stream,area,8)
    version=header[0]; entries=number(header,4)
    if version not in (0,1) or header[1:4]!=b'\0'*3 or not entries:
        raise ValueError('Неверная таблица воспроизведения звука MP4')
    field_bytes=8 if version==1 else 4
    total=0; has_audio=False
    for row in table_rows(stream,area,8,entries,field_bytes*2+4):
        duration=number(row,0,field_bytes)
        media_time=int.from_bytes(row[field_bytes:field_bytes*2],'big',signed=True)
        if not duration or number(row,field_bytes*2)!=65536:
            raise ValueError('Неверная скорость или длительность звука MP4')
        total+=duration
        if total>track_ticks:
            raise ValueError('Воспроизведение звука MP4 длиннее дорожки')
        if media_time==-1:
            continue  # A valid empty edit before or after audio.
        # The presentation duration may round up to one tick of the movie clock.
        if not 0<=media_time<media_ticks or (duration-1)*media_scale>(media_ticks-media_time)*movie_scale:
            raise ValueError('Воспроизведение выходит за пределы звука MP4')
        has_audio=True
    # FFmpeg rounds tkhd up and elst to the nearest movie-clock tick.
    # A valid AAC track can therefore have a one-tick shorter edit list
    # (1 ms at the default 1000 Hz movie scale). Do not accept a larger
    # discrepancy or a coarse clock that would hide real missing audio.
    tolerance=1 if movie_scale>=1000 else 0
    if not has_audio or not 0<=track_ticks-total<=tolerance:
        raise ValueError('Неполное воспроизведение звука MP4')


def table_rows(stream,area,header_size,count,width):
    if area[1]-area[0]!=header_size+count*width:
        raise ValueError('Неверная длина таблицы MP4')
    for index in range(0,count,4096):
        start=area[0]+header_size+index*width
        data=read(stream,(start,area[1]),min(4096,count-index)*width)
        for offset in range(0,len(data),width):
            yield data[offset:offset+width]


def sample_extents(stream,table,mdat,count):
    """Yield checked sample extents in file order without loading the media."""
    sizes=one(stream,table,b'stsz'); head=read(stream,sizes,12)
    fixed=number(head,4)
    if head[:4]!=b'\0'*4 or number(head,8)!=count or not 1<=count<=mdat[1]-mdat[0]:
        raise ValueError('Неверные размеры отсчётов MP4')
    if sizes[1]-sizes[0]!=12+(0 if fixed else count*4):
        raise ValueError('Неверная таблица размеров MP4')
    offsets=[(kind,area) for kind,area in boxes(stream,*table) if kind in (b'stco',b'co64')]
    if len(offsets)!=1: raise ValueError('Неверная таблица смещений MP4')
    kind,area=offsets[0]; header=read(stream,area,8); chunks=number(header,4)
    if header[:4]!=b'\0'*4 or not 1<=chunks<=count: raise ValueError('Неверное число блоков MP4')
    mapping=one(stream,table,b'stsc'); header=read(stream,mapping,8); runs=number(header,4)
    if header[:4]!=b'\0'*4 or not 1<=runs<=chunks: raise ValueError('Неверная карта блоков MP4')
    entries=iter(table_rows(stream,mapping,8,runs,12))
    def run(row):
        first,amount,desc=(number(row,i) for i in (0,4,8))
        if not 1<=first<=chunks or not 1<=amount<=count or desc!=1:
            raise ValueError('Неверная карта блоков MP4')
        return first,amount
    first,amount=run(next(entries)); following=next(entries,None)
    if first!=1: raise ValueError('Неверный первый блок MP4')
    sizes_iter=iter(table_rows(stream,sizes,12,count,4)) if not fixed else None
    used=0; previous_end=mdat[0]
    for chunk,row in enumerate(table_rows(stream,area,8,chunks,4 if kind==b'stco' else 8),1):
        if following is not None and chunk>=number(following,0):
            first,amount=run(following)
            if first!=chunk: raise ValueError('Неверная последовательность блоков MP4')
            following=next(entries,None)
        if used+amount>count: raise ValueError('Лишние отсчёты MP4')
        length=fixed*amount
        if not fixed:
            for _ in range(amount):
                size=number(next(sizes_iter),0)
                if not size: raise ValueError('Пустой отсчёт MP4')
                length+=size
        offset=int.from_bytes(row,'big'); end=offset+length
        if offset<previous_end or end>mdat[1]: raise ValueError('Данные отсчётов MP4 за пределами файла')
        previous_end=end; used+=amount
        yield offset,end
    if following is not None or used!=count: raise ValueError('Неполные отсчёты MP4')


def verify_mp4(path,frames,width,height,fps=60):
    """Check the non-fragmented H.264/AAC layout produced by our encoder."""
    with path.open('rb') as stream:
        stream.seek(0,2); size=stream.tell(); root=(0,size)
        one(stream,root,b'ftyp')
        moov=one(stream,root,b'moov'); mdat=one(stream,root,b'mdat')
        if mdat[1]<=mdat[0]: raise ValueError('Пустой MP4')
        scale,total=clock(stream,one(stream,moov,b'mvhd'))
        expected=frames/fps
        if abs(total/scale-expected)>.1: raise ValueError('Неверная длительность видео')
        tracks={}
        storage=[]
        for kind,track in boxes(stream,*moov):
            if kind!=b'trak': continue
            media=one(stream,track,b'mdia')
            handler=read(stream,one(stream,media,b'hdlr'),12)[8:12]
            if handler not in (b'vide',b'soun') or handler in tracks: raise ValueError('Неверный состав дорожек MP4')
            track_ticks=track_duration(stream,one(stream,track,b'tkhd'))
            duration=track_ticks/scale
            if not duration or abs(duration-expected)>.1: raise ValueError('Длительность дорожки не совпадает с экспортом')
            media_scale,media_duration=clock(stream,one(stream,media,b'mdhd'))
            table=one(stream,one(stream,media,b'minf'),b'stbl')
            desc=one(stream,table,b'stsd'); head=read(stream,desc,8)
            if number(head,4)!=1: raise ValueError('Неверное описание кодека MP4')
            entries=list(boxes(stream,desc[0]+8,desc[1]))
            if len(entries)!=1: raise ValueError('Неверное описание дорожки MP4')
            codec,entry=entries[0]
            count=number(read(stream,one(stream,table,b'stsz'),12),8)
            if handler==b'vide':
                if codec!=b'avc1' or count!=frames or abs(media_duration/media_scale-expected)>1e-6: raise ValueError('Неверные кадры или кодек MP4')
                verify_video_timing(stream,one(stream,table,b'stts'),frames,media_scale,fps)
                visual=read(stream,entry,28)
                if (number(visual,24,2),number(visual,26,2))!=(width,height): raise ValueError('Неверное разрешение MP4')
            else:
                if codec!=b'mp4a' or count<1: raise ValueError('Отсутствует звуковая дорожка AAC')
                verify_audio_timing(stream,one(stream,table,b'stts'),count,media_duration)
                edits=[area for name,area in boxes(stream,*track) if name==b'edts']
                if len(edits)>1: raise ValueError('Повторная таблица воспроизведения звука MP4')
                if edits:
                    verify_audio_edits(stream,one(stream,edits[0],b'elst'),scale,track_ticks,media_scale,media_duration)
            storage.append(sample_extents(stream,table,mdat,count))
            tracks[handler]=duration
        if set(tracks)!={b'vide',b'soun'}: raise ValueError('Не найдены видео и звук MP4')
        # A chunk can be valid within its own track yet overlap the other
        # track. Merge both ordered streams without retaining chunk tables.
        previous_end=mdat[0]
        for offset,end in merge(*storage):
            if offset<previous_end: raise ValueError('Дорожки MP4 перекрывают данные друг друга')
            previous_end=end
