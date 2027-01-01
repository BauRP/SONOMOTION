#include <cmath>
#include <algorithm>
#include <vector>
using namespace std;
extern "C" void draw(int w,int h,int count,int* ids,float* pos,float* uv,unsigned char* tex,int tw,int th,unsigned char* out){
 vector<float> z(w*h,-1e9);
 for(int i=0;i<count*3;i+=3){
 int a=ids[i],b=ids[i+1],c=ids[i+2];auto A=pos+3*a,B=pos+3*b,C=pos+3*c;
 float ux=B[0]-A[0],uy=B[1]-A[1],vx=C[0]-A[0],vy=C[1]-A[1],d=ux*vy-uy*vx;
 if(abs(d)<.000001)continue;
 int x0=max(0,int(min({A[0],B[0],C[0]}))),x1=min(w-1,int(max({A[0],B[0],C[0]})));
 int y0=max(0,int(min({A[1],B[1],C[1]}))),y1=min(h-1,int(max({A[1],B[1],C[1]})));
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
 float u=((x-A[0])*vy-(y-A[1])*vx)/d,v=((y-A[1])*ux-(x-A[0])*uy)/d,l=1-u-v;
 if(min({l,u,v})<-.00001)continue;
 float depth=l*A[2]+u*B[2]+v*C[2];int j=y*w+x;if(depth<=z[j])continue;z[j]=depth;
 int tx=(l*uv[2*a]+u*uv[2*b]+v*uv[2*c])*tw,ty=(l*uv[2*a+1]+u*uv[2*b+1]+v*uv[2*c+1])*th;
 for(int k=0;k<3;k++)out[4*j+k]=tex[3*(clamp(ty,0,th-1)*tw+clamp(tx,0,tw-1))+k];
 out[4*j+3]=255;
 }}}
