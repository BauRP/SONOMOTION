import {laboratoryFrame,drawLaboratory} from './reference-laboratory.mjs';
import {createShaderLab} from './shader-laboratory.mjs';
const $=id=>document.getElementById(id),c=$('scene'),gpu=$('gpu'),ctx=c.getContext('2d');
let lab=null;try{const gl=gpu.getContext('webgl',{alpha:true,preserveDrawingBuffer:false});if(!gl)throw Error('WebGL недоступен');lab=createShaderLab(gl);$('status').textContent='WebGL: программа скомпилирована.';}catch(e){$('status').textContent='WebGL: '+e.message;}
function draw(){const t=Number($('time').value),bands=Array.from({length:64},(_,i)=>(1+Math.sin(i*.22+t*2))/2);drawLaboratory(ctx,c.width,c.height,laboratoryFrame($('demo').value,t,bands));if(lab){const mode=Number($('shader').value),params=[[.5,.35,.8,.9],[.5,.02,0,0],[.4,1.333,0,0],[1.2,1,0,0],[.85,0,0,0]][mode];lab.draw(mode,{params});}}
for(const id of ['demo','time','shader'])$(id).addEventListener('input',draw);gpu.addEventListener('webglcontextlost',e=>{e.preventDefault();lab=null;$('status').textContent='WebGL: контекст потерян, перезагрузите страницу.';});window.addEventListener('pagehide',()=>lab?.dispose(),{once:true});draw();
