"""Rebuild the fleece, face and limbs on the Quaternius sheep's bind skeleton.
The profile uses millimetres in the source's local coordinates. X spans the flanks.
"""
from math import sin,cos,pi
import numpy as np

def fleece():
    points=[];faces=[]
    def section(bone,color,rings,n=10,vertical=False,ruffle=0):
        start=len(points)
        for i,(x,y,z,r,s) in enumerate(rings):
            for j in range(n):
                a=2*pi*j/n
                k=1+ruffle*sin(i*17+j*31.7)*cos(j*4.2+i)
                dx=r*cos(a)*k
                v=s*sin(a)*k
                points.append((bone,np.array([x+dx,y+(v if vertical else 0),z+(0 if vertical else v)])/1000))
                if i:
                    a=start+(i-1)*n+j
                    b=start+(i-1)*n+(j+1)%n
                    faces.extend([(a,b,a+n,color),(b,b+n,a+n,color)])
    def oval(b,c,x,y,z,rx,ry,rz,n=8):
        section(b,c,[(x,y-ry*cos(pi*j/6),z,rx*sin(pi*j/6),rz*sin(pi*j/6)) for j in range(7)],n)
    rings=[(-7,10,0,0),(-6.5,10.2,2,2.8),(-5.7,9.8,3.4,3.8),(-4,9.7,4,4.25),
           (-2,9.35,4.3,4.24),(0,9.15,4.54,4.34),(2,9.15,4.63,4.45),(4,9.4,4.51,4.56),
           (6,9.72,4.32,4.45),(7.5,9.9,3.56,3.87),(8.7,10,2.55,3.07),(9.36,10,1.55,1.84),(9.7,10,0,0)]
    section(9,0,[(0,*q) for q in rings],24,ruffle=.046)
    for j in range(37):
        a=2.4*j
        y=-5.4+j*.36
        oval(9,0,3.51*cos(a),y,9.47+3.55*sin(a),1.06,1.3,1.06,6)
    # A continuous tapered neck pivots from inside the shoulders.
    section(10,0,[(0,-11,13,0,0),(0,-10,13,1.68,2),(0,-9,12.6,2.15,2.68),
      (0,-8,11.7,2.51,3.13),(0,-7,10.4,2.74,3.43),(0,-5.65,9.55,3,3.42),(0,-4,9.3,0,0)],16,ruffle=.04)
    section(10,1,[(0,-14.66,11.44,0,0),(0,-14.31,11.53,.86,.79),(0,-13.64,11.87,1.23,1.06),
       (0,-12.48,12.7,1.62,1.63),(0,-11.5,13.27,1.91,1.98),(0,-10.6,13.26,1.84,2.01),
       (0,-9.8,13,1.42,1.51),(0,-9.35,13,0,0)],16)
    oval(10,2,0,-14.38,11.82,.78,.41,.47)
    oval(13,0,0,9.22,9.47,1,1.39,1.52)
    for side in (-1,1):
        oval(10,2,side*1.63,-12.4,13.58,.31,.36,.29)
        oval(10,4,side*1.86,-12.47,13.68,.085,.121,.089,6)
        section(10,1,[(side*1.2,-11.62,14.25,0,0),(side*1.82,-11.2,14.43,.58,.51),
         (side*2.74,-10.6,14.65,.68,.63),(side*3.28,-10,14.76,.5,.49),(side*3.95,-9.45,14.8,0,0)])
        for front,bone,y in [(True,3 if side>0 else 16,-4.28),(False,6 if side>0 else 19,5.72)]:
            x=side*2.39
            oval(9,0,x,y,7,1.96,2.04,2.85)
            foot=y+side*.39
            section(bone,1,[(x,y,7,0,0),(x,y,6.11,.94,1.08),(x,y,4.8,.79,.81),
             (x,foot+(.04 if front else .67),3.31,.59,.72),(x,foot,1,.52,.54),(x,foot,.43,0,0)],8,True)
            section(bone,2,[(x,foot,1.1,0,0),(x,foot,.86,.56,.62),(x,foot-.27,.1,.62,.94),(x,foot-.27,0,0,0)],8,True)
    return points,faces
