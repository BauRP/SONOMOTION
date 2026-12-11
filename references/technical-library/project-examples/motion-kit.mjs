// Procedural planar character rig; no motion capture or inferred phonemes.
import {solveTwoBone} from './skeleton-kit.mjs';
import {gait} from './actors-and-surfaces.mjs';
import {pose} from './animation-and-materials.mjs';
import {dance} from './material-and-flex-motion.mjs';
import {character} from './world-and-character-motion.mjs';
export const gaitModes=Object.freeze(['walk','brisk','run','backward','sidestep','turn','redirect','stop']);
export const poseModes=Object.freeze(['breath','weight','sit','stand','swing','rail','balance']);
export const danceModes=Object.freeze(['weight','step','shoulder','wave','ballet','dj','sway','crowd']);
export const characterModes=Object.freeze(['breath','blink','gaze','face','speech','sing','gesture','walk','run','jump','turn','weight','sway','dance']);
const valid=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b,pt=p=>Array.isArray(p)&&p.length===2&&Array.from(p).every(v=>valid(v,-10,10));
const rot=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];
function limb(root,a,b,l1,l2){const j=rot([0,l1],a),k=rot([0,l2],a+b),joint=[root[0]+j[0],root[1]+j[1]];return {root:root.slice(),joint,tip:[joint[0]+k[0],joint[1]+k[1]]};}
export function motionRig(family,mode,{time=0,drive=0,id=0,origin=[0,0],size=1,heading=0,nextHeading=Math.PI/2}={}){
 const modes={gait:gaitModes,pose:poseModes,dance:danceModes,character:characterModes};
 if(!Object.hasOwn(modes,family)||!modes[family].includes(mode)||!valid(time,-1e4,1e4)||!valid(drive,0,1)||!Number.isInteger(id)||Math.abs(id)>10000||!pt(origin)||!valid(size,.01,2)||!valid(heading,-20,20)||!valid(nextHeading,-20,20))throw RangeError('motion rig');
 let root=[0,0],torso=0,hips=[0,0],knees=[0,0],shoulders=[.15,-.15],elbows=[-.18,.18],targets=null,contacts=[false,false],yaw=heading,controls={};
 if(family==='gait'){const q=[0,1].map(i=>gait(mode,mode==='stop'?Math.max(0,time):time,i,heading,nextHeading));yaw=q[0].yaw;root[1]=-q[0].pelvis;targets=q.map((v,i)=>[(i?1:-1)*.11+(mode==='sidestep'?v.foot[0]:v.foot[2])*.55,.76-v.foot[1]]);contacts=q.map(v=>v.contact);shoulders=q.map(v=>v.arm);controls={rootSpeed:q[0].rootSpeed};}
 if(family==='pose'){const q=pose(mode,time);root=q.pelvis.slice();torso=q.torso;hips=q.hip.slice();knees=q.knee.slice();shoulders=q.shoulder.slice();elbows=q.elbow.slice();}
 if(family==='dance'){const q=dance(mode,time,drive,id);root=[q.root[0],-q.root[1]];torso=q.torso;targets=q.feet.map(v=>[v[0]+v[2]*.5,.76-v[1]]);contacts=q.feet.map(v=>v[1]===0);shoulders=q.shoulders.slice();elbows=q.elbows.slice();controls={wrists:q.wrists.slice()};}
 if(family==='character'){const q=character(mode,time,drive,id);controls=q;root=q.root?[q.root[0],-q.root[1]]:root;torso=q.torso??0;yaw=q.yaw??heading;if(q.feet){targets=q.feet.map(v=>[v[0]+v[2]*.5,.76-v[1]-(mode==='jump'?(q.root?.[1]??0):0)]);contacts=q.contacts??q.feet.map(v=>v[1]===0&&(mode!=='jump'||q.contact));}shoulders=q.arms??q.shoulders??shoulders;elbows=q.elbows??elbows;}
 const translate=v=>[origin[0]+size*v[0],origin[1]+size*v[1]],pelvis=root,neck=[root[0]+Math.sin(torso)*.42,root[1]-Math.cos(torso)*.42],head=[neck[0]+Math.sin(torso)*.12,neck[1]-Math.cos(torso)*.12],legs=[],arms=[];
 for(let i=0;i<2;i++){const sign=i?1:-1,hip=[root[0]+sign*.10,root[1]],shoulder=[neck[0]+sign*.15,neck[1]+.04];let leg;
 if(targets){const target=[targets[i][0],targets[i][1]],ik=solveTwoBone(hip,target,.41,.40,i?1:-1);leg={root:hip,joint:ik.joint,tip:ik.end};contacts[i]=Boolean(contacts[i]&&ik.reachable);}else leg=limb(hip,hips[i],knees[i],.41,.40);
 const arm=limb(shoulder,shoulders[i],elbows[i],.27,.25);const convert=l=>({root:translate(l.root),joint:translate(l.joint),tip:translate(l.tip)});legs.push(convert(leg));arms.push(convert(arm));}
 return {pelvis:translate(pelvis),neck:translate(neck),head:translate(head),legs,arms,contacts:contacts.slice(),yaw,controls};
}
