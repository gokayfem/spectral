#version 300 es
precision highp float;
precision highp int;
flat out uvec4 a,b;
#include "bytes.glsl"
#include "profiles.glsl"

// Each curve is sampled along its meridian. Distances are in capture units.
vec2 profile(float t,int k,float theta){
  if(k==1){
    // Turned plinth, stepped shoulder, narrow stem and flared socket.
    if(t<.22)return vec2(.099*t/.22,.001);
    if(t<.29)return vec2(.099+.0016*sin((t-.22)/.07*pi),.001+.012*(t-.22)/.07);
    if(t<.50){
      float f=(t-.29)/.21;
      return vec2(.099-.079*f,.013+.011*(1.-pow(1.-f,4.))+.021*pow(f,4.));
    }
    float f=(t-.50)*2.;
    return vec2(.019+.005*exp(-18.*f)+.024*pow(f,11.)+.0016*smoothstep(.80,.83,f),.045+.184*f);
  }
  if(k==2){
    // An open-bottom, softly rolled glass diffuser.
    if(t<.12)return vec2(mix(.001,.174,t/.12),.217-.012*sin(t/.12*pi));
    if(t<.17){
      float a=(t-.12)/.05*pi*.5;
      return vec2(.174+.012*sin(a),.229-.012*cos(a));
    }
    float a=(t-.17)/.83*pi*.5;
    return vec2(.186*cos(a)*(1.+.0035*cos(64.*theta)),.229+.194*sin(a));
  }
  // Celadon bowl, with an exterior ring foot and a smoothly glazed inner face.
  float f=(1.+.0125*cos(theta*28.));
  if(t<.18)return vec2(.001+t/.18*.059,.001);
  if(t<.24)return vec2(.059,.001+.012*(t-.18)/.06);
  if(t<.57){
    float u=(t-.24)/.33;
    return vec2((.059+u*.075)*mix(1.,f,u),.013+.072*(.31*u+.69*u*u));
  }
  if(t<.61){
    float u=(t-.57)/.04*pi;
    return vec2((.130+.004*cos(u))*f,.085+.004*sin(u));
  }
  float u=1.-(t-.61)/.39;
  return vec2(.126*u*mix(1.,f,u),.026+.059*pow(u,2.65));
}
vec3 point(float t,int k,float angle){
  vec2 shape=profile(clamp(t,.00001,.99999),k,angle);
  return vec3(cos(angle)*shape.x,-shape.y,sin(angle)*shape.x);
}
void main(){
  int id=gl_VertexID,k=part(id);
  int loc=id-(k==1?0:k==2?bodyEnd:shadeEnd);
  float dt=1./float(k==1?112:k==2?132:114);
  float u=(float(loc/around)+.5)*dt;
  float da=2.*pi/float(around);
  float angle=da*(float(loc%around)+.5*float((loc/around)%2));
  vec3 p=point(u,k,angle);
  vec3 dp=point(u+.5*dt,k,angle)-point(u-.5*dt,k,angle);
  vec3 dq=point(u,k,angle+.5*da)-point(u,k,angle-.5*da);
  vec3 n=normalize(cross(dq,dp));
  vec4 quat=n.z<-.999995?vec4(0,1,0,0):normalize(vec4(1.+n.z,-n.y,n.x,0));
  float s=max(.00075,.855*max(length(dp),length(dq)));
  p+=k==3?bowlBase:lampBase;
  a=floatBitsToUint(vec4(p,s));
  b=uvec4(floatBitsToUint(vec2(s,.00028)),0x00ffffffu,packBytes((quat*128.+128.)/255.));
  gl_Position=vec4(0.);
}
