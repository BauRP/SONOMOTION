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

validate_layer({'type':'image','fit':'contain','animation':{'moveX':{'amplitude':.2,'period':4,'wave':'sine'}},'modulations':{'opacity':{'channel':'bass','gain':.5,'curve':'strong','threshold':.2}}},set(),[],channels)
for item in [
 {'type':'image','fit':'stretch'},
 {'type':'text','fit':'contain'},
 {'type':'light','animation':{'scale':{'amplitude':.2,'period':0}}},
 {'type':'light','animation':{'scale':{'amplitude':float('inf'),'period':2}}},
 {'type':'light','animation':{'rotation':{'amplitude':2,'period':2,'wave':'invalid'}}},
 {'type':'light','animation':{'opacity':{'amplitude':.2,'period':2,'phase':1.1}}},
 {'type':'light','modulations':{'scale':{'channel':'bass','gain':.2,'threshold':1}}},
 {'type':'light','modulations':{'scale':{'channel':'bass','gain':.2,'curve':'invalid'}}},
]:
    try: validate_layer(item,set(),[],channels)
    except ValueError: pass
    else: raise AssertionError('Invalid animation or reaction accepted')
print('Animation, curve and photo-fit validation: PASS')

from server import validate_binding
validate_binding({'channel':'band','band':[1,12],'threshold':.25,'curve':'smooth','gain':2},channels)
validate_binding({'channel':'bass'},channels)
for rule in [{'channel':'band','band':[3,2]},{'channel':'band','band':[0,64]},{'channel':'bass','gain':float('inf')},{'channel':'bass','threshold':True},{'channel':'bass','curve':'invalid'},{'channel':[]}]:
    try: validate_binding(rule,channels)
    except ValueError: pass
    else: raise AssertionError('Invalid binding accepted')
print('Named scene binding validation: PASS')

validate_layer({'type':'bars','spectrum':{'band':[9,10],'gap':.4,'gain':2,'curve':'smooth'}},set(),[],channels)
validate_layer({'type':'ring','spectrum':{'band':[0,63],'reach':.7,'thickness':3},'portrait':{'spectrum':{'direction':'reverse'}}},set(),[],channels)
for item in [{'type':'text','spectrum':{}},{'type':'ring','spectrum':{'gap':.5}},{'type':'bars','spectrum':{'thickness':2}},{'type':'bars','spectrum':{'band':[1,64]}},{'type':'ring','spectrum':{'reach':1.1}},{'type':'bars','spectrum':{'direction':'bad'}},{'type':'bars','spectrum':{'gap':float('nan')}},{'type':'ring','portrait':{'spectrum':{'thickness':0}}}]:
    try: validate_layer(item,set(),[],channels)
    except ValueError: pass
    else: raise AssertionError('Invalid spectrum accepted')
print('Spectrum parameter validation: PASS')

validate_layer({'type':'text','textLayout':{'align':'left','wrap':True,'lineHeight':1.3},'portrait':{'textLayout':{'align':'right'}}},set(),[],channels)
for item in [{'type':'wave','textLayout':{}},{'type':'text','textLayout':{'align':'top'}},{'type':'text','textLayout':{'wrap':1}},{'type':'text','textLayout':{'lineHeight':.2}},{'type':'text','textLayout':{'lineHeight':float('inf')}},{'type':'text','portrait':{'textLayout':{'unknown':1}}}]:
    try: validate_layer(item,set(),[],channels)
    except ValueError: pass
    else: raise AssertionError('Invalid text layout accepted')
print('Text layout validation: PASS')

validate_layer({'type':'wave','waveform':{'style':'dots','gain':2,'rectified':True},'colorReaction':{'from':'#000000','to':'#ff8040','channel':'bass'},'portrait':{'waveform':{'style':'fill'}}},set(),[],channels)
validate_layer({'type':'background','gradientMode':'radial','gradient':[{'at':0,'color':'#000000'},{'at':1,'color':'#ffffff'}]},set(),[],channels)
for item in [{'type':'text','waveform':{}},{'type':'wave','waveform':{'gain':5}},{'type':'wave','waveform':{'rectified':1}},{'type':'wave','waveform':{'style':'bad'}},{'type':'image','colorReaction':{'from':'#000000','to':'#ffffff','channel':'bass'}},{'type':'light','colorReaction':{'from':'bad','to':'#ffffff','channel':'bass'}},{'type':'light','colorReaction':{'from':'#000000','to':'#ffffff','channel':'band','band':[0,64]}},{'type':'background','gradientMode':'radial'}]:
    try: validate_layer(item,set(),[],channels)
    except ValueError: pass
    else: raise AssertionError('Invalid effect accepted')
print('Waveform, musical colour and gradient validation: PASS')

validate_layer({'type':'image','aspectRatio':1,'portrait':{'aspectRatio':1.5}},set(),[],channels)
validate_layer({'type':'particles','particleStyle':{'shape':'streak','seed':23,'speed':.1,'response':{'channel':'bass'}}},set(),[],channels)
validate_layer({'type':'light','lightStyle':{'core':.3,'response':{'channel':'band','band':[0,12]}}},set(),[],channels)
for item in [{'type':'text','aspectRatio':1},{'type':'ring','aspectRatio':0},{'type':'image','aspectRatio':True},{'type':'particles','particleStyle':{'seed':-1}},{'type':'particles','particleStyle':{'speed':.6}},{'type':'particles','particleStyle':{'shape':'bad'}},{'type':'particles','particleStyle':{'response':{'channel':'bad'}}},{'type':'image','lightStyle':{}},{'type':'light','lightStyle':{'core':1}},{'type':'light','portrait':{'lightStyle':{'radiusGain':2}}}]:
    try: validate_layer(item,set(),[],channels)
    except ValueError: pass
    else: raise AssertionError('Invalid particle, light or aspect parameter accepted')
print('Particle, light and physical aspect validation: PASS')
