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
 vec2 cell=vec2(3.6,2.85);
 vec2 c=(w.xz+vec2(126.,1.425))/cell;
 vec2 q=abs(fract(c)-.5)*cell-cell*.5;
 float gap=-max(q.x,q.y);
 float d=-max(-gap,(q.x+q.y+.165)*.7071);
 float aa=max(.002,.48*max(length(dFdx(w)),length(dFdy(w))));
 float wide=fineLine(d-.115,.042,aa);
 float frame=fineLine(d-.075,.014,aa)+fineLine(d-.175,.011,aa);
 float recess=smoothstep(.128-aa,.168+aa,d);
 float profile=fineLine(d-.24,.006,aa);
 float seam=fineLine(gap,.009,aa);
 float extent=1.-smoothstep(15.,61.,abs(w.z));
 float glow=pow(max(0.,1.-gap*.8),3.);
 vec3 warm=vec3(1.,.68,.36),cool=vec3(.58,.79,1.);
 vec3 ambient=mix(vec3(.51,.374,.245),vec3(.058,.040,.024),porticoNight);
 ambient*=.79+.17*extent+.06*cos(w.x*.17);
 vec3 base=mix(ambient,source,.104-.089*porticoNight)+.023*glow*warm;
 base*=1.-.47*seam-.12*wide-.065*recess;
 base=mix(base,.48*base+vec3(.043,.025,.009),clamp(frame+.48*profile,0.,1.));
 base+=.048*warm*fineLine(d-.142,.012,aa);
 return base;
}
`;

// Only the upward returns of the distant public gallery plates. The exposure
// map rolls this off before the rear rooms. The navigable slab remains intact.
const promenade=`
vec3 upperReturn(vec3 w,vec3 source){
 vec3 zone=rimData(w+vec3(0.,.26,0.));
 float edge=smoothstep(.19,.66,zone.g);
 if(edge<.001)return source;
 vec3 v=normalize(cameraPosition-w);
 float day=1.-porticoNight;
 vec2 q=w.xz+v.xz*clamp(1.3/max(v.y,.06),0.,22.);
 float dapple=.5+.26*sin(w.z*4.16+w.x*2.5)+.24*sin(w.z*6.5-w.x*3.78);
 float caustic=.5+.5*sin(.8*q.x+q.y*.4+.19*cos(4.*w.x));
 float vertical=pow(.5+.5*cos(q.x*1.07+q.y*.26),6.);
 vec3 warm=mix(vec3(.093,.077,.061),vec3(.687,.56,.419),day);
 warm*=1.-zone.b*(.22+.38*dapple);
 warm+=vec3(1.,.61,.25)*(.04+.1*caustic+.23*vertical)*(.22+.78*pow(1.-max(0.,v.y),2.));
 return mix(source,warm,edge*(.58+.29*porticoNight));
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
 vec3 reflection=reflect(-v,normal);
 float width=min(118.,max(30.,abs(w.z)*1.91));
 vec3 image=w+reflection*width;
 float deck=fract((image.y-.3)*.25);
 float bands=smoothstep(.23,.47,abs(deck-.52));
 float frame=1.-smoothstep(.06,.14,abs(fract(image.x/3.2)-.5));
 float sky=smoothstep(21.,43.,image.y);
 float above=smoothstep(2.,3.42,h);
 float fade=1.-smoothstep(.038,.32,fwidth(image.y)*.25);
 float day=1.-porticoNight;
 vec3 blue=mix(vec3(.004,.018,.036),vec3(.012,.063,.103),day);
 vec3 tint=mix(blue*.7,blue*1.45,angle);
 vec3 sun=vec3(1.,.69,.34);
 vec3 pattern=mix(vec3(.032,.086,.135),vec3(.14,.25,.34),day)*(.46+.54*sky);
 pattern+=sun*(bands*.112+frame*.033)*fade;
 float edge=pow(clamp(angle,0.,1.),3.);
 tint+=pattern*(.15+.39*edge+.21*above);
 tint*=.68+.12*distanceMix+.15*sin(w.y*1.57-.4)+.25*sky;
 tint+=sun*(.17-.11*day)*smoothstep(2.8,3.38,h);
 tint+=sun*(1.-smoothstep(.0,.07,abs(h-1.085)))*.12;
 float depth=rear>1.5?.39:.56;
 // Lit pockets are fixed to the building, never to the camera or clock tick.
 vec2 bay=floor(vec2((abs(normal.x)>.5?w.z:w.x)/3.2,(w.y+19.7)*.25));
 float lit=step(.68,fract(bay.x*.472+bay.y*.347+sin(bay.x*3.471+bay.y*6.85)*.692));
 float lightPool=smoothstep(.86,2.86,h);
 float drapes=.75+.25*cos(42.*(abs(normal.x)>.5?w.z:w.x));
 float lightBox=.31+.69*lightPool*drapes;
 tint=mix(tint,tint*.34+vec3(.001,.008,.018),porticoNight);
 tint+=lit*porticoNight*porticoNight*sun*lightBox*.57;
 if(w.y>20.15&&rear<1.5){
  float edgeLight=pow(max(0.,cos(.63*image.x+image.z*.26)),12.);
  tint+=sun*(.026+.095*edgeLight)*fade;
 }
 tint+=sun*(.28*porticoNight+.065)*smoothstep(3.13,3.37,h)*(1.-smoothstep(3.4,3.7,h));
 float density=depth+.13*edge+.12*distanceMix;
 density=mix(density,mix(.92,.73,lit),porticoNight);
 // Leave the eye-level view out through the glazing clear.
 float weight=publicSide*mix(.13,1.,smoothstep(.7,8.5,range));
 radiance=mix(radiance,tint,weight);
 alpha=mix(alpha,density,weight);
}
`;

function coat(material,shared,label,helpers,finish){
 const prior=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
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
 };
 material.customProgramCacheKey=()=>key+'AtriumPortico3'+label;material.needsUpdate=true;
}
function copy(o,label){
 const source=o.material,n=source.clone();n.name='Atrium / '+label;
 n.onBeforeCompile=source.onBeforeCompile.bind(source);n.customProgramCacheKey=source.customProgramCacheKey.bind(source);
 if(source.defaultAttributeValues)n.defaultAttributeValues=source.defaultAttributeValues;
 o.material=n;return n;
}
// The dark aquarium walk is intentional black velvet. Catch the grazing
// light in the pile and embroider the long return beside the atrium. Keep
// every landing, stair cut, door, transition strip and back corridor intact.
export function velvetReturn(scene,layout,night){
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
   before(s,r);s.uniforms.pileNight=night;
   s.uniforms.velvetRun={value:new T.Vector4(start,outer[1]-strip,front,balcony)};
   s.fragmentShader='uniform float pileNight;uniform vec4 velvetRun;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 carpetPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec2 q=carpetPoint.xz;
    vec2 dist=min(q-velvetRun.xz,velvetRun.yw-q);
    float d=min(dist.x,dist.y);
    float aa=max(.003,.68*max(fwidth(q.x),fwidth(q.y)));
    if(d>0.){
     float mantle=smoothstep(0.,.34,d)*(1.-.38*pileNight);
     float rib=.5+.5*cos(1.94*q.x+.25*sin(q.y*2.));
     float pile=.5+.5*sin(.95*q.x+1.46*q.y+.68*abs(normalize(vViewPosition).x));
     float fade=clamp(1.-abs(normalize(vViewPosition).z),0.,1.);
     outgoingLight+=vec3(.017,.034,.046)*mantle*(.74+.36*rib+.44*pile+.5*fade);
     float inset=min(abs(d-.224),abs(d-.417)*1.75);
     float band=(1.-smoothstep(max(0.,.022-aa),.022+aa,inset))*min(1.,.032/aa);
     float lozenge=abs(abs(fract((q.x-velvetRun.x)*.55)-.5)*.43+abs(d-.319)-.074);
     float stitch=(1.-smoothstep(.002,.009+aa,lozenge))*min(1.,.016/aa);
     outgoingLight=mix(outgoingLight,vec3(.73,.442,.149)*(.44+.46*rib+.12*pile),max(band,stitch*.71));
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>key+'GrandVelvet1';m.needsUpdate=true;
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
   ${soffit?'':'else if(N.y>.72&&w.y>19.74&&w.y<36.53)outgoingLight=upperReturn(w,outgoingLight);'}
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
