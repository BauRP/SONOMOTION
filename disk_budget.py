"""Bound temporary storage without changing source music or finished videos."""
import shutil

RESERVE = 128 * 1024 * 1024
PCM_BYTES_PER_SECOND = 24000 * 4
ANALYSIS_BYTES_PER_SECOND = 60 * 135 * 4


def require_space(path, needed):
    if needed < 0:
        raise ValueError('Неверный размер данных')
    if shutil.disk_usage(path).free < needed + RESERVE:
        raise ValueError('Недостаточно свободного места на диске. Освободите место и повторите попытку.')


def decode_limit(path, ceiling):
    # Reserve an additional second of PCM to detect an over-limit song,
    # rather than accepting a silently truncated track.
    free = max(0, shutil.disk_usage(path).free - RESERVE - PCM_BYTES_PER_SECOND)
    seconds = min(ceiling, free // (PCM_BYTES_PER_SECOND + ANALYSIS_BYTES_PER_SECOND))
    if seconds < 1:
        raise ValueError('Недостаточно места для анализа музыки')
    return seconds


def analysis_size(samples):
    return ((samples + 399) // 400) * 135 * 4
