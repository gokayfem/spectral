#version 300 es
precision highp float;
precision highp int;
in vec2 delta;
flat in vec3 conic;
flat in vec4 ink;
flat in uint ident;
uniform bool probe;
layout(location=0) out vec4 color;
layout(location=1) out vec4 circle;
uniform vec2 optics;
flat in float depthZ;
#include "splat.glsl"
#include "bytes.glsl"
#include "layers.glsl"
#include "finish.glsl"
void main(){
  float a=min(.995,ink.a*splatEval2D(delta,conic));
  circle=vec4(0.);
  if(probe){
    if(a<.22) discard;
    color=unpackBytes(ident);
  } else {
    if(a<.00392) discard;
    color=vec4(finish(ink.rgb)*a,a);
    float defocus=optics.y*(1.-optics.x/depthZ);
    circle=vec4(clamp(vec2(-defocus,defocus),0.,1.)*a,0.,a);
  }
}
