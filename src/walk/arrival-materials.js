// Desktop Arrival Hall. Specialise only the registered materials that survive
// the prepared walk's deck merges. Keep the original maps, UVs and draw ranges.
export function arrivalFinish(m){
 if(!m.isMeshStandardMaterial)return '';
 if(m.transparent){
  if(m.name==='Arrival_Liner_clear_glass')return 'partition';
  if(m.name==='Arrival_Liner_hull_lite')return 'window';
 }else if(m.map){
  if(m.name==='Arrival_Liner_bridge_finish')return 'liner';
  if(m.name==='Arrival_Retro_burnt_orange_corduroy')return 'seat';
 }
 return '';
}

// Linear radiance. Return the reflection of the garden rim, diffusers
// and nearest reading lamp in a satin finish. Blur along the sightline.
const liner=`
 vec2 atlas=vMapUv*4.;
 float tile=dot(floor(atlas),vec2(1.,4.));
 vec2 uv=fract(atlas);
 vec2 p=local.xz;
 vec3 eye=cameraPosition-vCornerW;
 vec2 ray=-eye.xz/max(.35,eye.y);
 float sheen=1.-inversesqrt(1.+dot(ray,ray));
 float fine=1.-smoothstep(.004,.023,pixel);
 vec3 cell=floor(vCornerW*225.);
 float fleck=fract(52.982*fract(dot(cell,vec3(.06711,.03217,.005837))))-.5;
 if(local.y>.01&&local.y<.055){
  vec2 bounce=p+3.25*ray;
  float rim=abs(length((bounce+vec2(4.,0.))/vec2(9.5,4.1))-1.);
  float sky=1.-smoothstep(.02,.25,rim);
  vec2 side=vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);
  vec2 lantern=side*vec2(10.3,7.9)+vec2(p.y>0.?.5:0.,0.);
  vec2 delta=p+ray*.68-lantern;
  vec2 axis=ray*inversesqrt(.001+dot(ray,ray));
  float along=dot(delta,axis);
  delta-=axis*along*.76;
  float streak=1./(1.+dot(delta,delta)*11.);
  float pool=sky*.29+streak*streak*1.88;
  vec3 warm=vec3(1.,.535,.19);
  if(tile==2.){
   // Match the board coordinates of make-arrival-finish.py, including
   // the 4:1 stagger. A grain line must end at its own board's joint.
   vec2 grid=vec2(uv.x+uv.y,uv.y-uv.x)*9.28305+vec2(0.,.17);
   float step8=mod(dot(floor(grid),vec2(1.)),8.);
   vec2 board=step8<4.?fract(grid):fract(grid.yx);
   board.x+=mod(step8,4.);
   vec2 start=floor(grid)-(step8<4.?vec2(step8,0.):vec2(0.,step8-4.));
   float visible=1.-smoothstep(.009,.045,pixel);
   float seed=mix(.5,fract(52.982*fract(dot(start,vec2(.06711,.005837)))),visible);
   float phase=board.y*95.+1.65*sin(board.x*1.3+seed*9.);
   float pores=sin(phase)*.067*max(0.,1.-pixel*260.);
   float edge=min(min(board.y,1.-board.y),min(board.x,4.-board.x));
   float bevel=(1.-smoothstep(.008,.056,edge))*fine;
   float ribbon=cos(board.y*11.+sin(board.x*1.7+seed*5.))*.066*fine;
   float striation=pores+ribbon+.055*fleck*fine;
   float grain=dot(axis,step8<4.?vec2(.81,.586):vec2(-.81,.586));
   float gloss=.37+.33*mix(.5,grain*grain,visible)+.24*seed+striation;
   // Keep the existing ceiling lookup. Break its reflection along
   // the grain before adding the brass compass over the finished wood.
   leoSheen=.48+.7*gloss;
   roughnessFactor=clamp(.668-.188*gloss-striation*.52,.421,.72);
   metalnessFactor=.025;
   diffuseColor.rgb*=vec3(.82,.728,.669)*(.866+.29*seed+striation-.23*bevel);
   reflectedFinish=warm*(pool*(.19+.88*sheen)+.023*sheen)*gloss*(1.-.64*bevel);
   reflectedFinish+=vec3(.21,.247,.31)*sheen*sheen*gloss*.14;
  }else if(tile==8.&&diffuseColor.r>.256&&diffuseColor.g>diffuseColor.b*1.48){
   // The rim, pad rails and route inlays share the plain plate tile.
   // Their UVs run along each strip, across its depth on the second axis.
   float d=min(uv.y,1.-uv.y);
   float polish=1.-smoothstep(.018,.127,d);
   float brush=sin(uv.y*42.)*.067*fine;
   float flash=.5+.5*cos(3.4*axis.x+axis.y*5.+p.x*.48+p.y*.21);
   roughnessFactor=.345-.13*polish+brush;
   metalnessFactor=.74;
   reflectedFinish=warm*(.165+.72*flash*flash+.82*pool+.43*polish+brush)*(.57+.59*sheen);
  }else if(tile!=8.){
   // The source plate has a 15 px chamfered groove and a 22 px
   // shoulder. Keep the printed station names and guide marks flush.
   vec2 q=min(uv,1.-uv);
   float edge=min(min(q.x,q.y),(q.x+q.y-.048)*.707);
   float groove=leoStripe(edge-.015,.003,pixel*.39);
   float bevel=leoStripe(edge-.022,.003,pixel*.39);
   diffuseColor.rgb*=vec3(.94,.932,.94)*(1.+.045*fleck*fine-.31*groove);
   roughnessFactor=.44+.06*fleck*fine+.25*groove;
   metalnessFactor=.045;
   reflectedFinish=warm*(pool*(.046+.4*sheen)+bevel*.158)*(1.-groove);
   reflectedFinish+=vec3(.048,.061,.079)*sheen*sheen;
  }
 }else if(local.y>.12&&local.y<3.37){
  // Fine satin paint on the lining. The source normal already carries
  // the recesses, so no extra grid crosses the coffer or access marks.
  roughnessFactor=clamp(roughnessFactor*.83,.32,.67);
  float edge=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  diffuseColor.rgb*=1.+.042*fleck*fine;
  reflectedFinish=vec3(.076,.051,.027)*edge*edge;
 }`;

// Shade a rolled edge, a compressed channel at each join and two
// rows of thread on each existing curved cushion. No collision change.
const seat=`
 vec2 p=local.xz;
 vec2 radial=p-vec2(-2.5,2.2);
 bool tree=dot(radial,radial)<13.;
 if(!tree)radial=p-vec2((p.x<0.?-13.:13.)+(p.y>0.?.5:0.),p.y<0.?-9.5:9.5);
 float r=length(radial);
 float across=r-(tree?2.:1.2);
 float angle=atan(radial.y,radial.x);
 float arc=angle*(tree?3.8197186:2.5464791);
 float section=fract(arc+.5)-.5;
 float seam=abs(section)*.71;
 float top=step(.448,local.y);
 float fold=1.-smoothstep(.002,.048,seam);
 float edge=top>.5?.74-across:.45-local.y;
 float roll=1.-smoothstep(.0,.044,edge);
 float fine=1.-smoothstep(.002,.011,pixel);
 float pipe=leoStripe(edge-.027,.005,pixel);
 float thread=leoStripe(edge-.046,.0024,pixel)*(.56+.44*cos(arc*201.062));
 float welt=leoStripe(seam-.021,.0028,pixel);
 float weave=sin(arc*603.186)*sin(edge*860.)*max(0.,1.-pixel*240.);
 diffuseColor.rgb*=vec3(.626,.375,.28)*(.76+.24*top)*(.95+.07*weave-.38*fold-.18*roll);
 diffuseColor.rgb*=1.-.48*leoStripe(seam,.005,pixel);
 roughnessFactor=.74-.16*roll+.06*weave;
 vec3 toEye=normalize(cameraPosition-vCornerW);
 vec2 outwards=radial/r;
 float shine=max(0.,dot(toEye.xz,outwards)*.74+.26);
 float pleat=1.-smoothstep(.0,.015,abs(seam-.042));
 float soft=.236*roll*shine+.068*pleat*shine+.012*top;
 reflectedFinish=vec3(1.,.45,.17)*(soft+.148*pipe+.53*(thread+welt)*fine)*(1.-.81*fold);`;

export function coatArrival(s,finish){
 const anchor='#include <normal_fragment_maps>';
 if(!s.fragmentShader.includes(anchor))return;
 s.fragmentShader=s.fragmentShader.replace(anchor,anchor+`
 if(uLounge.w>.5){
  vec3 local=vCornerW-uLounge.xyz;
  float pixel=clamp(length(fwidth(vCornerW))*.36,.001,.08);
  ${finish==='liner'?liner:seat}
 }
 `);
}

// The two single-pass lites stay transparent. Trace the reflected view
// to the ceiling plane and tint the longer optical path at shallow angles.
export function glazeArrival(s,finish,room){
 s.uniforms.uLounge={value:room};
 s.fragmentShader='uniform highp vec4 uLounge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 if(uLounge.w>.5){
  vec3 toEye=vViewPosition*mat3(viewMatrix);
  vec3 p=cameraPosition-toEye-uLounge.xyz;
  vec3 v=normalize(toEye),n=normal*mat3(viewMatrix);
  float edge=1.-clamp(abs(dot(n,v)),0.,1.);
  float fresnel=edge*edge*edge;
  float lip=1.-smoothstep(.08,.185,min(p.y,3.32-p.y));
  vec3 ray=reflect(-v,n);
  vec2 hit=p.xz+ray.xz*(3.27-p.y)/max(ray.y,.075);
  float ring=abs(length((hit+vec2(4.,0.))/vec2(9.5,4.1))-1.);
  float reflection=(1.-smoothstep(.012,.115,ring))*smoothstep(.075,.24,ray.y);
  float horizon=1.-smoothstep(.0,.135,abs(ray.y-.075));
  vec3 tint=vec3(.083,.194,.249);
  outgoingLight=mix(outgoingLight,tint,.38+.32*lip+.22*fresnel);
  outgoingLight+=vec3(1.,.61,.26)*(1.48*reflection+.22*horizon);
  diffuseColor.a+=${finish==='window'?'.17':'.094'}*fresnel+.082*lip+.048*reflection;
 }
 #include <opaque_fragment>`);
}
