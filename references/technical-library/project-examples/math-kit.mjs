// Independent mathematical reference functions used by animation authors. Seconds, radians, 2D affine matrices.
const finite=(x,a=-1e6,b=1e6)=>Number.isFinite(x)&&x>=a&&x<=b;
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&Array.from(v).every(x=>finite(x));
function check(v,n){if(!vector(v,n))throw RangeError('vector');}
export function affine2(a,b){check(a,6);check(b,6);return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];}
export function transform2(m,p){check(m,6);check(p,2);return [m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];}
export function inverse2(m){check(m,6);const d=m[0]*m[3]-m[1]*m[2];if(Math.abs(d)<1e-12)throw RangeError('singular');return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d];}
const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
export function interpolate2(a,b,t,eased=false){check(a,2);check(b,2);if(!finite(t,0,1))throw RangeError('progress');const u=eased?smooth(t):t;return a.map((v,i)=>mix(v,b[i],u));}
function hash(x,y,seed){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(seed|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
export function noise2(x,y,seed=0){if(!finite(x)||!finite(y)||!Number.isInteger(seed)||!finite(seed,-2147483648,2147483647))throw RangeError('noise');const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hash(i,j,seed),hash(i+1,j,seed),u),mix(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v);}
export function cubic2(points,t){if(!Array.isArray(points)||points.length!==4||!Array.from(points).every(p=>vector(p,2))||!finite(t,0,1))throw RangeError('curve');let q=points.map(p=>p.slice());for(let n=3;n>0;n--)for(let j=0;j<n;j++)q[j]=q[j].map((v,i)=>mix(v,q[j+1][i],t));return q[0];}
export function damp2(position,target,rate,dt){check(position,2);check(target,2);if(!finite(rate,0,1e4)||!finite(dt,0,1e6))throw RangeError('damping');const f=-Math.expm1(-rate*dt);return position.map((v,i)=>mix(v,target[i],f));}
