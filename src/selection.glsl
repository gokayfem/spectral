// Calibrated in scan coordinates. Y grows toward the patio floor.
float boxWeight(vec3 p,vec3 lo,vec3 hi,float feather){
  vec3 edge=min(p-lo,hi-p);
  return smoothstep(-feather,feather,min(min(edge.x,edge.y),edge.z));
}
float weave(vec3 p,vec3 rgb){
  float run=boxWeight(p,vec3(-1.425,-.61,-7.22),vec3(-.52,-.046,-4.64),.016);
  float turn=boxWeight(p,vec3(-3.035,-.63,-7.215),vec3(-1.37,-.046,-6.302),.018);
  float book=boxWeight(p,vec3(-1.135,-.36,-5.525),vec3(-.75,-.188,-5.066),.002);
  float neutral=1.-smoothstep(.045,.16,rgb.r-rgb.b);
  return max(run,turn)*neutral*(1.-book);
}
float trellis(vec3 p,vec3 c){
  // The relief of the vine is only a few cm in front of the plaster.
  // The final tendrils run past z=-7.8, behind the separate potted palm.
  float wall=boxWeight(p,vec3(-.577,-3.768,-7.86),vec3(-.224,.126,-1.42),.009);
  if(wall<=0.)return 0.;
  float depth=smoothstep(.335,.374,-p.x);
  float green=smoothstep(.026,.092,c.g-c.b)*smoothstep(-.05,-.003,c.g-c.r);
  float lilac=smoothstep(.01,.063,c.b-c.g);
  float plant=max(green,lilac);
  float envelope=smoothstep(-.12,.015,p.y+min(3.72,1.79-.532*p.z));
  float relief=depth*envelope*(1.-smoothstep(.062,.19,c.r-c.g));
  float fine=smoothstep(.318,.357,-p.x)*envelope;
  float body=max(plant*mix(.28,1.,fine),relief*.66*smoothstep(.045,.138,abs(c.g-c.b)));
  body=max(body,plant*smoothstep(.09,.17,abs(c.g-c.b)));
  return wall*body*(1.-weave(p,c));
}
float tableMask(vec3 p){
  return boxWeight(p,vec3(-2.739,-.05,-5.831),vec3(-1.861,.076,-4.946),.006);
}
// Two stemmed glasses and a jug were reconstructed as cloudy clusters.
// Remove only these when replacing the tabletop, keeping the circular tray.
float cloud(vec3 p){
  float a=boxWeight(p,vec3(-2.633,-.34,-5.308),vec3(-2.281,-.049,-4.972),.006);
  float b=boxWeight(p,vec3(-2.247,-.41,-5.629),vec3(-1.905,-.048,-5.142),.006);
  float cap=boxWeight(p,vec3(-2.713,-.32,-5.802),vec3(-1.894,.096,-4.982),.002);
  float rim=1.-smoothstep(.174,.186,distance(p.xz,vec2(-2.448,-5.518)));
  return max(max(a,b),cap*(1.-rim));
}
float paving(vec3 p,vec3 c){
  float slab=boxWeight(p,vec3(-4.963,.117,-7.992),vec3(-.346,.166,-.348),.009);
  float grass=smoothstep(.028,.105,c.g-c.r)*smoothstep(.04,.13,c.g-c.b);
  return slab*(1.-grass);
}
