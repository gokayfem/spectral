// World-space, measured relative to the replacement tabletop.
const vec3 lampBase=vec3(-2.255,-.039,-5.549);
const vec3 bowlBase=vec3(-2.479,-.039,-5.181);
const int around=384;
const int bodyEnd=around*112;
const int shadeEnd=bodyEnd+around*132;
const int objectCount=shadeEnd+around*114;
const float pi=3.14159265359;
int part(int id){return id<bodyEnd?1:id<shadeEnd?2:3;}
