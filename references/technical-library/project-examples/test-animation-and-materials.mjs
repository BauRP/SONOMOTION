import {C,F,L,E,R,noise2,fbm,boneWorld,twoBoneIK,blendAngles,retargetAngles,skinPoint,procedural,ember,dust,ice,glowSample,treeBranches,lorenz,spiro,reactionStep,mathematical,pose,flexible,softMaterial,textMotion,musicForm} from './animation-and-materials.mjs';
let checks=0;
function assert(ok,msg){checks++;if(!ok)throw Error(msg)}
function finite(x){return typeof x==="number"?Number.isFinite(x):x&&typeof x==="object"?Object.values(x).every(finite):true}
const keys={"D08":["noise","mesh","terrain","plant","texture"],"F08":["coal","veins","edge","sparks","ash","shimmer"],"F15":["beam","foot","road","vortex","drift","deposit"],"F22":["frost","crystal","crack","chips","melt","drip"],"F27":["sun","blinds","halo","rim","diffuse","outline"],"F39":["breath","weight","sit","stand","swing","rail","balance"],"F43":["hair","beard","fur","feather","sleeve","hem","scarf"],"F48":["skin","velvet","wool","silk","fur","bark","moss","soil"],"F62":["draw","syllable","karaoke","kinetic","shine","extrude","bounce"],"F88":["wave","spectrogram","ribbon","radial","tunnel","stereo","bass","grid","relief"]};
(function test(){const near=(a,b)=>Math.abs(a-b)<1e-8;
 for(let i=0;i<=40;i++){let t=i/20,u=i/40,x=.15+.5*u,y=.7-.4*u;
  for(const [id,fn,args] of [["D08",procedural,[x,y,t,2]],["F08",ember,[x,y,t,2]],["F15",dust,[t,u,2]],["F22",ice,[x,y,t,2]],["F27",glowSample,[x,y,t,.6,.8]],["F39",pose,[t]],["F43",flexible,[t,u,.4]],["F48",softMaterial,[x,y,2]],["F62",textMotion,[i%7,7,t,{beat:.8,stroke:[[0,0],[1,1]],glyph:[[0,0],[1,0],[1,1]],syllables:[0,0,.3,.3,.6,.6,.9]}]],["F88",musicForm,[[.2,.7,.1],[.3,.1,.8],[[.1,.2,.3]],t,.8]]])for(const k of keys[id]){let a=fn(k,...args);assert(finite(a),id+k);assert(JSON.stringify(a)===JSON.stringify(fn(k,...args)),id+k+" repeat")}
  const r=.3+1.6*u,a=t*1.4,tx=r*Math.cos(a),ty=r*Math.sin(a),q=twoBoneIK(tx,ty,1,1,i%2?-1:1),b=boneWorld([{parent:-1,length:1,angle:q[0]},{parent:0,length:1,angle:q[1]}]);assert(near(b[1].end[0],tx)&&near(b[1].end[1],ty),"IK endpoint");
  assert(finite(lorenz([x,y,t]))&&finite(spiro(t)),"curve");for(const k of ["moire","kaleido","contour"])assert(finite(mathematical(k,x,y,t)),k)
 }
 assert(treeBranches(4).length===15,"branch count");assert(near(blendAngles([3.1],[-3.1],.5)[0],Math.PI),"shortest rotation");assert(near(retargetAngles([.4],[.1],[.5],[0])[0],.8),"rest correction");assert(JSON.stringify(skinPoint([2,3],[[1,0,1,0,1,2]],[1]))==="[3,5]","skin");
 const a=new Float64Array(25).fill(1),b=new Float64Array(25);b[12]=.8;const [c,d]=reactionStep(a,b,5,5);assert(d[11]>0&&d[12]<1&&c[12]<1,"reaction diffusion");assert(a[12]===1&&b[11]===0,"no mutation");assert(JSON.stringify(pose("sit",1))===JSON.stringify(pose("stand",0)),"pose continuity");assert(flexible("hair",1,0)[0]===0,"hair anchor");assert(musicForm("stereo",[1],[-1],[],0)[0][0][1]>.25&&musicForm("stereo",[1],[-1],[],0)[0][1][1]<.75,"stereo separation");
})();
console.log('Animation/material reference PASS: '+checks+' assertions');
