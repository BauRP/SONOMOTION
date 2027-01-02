"""Blender --background --python scripts/build_dory.py -- /path/to/boat.png"""
import bpy
import math
import sys
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 1024, 768
scene.render.resolution_percentage = 100
scene.world = bpy.data.worlds.new('Cloud cover')
scene.world.color = (.32, .41, .55)

def timber(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    link = m.node_tree.links.new
    shader = n.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = .39
    tex = n.new('ShaderNodeTexCoord')
    scale = n.new('ShaderNodeVectorMath')
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = (2, 38, 96)
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 2.9
    ramp = n.new('ShaderNodeValToRGB')
    for stop, power, pos in zip(ramp.color_ramp.elements, [.16, 1], [.32, .66]):
        stop.color = (*[c*power for c in color], 1)
        stop.position = pos
    link(tex.outputs['Object'], scale.inputs[0])
    link(scale.outputs[0], noise.inputs[0])
    link(noise.outputs[0], ramp.inputs[0])
    link(ramp.outputs[0], shader.inputs['Base Color'])
    return m

oak = timber('Oiled oak', (.285,.156,.079))
rail = timber('Ash', (.59,.395,.218))
blue = timber('Slate', (.066,.125,.154))

def strip(name, rows, material, thickness):
    faces = [(i,i+1,i+3,i+2) for i in range(0,len(rows)*2-2,2)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([v for pair in rows for v in pair],[],faces)
    obj = bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(material)
    obj.modifiers.new('Board','SOLIDIFY').thickness = thickness
    bevel = obj.modifiers.new('Edges','BEVEL')
    bevel.width, bevel.segments = .008, 3

def point(t, side, q, inset=0):
    width = (.57+.32*t)*(1-t**3.3)
    return (4*t-2, side*(width*(.57+.43*q**.55)-inset), .51*q+.205*t**4+.099*(1-t)**5)

for side in (-1,1):
    for j in range(6):
        strip('Strake',[(point(i/50,side,j/6),point(i/50,side,(j+1)/6+.008)) for i in range(51)],blue if j<5 else oak,.029*side)
    strip('Gunwale',[(point(i/50,side,1,-.026),point(i/50,side,1,.048)) for i in range(51)],rail,.04*side)
    for i in range(1,10):
        strip('Frame',[(point(i/11,side,k/12,.034),point(i/11+.011,side,k/12,.034)) for k in range(13)],oak,.026*side)
strip('Transom',[(point(0,-1,i/12),point(0,1,i/12)) for i in range(13)],blue,.04)
strip('Keel',[(point(i/50,-1,0),point(i/50,1,0)) for i in range(51)],oak,.037)
for x in [.09,.39,.69]:
    strip('Thwart',[(point(t,-1,.73,.011),point(t,1,.73,.011)) for t in [x,x+.071]],rail,.047)
for loc, watts, rgb in [((2,4,4),550,(.61,.78,1)),((-3,-4,6),300,(1,.88,.72))]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    light=bpy.context.object
    light.data.energy, light.data.size, light.data.color=watts,4,rgb
    light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(-7,-5,3.65))
cam=scene.camera=bpy.context.object
cam.data.type,cam.data.ortho_scale='ORTHO',4.2
cam.rotation_euler=(Vector((0,0,.29))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=sys.argv[-1]
bpy.ops.render.render(write_still=True)
