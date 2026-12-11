// Original reference color operators. RGB in [0,1], caller supplies per-object mask/previous RGB.
const clamp=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)),mix=(a,b,t)=>a.map((v,i)=>clamp(v+(b[i]-v)*clamp(t)));
const gray=a=>.2126*a[0]+.7152*a[1]+.0722*a[2];
const rainbow=h=>[0,4,2].map(k=>clamp(Math.abs(((h*6+k)%6+6)%6-3)-1));
export function colorEffect(mode,rgb,{x=0,y=0,t=0,mask=0,previous=[0,0,0],a=[.1,.2,.8],b=[1,.4,.1]}={}){
 const p=rgb.slice(0,3).map(clamp),l=gray(p),g=[l,l,l];
 switch(mode){
 case 'duotone':return mix(a,b,l);
 case 'hueShift':return mix(p,rainbow(t*.15+x*.25),.5);
 case 'movingBoundary':return mix(a,b,clamp((x-((t*.2)%1))*20+.5));
 case 'interference':return rainbow((x*x+y*y)*5+t*.2+.3*Math.sin(x*22-y*15));
 case 'colorTrail':return mix(p,previous,.65);
 case 'selective':return mix(g,p,mask);
 case 'hero':return mask>=.5?p:g;
 default:throw Error('Unknown color effect');
 }
}
