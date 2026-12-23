import {rgb} from '../album.js';
import {roomKeys,fittings} from './light-sources.js';

// Desktop Arrival Hall. Specialise only the registered materials that survive
// the prepared walk's deck merges. Keep the original maps, UVs and draw ranges.
export function arrivalFinish(m){
 if(!m.isMeshStandardMaterial)return '';
 if(m.transparent){
  if(m.name==='Arrival_Liner_clear_glass')return 'partition';
  if(m.name==='Arrival_Liner_hull_lite')return 'window';
 }else if(m.map){
  if(m.name==='Arrival_Liner_bridge_finish')return 'liner';
  if(m.name==='Arrival_Retro_walnut')return 'hanging';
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

// Trace the four original loose pillows per island (arrival-atrium,
// island and random). Their handedness and tilt are also needed
// by the seam on the outer fold and the shade on the squab.
function pillows(seed){
 return 'vec4('+[0,1,2,3].map(i=>{
  seed=(seed*1664525+1013904223)>>>0;
  return (i*Math.PI*.5+seed/4294967296).toFixed(7);
 }).join(',')+')';
}
const pillowPattern=`
 vec2 nearestPillow(vec2 p,vec2 v,bool tree){
  vec4 angles=tree?${pillows(5)}:p.x<0.?
    (p.y<0.?${pillows(11)}:${pillows(48)}):
    (p.y<0.?${pillows(85)}:${pillows(122)});
  // The backs stay in their own quadrant. Include their overhang.
  vec2 ref=v+.245*vec2(-v.y,v.x);
  float a=ref.y>0.?(ref.x>0.?angles.x:angles.y):(ref.x>0.?angles.w:angles.z);
  return vec2(cos(a),sin(a));
 }
 vec3 onCover(vec2 v,float h,vec2 outwards,float radius){
  vec2 rz=vec2(h,dot(outwards,v)-radius);
  return vec3(dot(v,vec2(outwards.y,-outwards.x)),
    mat2(.968912,.247404,-.247404,.968912)*rz);
 }
`;

// The original back, drum, planter and cushions are merged with
// cabinetry. Print a section in metres across the four stock radii,
// never threshold the baked contact map around the curved back.
export const hallUpholstery=`${pillowPattern}
 bool drumSeat(inout vec3 stock,vec3 point){
  vec2 p=point.xz-vec2(-115.,-52.5175106);
  float y=point.y+35.7;
  vec2 v=p-vec2(-2.5,2.2);
  bool tree=dot(v,v)<11.;
  if(!tree)v=p-vec2((p.x<0.?-13.:13.)+(p.y>0.?.5:0.),p.y<0.?-9.5:9.5);
  float r=length(v),u=r-(tree?2.:1.2);
  // Only the rolled lip overhangs the soil.
  if(u<(y>.847?-.088:-.016)||u>.741)return false;
  float pixel=max(.0005,.52*fwidth(y));
  float radial=max(.0005,.54*fwidth(u));
  float lee=dot(v/r,vec2(${roomKeys.arrival.ray}));
  bool inShade=lee>-.12;
  float eyeDistance=length(cameraPosition.xz-point.xz);
  float sharp=1.-smoothstep(6.,18.,eyeDistance);
  if(y<.302&&u>.128){
   stock=inShade?${rgb("walnut")}:${rgb("cedar")};
   // Recessed toe plate, brass nosing and a shadow under the leather.
   float band=1.-smoothstep(-pixel,pixel,min(y-.112,.254-y));
   stock=mix(stock,${rgb("key")},band);
   float glint=1.-smoothstep(.004,.015+pixel,abs(y-.131));
   stock=mix(stock,${rgb("oak")},sharp*glint);
  }else if(y>.44&&u>.141){
   // Woven strap runs around the front and stops at the piped seam.
   // No free-standing silhouette or extra cushion over the sit point.
   vec2 outwards=nearestPillow(p,v,tree);
   vec3 q=onCover(v,y-.66,outwards,(tree?2.:1.2)+.26);
   float s=max(.0001,.54*fwidth(q.y));
   float w=max(.0001,.54*fwidth(q.x));
   vec3 braid=p.y<0.?${rgb('watchBlue')}:${rgb('teal')};
   bool face=q.z>.0699;
   stock=face?(inShade?${rgb('chalkBlue')}:${rgb('chalk')}):
    q.y>.1799?${rgb('paper')}:${rgb('lavender')};
   float fold=abs(q.y-.052);
   float band=1.-smoothstep(.038-s,.038+s,fold);
   float cord=1.-smoothstep(.001,.002+s,abs(fold-.051));
   stock=mix(stock,braid,band);
   stock=mix(stock,${rgb('key')},sharp*cord);
   // Small fabric tab sewn through the stripe. Recede as a group.
   if(face){
    float hem=max(abs(q.x)-.193,abs(q.y)-.162);
    float edge=1.-smoothstep(-.001,.004+max(w,s),abs(hem));
    float cover=1.-smoothstep(-.002,.004+max(w,s),max(abs(q.x-.111)-.034,fold-.024));
    stock=mix(stock,${rgb('ink')},max(edge,cover)*sharp);
    float slash=abs(q.x-.109-.35*(q.y-.052));
    float stitch=1.-smoothstep(.002,.006+w,abs(slash-.011));
    stock=mix(stock,${rgb('sand')},cover*stitch*sharp);
   }
  }else if(y>.847){
   float trim=smoothstep(.001-radial,.001+radial,u);
   stock=mix(${rgb('paper')},${rgb('ink')},trim);
  }else if(y>.44){
   stock=inShade?${rgb("pine")}:${rgb("vapour")};
   float reveal=1.-smoothstep(.002,.008+pixel,min(.811-y,y-.492));
   stock=mix(stock,${rgb("ocean")},reveal);
   float light=1.-smoothstep(.003,.012+pixel,abs(y-.779));
   stock=mix(stock,${rgb("celadon")},light*sharp);
  }else return false;
  return true;
 }
`;

// The platform cushion is broken into sixteen squabs, twenty-four on
// the climbing tree. Arc length in metres keeps the piping the same
// size on both. The radial seam closes on itself without an atan seam.
const seat=`
 vec3 point=vCornerW-uLounge.xyz;
 vec2 r=point.xz-vec2(-2.5,2.2);
 bool tree=dot(r,r)<13.;
 if(!tree)r=point.xz-vec2((point.x<0.?-13.:13.)+(point.z>0.?.5:0.),point.z<0.?-9.5:9.5);
 float radius=tree?2.:1.2,len=length(r);
 float u=len-radius;
 float arc=atan(r.y,r.x)*(tree?3.8197186:2.5464791);
 float joint=abs(fract(arc+.5)-.5);
 float unit=(tree?3.8197186:2.5464791)/len;
 vec2 px=max(vec2(.0001),vec2(length(fwidth(r)),fwidth(point.y)));
 float ax=max(.0001,fwidth(len));
 float stepArc=px.x*unit;
 float crease=1.-smoothstep(.001,.012+.67*stepArc,joint);
 vec2 ray=vec2(${roomKeys.arrival.ray});
 float a=clamp(dot(r,ray)/dot(ray,ray),0.,.40);
 float lee=length(r-a*ray)-radius-.14;
 float pen=max(.0001,.52*fwidth(lee));
 bool top=point.y>.4498;
 // The rim folds under the front. Two unequal edges catch the light.
 vec3 leather=top?${rgb('clay')}:${rgb('cedar')};
 vec3 under=top?${rgb('cedar')}:${rgb('walnut')};
 float turn=dot(r/len,ray);
 float covered=top?1.-smoothstep(-pen,pen,lee):step(-.12,turn);
 // Ray from the upholstery back through the rolled edge of the
 // nearest pillow. Restrict the box intersection to the seat top.
 vec2 outwards=nearestPillow(point.xz,r,tree);
 vec3 o=onCover(r,point.y-.66,outwards,radius+.26);
 vec3 d=onCover(-ray,1.,outwards,0.);
 vec3 left=(-vec3(.21,.18,.07)-o)/d;
 vec3 right=(vec3(.21,.18,.07)-o)/d;
 vec3 enter=min(left,right),exitAt=max(left,right);
 float gap=max(0.,max(enter.x,max(enter.y,enter.z)))-min(exitAt.x,min(exitAt.y,exitAt.z));
 float feather=max(.0002,.57*fwidth(gap));
 if(top)covered=max(covered,1.-smoothstep(-feather,feather,gap));
 vec3 stock=mix(leather,under,covered);
 vec3 lace=mix(${rgb('ochre')},${rgb('clay')},covered);
 float roll=top?.74-u:.45-point.y;
 float dp=top?ax:px.y;
 float lip=1.-smoothstep(.006,.013+dp*.48,abs(roll-.039));
 float fall=1.-smoothstep(.022,.066,dp);
 stock=mix(stock,lace,lip*fall);
 float rim=top?min(.74-u,u-.14):min(.45-point.y,point.y-.30);
 float edge=1.-smoothstep(.004,.009+.56*dp,rim);
 float ink=max(edge,crease*(1.-smoothstep(.056,.16,stepArc)));
 gl_FragColor.rgb=mix(stock,${rgb('key')},ink);
`;

// Arrival's walnut includes the signs and climbing platforms below the
// garden. Above the gallery it carries only the 220 mm hanging pots
// and the 50 mm slats. The cylinders have separate end-cap UVs.
const nursery=`
 vec3 pot=vCornerW-uLounge.xyz;
 if(uLounge.w>.5 && pot.y>6.23 && pot.y<6.47){
  vec3 faceN=normalize(cross(dFdx(pot),dFdy(pot)));
  vec2 uv=vMapUv;
  vec2 px=max(fwidth(uv),vec2(.0001));
  float h=pot.y-6.24;
  float w=max(.0002,fwidth(h));
  float fade=1.-smoothstep(.009,.025,w);
  vec3 finish=dot(faceN.xz,vec2(${roomKeys.grow.ray}))>.05?${rgb('cedar')}:${rgb('clay')};
  float pen=0.;
  if(faceN.y>.9){
   finish=${rgb('walnut')};
  }else if(faceN.y<-.9){
   vec2 v=(uv-.5)*.36;
   float r=length(v),p=length(px)*.14;
   float small=1.-smoothstep(.008,.029,p);
   finish=mix(${rgb('cedar')},${rgb('walnut')},smoothstep(.132-p,.132+p,r));
   pen=1.-smoothstep(0.,p*1.44,abs(r-.132));
   // A draining foot has three holes and a recessed centre.
   float opening=min(length(v-vec2(0.,.071)),length(vec2(abs(v.x)-.06149,v.y+.0355)));
   pen=max(pen,1.-smoothstep(.014-p,.014+p,opening));
   finish=mix(finish,${rgb('oak')},small*(1.-smoothstep(.025-p,.025+p,r)));
   pen=max(pen,1.-smoothstep(0.,1.35*p,abs(r-.025)))*small;
  }else{
   // Crimped band, with a tab under each of the three hangers.
   float strap=abs(fract((uv.x-.25)*3.+.5)-.5)*.53;
   float dw=max(.0002,1.59*px.x);
   float tab=max(strap-.027,.122-h);
   float rim=min(tab,.168-h);
   float seam=1.-smoothstep(-w,w,rim);
   finish=mix(finish,${rgb('sunleaf')},seam*mix(.42,1.,fade));
   pen=1.-smoothstep(0.,w*1.18,abs(h-.168));
   pen=max(pen,(1.-smoothstep(0.,max(dw,w),abs(tab)))*step(h,.168));
   float peg=length(vec2(strap,h-.145));
   pen=max(pen,1.-smoothstep(.007-dw,.007+dw,peg));
   finish=mix(finish,${rgb('walnut')},1.-smoothstep(.015-w,.015+w,h));
   pen*=fade;
  }
  gl_FragColor.rgb=mix(finish,${rgb('key')},pen);
 }else if(uLounge.w>.5&&pot.y>7.18&&pot.y<7.26){
  // Keep a single silhouette once the slat is about five pixels deep.
  float side=step(7.202,pot.y)*(1.-smoothstep(4.,10.,distance(cameraPosition,vCornerW)));
  gl_FragColor.rgb=mix(${rgb('walnut')},${rgb('clay')},side);
 }
`;

export function coatArrival(s,finish){
 if(finish==='hanging'){
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','{\n'+nursery+'\n}\n#include <colorspace_fragment>');
  return;
 }
 if(finish==='seat'){
  s.fragmentShader=s.fragmentShader.replace('#include <uv_pars_fragment>',
   '#include <uv_pars_fragment>\n'+pillowPattern).replace('#include <colorspace_fragment>',
   '{\n'+seat+'\n}\n#include <colorspace_fragment>');
  return;
 }
 const anchor='#include <normal_fragment_maps>';
 if(!s.fragmentShader.includes(anchor))return;
 s.fragmentShader=s.fragmentShader.replace(anchor,anchor+`
 if(uLounge.w>.5){
  vec3 local=vCornerW-uLounge.xyz;
  float pixel=clamp(length(fwidth(vCornerW))*.36,.001,.08);
  ${liner}
 }
 `);
}

// The long interior pane is a single lite at the edge of the hall.
// Keep the hull windows clear. Only the concourse reflects the two
// near opals and the real oval collar across the boarding passage.
const opalRow=fittings.opal.centres.slice(4,6);
const transferCoat=`
 if(transferLite){
  float along=max(.01,length(toEye));
  float t=max(fwidth(p.y),.001);
  float tape=1.-smoothstep(.052-t*.5,.052+t*.5,abs(p.y-1.269));
  float foot=1.-smoothstep(.38-t,.38+t,p.y);
  float edge=1.-abs(toEye.z)/along;
  float veil=.18+.56*smoothstep(4.,15.,along)+.09*edge;
  vec3 coat=mix(${rgb('sky')},${rgb('ocean')},.43*foot);
  coat=mix(coat,${rgb('chalkBlue')},tape);
  // Keep the safety stripe and blue foot in Performance too.
  float flare=0.;
  if(uLounge.w>.5&&toEye.z<0.){
   vec3 v=toEye/along;
   vec3 ray=vec3(-v.xy,v.z);
   vec2 hit=p.xz+ray.xz*(3.3-p.y)/max(ray.y,.075);
   float chord=length((hit+vec2(4.,0.))/vec2(9.5,4.1));
   float aa=max(fwidth(chord),.001);
   float rim=1.-smoothstep(.085-aa,.085+aa,abs(chord-.93));
   float echo=1.-smoothstep(.018-aa,.018+aa,abs(chord-1.09));
   flare=(rim+.68*echo)*(1.-smoothstep(.07,.22,aa))*smoothstep(.075,.099,ray.y);
   // Project both lamps together. The frost only catches the lip.
   vec2 slope=ray.xy/max(-ray.z,.035);
   vec2 rib=p.xy+slope*${(17-(opalRow[0][1]+52.5175106)).toFixed(3)};
   vec2 offset=vec2(${opalRow.map(([x])=>(x+115).toFixed(4))})-rib.x;
   vec2 q=vec2(min(abs(offset.x),abs(offset.y)),abs(rib.y-3.167));
   vec2 span=vec2(1.808,.081)+abs(slope)*.628;
   vec2 pixel=clamp(fwidth(rib),vec2(.0001),vec2(.5));
   vec2 lid=(q-span)/pixel;
   float lip=dot(q-span,vec2(.24,1.))+.047;
   float boundary=max(max(lid.x,lid.y),lip/dot(pixel,vec2(.24,1.)));
   float glint=(1.-smoothstep(-.57,.57,boundary))*smoothstep(.12,.26,-ray.z);
   flare=max(flare,.77*glint);
  }
  gl_FragColor=vec4(mix(coat,${rgb('opal')},clamp(flare,0.,1.)),min(.91,veil+.32*foot+.53*flare+.18*tape));
 }
`;

// The two single-pass lites stay transparent. Trace the reflected view
// to the ceiling plane and tint the longer optical path at shallow angles.
export function glazeArrival(s,finish,room){
 s.uniforms.uLounge={value:room};
 s.fragmentShader='uniform highp vec4 uLounge;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 toEye=vViewPosition*mat3(viewMatrix);
 vec3 p=cameraPosition-toEye-uLounge.xyz;
 bool transferLite=${finish==='partition'?'abs(p.z-17.)<.016&&abs(p.x)<26.01&&p.y>=0.&&p.y<3.51':'false'};
 if(uLounge.w>.5&&!transferLite){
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
 if(finish==='partition')s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',transferCoat+'#include <colorspace_fragment>');
}
