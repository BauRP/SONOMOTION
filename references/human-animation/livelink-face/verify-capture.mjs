import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const required="Timecode,BlendShapeCount,EyeBlinkLeft,EyeLookDownLeft,EyeLookInLeft,EyeLookOutLeft,EyeLookUpLeft,EyeSquintLeft,EyeWideLeft,EyeBlinkRight,EyeLookDownRight,EyeLookInRight,EyeLookOutRight,EyeLookUpRight,EyeSquintRight,EyeWideRight,JawForward,JawRight,JawLeft,JawOpen,MouthClose,MouthFunnel,MouthPucker,MouthRight,MouthLeft,MouthSmileLeft,MouthSmileRight,MouthFrownLeft,MouthFrownRight,MouthDimpleLeft,MouthDimpleRight,MouthStretchLeft,MouthStretchRight,MouthRollLower,MouthRollUpper,MouthShrugLower,MouthShrugUpper,MouthPressLeft,MouthPressRight,MouthLowerDownLeft,MouthLowerDownRight,MouthUpperUpLeft,MouthUpperUpRight,BrowDownLeft,BrowDownRight,BrowInnerUp,BrowOuterUpLeft,BrowOuterUpRight,CheekPuff,CheekSquintLeft,CheekSquintRight,NoseSneerLeft,NoseSneerRight,TongueOut,HeadYaw,HeadPitch,HeadRoll,LeftEyeYaw,LeftEyePitch,LeftEyeRoll,RightEyeYaw,RightEyePitch,RightEyeRoll";
function inspect(csv,required){
 const rows=csv.trimEnd().split(/\r?\n/),head=rows.shift().split(",");if(head.join(",")!==required||head.length!==63||new Set(head).size!==63)throw Error("header");let checks=0,prev=-1,min=Array(61).fill(Infinity),max=Array(61).fill(-Infinity),deltas={},outOfRange=0,duplicate=0;
 for(const row of rows){const c=row.split(",");if(c.length!==63||c[1]!=="61")throw Error("row");checks+=2;const t=/^(\d\d):(\d\d):(\d\d):(\d\d)\.(\d+)$/.exec(c[0]);if(!t)throw Error("timecode");let [h,m,s,f]=t.slice(1,5).map(Number);if(h>23||m>59||s>59||f>59)throw Error("timecode bounds");const tick=((h*60+m)*60+s)*60+f;if(prev>=0){const d=tick-prev;if(d<0)throw Error("backward timecode");deltas[d]=(deltas[d]??0)+1;if(d===0)duplicate++;}prev=tick;checks+=2;
 for(let j=0;j<61;j++){const raw=c[j+2],v=Number(raw);if(!raw.trim()||!Number.isFinite(v))throw Error("nonfinite");checks++;if(j<52&&(v<0||v>1))outOfRange++;min[j]=Math.min(min[j],v);max[j]=Math.max(max[j],v);}}
 const key=["EyeBlinkLeft","EyeBlinkRight","EyeLookInLeft","EyeLookOutRight","BrowInnerUp","MouthSmileLeft","MouthSmileRight","JawOpen","MouthPucker","HeadYaw","HeadPitch","HeadRoll"];
 return {frames:rows.length,channels:61,checks,deltas,duplicate,outOfRange,dynamicChannels:min.filter((v,i)=>max[i]-v>1e-6).length,range:Object.fromEntries(key.map(k=>{let i=head.indexOf(k)-2;return[k,[min[i],max[i]]]}))};
}
const read=(p)=>readFileSync(new URL(p,import.meta.url));
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\\0'.replace('\\0','\0')).update(b).digest('hex');
const manifest=JSON.parse(read('manifest.json').toString('utf8'));
assert.equal(gitBlob(read(manifest.licensePath)),manifest.licenseGitBlob);
for(const c of manifest.captures){const bytes=read(c.path);assert.equal(bytes.length,c.bytes);assert.equal(gitBlob(bytes),c.gitBlob);const actual=inspect(bytes.toString('utf8'),required);for(const key of Object.keys(actual))assert.deepEqual(actual[key],c[key]);for(const [k,r] of Object.entries(actual.range))if(!k.startsWith('Head'))assert.ok(r[1]-r[0]>0.1,k);console.log(c.path,actual.frames,actual.checks,'PASS');}
