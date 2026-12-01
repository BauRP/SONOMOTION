import pathlib
import sys
from unittest.mock import patch
from types import SimpleNamespace
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
from disk_budget import RESERVE, PCM_BYTES_PER_SECOND, ANALYSIS_BYTES_PER_SECOND, require_space, decode_limit, analysis_size

cost = PCM_BYTES_PER_SECOND + ANALYSIS_BYTES_PER_SECOND
with patch('disk_budget.shutil.disk_usage', return_value=SimpleNamespace(free=RESERVE + PCM_BYTES_PER_SECOND + cost * 7201)):
    assert decode_limit('.', 21600) == 7201
    assert decode_limit('.', 7200) == 7200
with patch('disk_budget.shutil.disk_usage', return_value=SimpleNamespace(free=RESERVE + PCM_BYTES_PER_SECOND + cost * 21600)):
    assert decode_limit('.', 21600) == 21600
with patch('disk_budget.shutil.disk_usage', return_value=SimpleNamespace(free=RESERVE)):
    try: decode_limit('.', 21600)
    except ValueError: pass
    else: raise AssertionError('Insufficient storage accepted')
    try: require_space('.', 1)
    except ValueError: pass
    else: raise AssertionError('Insufficient upload space accepted')
    require_space('.', 0)
assert analysis_size(400) == 540
assert analysis_size(401) == 1080
assert analysis_size(21600 * 24000) == 699840000
print('Disk budget, duration cap, reserve and analysis sizing: PASS')
