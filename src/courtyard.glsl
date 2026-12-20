#include "layers.glsl"
vec3 autumn(vec3 p,vec3 c){
  float warmth=.5+.17*sin(5.8*p.z+3.2*p.y)+.2*sin(2.7*p.y-3.9*p.z)+.12*cos(p.y*17.+p.z*6.8);
  vec3 leaf=mix(vec3(1.085,.156,.078),vec3(1.4,.612,.17),smoothstep(.07,.93,warmth));
  vec3 bloom=vec3(1.41,.298,.176);
  vec3 stain=mix(leaf,bloom,smoothstep(-.015,.085,c.b-c.g));
  float y=luminance(c);
  return clamp(y*stain+max(y-.68,0.)*vec3(.12,.16,.24),0.,1.);
}
float pool(vec3 v, float radius){
  return 1./(1.+dot(v,v)/(radius*radius));
}
float cone(vec3 p,vec3 light){
  vec3 v=p-light;
  float width=.095+.47*abs(v.y);
  float edge=length(v.xz*vec2(.9,1.3))/width;
  return (1.-smoothstep(.45,1.4,edge))*pool(v,.86);
}
vec3 twilight(vec3 p,vec3 c, float power) {
  // Approximate incident light applied to the recorded DC color, in linear RGB.
  vec3 key=vec3(1.,.412,.12);
  vec3 a=vec3(-4.122,-.026,-2.272);
  vec3 b=vec3(-3.636,-.036,-.741);
  vec3 d=vec3(-1.055,-.029,-2.087);
  vec3 e=vec3(-3.44,-1.975,-.449);
  vec3 f=vec3(-1.87,-2.008,-.377);
  vec3 g=vec3(-.824,-.055,-4.41);
  vec3 h=vec3(-3.26,-.055,-6.83);
  float globe=min(min(distance(p,a),distance(p,b)),distance(p,d));
  float sconce=min(distance(p,e),distance(p,f));
  float wick=min(distance(p,g),distance(p,h));
  float bulbs=1.-smoothstep(.136,.23,globe);
  bulbs+=1.-smoothstep(.066,.135,sconce);
  bulbs+=1.-smoothstep(.065,.165,wick);
  float wash=1.56*(pool(p-a,.245)+pool(p-b,.245)+pool(p-d,.245));
  wash+=.92*(pool(p-e,.41)+pool(p-f,.41))+1.85*(cone(p,e)+cone(p,f));
  wash+=1.16*(pool(p-g,.24)+pool(p-h,.24));
  // Recessed grazing lights on the vines and a concealed light below the bench.
  vec3 wall=p-vec3(-.55,.13,-5.);
  float strut=sin(1.91*wall.z+.37);
  float r=.2+.21*abs(wall.y);
  wash+=2.35*pool(vec3(wall.x*2.1,wall.y*.42,strut*.42),.49)
       *(1.-smoothstep(.1,1.3,abs(strut)/r))*smoothstep(-1.2,-.55,p.x);
  float bench=min(length(vec2(p.x+1.37,max(abs(p.z+5.56)-.83,0.))),
                  length(vec2(p.z+6.36,max(abs(p.x+2.12)-.84,0.))));
  wash+=1.85*pool(vec3(bench,p.y-.11,0.),.14)*smoothstep(-.02,.09,p.y);
  float inside=max(1.-smoothstep(-8.57,-7.97,p.z),1.-smoothstep(-5.78,-5.07,p.x));
  float soft=pool(p-vec3(-3.35,-.33,-8.34),1.35);
  wash+=inside*1.12+.28*soft+.095*pool(p-vec3(-2.26,-1.28,-5.43),.52);
  vec3 sky=vec3(.042,.12,.273)*(.86+.14*smoothstep(-5.,-1.,p.x));
  vec3 fill=vec3(.33,.26,.17)*pool(p-vec3(-1.43,-.72,-6.12),1.15);
  vec3 night=srgbToLinear(c)*(sky+power*(key*wash+fill));
  night+=power*key*(.009*wash+2.32*bulbs*smoothstep(.18,.81,luminance(c)));
  vec3 bright=max(night-.62,0.);
  return linearToSrgb(min(night,vec3(.62))+.38*bright/(bright+.38));
}
vec3 decorate(vec3 p,vec3 original,vec3 fabric,vec4 weight,int mask){
  float seat=weave(p,original),vine=trellis(p,original);
  if(mask>0){
    float w=mask==1?seat:mask==2?vine:mask==3?tableMask(p):mask==4?paving(p,original):boxWeight(p,vec3(-2.714,-.412,-5.801),vec3(-1.891,-.042,-4.979),.004);
    return mix(vec3(luminance(original))*.43,vec3(.99,.80,.32),w);
  }
  float throwMask=1.-smoothstep(-.212,-.177,p.y);
  float lum=luminance(original);
  vec3 base=fabric*pow(lum,1.14)+.24*(original-lum);
  vec3 accent=vec3(1.,.894,.738)*pow(lum,1.1)+.25*(original-lum);
  vec3 c=mix(original,mix(base,accent,throwMask),seat*weight.x);
  c=mix(c,autumn(p,original),vine*weight.y);
  if(weight.z>0.) c=mix(c,twilight(p,c,weight.w),weight.z);
  return c;
}
