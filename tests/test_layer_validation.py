import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from server import validate_layer
valid={'type':'background','gradient':[{'at':0,'color':'#123456'},{'at':1,'color':'#abcdef'}],'blend':'screen','modulations':{'scale':{'channel':'band','band':[0,12],'gain':.5}}}
channels={'bass','high','energy','sub','mid','onset','beat'}
validate_layer(valid,set(),[],channels)
for patch in [{'blend':'invalid'},{'gradient':[{'at':1,'color':'#ffffff'},{'at':0,'color':'#123456'}]},{'modulations':{'scale':{'channel':'band','band':[0,64],'gain':1}}},{'portrait':{'modulations':{'scale':{'channel':'bass','gain':3}}}},{'gradientAngle':float('nan')}]:
    try: validate_layer({**valid,**patch},set(),[],channels)
    except ValueError: pass
    else: raise AssertionError('Invalid layer accepted')
print('Layer modulation and visual effect validation: PASS')
