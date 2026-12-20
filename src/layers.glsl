// x table, y paving, z linen, w finish strength. 1-based Caldera layers.
uniform vec4 surfaces;
uniform highp sampler2DArray albedoMap;
#include "selection.glsl"

// tag.x identifies the analytic surface. tag.y is the confidence of the
// original Gaussian. tag.z selects a material in the array.
vec3 tagSurface(vec3 p,vec3 raw){
  if(surfaces.x>0.){
    float t=tableMask(p);
    if(t>.001){
      float face=1.;
      if(p.y>-.027){
        vec2 edge=abs(p.xz-vec2(-2.303,-5.391));
        face=edge.x>edge.y?2.:3.;
      }
      return vec3(face,t*surfaces.w,surfaces.x-1.);
    }
  }
  if(surfaces.y>0.){
    float s=paving(p,raw);
    if(s>.001)return vec3(4.,s*surfaces.w,surfaces.y-1.);
  }
  if(surfaces.z>0.){
    if(p.y>-.216&&p.y<-.187&&p.x>-1.14&&p.x<-.734&&p.z>-5.534&&p.z<-5.067&&raw.r>.56)return vec3(8.,1.,3.);
    float seat=weave(p,raw);
    if(seat>.001)return vec3(p.y<-.201?(p.z<-6.63?7.:6.):5.,seat*surfaces.z,3.);
  }
  return vec3(0.);
}
vec2 texCoords(vec3 q,vec3 center,vec3 tag){
  int face=int(tag.x);
  if(face==1||face==2||face==3){
    vec2 uv=q.xz+vec2(2.303,5.391);
    if(face==2)uv.x=sign(center.x+2.303)*(.4185+q.y+.035);
    if(face==3)uv.y=sign(center.z+5.391)*(.4185+q.y+.035);
    float scale=tag.z==5.?.75:tag.z==2.?1.43:1.19;
    return uv*scale+.5;
  }
  if(face==4){
    vec2 grid=q.xz*vec2(6.004,6.002)-vec2(.25,-.365);
    vec2 block=floor(grid);
    vec2 off=fract(vec2(.228,.399)*block+vec2(.741,.193)*block.yx);
    if(tag.z==1.)return (.068+.864*fract(grid)+floor(off*6.))/6.;
    if(tag.z==2.)return (grid+vec2(floor(off.x*5.),0.))/9.;
    float scale=tag.z==5.?.238:.178;
    return fract(grid)*scale+off;
  }
  // Orthogonal planes for the seat and the two runs of pillows.
  if(face==6)return vec2(q.z,q.y)*3.25;
  if(face==7)return q.xy*3.25;
  return q.xz*3.25;
}
vec3 response(vec3 texel,vec3 tag){
  if(tag.x==8.)return vec3(1.);
    if(tag.x>4.5){
    float fiber=dot(texel,vec3(.25,.65,.10))/.738;
    return vec3(clamp(.98+1.6*(fiber-1.),.52,1.48));
  }
  vec3 ref=tag.x==4.?vec3(.575,.524,.49):vec3(.746,.67,.613);
  vec3 gain=vec3(1.15);
  if(tag.z==1.)gain=vec3(.86,.84,.78);
  if(tag.z==2.)gain=vec3(1.1);
  if(tag.z==4.)gain=vec3(1.16,1.21,1.29);
  if(tag.z==5.)gain=vec3(.93);
  return clamp(texel*gain/ref,.035,2.45);
}
