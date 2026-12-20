#version 300 es
precision highp float;
precision highp int;
uniform sampler2D colorTex,cocTex;
uniform vec2 dim;
uniform float seed;
out vec4 outColor;
float rand(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float luma(vec3 col){return dot(col,vec3(.2126,.7152,.0722));}
void main(){
  vec2 uv=gl_FragCoord.xy/dim;
  vec2 coc=textureLod(cocTex,uv,0.).rg;
  float blur=max(coc.r,coc.g);
  vec3 c=textureLod(colorTex,uv,0.).rgb;
  vec3 soft=textureLod(colorTex,uv,1.28).rgb;
  vec3 broad=textureLod(colorTex,uv,4.48).rgb;
  float radius=blur*dim.y*.0081;
  if(radius>.65){
    vec3 sum=c*c*.56;
    float wt=.56;
    vec2 d=vec2(.71,.705);
    float lod=max(0.,log2(.364*radius));
    for(int i=0;i<20;i++){
      d=mat2(-.737369,.67549,-.67549,-.737369)*d;
      vec2 tap=uv+d*sqrt((float(i)+.5)/20.)*radius/dim;
      vec3 rgb=textureLod(colorTex,tap,lod).rgb;
      vec2 co=textureLod(cocTex,tap,lod).rg;
      float accept=1.-smoothstep(.16,.63,abs((co.r-co.g)-(coc.r-coc.g)));
      float w=accept*(.68+1.85*pow(luma(rgb),3.));
      sum+=rgb*rgb*w;wt+=w;
    }
    c=mix(c,sqrt(sum/wt),smoothstep(.65,2.,radius));
  }
  c+=.25*(c-soft)*(1.-smoothstep(.0,1.55,radius));
  c+=max(vec3(0.),broad-.659)*vec3(.145,.082,.055);
  c=smoothstep(-.23,1.23,clamp(c,0.,1.))*.29+c*.71;
  c=vec3(.009,.012,.016)+(c-.014)*vec3(1.021,1.008,.989);
  vec2 r=(uv-.5)*vec2(1.42,1.);
  c*=1.025-.231*dot(r,r);
  float grain=rand(gl_FragCoord.xy+seed*15.)-.5;
  c+=grain*.009;
  outColor=vec4(clamp(c,0.,1.),1.);
}
