import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {plateLines} from './bridge-paint.js';
import {rgb} from '../album.js';
import {roomKeys} from './light-sources.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {loungeWalkwayPlan} from '../v2/lounge-walkway-finish.js';

// A 4 x 4 atlas of the open volume at each level. R = void, G = cushioned
// boundary, B = local shade cast by a hanging garden. Localise the light to the public face of the
// facade, even when it shares a material with the rest of the ship.
function exposure(layout,facade,compact){
 const troughs=new Map(),pose=new T.Matrix4();
 for(const variant of [0,1,2]){
  const row=facade.getObjectByName('P6_hanging_garden_'+variant);
  if(!row?.isInstancedMesh)continue;
  for(let j=0;j<row.count;j++){
   row.getMatrixAt(j,pose);
   const [x,y,z]=pose.elements.slice(12,15);
   const n=layout.decks.find(d=>Math.abs(d.y-y)<.95)?.number;
   if(n===undefined||n<7)continue;
   if(!troughs.has(n))troughs.set(n,[]);
   // Project the actual 3.6 m channel and folded spill. The matrices
   // include each strip's hand, rotation, variable length and height.
   const [u,v]=roomKeys.promenade.ray,m=pose.elements;
   const tip=[.92,.79,.68][variant];
   troughs.get(n).push([[-1.8,-.05,.02],[1.8,-.05,.02],[1.8,-.31,.28],
    [1.28,-.38,tip],[.36,-.21,tip-.14],[-.86,-.39,tip],[-1.8,-.31,.28]]
    .map(([a,b,h])=>[x+a*m[0]+b*m[8]+u*h*m[5],z+a*m[2]+b*m[10]+v*h*m[5]]));
  }
 }
 const scale=compact ? .5 : 1;
 const c=walkCanvas();c.width=4096*scale;c.height=2048*scale;
 const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);g.scale(scale,scale);
 for(const d of layout.decks){
  const i=d.number-6;if(i<0||!d.atrium?.outline)continue;
  g.save();g.translate((i%4)*1024,Math.floor(i/4)*512);
  g.beginPath();g.rect(.5,.5,1023,511);g.clip();g.scale(1024/384,512/160);g.translate(136,80);
  g.lineJoin='round';g.beginPath();
  for(const p of d.atrium.outline)g.lineTo(...p);
  g.closePath();g.fillStyle='#ff0000';g.fill();g.globalCompositeOperation='lighter';
  for(const [w,a]of [[16,.15],[11,.18],[8,.19],[5,.21],[2,.27]]){
   g.lineWidth=w;g.strokeStyle='rgba(0,255,0,'+a+')';g.stroke();
  }
  // The third channel shares the walk-edge plan. Close the paths
  // individually so a run around a corner doesn't bridge an opening.
  g.fillStyle='#0000ff';
  for(const contour of troughs.get(d.number)||[]){
   g.beginPath();for(const [x,z] of contour)g.lineTo(x,z);
   g.closePath();g.fill();
  }
  g.restore();
 }
 const t=new T.CanvasTexture(c);t.name='Atrium / open volume';t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t;
}
export const galleryAddress=`
uniform sampler2D porticoPlan;
vec3 rimData(vec3 w){
 float deck=floor((w.y+19.76)*.25);
 vec2 p=(w.xz+vec2(136.,80.))/vec2(384.,160.);
 if(deck<0.||deck>14.||min(p.x,p.y)<.001||max(p.x,p.y)>.999)return vec3(0.);
 return texture2D(porticoPlan,(vec2(mod(deck,4.),floor(deck*.25))+p)*.25).rgb;
}
`;
const lighting=`
${galleryAddress}
uniform float porticoNight;
varying highp vec3 porticoW;
float fineLine(float d,float w,float a){
 return (1.-smoothstep(max(0.,w-a),w+a,abs(d)))*min(1.,w/a);
}
`;

// The roof and the deep return inboard of each gallery share hull stock.
// The exposed lip of the balcony is the shadowed side of that fold.
const coffer=`
vec3 silkSoffit(vec3 w,vec3 source){
 vec2 q=abs(fract((w.xz+vec2(126.,1.425))/vec2(14.4,5.7))-.5);
 float edge=min((.5-q.x)*14.4,(.5-q.y)*5.7);
 float aa=max(.002,.55*length(fwidth(w)));
 return mix(${rgb('paper')},${rgb('ink')},fineLine(edge,.026,aa)*(1.-smoothstep(17.,42.,distance(w,cameraPosition))));
}
`;


// addSoffits and walkwayCeilings own the undersides over open air
// and their 3.5 m returns along the walkways.
// One pressed fan spans the opening between adjacent garden piers.
const portico=`
vec3 silkSoffit(vec3 p,vec3 source){
 float tier=floor((p.y-7.915)*.25+.5);
 vec2 view=p.xz-cameraPosition.xz;
 vec2 q=p.xz+view*((tier*4.+7.915-p.y)/max(.4,p.y-cameraPosition.y));
 float x=q.x,z=abs(q.y);
 vec2 dx=dFdx(q),dy=dFdy(q);
 float ax=max(.0001,length(vec2(dx.x,dy.x)));
 float az=max(.0001,length(vec2(dx.y,dy.y)));
 float dist=length(p-cameraPosition);
 // Two sheets share this material. The stepped court ceiling drops
 // .385 m and the balcony return drops .37 m (walkwayCeilings).
 // Follow the real open edge even around the radiused upper wings.
 float balcony=step(.008,p.y-(tier*4.+7.915));
 float rim=rimData(p+vec3(0.,.44,0.)).g;
 float wRim=max(.017,.5*fwidth(rim));
 // In elevation the crown at Deck 13 and the roof at Deck 16
 // carry the deep returns. On the intermediate decks the shadow
 // turns up under the outer lip alone. Both skins read the same
 // eave from the plan rather than following their individual stops.
 bool wing=tier==0.||tier==3.;
 float depth=wing?.69:.937;
 float reveal=smoothstep(depth-wRim,depth+wRim,rim);
 float longView=smoothstep(22.,96.,dist);
 vec3 shade=${rgb('lavender')};
 vec3 stockShade=mix(shade,${rgb('paper')},(wing?.09:.67)*longView);
 vec3 face=mix(${rgb('paper')},stockShade,reveal);
 vec3 fluting=${rgb('celadon')};
 vec3 copper=${rgb('oak')};
 float atJoint=abs(fract((x+126.)/14.4+.5)-.5)*14.4;
 float hair=1.-smoothstep(.05,1.08,atJoint/ax);
 float nearPen=1.-smoothstep(10.,23.,dist);
 float edge=z-(50.-10.*clamp(tier,0.,3.));
 // Only two setbacks receive a pressed fan. One at
 // the first overhang, one below the high walk, two quiet levels apart.
 if((tier==0.||tier==3.)&&x>=-84.5&&x<=94.5){
  // The projecting galleries are 46 m apart. The two wings of
  // each fan turn down towards the same shoulder of the pier.
  float span=mod(x+12.,46.)-23.;
  float u=clamp(span/13.75,-1.,1.);
  float belly=u*u;
  float lip=edge-1.738-belly*(1.65+3.28*belly);
  float slope=-u*(3.3+13.12*belly)/13.75;
  vec2 grad=vec2(slope,sign(q.y));
  float w=max(.001,length(vec2(dot(dx,grad),dot(dy,grad))));
  // A continuous warm rim follows the top of the opening. Keep
  // the brass on the stepped face, clear of the downlights.
  float frame=min((edge-.365)/az,(13.38-abs(span))/ax);
  float a=clamp(.5+frame,0.,1.);
  float band=abs(lip);
  float line=1.-smoothstep(.03,1.07,abs(band-.223)/w);
  float curl=clamp(.5-lip/w,0.,1.);
  vec3 stock=mix(face,fluting,curl*(1.-balcony)*(1.-reveal));
  float fillet=clamp(.5+(.219-band)/w,0.,1.);
  stock=mix(stock,copper,fillet);
  stock=mix(stock,${rgb('key')},line*(1.-smoothstep(42.,89.,dist)));
  // Narrow join down the crown. At a distance the fold itself
  // carries the design.
  float joint=abs(span);
  float lineEnd=1.-smoothstep(.04,1.04,joint/ax);
  stock=mix(stock,${rgb('ink')},lineEnd*nearPen*smoothstep(.24,.5,lip));
  float border=1.-smoothstep(.04,1.04,abs(frame));
  return mix(mix(face,stock,a),${rgb('key')},border*curl*(1.-smoothstep(43.,89.,dist)));
 }
 // The upper arcade shares a straight 20 m lip. The lanterns
 // along it sit 1.1 m inboard of the opening.
 if(tier>=4.&&x> -84.5&&x<147.5){
  float channel=abs(edge-1.1);
  vec3 c=mix(face,${rgb('mist')},clamp(.5+(.515-channel)/az,0.,1.));
  c=mix(c,copper,clamp(.5+(.056-abs(channel-.458))/az,0.,1.));
  float rim=1.-smoothstep(.09,1.02,abs(channel-.515)/az);
  // Roll into the blanking strip at the back of the facing.
  float back=(edge-3.30)/az;
  c=mix(c,${rgb('paper')},clamp(.5+back,0.,1.));
  c=mix(c,copper,clamp(.5+(.042-abs(edge-3.374))/az,0.,1.));
  return mix(mix(c,${rgb('ink')},max(rim,hair*step(.515,channel)*step(back,0.))*nearPen),face,smoothstep(19.,62.,dist));
 }
 return mix(face,${rgb('ink')},hair*nearPen);
}
`;

// Only the upward returns of the distant public gallery plates. The exposure
// map rolls this off before the rear rooms. The navigable slab remains intact.
const promenade=`
${plateLines}
// The exposure atlas already contains the locations of the hanging
// troughs. Use their footprint once, without caustics or view shimmer.
vec3 upperReturn(vec3 w,vec3 source){
 vec3 zone=rimData(w+vec3(0.,.26,0.));
 if(zone.g<.03&&abs(w.z)>37.)return source;
 float edge=max(.002,.61*fwidth(zone.b));
 float castSide=smoothstep(.20-edge,.20+edge,zone.b);
 if(w.y<19.74)return mix(source,${rgb('lavender')},castSide);
 // Carry the deck finish out to the rail. Only the outer course
 // steps down at the existing 24.25 m expansion joint.
 vec3 base=${rgb('vellum')};
 if(abs(w.z)<24.25)base=${rgb('porcelain')};
 base=mix(base,${rgb('lavender')},castSide);
 return deckPlates(base,w.xz,1.16*(1.-smoothstep(19.,62.,distance(cameraPosition,w))));
}
`;

// Match the room copy to the street pane. The room mesh also
// includes the half-height Juliet guard. Both see the same blind,
// including when the two transparent batches trade depth order.
const roomCell=`
 vec2 centre=(modelMatrix*instanceMatrix*vec4(0.,1.7,sign(position.z)*3.68,1.)).xz;
 vec2 windowUV=vec2(position.x/3.06,.0)+vec2(.5,(position.y-.125)/3.15);
`;
const streetCell=`
 vec2 axis=vec2(normal.z,-normal.x);
 vec2 centre=porticoW.xz-(uv.x-.5)*3.06*axis-.0175*normal.xz;
 vec2 windowUV=uv;
`;
const glassCell=`
 vec3 pane=floor(vec3(centre*.5,porticoW.y-(windowUV.y-.5)*3.15)+.5);
 vec3 id=fract(pane*vec3(.1031,.11369,.13787));
 id+=dot(id,id.yzx+19.19);
 float choice=fract((id.x+id.y)*id.z);
 // Both faces of a street pane and the cabin copy use its centre.
 // A visitor looking along the gallery has a longer clear sight
 // line than one looking through the galleries above or below.
 float y=porticoW.y-(windowUV.y-.5)*3.15;
 float change=smoothstep(1.68,4.04,abs(y-cameraPosition.y));
 float reach=distance(vec3(centre.x,y,centre.y),cameraPosition);
 float across=smoothstep(10.6,20.5,reach+7.*change);
 galleryWindow=vec4(windowUV,choice<.06667?.14+choice*7.7:0.,across);
`;

// Glass, frame returns and the narrow lead at the top all resolve
// to the same mid-blue before a frame is narrower than a pixel.
const arcade=`
vec3 galleryGlass(float h,float range){
 float farBank=smoothstep(42.,113.,range);
 vec3 blue=mix(${rgb('ocean')},${rgb('sky')},.26+.68*farBank);
 float lip=smoothstep(2.55,2.55+max(.024,fwidth(h)),h);
 return mix(blue,${rgb('key')},lip*.52*(1.-farBank));
}
`;
const occupied=`
 varying highp vec4 galleryWindow;
// Read a bank of windows from the other side of the avenue. Keep the
// full pane, pier and reveal close by, then lose contrast between them
// before the frames break into points. Deck and facing stay legible.
// The warm rooms are few and the blinds are drawn in actual pane UVs.
vec3 galleryBank(vec3 base,float range){
 if(range<=9.)return base;
 vec3 field=base;
 // Half-open blinds under the same header as the unlit glass.
 if(galleryWindow.z>.001){
  vec2 uv=galleryWindow.xy;
  float cut=1.-galleryWindow.z;
  float aa=max(.0008,fwidth(uv.y));
  vec3 warm=mix(${rgb('sand')},${rgb('warmPool')},cut);
  vec3 roll=mix(${rgb('cedar')},${rgb('sand')},.21);
  vec3 c=mix(warm,roll,smoothstep(cut-.5*aa,cut+.5*aa,uv.y));
  c=mix(c,${rgb('key')},(1.-smoothstep(.06,1.21,abs(uv.y-cut)/aa))*(1.-smoothstep(.04,.105,aa)));
  field=mix(field,c,(1.-smoothstep(82.,123.,range))*(.47+.53*porticoNight));
 }
 return mix(base,field,smoothstep(9.,25.,range));
}
`;

const optics=`
${arcade}
// One reflected sky on every side of the court. The ground plan owns
// the rebate. Neither the sky behind the skylight nor a room card
// determines the value of a cabin pane seen from the avenue.
void atriumGlazing(inout vec3 radiance,inout float alpha,float rear){
 vec3 w=porticoW;
 vec3 zone=rimData(w);
 float range=distance(cameraPosition,w);
 vec3 normal=normalize(cross(dFdx(w),dFdy(w)));
 float h=mod(w.y+19.7,4.);
 float publicSide=smoothstep(.08,.62,zone.g+zone.r);
 if(rear>1.5)publicSide=1.;
 if(publicSide<.001||abs(normal.y)>.96)return;
 // Join distant banks into a continuous ribbon at the real deck pitch.
 // Across the gap between wings, the outer and interior sheets
 // can be 31 mm apart. Resolve that stack as blue glass there,
 // without closing the view from the adjoining balcony or room.
 #ifdef STREET_PANE
  // No grey wash from the two nearly coincident layers. Keep
  // visible local colour behind a single cool, clear reflection.
  if(galleryWindow.w<0.)return;
  float weight=publicSide*galleryWindow.w;
  vec3 lens=mix(${rgb('ocean')},${rgb('sky')},.61);
  radiance=mix(radiance,lens,publicSide);
  alpha=mix(alpha,rear>1.5?.051:.057,publicSide);
 #else
  float weight=publicSide*smoothstep(4.,11.4,range);
 #endif
 vec3 band=galleryGlass(h,range);
 // A sky reflection remains blue on the lee side. Only the blind,
 // jamb and the opaque cheeks can pick up the lavender of the shade.
 if(dot(normal.xz,vec2(1.,.264))<0.)
  band=mix(band,${rgb('shade')},.55*(1.-smoothstep(45.,108.,range)));
 #ifdef STREET_PANE
  band=galleryBank(band,range);
 #endif
 if(h<.23)band=mix(${rgb('porcelain')},band,smoothstep(28.,72.,range));
 radiance=mix(radiance,band,weight);
 alpha=mix(alpha,.965,weight);
}
`;

function coat(material,shared,label,helpers,finish){
 const wrapped=material.onBeforeCompile,prior=wrapped.bind(material),key=material.customProgramCacheKey();
 material.onBeforeCompile=(s,r)=>{
  prior(s,r);Object.assign(s.uniforms,shared);
  s.vertexShader='varying highp vec3 porticoW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 porticoPos=vec4(transformed,1.);
   #ifdef USE_BATCHING
    porticoPos=batchingMatrix*porticoPos;
   #endif
   #ifdef USE_INSTANCING
    porticoPos=instanceMatrix*porticoPos;
   #endif
   porticoW=(modelMatrix*porticoPos).xyz;`);
  // Only the public facade glazing has this format. The room cards,
  // upper commons, near cabins and all opacity functions are unchanged.
  const pane=label==='V2_facade_glass'||label==='proxy';
  if(pane)s.vertexShader='varying highp vec4 galleryWindow;\n'+
   s.vertexShader.replace('porticoW=(modelMatrix*porticoPos).xyz;',p=>p+(label==='proxy'?roomCell:streetCell)+glassCell+(label==='proxy'?`
    // Continue to look out through the real two panes from inside.
    vec2 room=(modelMatrix*instanceMatrix[3]).xz;
    if(dot(cameraPosition.xz-centre,centre-room)<0.)galleryWindow.w=-1.;`:''));

  s.fragmentShader=lighting+(pane?'#define STREET_PANE\n'+occupied:'')+helpers+
   s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
  if(label==='P6_atrium_soffits'||label==='V2_facade_terraces_and_atrium_roof'){
   // The room print follows tone mapping. Resolve the common soffits
   // after it, so their distance treatment survives that same path.
   s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`
    vec3 plateNormal=normalize(cross(dFdx(porticoW),dFdy(porticoW)));
    if(plateNormal.y<-.75&&porticoW.y>-16.1){
     float away=${label==='P6_atrium_soffits'?'1.':'smoothstep(16.,38.,distance(cameraPosition,porticoW))'};
     gl_FragColor.rgb=mix(gl_FragColor.rgb,silkSoffit(porticoW,gl_FragColor.rgb),away);
    }
    // Broad folded returns across the tall banks. Restrict the
    // lavender underside to the outer lip of each slab.
    if(abs(plateNormal.y)<.12&&porticoW.y>-19.7&&porticoW.y<34.6){
     gl_FragColor.rgb=plateNormal.x+.264*plateNormal.z>0.?${rgb('paper')}:${rgb('lavender')};
    }
    ${label==='P6_atrium_soffits'?'':`if(plateNormal.y>.72&&porticoW.y> -16.05&&porticoW.y<32.42)
     gl_FragColor.rgb=upperReturn(porticoW,gl_FragColor.rgb);`}
    // Join the projected sheets and the folded fronts in the
    // far air. Keep clear of the open cabins and of the gilt close up.
    ${label==='P6_atrium_soffits'?`if(porticoW.y> -16.1){
     float gap=length(cameraPosition-porticoW);
     float air=smoothstep(54.,154.,gap);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,${rgb('returnFace')},air*.55);
    }`:''}
    #include <colorspace_fragment>`);
  }
 };
 // A colour pass doesn't invalidate the facade's visibility trees.
 // Neither the clone nor the wrapper may grant a flag the source lacks.
 material.onBeforeCompile.keepsGeometry=keepsGeometry(wrapped);
 material.onBeforeCompile.keepsPositions=keepsPositions(wrapped);
 material.customProgramCacheKey=()=>key+'AtriumPortico4'+label;material.needsUpdate=true;
}
function copy(o,label){
 const source=o.material,n=source.clone();n.name='Atrium / '+label;
 n.onBeforeCompile=source.onBeforeCompile.bind(source);n.customProgramCacheKey=source.customProgramCacheKey.bind(source);
 n.onBeforeCompile.keepsGeometry=keepsGeometry(source.onBeforeCompile);
 n.onBeforeCompile.keepsPositions=keepsPositions(source.onBeforeCompile);
 if(source.defaultAttributeValues)n.defaultAttributeValues=source.defaultAttributeValues;
 o.material=n;return n;
}
// Only the entrance tube sits in the lintel at 2.4 m. The other
// four are up at the roof, including a cross tube that also projects
// forward. Measure the lintel once while the batch is CPU resident.
export function gateFootprint(neon,floor){
 const beam=new T.Vector4(0,0,0,0);
 const pos=neon?.geometry?.getAttribute('position');
 if(!pos?.array)return beam;
 const box=new T.Box3(),p=new T.Vector3();
 neon.updateWorldMatrix(true,false);
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-2.4)<.05)
  box.expandByPoint(p.fromBufferAttribute(pos,i).applyMatrix4(neon.matrixWorld));
 if(box.isEmpty())return beam;
 const width=(box.max.x-box.min.x)*.5;
 const cap=(box.max.y-box.min.y)*.5;
 const {x,y,z}=box.getCenter(p),rise=y-floor;
 // Shallow rake to starboard, just enough spill to pick up the
 // pile. Both ends are round. Never run over the guide chevrons.
 return beam.set(x+rise/60,z+.15*rise,width,cap+.064*rise);
}

// Report #423. A black velvet roll along the tank and a cross-cut
// piece at the stair. Show the change of nap at the join. No markings
// cross the exposed gold thresholds or run down the glass itself.
export function velvetReturn(scene,layout){
 const seen=new Set(),room=layout.rooms.find(r=>r.id==='commons-1');
 if(!room)return 0;
 let beam=new T.Vector4(0,0,0,0);
 scene.traverse(o=>{
  if(o.name==='Jaguar_neon_glow')beam=gateFootprint(o,room.y);
  const m=o.material;
  if(m?.name!=='Lounge_walkway_black_velvet'||seen.has(m)||m.userData.atriumBraid)return;
  seen.add(m);m.userData.atriumBraid=true;
  const {balcony,front,outer,strip}=loungeWalkwayPlan(layout);
  const wall=layout.decks[18].atrium.outline;
  const start=Math.min(...wall.filter(p=>Math.abs(p[1]-balcony)<.15).map(p=>p[0]));
  if(!Number.isFinite(start))return;
  const before=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{
   before(s,r);
   s.uniforms.velvetRun={value:new T.Vector4(start,outer[1]-strip,front,balcony)};
   s.uniforms.velvetDoor={value:new T.Vector3(room.door.center[0],room.door.width/2,room.y)};
   s.uniforms.velvetLamp={value:beam};
   s.fragmentShader='uniform vec4 velvetLamp, velvetRun; uniform vec3 velvetDoor;\n'+s.fragmentShader.replace('#include <colorspace_fragment>',`
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    // Cross the roll at the stair. The same flat black pile continues
    // right through the landing, including the pieces around the tile.
    float run=min(p.x-velvetRun.x,velvetRun.y-p.x);
    float tread=p.z-velvetRun.z;
    float throat=abs(p.x-velvetDoor.x)-velvetDoor.y;
    // Miter the inner welt to the two jambs of the aquarium throat.
    float seam=p.y<velvetDoor.z+.2 ? throat-.20 : 32.;
    float cut=max(-seam,tread-1.045);
    float outerLip=velvetRun.w-p.z-.69;
    float along=min(min(cut,outerLip),run-.52);
    float wing=abs(along);
    float a=max(fwidth(along),.001);
    // The two bias joins at the threshold run from the bound
    // corners to the outer piece. The upper galleries have no throat.
    float bias=(seam-.59*(tread-1.045))*.862;
    float b=max(fwidth(bias),.001);
    float panel=smoothstep(.0,.03,along);
    vec3 velvet=${rgb('velvet')};
    float grazing=1.-smoothstep(14.,29.,length(vViewPosition));
    vec3 pile=velvet*mix(1.32,1.,smoothstep(-a,a,along));
    float turn=1.-smoothstep(-b,b,bias);
    pile*=1.+.19*turn*panel;
    float fold=1.-smoothstep(.018-b*.7,.018+b*.7,abs(bias));
    pile=mix(pile,velvet*.06,fold*min(1.,.048/b)*panel*grazing);
    float seamLight=1.-smoothstep(.007-b*.6,.007+b*.6,abs(bias-.032));
    pile=mix(pile,${rgb('violet')},seamLight*min(.56,.012/b)*panel*grazing);
    float binding=(1.-smoothstep(.016-a*.64,.016+a*.64,wing))*min(1.,.032/a);
    pile=mix(pile,velvet*.08,binding*grazing);
    float satin=abs(along+.047);
    float roll=(1.-smoothstep(.009-a*.65,.009+a*.65,satin))*min(1.,.021/a);
    pile=mix(pile,${rgb('sky')},roll*.82*grazing);
    // The tube over the opening picks up the pile at the sill.
    if(abs(p.y-velvetDoor.z)<.06&&tread<3.9&&throat<1.2){
     vec2 toe=vec2(p.x-velvetDoor.x,tread);
     float q=abs(toe.x);
     vec2 axis=p.xz-velvetLamp.xy;
     axis.x-=clamp(axis.x,-velvetLamp.z,velvetLamp.z);
     float lamp=length(axis)-velvetLamp.w;
     float aa=clamp(fwidth(lamp)*.60,.0005,.07);
     float lit=1.-smoothstep(-aa,aa,lamp);
     pile=mix(pile,pile*vec3(6.4,3.1,1.4),lit);
     float foot=max(max(1.05-q,q-2.30),toe.y-.61+1.05*(q-1.57)*(q-1.57));
     float shade=max(max(1.05-q,q-2.30),toe.y-1.43+.83*(q-1.57)*(q-1.57));
     float w=max(.001,fwidth(shade)*.6);
     pile*=mix(.33,1.,smoothstep(-w,w,shade));
     pile*=mix(.22,1.,smoothstep(.027-w,.027+w,foot));
    }
    gl_FragColor.rgb=pile;
    #include <colorspace_fragment>`);
  };
  m.customProgramCacheKey=()=>key+'VelvetCut6';m.needsUpdate=true;
 });
 return seen.size;
}
// The same sunken lip as the glass. Retire brass and ivory together
// before a reveal is narrower than a pixel. Never fade the geometry:
// positions, depth, room cutover and opacity belong to the facade.
function joinRebates(root){
 for(const name of ['P6_Flowing_atrium_window_reveal','P6_Flowing_atrium_window_inlay','V2_facade_piers']){
  const o=root.getObjectByName(name);
  if(!o?.material?.isMeshStandardMaterial)continue;
  // The pierced moulds have their own fade material. Only the piers
  // share a finish with other linings on the prepared ship.
  const finish=o.material.onBeforeCompile;
  const m=name==='V2_facade_piers'?copy(o,'arcade rebate'):o.material;
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{
   prior.call(m,s,r);
   s.fragmentShader=arcade+s.fragmentShader.replace('#include <colorspace_fragment>',`
   {
    float reach=length(vViewPosition);
    float h=mod(cameraPosition.y-dot(vViewPosition,viewMatrix[1].xyz)+19.7,4.);
    vec3 rebate=galleryGlass(h,reach);
    // Keep the folded bronze reveal and a warm-lit inner edge
    // at reading distance. The narrow lip retires before its jamb.
    vec3 metal=${name.endsWith('inlay')?rgb('oak'):name.endsWith('piers')?rgb('walnut'):rgb('tuck')};
    float bronze=1.-smoothstep(35.,75.,reach);
    vec3 closeFace=${name.endsWith('piers')?rgb('paper'):'gl_FragColor.rgb'};
    gl_FragColor.rgb=mix(closeFace,mix(rebate,metal,bronze),smoothstep(16.,25.,reach));
   }
   #include <colorspace_fragment>`);
  };
  m.onBeforeCompile.keepsGeometry=keepsGeometry(prior);
  m.onBeforeCompile.keepsPositions=keepsPositions(prior);
  // The rebate operates on RGB after the last coverage test. Preserve
  // the lining's existing bounded offsets, including its depth margin.
  // A bound copy alone drops these fields and submits hidden piers.
  if(finish.shipPlateOffsets===true){
   m.onBeforeCompile.shipPlateOffsets=true;
   m.onBeforeCompile.solidPlateWitness=finish.solidPlateWitness===true;
  }
  m.customProgramCacheKey=()=>key+'AtriumReturn';m.needsUpdate=true;
 }
}
export function lightGalleries(facade,layout,night,compact=false){
 joinRebates(facade);
 const shared={porticoNight:night,porticoPlan:{value:exposure(layout,facade,compact)}};
 const stats={panes:0,soffits:0,proxies:0};
 for(const name of ['P6_atrium_soffits','V2_facade_terraces_and_atrium_roof']){
  const o=facade.getObjectByName(name);if(!o)continue;
  const soffit=name==='P6_atrium_soffits';
  const m=copy(o,soffit?'silk coffering':'upper return');
  coat(m,shared,name,soffit?portico:coffer+promenade,soffit?'':`{
   vec3 w=porticoW;
   vec3 N=normalize(cross(dFdx(w),dFdy(w)));
   if(N.y<-.72&&w.y>19.72&&w.y<39.91&&rimData(w+vec3(0.,.5,0.)).g>.2)
    outgoingLight=silkSoffit(w,outgoingLight);

  }`);stats.soffits++;
  // Both shaders add lighting only to the underlying guide. Geometry and
  // coverage are still defined by the guide tag on the original vertices.
  m.onBeforeCompile.deckSlab=true;
 }
 for(const name of ['V2_facade_glass','V2_upper_atrium_fronts']){
  const o=facade.getObjectByName(name);if(!o)continue;
  const m=copy(o,name==='V2_facade_glass'?'ocean glass':'clerestory glazing');
  coat(m,shared,name,optics,'atriumGlazing(outgoingLight,diffuseColor.a,1.);');
  stats.panes++;
 }
 // The active deck uses the real cabin walls even at the other
 // end of the avenue. Keep their street face and the stand-in in
 // step. createAtriumRooms copies the same geometry into each
 // stand-in. Match by that identity after the room captures, never
 // by material (the windows onto space share this material).
 const seen=new WeakMap();
 function shadeWindows(){
  let world=facade;
  while(world.parent)world=world.parent;
  const panes=[],walls=[],faces=new Set();
  world.traverse(o=>{
   if(o.userData.atriumRoom&&o.name==='P6_atrium_room_pane'){
    panes.push(o);faces.add(o.geometry);
   }else if(o.isInstancedMesh&&(o.name==='Cabin_v2_shell_V2_cabin_view_glass'||
     o.name==='Reach_Cabin_v2_shell_V2_cabin_view_glass'))walls.push(o);
  });
  for(const o of walls)if(faces.has(o.geometry))panes.push(o);
  for(const o of panes){
   if(o.userData.portico)continue;
   o.userData.portico=true;
   const original=o.material;
   if(!seen.has(original)){
    const pane=copy(o,'atrium window reflection');
    coat(pane,shared,'proxy',optics,'atriumGlazing(outgoingLight,diffuseColor.a,2.);');
    seen.set(original,pane);
   }else o.material=seen.get(original);
   if(o.name==='P6_atrium_room_pane')stats.proxies++;
  }
 }
 shadeWindows();
 return {stats,shadeWindows,plan:shared.porticoPlan};
}
