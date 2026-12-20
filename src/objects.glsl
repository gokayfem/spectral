#include "profiles.glsl"
uniform int propStart;
uniform vec4 exhibit;
uniform highp samplerCube courtyard;
uniform highp sampler2DArray normalMap;
vec3 axisOf(uint bytes) {
  vec4 q=normalize(unpackBytes(bytes)*255.-128.);
  return vec3(2.*(q.y*q.w+q.x*q.z),2.*(q.z*q.w-q.x*q.y),1.-2.*(q.y*q.y+q.z*q.z));
}
float shadowLobe(vec2 v,vec2 extent){
  vec2 q=v/extent;
  return exp(-dot(q,q));
}
vec3 tabletopLight(vec3 p,vec3 rgb){
  vec2 a=p.xz-lampBase.xz,b=p.xz-bowlBase.xz;
  float s=exhibit.x*(.47*shadowLobe(a,vec2(.113))+.27*shadowLobe(a-vec2(.058,-.048),vec2(.205,.142)));
  s+=exhibit.y*(.51*shadowLobe(b,vec2(.077))+.27*shadowLobe(b-vec2(.031,-.024),vec2(.126)));
  s+=exhibit.x*.23*(1.-smoothstep(.094,.116,length(a)))+exhibit.y*.19*(1.-smoothstep(.054,.092,length(b)));
  float fall=shadowLobe(a,vec2(.278));
  return (rgb*(1.-s))*(1.+exhibit.z*exhibit.x*fall*vec3(1.08,.545,.183));
}
vec3 illuminate(vec3 p,vec3 N,int idx,vec3 cameraPos,vec4 lights){
  int k=part(idx);
  vec3 d=p-(k==3?bowlBase:lampBase);
  vec3 v=normalize(cameraPos-p);
  vec2 uv=vec2(atan(d.z,d.x)/6.283185+.5,-d.y*2.8);
  float layer=k==3?7.:6.;
  vec3 nr=textureLod(normalMap,vec3(uv,layer),2.2).rgb;
  vec3 pigment=textureLod(albedoMap,vec3(uv,layer),1.95).rgb;
  vec3 tangent=normalize(vec3(-d.z,.000001,d.x));
  vec3 n=normalize(N+.14*((nr.x-.5)*tangent+(nr.y-.5)*cross(N,tangent)));
  vec3 L=normalize(vec3(-.57,-1.,.34));
  float nl=max(0.,dot(n,L));
  float rim=pow(clamp(1.-abs(dot(n,v)),0.,1.),4.);
  vec3 R=reflect(-v,n);
  float night=lights.z,lit=exhibit.z*exhibit.x;
  float exposure=1.-.74*night;
  float top=smoothstep(-.3,.86,-R.y);
  float gloss=pow(max(dot(R,L),0.),80.);
  vec3 env=textureLod(courtyard,R,k==1?1.8+nr.b*3.1:2.).rgb;
  env+=vec3(.39,.38,.34)*top+.67*gloss;
  vec3 indirect=mix(vec3(1.,.955,.87),vec3(.59,.69,.92),night);
  float occlusion=.47+.53*smoothstep(.0,.08,-d.y);
  vec3 warm=vec3(1.,.632,.262);
  vec3 col;
  if(k==1){
    float under=.67+.33*smoothstep(.0,.13,d.y+.235);
    vec3 metal=mix(vec3(.94,.704,.345),pigment,.42);
    col=metal*(.095+1.17*env+.187*nl)*occlusion*under*exposure;
    col+=metal*lit*(vec3(.47,.379,.23)+warm*.68*pow(max(0.,-R.y),3.));
  }else if(k==2){
    float band=.02*(.5+.5*cos(uv.x*6.283185*64.));
    col=(vec3(.561,.532,.477)+.34*nl+rim*.124+env*.105-band)*exposure*indirect;
    float glow=.19+.81*pow(max(0.,1.-abs(d.y+.25)*5.3),.64);
    vec3 opal=mix(vec3(1.,.638,.299),vec3(1.,.974,.786),glow);
    col=mix(col,opal*.985+env*.046-vec3(band*.77),lit);
  }else{
    vec3 lightDir=normalize(lampBase+vec3(0,-.267,0)-p);
    float bounce=.24+.76*max(0.,dot(n,lightDir));
    float inside=smoothstep(.01,.09,-d.y);
    vec3 glaze=mix(pigment*vec3(.53,1.,.92),vec3(.156,.444,.381),.26);
    col=glaze*(.52+.78*nl)*(.47+.53*inside)*exposure;
    col+=(.08+.57*rim)*env*exposure+gloss*.32*exposure;
    col+=lit*(glaze*warm*bounce*.86+warm*.39*pow(max(0.,dot(R,lightDir)),24.));
    if(-d.y>.087)col=mix(col,vec3(.96,.714,.366)*(.33+env)*(.94-.49*night),.92);
  }
  return clamp(col,0.,1.);
}
