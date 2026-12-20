vec4 unpackBytes(uint x){return vec4((uvec4(x)>>uvec4(0,8,16,24))&255u)/255.;}
uint packBytes(vec4 color){
 uvec4 b=uvec4(clamp(color,0.,1.)*255.+.5);
 return b.x|(b.y<<8u)|(b.z<<16u)|(b.w<<24u);
}
