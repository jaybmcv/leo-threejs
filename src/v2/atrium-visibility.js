import * as T from 'three';
import {ATRIUM_VIEW} from './atrium-render-policy.js';
import {onLoungeAtriumWalkway} from './lounge-light-boundary.js';
import layout from'../plan/selected-layout.js';import{contains,distanceToSegment,bounds}from'../plan/geometry-v2.js';import{ATRIUM_PROTOTYPE}from'../plan/atrium-v2.js';
let position=null,classified;const architecture=[],owners=new Map();
for(const r of[...layout.cabins,...layout.rooms.filter(r=>!r.aggregate),...(layout.hullPrototypes?.prototypes||[]).map(p=>({id:p.ownerId||p.id,polygon:p.polygon,y:p.chart.origin[1],height:p.rect[3],deck:p.deck}))]){
 if(!r.polygon)continue;const box=bounds(r.polygon),y=r.y,height=r.height||3.4;
 for(const d of layout.decks)if(d.y>=y-.1&&d.y<y+height){let list=owners.get(d.number);if(!list)owners.set(d.number,list=[]);list.push({id:r.id,polygon:r.polygon,box,y,height});}
}
let proxyY=null,fogClassified,cameraVisible=false,cameraRange=null;const fogs=[];
const fullAtriumSpan=[layout.decks[5].y-.3,ATRIUM_PROTOTYPE.skyY+.1];
// Seen from outside it, the atrium draws only the heights the PVS says that sight reaches (setAtriumSight's range), when it
// says; from inside, or when the rays answered, it draws whole.
export function atriumViewSpan(){if(!ATRIUM_VIEW.fullHeight)return null;if(inOpenAtrium())return fullAtriumSpan;return cameraVisible?cameraRange??fullAtriumSpan:null;}
// The camera may see into the atrium while the walker is in an adjoining room.
export function setAtriumSight(visible,range=null){cameraVisible=!!visible;cameraRange=visible?range:null;applyAtriumFog();}
export function registerAtriumFog(fog){if(!fogs.some(r=>r.fog===fog))fogs.push({fog,near:fog.near,far:fog.far});applyAtriumFog();}
export function inOpenAtrium(){if(fogClassified!==undefined)return fogClassified;const p=position;if(!p||p.y<layout.decks[5].y-.3||p.y>39.94)return fogClassified=false;let d=layout.decks[5];for(const q of layout.decks)if(q.y<=p.y+.2)d=q;if(d.number<6||!d.atrium?.outline)return fogClassified=false;const ring=d.atrium.outline,v=[p.x,p.z],walkway=onLoungeAtriumWalkway(p);if(!walkway&&!contains(ring,v)&&!ring.some((a,i)=>distanceToSegment(v,a,ring[(i+1)%ring.length])<=3.5))return fogClassified=false;return fogClassified=!(owners.get(d.number)||[]).some(r=>!(walkway&&r.id==='commons-1')&&p.y>=r.y-.1&&p.y<r.y+r.height&&p.x>=r.box.x0&&p.x<=r.box.x1&&p.z>=r.box.z0&&p.z<=r.box.z1&&contains(r.polygon,v));}
// The near facade's merged copy of the lift tower and aft-core architecture (P6_tower_architecture, and the aft stair
// flights in P6_tower_stairs) is the only geometry those parts have: addPhase6Architecture hides every source it takes
// before the walk's bake, so no deck band holds them. It always draws. From 2026-11-05 it was hidden while the
// full-height atrium bands drew, on the belief that it duplicated them (feedback #267/#272), and everything in it went
// whenever the atrium was in sight: the lift-shaft glass and guide columns at both cores, and the forward core's bridges
// and landings. The shaft glass came and went as a walker neared a lift, and the bridges had no undersides from the
// atrium floor (2026-11-08 report). On the live walk that day no band mesh held the shaft glass material, and every
// tower-copy mesh but the stairs was hidden at each open-atrium spot. The stair flights had already been split out of
// the gate for the same reason (#258). What #267/#272 saw was the copy's faces sharing planes with band parts around the
// cores; the copy now sits a few millimetres off them instead (separateAtriumPaving, facade.js). The distant haze copy
// is untouched.
const towerCopies=[];
// Below the atrium floor, the rest of the near facade (the atrium's own architecture) draws only while the atrium bands
// do: unseen, it was still shaded in every pixel it covered, behind whatever hid it, as a logarithmic depth buffer tests
// depth only after shading. The arrival hall on Deck 2, which sees no atrium (atrium-sight.js), shaded about 100 layers
// of it per pixel on a phone. From Deck 6 up it always draws: it holds the fronts of the rooms on the atrium, seen from
// inside them while the atrium is not. The tower copies (P6_tower_architecture, P6_tower_stairs) stay outside the gate:
// nothing else draws them, at any height.
const nearFacades=[];
const belowAtrium=()=>!!position&&position.y<fullAtriumSpan[0];
// A prepared facade keeps the visibility the authoring page last gave each mesh, so the copies are shown here too.
function applyTowerCopies(){const full=atriumViewSpan()!==null,below=belowAtrium();for(const o of towerCopies)o.visible=true;for(const o of nearFacades)o.visible=full||!below;}
function applyAtriumFog(){applyTowerCopies();if(!fogs.length)return;const on=inOpenAtrium()||cameraVisible;for(const r of fogs){r.fog.near=on?ATRIUM_VIEW.fogNear:r.near;r.fog.far=on?ATRIUM_VIEW.fogFar:r.far;}}
export function registerAtriumArchitecture(root){if(root?.name==='V2_atrium_facade')root.traverse(o=>{if(o.isMesh&&o.name==='P6_tower_architecture'&&!towerCopies.includes(o))towerCopies.push(o);});
 // A prepared facade may arrive with the group already made (the authoring build ran this too).
 if(root?.name==='V2_atrium_facade'){let gated=root.getObjectByName('V2_atrium_facade_gated');
  if(!gated){gated=new T.Group();gated.name='V2_atrium_facade_gated';gated.userData.noCollide=true;for(const o of [...root.children])if(!towerCopies.includes(o)&&o.name!=='P6_tower_stairs')gated.add(o);root.add(gated);}
  if(!nearFacades.includes(gated))nearFacades.push(gated);gated.visible=atriumViewSpan()!==null||!belowAtrium();}root?.traverse(o=>{if(o.isInstancedMesh&&o.userData.proxySpans&&!architecture.some(a=>a.o===o))architecture.push({o,all:o.instanceMatrix.array.slice(),spans:o.userData.proxySpans,fade:proxyFadeOn&&!o.userData.distantProxy?fadeProxy(o):null});});updateProxies();}
// While a room reaches from 0.5 m below the walker's feet to 3.5 m above them, the room's stand-in (the
// carcass and window frame) is hidden and the deck's real cabins draw instead: walls, doors and the nearest furniture
// (main.public.js cull, the same window). In the walk (enableAtriumProxyFade) the stand-in no longer stops in one frame at
// that edge: it carries on into the window, over the real room already drawing there, and dissolves with a screen-space
// dither over its first PROXY_FADE metres, so climbing, falling or gliding past the decks shows each row of rooms
// arriving, not snapping in (2026-11-08 glide video). Nothing more draws than the real rooms the window already holds,
// and standing on a deck changes nothing: the walker's own deck is 3.64 m inside its window, past the fade, and the
// decks above and below are outside theirs. Each fragment is drawn whole or discarded, so the stand-in stays opaque and
// nothing sorts; the walk's logarithmic depth already tests depth after shading, so the discard costs no early depth
// test. Off by default: the authoring build and the checks register the same meshes and keep them exactly as they were.
const PROXY_FADE=3;let proxyFadeOn=false;
export function enableAtriumProxyFade(){proxyFadeOn=true;}
function fadeMaterial(source){const m=source.clone();m.name=source.name+'_fade';
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('void main() {','attribute float proxyFade;\nvarying float vProxyFade;\nvoid main() {\n\tvProxyFade=proxyFade;');
  // An ordered 4x4 (Bayer) threshold reads as an even blend; a noise threshold sparkled while gliding.
  s.fragmentShader=s.fragmentShader.replace('void main() {','varying float vProxyFade;\nconst float PROXY_BAYER[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);\nvoid main() {\n\tif(vProxyFade<.999){ivec2 q=ivec2(gl_FragCoord.xy)&3;if((PROXY_BAYER[q.x+q.y*4]+.5)/16.>=vProxyFade)discard;}');};
 // The dither only discards: every vertex stays where the stand-in's geometry puts it (view-clip.js may leave out
 // stand-ins outside the view).
 m.onBeforeCompile.keepsPositions=true;
 m.customProgramCacheKey=()=>'atrium-proxy-fade';return m;}
// The fade attribute goes on a geometry of the mesh's own that shares the source's buffers, so nothing else drawing
// that geometry (the cabins' own window trim) gains it, and a prepared vertex pool is not copied.
function fadeProxy(o){const s=o.geometry,g=new T.BufferGeometry();for(const[k,v]of Object.entries(s.attributes))g.setAttribute(k,v);g.setIndex(s.index);for(const r of s.groups)g.addGroup(r.start,r.count,r.materialIndex);g.setDrawRange(s.drawRange.start,s.drawRange.count);g.boundingBox=s.boundingBox;g.boundingSphere=s.boundingSphere;g.userData=s.userData;
 const fade=new T.InstancedBufferAttribute(new Float32Array(o.userData.proxySpans.length).fill(1),1);fade.setUsage(T.DynamicDrawUsage);g.setAttribute('proxyFade',fade);o.geometry=g;o.material=Array.isArray(o.material)?o.material.map(fadeMaterial):fadeMaterial(o.material);return fade;}
// How much of a stand-in shows: 1 outside the window, then down to 0 over the window's first PROXY_FADE metres (0 hides it).
export function atriumProxyFade(lo,hi,y,fade=proxyFadeOn){const gap=Math.max(lo-(y+3.5),y-.5-hi);if(gap>=0)return 1;if(!fade)return 0;const t=1+gap/PROXY_FADE;return t<=0?0:Math.round(t*t*(3-2*t)*64)/64;}
// Once the walk draws the atrium's cabins by what the camera sees (atrium-rooms.js: a card across each window, real
// rooms near the camera on any deck), it says here which cabins are real, by id. Their window-frame stand-ins hide, at
// any height, and every other frame stays; the room boxes stop drawing altogether, as the cards replace them. The frames
// swap whole, with no dissolve: the stand-in frame and the real one share the same front outline and finish. Until then
// (a phone, the authoring build, the checks) the height window above is the rule.
let realRooms=null;
export function setAtriumRealRooms(ids){realRooms=ids;updateProxies();}
export const atriumStandIns=()=>architecture.map(a=>a.o);
function updateProxies(){
 for(const a of architecture){const near=!a.o.userData.distantProxy,selected=[],fades=[];
  const owners=a.o.userData.roomOwners,byRoom=!!realRooms&&near&&!!owners,gone=byRoom&&a.o.name==='P6_atrium_room_returns';
  for(let i=0;i<a.spans.length;i++){const[lo,hi]=a.spans[i],f=gone?0:byRoom?(realRooms.has(owners[i])?0:1):near&&proxyY!==null?atriumProxyFade(lo,hi,proxyY,!!a.fade):1;if(f>0){selected.push(i);fades.push(f);}}
  if(a.selected&&selected.length===a.selected.length&&selected.every((v,i)=>v===a.selected[i])&&(!a.fade||fades.every((v,i)=>v===a.fades[i])))continue;
  a.selected=selected;a.fades=fades;selected.forEach((i,n)=>a.o.instanceMatrix.array.set(a.all.subarray(i*16,i*16+16),n*16));if(a.fade){a.fade.array.set(fades);a.fade.needsUpdate=true;}
  a.o.count=selected.length;a.o.visible=selected.length>0;a.o.instanceMatrix.needsUpdate=true;}}
export function setAtriumView(p){const changed=!position||(position.x-p.x)**2+(position.y-p.y)**2+(position.z-p.z)**2>=1e-8;if(changed){position={x:p.x,y:p.y,z:p.z};classified=undefined;fogClassified=undefined;cameraVisible=false;if(proxyY!==p.y){proxyY=p.y;if(!realRooms)updateProxies();}}applyAtriumFog();}
function classify(){if(classified!==undefined)return classified;const p=position;if(!p)return null;const d=layout.decks.reduce((a,b)=>Math.abs(a.y-p.y)<Math.abs(b.y-p.y)?a:b);
 if(d.number<6||!d.atrium?.outline)return classified=null;
 const q=[p.x,p.z],ring=d.atrium.outline;
 const walkway=onLoungeAtriumWalkway(p);
 if(Math.abs(p.y-d.y)>1.6||!walkway&&!contains(ring,q)&&!ring.some((a,i)=>distanceToSegment(q,a,ring[(i+1)%ring.length])<=3.5))return classified=null;
 if((owners.get(d.number)||[]).some(r=>!(walkway&&r.id==='commons-1')&&p.y>=r.y-.1&&p.y<r.y+r.height&&p.x>=r.box.x0&&p.x<=r.box.x1&&p.z>=r.box.z0&&p.z<=r.box.z1&&contains(r.polygon,q)))return classified=null;
 return classified=[p.y-ATRIUM_PROTOTYPE.interiorReach,p.y+ATRIUM_PROTOTYPE.interiorReach];
}
export function fastAtriumSpan(p){setAtriumView(p);return classify();}
export function atriumSpan(low,high){const span=classify();return span?[Math.max(low,span[0]),Math.min(high,span[1])]:[low,high];}
export function onePassAtriumGlass(root){if(root.isScene&&root.fog)registerAtriumFog(root.fog);root.traverse(o=>{for(const m of[].concat(o.material||[]))if(m.transparent&&m.side===2)m.forceSinglePass=true;});}
