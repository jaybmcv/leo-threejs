import {keepsGeometry,keepsPositions} from '../v2/shader-hooks.js';
import {beamGLSL,poolMask} from './light-sources.js';
import {plateLines} from './bridge-paint.js';
import {rgb} from '../album.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {loungeWalkwayPlan} from '../v2/lounge-walkway-finish.js';

// A 4 x 4 atlas of the open volume at each level. R = void, G = cushioned
// boundary, B = local shade cast by a hanging garden. Localise the light to the public face of the
// facade, even when it shares a material with the rest of the ship.
function exposure(layout,facade){
 const troughs=new Map(),pose=new T.Matrix4();
 for(const variant of [0,1,2]){
  const row=facade.getObjectByName('P6_hanging_garden_'+variant);
  if(!row?.isInstancedMesh)continue;
  for(let j=0;j<row.count;j++){
   row.getMatrixAt(j,pose);
   const [x,y,z]=pose.elements.slice(12,15);
   const n=layout.decks.find(d=>Math.abs(d.y-y)<.95)?.number;
   if(n===undefined||n<16)continue;
   if(!troughs.has(n))troughs.set(n,[]);
   troughs.get(n).push([x,z,variant]);
  }
 }
 const c=walkCanvas();c.width=4096;c.height=2048;
 const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);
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
  for(const [x,z,v] of troughs.get(d.number)||[]){
   const r=3.2-v*.38,gradient=g.createRadialGradient(x,z,.05,x,z,r);
   gradient.addColorStop(0,'#0000ec');gradient.addColorStop(1,'rgba(0,0,255,0)');
   g.fillStyle=gradient;g.fillRect(x-r,z-r,r*2,r*2);
  }
  g.restore();
 }
 const t=new T.CanvasTexture(c);t.name='Atrium / open volume';t.flipY=false;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t;
}
const lighting=`
uniform sampler2D porticoPlan;
uniform float porticoNight;
varying highp vec3 porticoW;
vec3 rimData(vec3 w){
 float deck=floor((w.y+19.76)*.25);
 vec2 p=(w.xz+vec2(136.,80.))/vec2(384.,160.);
 if(deck<0.||deck>14.||min(p.x,p.y)<.001||max(p.x,p.y)>.999)return vec3(0.);
 return texture2D(porticoPlan,(vec2(mod(deck,4.),floor(deck*.25))+p)*.25).rgb;
}
float fineLine(float d,float w,float a){
 return (1.-smoothstep(max(0.,w-a),w+a,abs(d)))*min(1.,w/a);
}
`;

// The rings are cut into the same surface as the original ceiling. Only the
// inset and gilt break are shaded here. The downlights retain their real sites.
const coffer=`
vec3 silkSoffit(vec3 w,vec3 source){
 vec2 q=abs(fract((w.xz+vec2(126.,1.425))/vec2(14.4,5.7))-.5);
 float edge=min((.5-q.x)*14.4,(.5-q.y)*5.7);
 float aa=max(.002,.55*length(fwidth(w)));
 return mix(${rgb('porcelain')},${rgb('sky')},fineLine(edge,.049,aa)*.7);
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
 vec3 base=zone.b>.28?${rgb('lavender')}:${rgb('paper')};
 if(abs(w.z)<24.25)base=${rgb('porcelain')};
 return deckPlates(base,w.xz,1.16*(1.-smoothstep(19.,62.,distance(cameraPosition,w))));
}
`;

const optics=`
// Broad, softened reflections of the opposite galleries, projected in metres
// instead of screen space. Parallax moves with the eye on the upper walk.
void atriumGlazing(inout vec3 radiance,inout float alpha,float rear){
 vec3 w=porticoW;
 vec3 zone=rimData(w);
 vec3 eye=cameraPosition-w;
 float range=length(eye);
 vec3 v=eye/max(range,.001);
 vec3 normal=normalize(cross(dFdx(w),dFdy(w)));
 float toward=abs(dot(normal,v));
 float angle=1.-toward;
 float distanceMix=smoothstep(4.,26.,range);
 float h=mod(w.y+19.7,4.);
 float publicSide=smoothstep(.08,.62,zone.g+zone.r);
 if(rear>1.5)publicSide=1.;
 if(publicSide<.001||abs(normal.y)>.96)return;
 // Join distant banks into a continuous ribbon at the real deck pitch.
 float weight=publicSide*smoothstep(4.,23.,range);
 vec3 band=mix(${rgb('ocean')},${rgb('sky')},smoothstep(4.,36.,w.y));
 band=mix(band,${rgb('ink')},.76*porticoNight);
 // The projecting gallery lip shades the upper part of each bank.
 // Keep the cut parallel to its edge across the whole facade.
 float lip=smoothstep(2.7,2.7+max(.024,fwidth(h)),h);
 band=mix(band,${rgb('shade')},lip);
 if(h<.23)band=${rgb('porcelain')};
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
  s.fragmentShader=lighting+helpers+s.fragmentShader.replace('#include <opaque_fragment>',finish+'\n#include <opaque_fragment>');
  if(label==='P6_atrium_soffits'||label==='V2_facade_terraces_and_atrium_roof'){
   // The room print follows tone mapping. Resolve the common soffits
   // after it, so their distance treatment survives that same path.
   s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`
    vec3 plateNormal=normalize(cross(dFdx(porticoW),dFdy(porticoW)));
    if(plateNormal.y<-.75&&porticoW.y>-16.1){
     float away=smoothstep(16.,38.,distance(cameraPosition,porticoW));
     gl_FragColor.rgb=mix(gl_FragColor.rgb,silkSoffit(porticoW,gl_FragColor.rgb),away);
    }
    // Broad folded returns across the tall banks. Restrict the
    // lavender underside to the outer lip of each slab.
    if(abs(plateNormal.y)<.12&&porticoW.y>-19.7&&porticoW.y<34.6&&length(cameraPosition-porticoW)>17.){
     float course=mod(porticoW.y+19.7,4.);
     gl_FragColor.rgb=course>3.21?${rgb('lavender')}:${rgb('paper')};
    }
    ${label==='P6_atrium_soffits'?'':`if(plateNormal.y>.72&&porticoW.y>19.74&&porticoW.y<32.42)
     gl_FragColor.rgb=upperReturn(porticoW,gl_FragColor.rgb);`}
    #include <colorspace_fragment>`);
  }
 };
 // A colour pass doesn't invalidate the facade's visibility trees.
 // Neither the clone nor the wrapper may grant a flag the source lacks.
 material.onBeforeCompile.keepsGeometry=keepsGeometry(wrapped);
 material.onBeforeCompile.keepsPositions=keepsPositions(wrapped);
 material.customProgramCacheKey=()=>key+'AtriumPortico3'+label;material.needsUpdate=true;
}
function copy(o,label){
 const source=o.material,n=source.clone();n.name='Atrium / '+label;
 n.onBeforeCompile=source.onBeforeCompile.bind(source);n.customProgramCacheKey=source.customProgramCacheKey.bind(source);
 n.onBeforeCompile.keepsGeometry=keepsGeometry(source.onBeforeCompile);
 n.onBeforeCompile.keepsPositions=keepsPositions(source.onBeforeCompile);
 if(source.defaultAttributeValues)n.defaultAttributeValues=source.defaultAttributeValues;
 o.material=n;return n;
}
// The dark aquarium walk is intentional black velvet. Catch the grazing
// light in the pile along the return beside the atrium. Keep
// every landing, stair cut, door, transition strip and back corridor intact.
export function velvetReturn(scene,layout){
 const seen=new Set();
 scene.traverse(o=>{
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
   s.fragmentShader=beamGLSL+'uniform vec4 velvetRun;\n'+s.fragmentShader.replace('#include <colorspace_fragment>',`
    vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec2 dist=min(p.xz-velvetRun.xz,velvetRun.yw-p.xz);
    float d=min(dist.x,dist.y);
    // Keep the black nap, gold cut edges and untrimmed carpet beside
    // the tank exactly where the original gallery plan puts them.
    // Only the row of panel lights above the passage spills onto it.
    if(d>0.){
     float lamp=${poolMask('panel')};
     gl_FragColor.rgb+=lamp*(.012+gl_FragColor.rgb*.72)*vec3(.68,.91,1.);
    }
    #include <colorspace_fragment>`);
  };
  m.customProgramCacheKey=()=>key+'VelvetSpill2';m.needsUpdate=true;
 });
 return seen.size;
}
export function lightGalleries(facade,layout,night){
 const shared={porticoNight:night,porticoPlan:{value:exposure(layout,facade)}};
 const stats={panes:0,soffits:0,proxies:0};
 for(const name of ['P6_atrium_soffits','V2_facade_terraces_and_atrium_roof']){
  const o=facade.getObjectByName(name);if(!o)continue;
  const soffit=name==='P6_atrium_soffits';
  const m=copy(o,soffit?'silk coffering':'upper return');
  coat(m,shared,name,soffit?coffer:coffer+promenade,`{
   vec3 w=porticoW;
   vec3 N=normalize(cross(dFdx(w),dFdy(w)));
   if(N.y<-.72&&${soffit?'true':'w.y>19.72&&w.y<39.91&&rimData(w+vec3(0.,.5,0.)).g>.2'})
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
 // These proxies are installed after the asynchronous room capture.
 // Clone only their public-facing glass. Never edit a real room material.
 const seen=new WeakMap();
 function shadeWindows(){
  // The room-view cache and the architecture gate are siblings on
  // some prepared ships. Only the outward-facing facade copies qualify.
  const panes=[];
  (facade.parent||facade).traverse(o=>{
   if(o.userData.atriumRoom&&o.name==='P6_atrium_room_pane')panes.push(o);
  });
  for(const o of panes){
   if(o.userData.portico)continue;
   o.userData.portico=true;
   const original=o.material;
   if(!seen.has(original)){
    const pane=copy(o,'atrium window reflection');
    coat(pane,shared,'proxy',optics,'atriumGlazing(outgoingLight,diffuseColor.a,2.);');
    seen.set(original,pane);
   }else o.material=seen.get(original);
   stats.proxies++;
  }
 }
 shadeWindows();
 return {stats,shadeWindows};
}
