"""Validate the exact JPEG frame sequence before sending it to FFmpeg."""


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
