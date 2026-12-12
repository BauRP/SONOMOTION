// Standalone GLSL ES 1.00 examples; no external packages. CPU reference in reference-composition-kit.mjs.
export const vertexSource=`attribute vec2 position;
varying vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
export const fragmentSource=`precision mediump float;
varying vec2 uv;
uniform int mode;
uniform vec3 base,other;
uniform vec4 params;
uniform sampler2D depthMap;
uniform vec2 texel;
void main(){
 vec3 rgb=base;float alpha=1.;
 if(mode==0){float m=params.x,r=params.y,l=params.z,h=params.w;
 float spec=pow(h,2.+126.*(1.-r)*(1.-r))*l;
 rgb=base*(1.-m)*l/3.14159265+mix(vec3(.04),base,m)*spec;}
 else if(mode==1){float lit=0.;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){float d=texture2D(depthMap,clamp(uv+vec2(float(x),float(y))*texel,0.,1.)).r;lit+=step(params.x-params.y,d);}}rgb=base*(lit/9.);}
 else if(mode==2){float f0=pow((params.y-1.)/(params.y+1.),2.);float f=f0+(1.-f0)*pow(1.-params.x,5.);rgb=mix(other,base,f);}
 else if(mode==3){rgb=1.-exp(-params.x*(base+other));float l=dot(rgb,vec3(.2126,.7152,.0722));rgb=mix(vec3(l),rgb,params.y);}
 else if(mode==4){float r=clamp(1.-length(uv*2.-1.),0.,1.);alpha=params.x*r*r*(3.-2.*r);}
 gl_FragColor=vec4(clamp(rgb,0.,1.),alpha);
}`;
export const shaderModes=Object.freeze(['material','shadow','water','post','particle']);
const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
function validate(mode,base,other,params){if(!Number.isInteger(mode)||mode<0||mode>4||base.length!==3||other.length!==3||params.length!==4||!Array.from(base).every(unit)||!Array.from(other).every(unit)||!Array.from(params).every(Number.isFinite))throw RangeError('shader input');if(mode===0&&!Array.from(params).every(unit)||mode===1&&(!unit(params[0])||!unit(params[1]))||mode===2&&(!unit(params[0])||params[1]<1||params[1]>3)||mode===3&&(params[0]<0||params[0]>16||params[1]<0||params[1]>2)||mode===4&&!unit(params[0]))throw RangeError('shader parameters');}
export function createShaderLab(gl){
 const resources={shaders:[],program:null,buffer:null,texture:null};let disposed=false;
 function dispose(){if(disposed)return;disposed=true;if(resources.texture)gl.deleteTexture(resources.texture);if(resources.buffer)gl.deleteBuffer(resources.buffer);if(resources.program)gl.deleteProgram(resources.program);for(const shader of resources.shaders)gl.deleteShader(shader);}
 try{
  const compile=(kind,source)=>{const sh=gl.createShader(kind);if(!sh)throw Error('create shader');resources.shaders.push(sh);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'shader compilation failed');return sh;};
  const vs=compile(gl.VERTEX_SHADER,vertexSource),fs=compile(gl.FRAGMENT_SHADER,fragmentSource),program=resources.program=gl.createProgram();if(!program)throw Error('create program');gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'shader linking failed');
  const pos=gl.getAttribLocation(program,'position'),loc=Object.fromEntries(['mode','base','other','params','depthMap','texel'].map(k=>[k,gl.getUniformLocation(program,k)]));if(pos<0||Object.values(loc).some(v=>v==null))throw Error('shader bindings');
  const buffer=resources.buffer=gl.createBuffer(),texture=resources.texture=gl.createTexture();if(!buffer||!texture)throw Error('shader resources');gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const depths=new Uint8Array(36);for(let i=0;i<9;i++){const d=Math.round(i*255/8);depths.set([d,d,d,255],i*4);}gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,3,3,0,gl.RGBA,gl.UNSIGNED_BYTE,depths);
  return {draw(mode,{base=[.2,.65,.9],other=[.9,.3,.1],params=mode===2?[.5,1.333,0,0]:[.5,.5,.8,.8]}={}){if(disposed)throw Error('disposed');validate(mode,base,other,params);gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(loc.depthMap,0);gl.uniform2f(loc.texel,1/3,1/3);gl.uniform1i(loc.mode,mode);gl.uniform3fv(loc.base,base);gl.uniform3fv(loc.other,other);gl.uniform4fv(loc.params,params);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);},dispose};
 }catch(error){dispose();throw error;}
}
