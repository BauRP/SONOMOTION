"""Export the SonoMotion ewe with its original Quaternius skeleton and animation.
Usage: python export_ewe.py /path/to/Ewe.glb
"""
import json
import struct
import sys
from pathlib import Path
import numpy as np
from ewe import fleece


def build(out):
    src=Path(__file__).with_name('Sheep.glb').read_bytes()
    length=int.from_bytes(src[12:16],'little')
    doc=json.loads(src[20:20+length])
    body=bytearray(src[28+length:])
    verts,faces=fleece()
    joints=doc['skins'][0]['joints']
    def accessor(a,component,kind):
        body.extend(b'\0'*(-len(body)%4))
        segment=dict(buffer=0,byteOffset=len(body),byteLength=a.nbytes)
        body.extend(a.tobytes())
        view=len(doc['bufferViews'])
        doc['bufferViews'].append(segment)
        entry=dict(bufferView=view,componentType=component,count=len(a),type=kind)
        if kind=='VEC3':
            entry.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        doc['accessors'].append(entry)
        return len(doc['accessors'])-1
    positions=np.array([p for _,p in verts],'<f4')
    bones=np.array([[joints.index(i),0,0,0] for i,_ in verts],'<u2')
    weights=np.zeros((len(verts),4),dtype='<f4')
    weights[:,0]=1
    attrs=dict(POSITION=accessor(positions,5126,'VEC3'),
               JOINTS_0=accessor(bones,5123,'VEC4'),WEIGHTS_0=accessor(weights,5126,'VEC4'))
    doc['materials']=[]
    mesh=doc['meshes'][0]
    mesh.update(name='SonoMotion Ewe',primitives=[])
    for i,color in enumerate(['efe6d3','49392f','151311','f39983','fffdf5']):
        rgba=[(x/255)**2.2 for x in bytes.fromhex(color)]+[1]
        doc['materials'].append(dict(doubleSided=True,pbrMetallicRoughness=dict(
            baseColorFactor=rgba,metallicFactor=0,roughnessFactor=.87)))
        indices=np.array([(a,b,c) for a,b,c,k in faces if k==i],'<u2').flatten()
        mesh['primitives'].append(dict(attributes=attrs,material=i,indices=accessor(indices,5123,'SCALAR')))
    body.extend(b'\0'*(-len(body)%4))
    doc['buffers']=[dict(byteLength=len(body))]
    data=json.dumps(doc,separators=(',',':')).encode()
    data+=b' '*(-len(data)%4)
    out.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(data)+len(body),len(data),b'JSON')+
                    data+struct.pack('<I4s',len(body),b'BIN\0')+body)


if __name__=='__main__':
    build(Path(sys.argv[1]))
