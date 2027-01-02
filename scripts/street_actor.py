"""Build the stationary rear-view leather jacket study from a square portrait."""
import sys
from pathlib import Path
from stock_cast import StockActor, bone, rig, angles


class Street(StockActor):
    frame = (512,512)
    samples = 288

    def build(self):
        bone('Pelvis',None,0,0)
        bone('Chest','Pelvis',0,.39)
        bone('Neck','Chest',0,.755)
        bone('Head','Neck',0,.816)
        def part(names,rows,z=0):
            self.skin_photo(names,[((512-y)/512,(cx-256)/512,z/512,r/512,d/512,
                                     y,cx,r*.987) for y,cx,r,d in rows],'100e19')
        part(['Head',('Neck',.799,.041)],[
            (2,255,8,10),(6,255,28,37),(15,255,43,46),(30,255,52,51),
            (53,255,55,55),(74,255,48,54),(85,255,49,49),(99,255,43,46),
            (116,255,36,42),(128,255,35,37)])
        part(['Chest',('Pelvis',.27,.14)],[
            (108,255,37,46),(117,255,46,53),(129,255,50,60),(144,255,58,65),
            (161,255,107,75),(176,255,131,77),(192,255,132,78),
            (223,255,114,82),(270,255,99,83),(320,255,98,77),
            (391,255,98,73),(437,255,102,69),(460,255,94,64),(512,255,96,63)],16)
        for sign,key in [(-1,'R'),(1,'L')]:
            bone(key+'Shoulder','Chest',sign*.231,.643)
            bone(key+'Elbow',key+'Shoulder',sign*.239,.385)
            part([key+'Shoulder',(key+'Elbow',.385,.09)],[
                (y,255+sign*x,r,d) for y,x,r,d in [
                    (172,116,8,14),(184,119,19,36),(202,121,23,44),
                    (233,124,24,46),(276,124,26,40),(301,127,29,41),
                    (333,126,27,40),(373,129,28,40),(401,125,28,37),
                    (439,125,27,35),(465,123,26,33),(512,120,21,29)]])

    def pose(self,beat):
        def hold(start,length):
            f=(beat-start)/length
            x=max(0,min(1,min(f,1-f)*2.75))
            return x**3*(10+x*(6*x-15))
        turn=.21*hold(1,2.4)-.147*hold(10.7,2)
        lift=hold(6.3,1.95)
        return [0,0,0],{
            'Head':angles(.063*lift,turn*.68,-turn*.08).as_quat(),
            'Neck':angles(.02*lift,turn*.23,0).as_quat(),
            'Chest':angles(.009*lift,.09*turn,0).as_quat(),
            'RShoulder':angles(.024*lift,0,-.014*lift).as_quat()}


if __name__=='__main__':
    actor=Street(False)
    actor.rate=.72
    actor.photo=Path(sys.argv[1])
    actor.build()
    (rig.ROOT/'research/animation/performers/wanderer.glb').write_bytes(rig.export('street',actor))
