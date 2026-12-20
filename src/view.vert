#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
layout(location=0) in uint idx;
uniform usampler2D geom, inks;
uniform mat3 camera;
uniform vec3 eye;
uniform vec2 screen;
uniform float focal, dots;
uniform bool source;
out vec2 delta;
flat out vec4 ink;
flat out vec3 conic;
flat out uint ident;
flat out vec3 origin;
flat out float depthZ;
flat out vec3 surface;
#include "bytes.glsl"
#include "layers.glsl"
#include "objects.glsl"
uniform vec4 daylight;
#include "splat.glsl"

mat3 orient(vec4 q) {
  // Packed scalar-first quaternion.
  float w=q.x,x=q.y,y=q.z,z=q.w;
  return mat3(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y),
    2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x),
    2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y));
}
void main(){
  gl_Position=vec4(0.,0.,2.,1.);
  ivec2 uv=ivec2(idx&1023u,idx>>10u);
  uvec4 a=texelFetch(geom,ivec2(2*uv.x,uv.y),0);
  uvec4 b=texelFetch(geom,ivec2(2*uv.x+1,uv.y),0);
  vec3 p=uintBitsToFloat(a.xyz);
  vec3 scale=uintBitsToFloat(uvec3(a.w,b.xy));
  ink=unpackBytes(source ? b.z : texelFetch(inks,uv,0).x);
  if(ink.a < .003) return;
  vec4 q=normalize(unpackBytes(b.w)*255.-128.);
  mat3 cov=splatCov3D(orient(q),scale);
  vec2 pos;
  float rad,depth,comp;
  if(!splatProject2D(p,cov,eye,camera,focal,screen,.012,.03,.30,6.*screen.y,pos,conic,rad,depth,comp)) return;
  depthZ=depth;ident=idx+1u;
  origin=p;
  if(int(idx)>=propStart){
    surface=vec3(0.);
    ink.rgb*=illuminate(p,axisOf(b.w),int(idx)-propStart,eye,daylight);
  }else surface=tagSurface(p,unpackBytes(b.z).rgb);
  vec2 corner=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1);
  vec2 bounds=3.*sqrt(conic.zx/max(1e-18,conic.x*conic.z-conic.y*conic.y));
  if(dots>0.){
    float w=1./mix(1.,max(.35,.0009*screen.y),dots);
    conic=mix(conic,vec3(w*w,0,w*w),pow(dots,4.));
    bounds=3.*sqrt(conic.zx/max(1e-18,conic.x*conic.z-conic.y*conic.y));
    ink.a=mix(ink.a,.9,dots);
  }
  delta=corner*bounds;
  gl_Position=vec4(2.*(pos+delta)/screen,0.,1.);
}
