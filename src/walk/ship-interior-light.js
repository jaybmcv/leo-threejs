// Diffuser illumination from the recessed aperture in the guide plate.
// All measurements below are in metres, matching ceiling-standard.mjs.
// Preserve the dark mullions of Flight Test and the central Observatory hub.
export const practicalLight=`
vec3 shipRadiance=vec3(0.);
void shipLens(vec2 cell,float look){
 vec2 p=abs(fract(cell)-.5)*vec2(3.12,2.65);
 float aa=clamp(.55*length(fwidth(p)),.001,.09);
 float dist;
 vec3 hue;
 if(look==3.){
  dist=abs(length(p)-.5676)-.05565;
  hue=vec3(.53,.86,1.);
 }else{
  vec2 h=look==1.?vec2(.747,.27175):vec2(.8724,.1026);
  float bevel=look==1.?.08845:.03345;
  vec2 q=p-h;
  dist=max(max(q.x,q.y),(q.x+q.y+bevel)*.707107);
  if(look==2.)dist=max(dist,.0209-abs(p.x-.281));
  hue=look==1.?vec3(1.,.665,.272):look==2.?vec3(.72,.874,.98):vec3(1.,.875,.68);
 }
 float aperture=1.-smoothstep(-aa,aa,dist);
 float spill=exp(-max(0.,dist)*4.4);
 shipRadiance=hue*(.52*aperture+.102*spill);
}
`;

// The stage carpet crosses the four native treads. Continuous deck coordinates
// carry the weave across each rise and the original oval at the foot of the stage.
export const forumTextile=`
vec3 forumRug(vec2 pos,vec2 cell){
 vec2 tile=pos/vec2(.84,1.90);
 vec2 uv=(fract(tile)-.5)*vec2(.84,1.90);
 float shape=length(vec2(uv.x,max(abs(uv.y)-.53,0.)));
 float aa=max(.0015,.62*length(fwidth(pos)));
 float welt=abs(mod(shape+.024,.048)-.024);
 float stitch=(1.-smoothstep(.002-aa,.002+aa,welt))*(1.-smoothstep(.010,.064,aa))*step(shape,.374);
 vec3 carpet=mix(vec3(.011,.039,.053),vec3(.047,.118,.131),stitch);
 carpet*=.98+.065*kitHash(floor(tile));
 float z=abs(pos.y),x=pos.x-161.;
 float edge=z-clamp(1.47+.057*x,1.47,3.36);
 float border=max(edge,-x);
 vec3 brass=vec3(.72,.443,.156);
 vec3 timber=shipSample(cell,28.)*vec3(.74,.615,.54);
 float line=min(abs(border+.118)-.013,abs(border)-.031);
 vec3 field=mix(timber,carpet,smoothstep(-aa,aa,border));
 if(border<0.&&border>-.12)field*=.39;
 // A fan of brass fillets opens out from each inboard corner by the dais.
 vec2 ray=vec2(x-.05,z-1.58);
 float a=atan(ray.y,max(.001,ray.x)),r=length(ray);
 float sun=abs(mod(a+.074,.148)-.074)*r;
 if(ray.x>0.&&ray.y>0.&&a>.09&&a<1.45&&r<3.35)line=min(line,max(sun-.016,r-(3.+.26*cos(a*4.))));
 return mix(brass,field,smoothstep(-aa,aa,line));
}
`;
