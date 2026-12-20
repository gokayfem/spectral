uniform highp sampler2DArray normalMap;
uniform vec4 daylight;
uniform vec4 exhibit;
#include "profiles.glsl"
uniform mat3 camera;
uniform vec3 eye;
uniform vec2 screen;
uniform float focal;
flat in vec3 surface;
flat in vec3 origin;

// Explicit ray derivatives keep the textures continuous across boundaries
// between separate Gaussians, even where the camera sees the floor edge-on.
vec3 finish(vec3 lit){
  int face=int(surface.x);
  if(face==0)return lit;
  vec3 ray=camera*vec3((gl_FragCoord.xy*2.-screen)/(screen.y*focal),1.);
  vec3 N=vec3(0,-1,0);
  vec3 tangent=vec3(1,0,0);
  vec3 anchor=origin;
  if(face==1)anchor.y=-.035;
  if(face==8)anchor.y=-.198;
  if(face==4)anchor.y=.1394;
  if(face==5)anchor.y=-.166;
  if(face==2||face==6){
    N=vec3(face==6?-1.:sign(origin.x+2.303),0,0);
    tangent=vec3(0,0,1);
    if(face==2)anchor.x=-2.303+N.x*.4185;
  }
  if(face==3||face==7){
    N=vec3(0,0,face==7?1.:sign(origin.z+5.391));
    if(face==3)anchor.z=-5.391+N.z*.4185;
  }
  float den=dot(N,ray);
  if(abs(den)<.015)return lit;
  float t=dot(anchor-eye,N)/den;
  vec3 q=eye+ray*t;
  if(face==8){
    vec2 b=q.xz+vec2(.962,5.278);
    vec2 d=abs(mat2(.963,.269,-.269,.963)*b)-vec2(.105,.141);
    if(max(d.x,d.y)>.001)discard;
    return lit*vec3(.975,.952,.897);
  }
  float fp=2.*t/(focal*screen.y);
  vec3 dx=fp*(camera[0]-ray*(dot(N,camera[0])/den));
  vec3 dy=fp*(camera[1]-ray*(dot(N,camera[1])/den));
  vec2 uv=texCoords(q,origin,surface);
  vec2 du=texCoords(q+dx,origin,surface)-uv,dv=texCoords(q+dy,origin,surface)-uv;
  vec3 texel=textureGrad(albedoMap,vec3(uv,surface.z),du,dv).rgb;
  vec3 nr=textureGrad(normalMap,vec3(uv,surface.z),du,dv).rgb;
  vec3 base=lit*response(texel,surface);
  vec3 V=normalize(-ray),B=cross(N,tangent);
  vec2 slope=(nr.xy*2.-1.)*(face>=5?.68:.87);
  vec3 n=normalize(N+slope.x*tangent-slope.y*B);
  vec3 L=normalize(vec3(-.65,-1.,.46));
  float alight=dot(n,L)-dot(N,L);
  vec3 diffuse=base*clamp(1.+.63*alight,.56,1.32);
  float rough=clamp(nr.b,.12,.97);
  float grazing=pow(clamp(1.-dot(n,V),0.,1.),5.);
  vec3 R=reflect(-V,n);
  // The opening above the patio is the principal area light.
  vec2 roof=q.xz+R.xz*3.69/max(-R.y,.025);
  float soft=.22+3.5*rough*rough;
  vec2 open=vec2(2.27,2.84)-abs(roof+vec2(2.84,5.40));
  float sky=smoothstep(-soft,soft,min(open.x,open.y))*smoothstep(.04,.38,-R.y);
  float sun=pow(max(dot(R,L),0.),mix(112.,8.,rough));
  vec3 specular=(.057+.58*grazing)*(1.-.86*rough)*(vec3(.9,.954,1.)*(sky+.105)+sun*vec3(1.7,1.47,1.14));
  specular*=mix(vec3(1.),vec3(.155,.22,.39),daylight.z);
  if(face>4){
    specular=vec3(.019,.015,.012)*(.14+grazing)*(.7+alight);
  }
  float exposure=clamp(dot(lit,vec3(.3,.62,.08))*1.52,0.,1.);
  vec3 value=sqrt(max(vec3(0.),diffuse*diffuse+specular*exposure*exposure));
  if(face==5){
    vec2 b=q.xz+vec2(.969,5.28);
    vec2 d=abs(mat2(.963,.269,-.269,.963)*b)-vec2(.103,.14);
    value*=.6+.4*smoothstep(-.011,.019,max(d.x,d.y));
  }
  if(face==4){
    vec2 grid=q.xz*vec2(6.004,6.002)-vec2(.25,-.365);
    vec2 edge=abs(fract(grid+.5)-.5);
    float stone=smoothstep(.02,.073,min(edge.x,edge.y));
    return mix(lit,value,stone*surface.y);
  }
  if(face==1&&exhibit.w>0.){
    vec2 dome=q.xz+R.xz*.27/max(-R.y,.075);
    float reflection=1.-smoothstep(.095,.248,distance(dome,lampBase.xz));
    float intensity=exhibit.x*(1.-rough)*reflection;
    value+=intensity*(mix(vec3(.061,.056,.043),vec3(.277,.154,.048),exhibit.z));
    vec2 dish=q.xz+R.xz*.054/max(-R.y,.075);
    value=mix(value,vec3(.06,.27,.163),exhibit.y*.17*(1.-rough)*(1.-smoothstep(.06,.182,distance(dish,bowlBase.xz))));
  }
  if(face==1&&exhibit.w==0.){
    float tray=length(q.xz+vec2(2.448,5.518));
    value*=.91+.09*smoothstep(.15,.203,tray);
  }
  return mix(lit,value,surface.y);
}
