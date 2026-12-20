#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
uniform usampler2D geom, inks;
uniform int mode,mask,n,baseCount;
uniform vec4 levels,tool;
uniform vec3 fabric,pigment;
uniform vec4 head,tail;
flat out uint edited;
#include "bytes.glsl"
const float TAU=6.28318530718;
#include "color.glsl"
#include "courtyard.glsl"
#include "objects.glsl"
uniform vec3 bakeEye;
uniform vec4 bakeLighting;
void main(){
  gl_Position=vec4(0.,0.,0.,1.);
  edited=0u;
  if(gl_VertexID>=n)return;
  ivec2 uv=ivec2(gl_VertexID&1023,gl_VertexID>>10);
  vec3 p=uintBitsToFloat(texelFetch(geom,ivec2(2*uv.x,uv.y),0).xyz);
  uint init=texelFetch(geom,ivec2(2*uv.x+1,uv.y),0).z;
  vec4 raw=unpackBytes(init);
  if(mode==0){
    if(gl_VertexID>=propStart){
      int k=part(gl_VertexID-propStart);
      edited=packBytes(vec4(1.,1.,1.,.96*(k==3?exhibit.y:exhibit.x)));
      return;
    }
    if(gl_VertexID>=baseCount){
      bool table=p.x < -1.6;
      float opacity=table?max(exhibit.w,surfaces.x>0.?surfaces.w:0.):surfaces.z;
      if(table){
        float d=length(p.xz+vec2(2.448,5.518));
        if(exhibit.w==0.)raw.rgb*=.78+.22*smoothstep(.155,.208,d);
        raw.rgb*=1.-.15*exp(-12.*abs(p.x+1.88));
      }else{
        vec2 center=p.xz+vec2(.962,5.278);
        vec2 local=mat2(.963,.269,-.269,.963)*center;
        float rule=1.-smoothstep(.0005,.0018,abs(local.y-.101));
        float spine=1.-smoothstep(.0009,.0022,abs(local.x+.088));
        raw.rgb*=1.-.22*rule-.16*spine-.24*exp(-125.*dot(center-.02,center-.02));
      }
      if(levels.z>0.)raw.rgb=mix(raw.rgb,twilight(p,raw.rgb,levels.w),levels.z);
      if(table)raw.rgb=tabletopLight(p,raw.rgb);
      edited=packBytes(vec4(raw.rgb,opacity*.95));
      return;
    }
    float keep=surfaces.x>0.?1.-cloud(p)*surfaces.w:1.;
    if(exhibit.w>0.){
      float props=boxWeight(p,vec3(-2.714,-.412,-5.801),vec3(-1.891,.105,-4.979),.002);
      keep*=1.-props*exhibit.w;
    }
    if(surfaces.z>0. && p.y>-.216&&p.y<-.187&&p.x>-1.14&&p.x<-.734&&p.z>-5.534&&p.z<-5.067&&raw.r>.56)keep*=1.-surfaces.z;
    edited=packBytes(vec4(decorate(p,raw.rgb,fabric,levels,mask),raw.a*keep));
    return;
  }
  uint old=texelFetch(inks,uv,0).x;
  if(mode==5){
    if(gl_VertexID>=propStart){
      vec4 prop=unpackBytes(old);
      uint spin=texelFetch(geom,ivec2(2*uv.x+1,uv.y),0).w;
      prop.rgb*=illuminate(p,axisOf(spin),gl_VertexID-propStart,bakeEye,bakeLighting);
      edited=packBytes(prop);
      return;
    }
    vec3 tag=tagSurface(p,raw.rgb);
    edited=old;
    if(tag.x>0.){
      vec4 value=unpackBytes(old);
      vec2 uv=texCoords(p,p,tag);
      vec3 texel=textureLod(albedoMap,vec3(uv,tag.z),tag.x>=5.?6.5:gl_VertexID>=baseCount?2.65:4.45).rgb;
      value.rgb=mix(value.rgb,value.rgb*response(texel,tag),tag.y);
      edited=packBytes(value);
    }
    return;
  }
  vec3 ray=head.xyz-tail.xyz;
  float t=clamp(dot(p-tail.xyz,ray)/max(1e-10,dot(ray,ray)),0.,1.);
  vec4 ball=mix(tail,head,t);
  float d=distance(ball.xyz,p)/max(ball.w,1e-7);
  if(d>=1.){edited=old;return;}
  vec4 c=unpackBytes(old);
  float w=(1.-smoothstep(1.-max(tool.y,.005),1.,d))*tool.x;
  if(mode==1){
    float y=luminance(raw.rgb);
    c.rgb=mix(c.rgb,pigment*min(1.,y*1.18),w);
  } else if(mode==2){
    vec3 energy=srgbToLinear(pigment)*w*w;
    vec3 l=srgbToLinear(c.rgb);
    c.rgb=linearToSrgb(l+energy*(.155+2.1*l));
  } else if(mode==3){
    c.a*=1.-w;
  } else if(mode==4){
    c=mix(c,raw,w);
  }
  edited=packBytes(c);
}
