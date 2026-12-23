import * as T from 'three';
import {installDeckTwoLiner} from './deck-two-liner.js';
import {ARRIVAL_ROOM} from './arrival-liner.js';
import {wallJoints,mitreWallGeometry} from './wall-joints.js';
import {roomWallBoundary} from './rounded-room-walls.js';
import {loungeWalkwayPlan,loungeWalkwayBorderRects,partitionLoungeWalkway,loungeWalkwayMaterials} from './lounge-walkway-finish.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {walkCanvas} from '../walk/canvas.js';
import {contains,distanceToSegment} from '../plan/geometry-v2.js';
import {entrySegments,FREIGHT_AIRLOCK_ROOM} from './room-entries.js';
import {commonsHallPlan} from './commons-hall-finish.js';
import {trimMeshToSkin} from './skin-retirement.authoring.js';

// Public circulation and explicitly generic common-room dressing. Geometry stays separate from structural/collision
// authority; callers can reuse wall(), door() and ceilingRun() in future rooms.
let materials;
function texture(draw,w=256,h=256){const c=walkCanvas();if(!c)return null;c.width=w;c.height=h;draw(c.getContext('2d'),w,h);if(typeof c.data==='function')Object.defineProperty(c,'data',{value:undefined});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
export function publicFinishMaterials(){
 if(materials)return materials;
 const tile=texture((g,w,h)=>{const image=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const px=x/w,py=y/h*1.7320508;let best=1e9,dx=0,dy=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const off of[0,.5]){const a=px-(i+off),b=py-(j+off)*1.7320508,dd=a*a+b*b;if(dd<best){best=dd;dx=a;dy=b;}}const edge=.5-Math.max(Math.abs(dx),Math.abs(dx)*.5+Math.abs(dy)*.8660254),joint=edge<.016,bevel=edge<.026,c=joint?[134,151,148]:bevel?[208,214,201]:[185,199,191],n=(x*13+y*7)%5-2,k=(y*w+x)*4;image.data.set([c[0]+n,c[1]+n,c[2]+n,255],k);}g.putImageData(image,0,0);});
 const panel=texture((g,w,h)=>{g.fillStyle='#dde0d7';g.fillRect(0,0,w,h);g.fillStyle='#9ba9a7';g.fillRect(0,0,2,h);g.fillRect(0,h*.72,w,1);g.fillStyle='#f1f0e4';g.fillRect(2,0,2,h);g.fillRect(0,h*.72+1,w,1);},256,256);
 materials={floor:new T.MeshStandardMaterial({name:'V2_public_hex_floor',map:tile,color:0xffffff,roughness:.8,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),panel:new T.MeshStandardMaterial({name:'V2_public_wall_panels',map:panel,color:0xffffff,roughness:.8}),trim:new T.MeshStandardMaterial({name:'V2_public_finish_trim',color:0x637772,roughness:.8}),light:new T.MeshStandardMaterial({name:'V2_public_recessed_light',color:0xffebc4,emissive:0xffdb96,emissiveIntensity:.35,roughness:.8})};return materials;
}
export function publicFloorUV(g){const p=g.attributes.position,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/.36;uv[i*2+1]=p.getZ(i)/(.36*1.7320508);}g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;}
export function createFinishKit(parent,{cellSize=40,authority=null}={}){
 const mats=publicFinishMaterials(),buckets=new Map(),stats={walls:0,doors:0,ceilingRuns:0,boxes:0,meshes:0,triangles:0,geometryBytes:0,clippedMeshes:0};
 const add=(deck,owner,kind,geo)=>{geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new T.Vector3()),key=[deck,kind,Math.floor(c.x/cellSize),Math.floor(c.z/cellSize)].join('|');let b=buckets.get(key);if(!b)buckets.set(key,b={deck,kind,owners:new Set(),geos:[]});b.owners.add(owner);b.geos.push(geo);};
 const box=(deck,owner,kind,size,at,yaw=0)=>{add(deck,owner,kind,new T.BoxGeometry(...size).rotateY(yaw).translate(...at));stats.boxes++;};
 const line=(deck,owner,kind,a,b,y,width,height)=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.05)return;box(deck,owner,kind,[len,height,width],[(a[0]+b[0])/2,y,(a[1]+b[1])/2],-Math.atan2(b[1]-a[1],b[0]-a[0]));};
 return {stats,
 wall({deck,owner,a,b,y,height=3.4,normal,opaque=true,joints=null}){
  // Arrival's glazed tracks and hull cassettes already finish these edges.
  if(owner===ARRIVAL_ROOM)return;
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<(joints?1e-6:.2))return;const n=normal||[(b[1]-a[1])/len,-(b[0]-a[0])/len],offset=d=>[a[0]+n[0]*d,a[1]+n[1]*d],end=d=>[b[0]+n[0]*d,b[1]+n[1]*d];
  if(joints){const side=(n[0]*(b[1]-a[1])-n[1]*(b[0]-a[0]))/len,yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]),place=(kind,g,d,h)=>add(deck,owner,kind,mitreWallGeometry(g,joints,d*side).rotateY(yaw).translate((a[0]+b[0])/2,h,(a[1]+b[1])/2));
   for(const [kind,d,width,h,up]of[['trim',.067,.035,y+.10,.20],['trim',.075,.13,y+height-.12,.14],['light',.081,.05,y+height-.18,.025]]){place(kind,new T.BoxGeometry(len,up,width),d,h);stats.boxes++;}
   if(opaque){const g=new T.PlaneGeometry(len,height-.4),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/2.4,uv.getY(i)*(height-.4)/3.2);if(side>0)g.rotateY(Math.PI);place('panel',g,.052,y+height/2);}stats.walls++;return;
  }
  line(deck,owner,'trim',offset(.067),end(.067),y+.10,.035,.20);line(deck,owner,'trim',offset(.075),end(.075),y+height-.12,.13,.14);line(deck,owner,'light',offset(.081),end(.081),y+height-.18,.05,.025);
  if(opaque){const g=new T.PlaneGeometry(len,height-.4),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/2.4,uv.getY(i)*(height-.4)/3.2);const yaw=Math.atan2(n[0],n[1]);g.rotateY(yaw);g.translate((a[0]+b[0])/2+n[0]*.052,y+height/2,(a[1]+b[1])/2+n[1]*.052);add(deck,owner,'panel',g);}stats.walls++;
 },
 door({deck,owner,center,width,height=2.5,normal}){const t=[-normal[1],normal[0]],yaw=Math.atan2(normal[0],normal[1]);for(const side of[-1,1])box(deck,owner,'trim',[.065,height,.12],[center[0]+side*t[0]*(width/2+.035),center[1]+height/2,center[2]+side*t[1]*(width/2+.035)],yaw);box(deck,owner,'trim',[width+.14,.065,.12],[center[0],center[1]+height+.035,center[2]],yaw);stats.doors++;},
 ceilingRun({deck,owner,a,b,y,width=2.4,ceiling=true,ceilingHeight=3.65,floorBorder=true,walkway=null}){if(ceiling){line(deck,owner,'trim',a,b,y+ceilingHeight-.12,.40,.12);line(deck,owner,'light',a,b,y+ceilingHeight-.185,.16,.018);}const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/len,-(b[0]-a[0])/len];if(floorBorder)for(const side of[-1,1]){
  // `floorBorder` may be a test for points on another corridor's floor: the border is left out there, so it never
  // runs as a stray line across a crossing hallway (tester report, Deck 1).
  const p=t=>[a[0]+(b[0]-a[0])*t+n[0]*width/2*side,a[1]+(b[1]-a[1])*t+n[1]*width/2*side],steps=Math.max(1,Math.ceil(len/.25));let t0=null;
  const edge=(a,b)=>{
   if(!walkway){line(deck,owner,'trim',a,b,y+.018,.055,.015);return;}
   // Circulation routes are laid out on the ship axes.
   const half=.055/2,rect=[Math.min(a[0],b[0])-Math.abs(n[0])*half,Math.max(a[0],b[0])+Math.abs(n[0])*half,Math.min(a[1],b[1])-Math.abs(n[1])*half,Math.max(a[1],b[1])+Math.abs(n[1])*half];
   const pieces=loungeWalkwayBorderRects(rect,walkway);
   if(pieces[0]===rect){line(deck,owner,'trim',a,b,y+.018,.055,.015);return;}
   for(const [x0,x1,z0,z1]of pieces)box(deck,owner,'trim',[x1-x0,.015,z1-z0],[(x0+x1)/2,y+.018,(z0+z1)/2]);
  };
  for(let k=0;k<=steps;k++){const keep=k<steps&&(typeof floorBorder!=='function'||!floorBorder(p((k+.5)/steps)));if(keep&&t0===null)t0=k/steps;if(!keep&&t0!==null){edge(p(t0),p(k/steps));t0=null;}}
 }stats.ceilingRuns++;},
 finish(){for(const b of buckets.values()){const g=mergeGeometries(b.geos),o=new T.Mesh(g,mats[b.kind]);o.name='V2_public_finish_'+b.kind;o.userData={v2Deck:b.deck,roomOwners:[...b.owners],noCollide:true,publicFinish:true};parent.add(o);if(authority){o.updateWorldMatrix(true,false);if(trimMeshToSkin(o,authority))stats.clippedMeshes++;}const final=o.geometry;if(!final.attributes.position.count){parent.remove(o);final.dispose();}else{stats.meshes++;stats.triangles+=(final.index?.count||final.attributes.position.count)/3;stats.geometryBytes+=Object.values(final.attributes).reduce((n,a)=>n+a.array.byteLength,0)+(final.index?.array.byteLength||0);}b.geos.forEach(g=>g.dispose());}return stats;}
 };
}
function simplified(p,deduplicate=false){if(deduplicate)p=p.filter((q,i,p)=>Math.hypot(q[0]-p[(i+p.length-1)%p.length][0],q[1]-p[(i+p.length-1)%p.length][1])>1e-6);return p.filter((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length];return Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))>1e-6;});}
export function applyPublicFinishKit(ship,layout,{decks=null,authority=null}={}){
 if(ship.v2PublicFinish)return ship.v2PublicFinish;const selected=d=>d!==2&&(!decks||decks.includes(d)),parent=ship.inside.getObjectByName('V2_structure')||ship.inside,kit=createFinishKit(parent,{authority}),mats=publicFinishMaterials();
 const walkways=new Map([17,18,19].filter(selected).map(d=>[d,loungeWalkwayPlan(layout,d)])),walkwayMats=walkways.size?loungeWalkwayMaterials():null;
 const launchCoverage={rooms:[],openOverlooks:[],streets:layout.circulation.corridors.filter(c=>c.launchD&&selected(c.deck)).map(c=>c.id)};
 const roomCeiling=r=>{const xs=r.polygon.map(p=>p[0]),zs=r.polygon.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),alongX=x1-x0>=z1-z0,a=alongX?[x0+.5,(z0+z1)/2]:[(x0+x1)/2,z0+.5],b=alongX?[x1-.5,(z0+z1)/2]:[(x0+x1)/2,z1-.5];if(r.openPlan){const above=layout.decks[r.deck];if(!above)return false;for(let t=0;t<=1;t+=.025){const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(!contains(above.slab.outline,q)||above.slab.holes.some(h=>contains(h.polygon,q)))return false;}}kit.ceilingRun({deck:r.deck,owner:r.id,a,b,y:r.y,ceilingHeight:r.openPlan?3.65:r.height-.1,floorBorder:false});return true;};
 const protectedRoom=r=>r.kind==='garden'||/^(commons-|observation-lounge|nose-commons-|d16-voyage-forum|d05-aquarium-gallery)/.test(r.id);
 for(const r of layout.rooms.filter(r=>!r.aggregate&&selected(r.deck)&&!protectedRoom(r))){if(r.launchD&&r.openPlan){launchCoverage.openOverlooks.push({id:r.id,ceiling:roomCeiling(r)});continue;}const poly=r.deck===2?roomWallBoundary(r,r.polygon).polygon:simplified(r.polygon);if(poly.length<3)continue;const area=poly.reduce((n,a,i)=>n+a[0]*poly[(i+1)%poly.length][1]-poly[(i+1)%poly.length][0]*a[1],0),doors=[r.door,r.fittingDoor,...(r.galleryDoors||[]),...(r.bayAccessDoors||[])].filter(Boolean);for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),sign=Math.sign(area),normal=[sign*(b[1]-a[1])/len,-sign*(b[0]-a[0])/len];let pieces=[[a,b]];for(const d of doors)pieces=pieces.flatMap(([aa,bb])=>entrySegments(aa,bb,d.center,d.width+.16));for(const [aa,bb]of pieces){const spec={deck:r.deck,owner:r.id,a:aa,b:bb,y:r.y,height:Math.min(3.4,r.height),normal,joints:(r.deck===1||r.deck===2)?wallJoints(poly,i,aa,bb):null,opaque:!r.outer&&!(r.publicFront&&Math.abs((aa[0]-r.door.center[0])*r.door.outward[0]+(aa[1]-r.door.center[2])*r.door.outward[1])<.02&&Math.abs((bb[0]-r.door.center[0])*r.door.outward[0]+(bb[1]-r.door.center[2])*r.door.outward[1])<.02)};kit.wall(spec);if(r.kind==='new'||/^neighborhood-\d+-(dining|cafe|laundry|linen|parcels)$/.test(r.id))kit.wall({...spec,normal:normal.map(n=>-n)});}}if(r.id!==FREIGHT_AIRLOCK_ROOM)for(const d of doors)if(Math.abs(d.center[1]-r.y)<.1&&d.outward)kit.door({deck:r.deck,owner:r.id,center:d.center,width:d.width,normal:d.outward});if(r.launchD){roomCeiling(r);launchCoverage.rooms.push(r.id);}}
 // Union collinear route intervals before tessellation: thousands of cabin
 // approaches share the same spine and must never duplicate ceiling strips.
 const roomByDeck=new Map(layout.decks.map(d=>[d.number,[...layout.rooms,...(layout.cabins||[])].filter(r=>r.deck===d.number&&!r.aggregate)])),routes=new Map();
 for(const c of layout.circulation.corridors.filter(c=>selected(c.deck)))for(let j=1;j<c.points.length;j++){const a=c.points[j-1],b=c.points[j],axis=Math.abs(a[0]-b[0])<1e-5?1:0,fixed=axis?a[0]:a[1],lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]);if(hi-lo<.5||c.kind==='architectural-route'&&!(hi-lo>8&&axis===0&&[3,21,-21].some(z=>Math.abs(z-fixed)<.02)))continue;const key=[c.deck,axis,fixed.toFixed(3)].join('|');let r=routes.get(key);if(!r)routes.set(key,r={deck:c.deck,axis,fixed,width:c.width,ranges:[]});r.width=Math.max(r.width,c.width);r.ranges.push([lo,hi]);}
 // A point on another route's floor (inside its width, along one of its intervals): floor borders stop there.
 const routesByDeck=Map.groupBy(routes.values(),r=>r.deck),onOtherFloor=r=>p=>routesByDeck.get(r.deck).some(o=>{if(o===r)return false;const across=o.axis?p[0]:p[1],along=o.axis?p[1]:p[0];return Math.abs(across-o.fixed)<o.width/2-.05&&o.ranges.some(([lo,hi])=>along>lo&&along<hi);});
 for(const r of routes.values()){const d=layout.decks[r.deck-1],next=layout.decks[r.deck],ranges=[];for(const interval of r.ranges.sort((a,b)=>a[0]-b[0])){const prev=ranges.at(-1);if(prev&&interval[0]<=prev[1]+.01)prev[1]=Math.max(prev[1],interval[1]);else ranges.push(interval.slice());}for(const [lo,hi]of ranges){const steps=Math.ceil((hi-lo)/4);let run=null;const flush=()=>{if(!run)return;const point=t=>r.axis?[r.fixed,t]:[t,r.fixed];kit.ceilingRun({deck:r.deck,owner:'circulation-'+r.deck,a:point(run.lo),b:point(run.hi),y:d.y,width:r.width,ceiling:run.ceiling,floorBorder:r.deck!==1&&!(r.deck===6&&r.axis===0&&Math.abs(r.fixed-3)<.02)&&onOtherFloor(r),walkway:walkways.get(r.deck)});run=null;};for(let k=0;k<steps;k++){const a=lo+(hi-lo)*k/steps,b=lo+(hi-lo)*(k+1)/steps,mid=r.axis?[r.fixed,(a+b)/2]:[(a+b)/2,r.fixed],open=contains(d.slab.outline,mid)&&!d.slab.holes.some(h=>contains(h.polygon,mid))&&!roomByDeck.get(r.deck).some(room=>contains(room.polygon,mid)),ceiling=!next?.slab.holes.some(h=>contains(h.polygon,mid));if(!open){flush();continue;}if(run&&run.ceiling!==ceiling)flush();if(!run)run={lo:a,hi:b,ceiling};else run.hi=b;}flush();}}
 // Keep structural slabs unchanged for haze/physics consumers; a 2 mm top finish carries the UVs above its structural backing.
 // Room floors and all bespoke floors keep their existing materials. UVs are
 // world-metre based, so subdivisions never stretch the Deck 1 hex pattern.
 // The Deck 17 commons hall lays its own matte floor over the promenades and bays: a hex finish under it only fights it (the bake's layering lifts it through in patches), so triangles wholly under it are left out.
 let matte=null;const buried=(a,b,c)=>{matte||=commonsHallPlan(layout).banks;const mx=(a.x+b.x+c.x)/3,mz=(a.z+b.z+c.z)/3;return [[mx,mz],...[a,b,c].map(v=>[mx+(v.x-mx)*.98,mz+(v.z-mz)*.98])].every(q=>matte.some(k=>contains(k.floor.outline,q)&&!k.floor.holes.some(h=>contains(h,q))));};
 let floors=0,uvBytes=0,floorTriangles=0,floorGeometryBytes=0;const world=new T.Matrix4(),overlays=new Map();
 const addFloor=(deck,kind,part)=>{
  part.computeBoundingBox();const c=part.boundingBox.getCenter(new T.Vector3()),key=[deck,kind,Math.floor(c.x/40),Math.floor(c.z/40)].join('|');
  let batch=overlays.get(key);if(!batch)overlays.set(key,batch={deck,kind,geos:[]});batch.geos.push(part);floorTriangles+=part.attributes.position.count/3;
 };
 ship.root.updateMatrixWorld(true);ship.inside.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.visible||!o.geometry?.attributes.position)return;
  const deck=o.userData.v2Deck||Math.round((new T.Box3().setFromObject(o,true).min.y+39.7)/4)+1,walkway=walkways.get(deck);if(!selected(deck))return;
  // Remove every layer of the matte finish under the carpet, including its pale raised edge.
  if(walkway&&o.name==='V2_commons_hall_floor_finish'){
   const original=o.geometry,box=new T.Box3().setFromObject(o),[x0,x1,z0,z1]=walkway.outer;
   if(box.max.x<=x0||box.min.x>=x1||box.max.z<=z0||box.min.z>=z1)return;
   const flat=(original.index?original.toNonIndexed():original.clone()).applyMatrix4(o.matrixWorld);
   const {floor}=partitionLoungeWalkway(flat,walkway,{matte:true});flat.dispose();
   o.geometry=(floor||new T.BufferGeometry()).applyMatrix4(o.matrixWorld.clone().invert());original.dispose();return;
  }
  if(!/^(Deck_slab|V2_corridor_floor|V2_tower_bridge_floor|V2_tower_landing_floor|V2_lounge_balcony_floor|V2_access_ramp)$/.test(o.name)||o.name==='Deck_slab'&&deck===6||o.material?.name!=='V2_floor')return;
  const g=o.geometry.clone(),p=g.attributes.position,ix=g.index,keep=[],hidden=[],va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3();world.copy(o.matrixWorld);
  for(let i=0;i<(ix?.count??p.count);i+=3){
   const ids=[0,1,2].map(k=>ix?ix.getX(i+k):i+k);va.fromBufferAttribute(p,ids[0]).applyMatrix4(world);vb.fromBufferAttribute(p,ids[1]).applyMatrix4(world);vc.fromBufferAttribute(p,ids[2]).applyMatrix4(world);
   const underMatte=deck===17&&buried(va,vb,vc);
   if(vb.sub(va).cross(vc.sub(va)).normalize().y>.5){keep.push(...ids);if(deck===17)hidden.push(underMatte);}
  }
  if(!keep.length){g.dispose();return;}
  g.setIndex(keep);const uv=new Float32Array(p.count*2),v=new T.Vector3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(world);uv[i*2]=v.x/.36;uv[i*2+1]=v.z/(.36*1.7320508);}
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.applyMatrix4(world);
  const flat=g.toNonIndexed();flat.translate(0,.002,0);g.dispose();for(const name of Object.keys(flat.attributes))if(!['position','normal','uv'].includes(name))flat.deleteAttribute(name);
  const pieces=walkway?partitionLoungeWalkway(flat,walkway,{buried:hidden}):{floor:flat};if(walkway)flat.dispose();
  for(const [kind,part]of Object.entries(pieces))addFloor(deck,kind,part);floors++;
 });
 const local=parent.matrixWorld.clone().invert();
 for(const batch of overlays.values()){
  const g=mergeGeometries(batch.geos).applyMatrix4(local),top=new T.Mesh(g,batch.kind==='floor'?mats.floor:walkwayMats[batch.kind]);
  top.name=batch.kind==='floor'?'V2_public_floor_finish':'V2_lounge_walkway_'+batch.kind;top.userData={v2Deck:batch.deck,noCollide:true,publicFinish:true};parent.add(top);uvBytes+=g.attributes.uv.array.byteLength;floorGeometryBytes+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);batch.geos.forEach(g=>g.dispose());
 }
 if(!decks||decks.includes(2)){
  const fitted=installDeckTwoLiner(ship,layout);if(fitted){const done=new Set(fitted.rooms.map(r=>r.id));for(const r of layout.rooms)if(r.deck===2&&r.launchD&&done.has(r.id))launchCoverage.rooms.push(r.id);for(const c of layout.circulation.corridors)if(c.deck===2&&c.launchD)launchCoverage.streets.push(c.id);}
 }
 const result={...kit.finish(),floors,uvBytes,floorTriangles,floorGeometryBytes,floorMeshes:overlays.size,textureBytes:2*256*256*4+(walkways.size?128*128*4+4:0),launchCoverage};ship.v2PublicFinish=result;return result;
}

function beamGeometry(a,b,width=.06){const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());return new T.BoxGeometry(width,dir.length(),width).applyQuaternion(q).translate(...va.add(vb).multiplyScalar(.5).toArray());}
// Garden guards were already merged. Replace just tread caps, retaining landing
// caps and the full collision panes; no per-panel objects are introduced.
export function finishGardenStairRails(ship,plan){
 const report={flights:0,removedCapTriangles:0};
 for(const r of plan.rooms.filter(r=>r.components?.stairs?.length)){const parent=ship.inside.getObjectByName('V2_shell_'+r.id);if(!parent)continue;const flights=new Map();for(const t of r.components.stairs){const key=t.id.replace(/-\d+$/,'');if(!flights.has(key))flights.set(key,[]);flights.get(key).push(t);}
 const cap=parent.getObjectByName('V2_garden_guard_cap'),glass=parent.getObjectByName('V2_garden_guard_glass');if(!cap)continue;
 const boxes=[],beams=[];for(const ts of flights.values()){ts.sort((a,b)=>a.center[1]-b.center[1]);const first=ts[0],last=ts.at(-1),dir=Math.sign(last.center[2]-first.center[2]),a=first.center[2]-dir*first.size[2]/2,b=last.center[2]+dir*last.size[2]/2,y0=first.center[1]-first.size[1],y1=last.center[1];for(const side of[-1,1]){const x=first.center[0]+side*(first.size[0]/2+.035);beams.push(beamGeometry([x,y0+1.1,a],[x,y1+1.1,b]));for(const t of ts)boxes.push({x,z:t.center[2],h:t.center[1]+1.1,half:t.size[2]/2+.04,a,b,y0,y1});}report.flights++;}
 const source=cap.geometry.index?cap.geometry.toNonIndexed():cap.geometry.clone(),p=source.attributes.position,keep=[];for(let i=0;i<p.count;i+=3){const c=new T.Vector3();for(let k=0;k<3;k++)c.add(new T.Vector3().fromBufferAttribute(p,i+k));c.multiplyScalar(1/3);if(boxes.some(b=>Math.abs(c.x-b.x)<.06&&Math.abs(c.z-b.z)<=b.half&&Math.abs(c.y-b.h)<.05)){report.removedCapTriangles++;continue;}for(let k=0;k<3;k++)keep.push(p.getX(i+k),p.getY(i+k),p.getZ(i+k));}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(keep,3));g.computeVertexNormals();cap.geometry.dispose();cap.geometry=mergeGeometries([g,...beams].map(q=>{const out=q.index?q.toNonIndexed():q;out.deleteAttribute('uv');return out;}));source.dispose();g.dispose();beams.forEach(g=>g.dispose());
 if(glass){const p=glass.geometry.attributes.position;for(let i=0;i<p.count;i++){const b=boxes.find(b=>Math.abs(p.getX(i)-b.x)<.05&&Math.abs(p.getZ(i)-b.z)<=b.half&&Math.abs(p.getY(i)-b.h)<.002);if(b)p.setY(i,b.y0+(b.y1-b.y0)*(p.getZ(i)-b.a)/(b.b-b.a)+1.1);}p.needsUpdate=true;glass.geometry.computeVertexNormals();glass.geometry.computeBoundingBox();glass.geometry.computeBoundingSphere();}
 }ship.v2StairFinish=report;return report;
}

