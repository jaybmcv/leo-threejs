import {ReplayGeometry,replayMerged} from "../v2/prepared-geometry-replay.public.js";
import layout from '../plan/selected-layout.js';
import * as T from 'three';
import {buildInTurns} from '../v2/yield-to-page.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const DECKS=layout.decks;
import {liftMars} from './lift-surface.js';
import {shutterMaterial,etchShutter} from './lift-enamel.js';
import {LIFTS,carTriangles} from './lifts.js';
import {liftState,callLift,stepLift,followLift} from './lift-motion.js';
import {liftDisplay,stopShort,landingSigns,liftDisplayMount,callLight,FEATURED} from './signs.public.js';

// Working lifts for walk mode. Each shaft gets a car that travels between its stops and a pair of landing doors at
// every stop; both are movable colliders, so a closed door is a wall and the car floor carries the walker. The doors
// look like a camera shutter (shutter() below); their colliders still slide apart as two leaves.
// Doors open when the car rests at a stop and close before it moves (lift-motion.js, shared with the multiplayer
// server). Call a car from a landing; choose a stop inside.
// Every landing has a deck plaque, a call light that stays lit until the car arrives, and a display of where the car is.
const LEAF_T=.08,DOOR_H=2.75;
const mats={
 casing:new T.MeshStandardMaterial({name:'Lift_casing',color:0x1b2f3b,roughness:.6,metalness:.25}),
 floor:new T.MeshStandardMaterial({name:'Lift_floor',color:0xc4b89e,roughness:.7}),
 wall:new T.MeshStandardMaterial({name:'Lift_panel',color:0xffffff,roughness:.6,emissive:0xffffff,emissiveIntensity:.7}),
 // The forward tower's cars (atrium concept A) are lit warm, and glazed aft too, so the atrium sees into them.
 warm:new T.MeshStandardMaterial({name:'Lift_panel_warm',color:0xfff1dc,roughness:.6,emissive:0xffd29a,emissiveIntensity:.75}),
 glass:new T.MeshStandardMaterial({name:'Lift_glass',color:0xb4d4de,roughness:.1,metalness:.1,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}),
 roof:new T.MeshStandardMaterial({name:'Lift_roof',color:0x294858,roughness:.7}),
 glow:new T.MeshStandardMaterial({name:'Lift_glow',color:0xfff2d8,emissive:0xffe6bd,emissiveIntensity:1.1}),
 door:null,blade:null,
 panel:new T.MeshStandardMaterial({name:'Lift_call_panel',color:0x1b2830,emissive:0xf85800,emissiveIntensity:.55}),
};
// The car walls are a black starfield, drawn once on a small canvas, with a big Mars on the back wall.
function starTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let seed=4401;
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 g.fillStyle='#03050b';g.fillRect(0,0,512,512);
 for(let i=0;i<420;i++){const r=rnd()**4*1.8+.4,b=150+rnd()*105|0;g.fillStyle=`rgba(${b},${b},${Math.min(255,b+20)},${.5+rnd()*.5})`;g.beginPath();g.arc(rnd()*512,rnd()*512,r,0,Math.PI*2);g.fill();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2);return t;
}
// The globe is drawn on the GPU from the big Mars's own painted surface (mars.js, one texture for both): each pixel of
// the disc finds its point on the sphere, seen from just south of the canyons with Tharsis to the west, and samples the
// map there. Latitudes past 68 degrees take the ground at 68, which leaves the polar caps out. Fine grain and small
// craters are added at the disc's own scale, then sunlight from the upper left and a dusty haze at the limb.
// The walk renders with a logarithmic depth buffer, so the globe writes its depth the same way as everything else.
const MARS_VERTEX=`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 #include <logdepthbuf_vertex>
}`;
const MARS_FRAGMENT=`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform sampler2D map;varying vec2 vUv;
const float TILT=-.2,LON=-.2,CAP=1.187;const vec3 SUN=vec3(-.55,.45,.7);
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Craters in a jittered 3D grid over the sphere: about one cell in three holds one. Inside, a dark floor and the wall
// nearer the sun in shadow; the raised rim catches the light on the sun's side.
float craters(vec3 p,float scale){vec3 i=floor(p*scale),f=fract(p*scale);float shade=0.;vec2 sun=normalize(SUN.xy);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),c=i+g;if(hash(c+3.1)>.36)continue;
  vec3 o=g+vec3(hash(c),hash(c+11.3),hash(c+27.1))-f;float r=.18+.32*pow(hash(c+5.7),3.),t=length(o)/r;if(t>1.2)continue;
  vec3 w=-o;vec2 off=vec2(w.x,w.y*cos(TILT)-w.z*sin(TILT));float side=dot(normalize(off+1e-5),sun);
  shade+=t<1.?-.1-.3*side*smoothstep(.25,1.,t):.22*side*(1.-abs(t-1.1)*10.);}
 return shade;}
void main(){
 #include <logdepthbuf_fragment>
 vec2 p=vUv*2.-1.;float rr=dot(p,p);if(rr>1.)discard;float z=sqrt(1.-rr);
 vec3 w=vec3(p.x,p.y*cos(TILT)+z*sin(TILT),z*cos(TILT)-p.y*sin(TILT));
 float lat=clamp(asin(w.y),-CAP,CAP),lon=atan(w.x,w.z)+LON;
 vec3 c=texture2D(map,vec2(lon/(2.*PI)+.5,.5+lat/PI)).rgb,mid=vec3(.51,.14,.048);
 c=max(mid+(c-mid)*1.2,0.);
 c*=(.9+.12*noise(w*60.)+.06*noise(w*170.))*(1.+craters(w,14.)+.4*craters(w,32.));
 float d=dot(vec3(p,z),normalize(SUN)),light=.03+clamp((d+.12)/.5,0.,1.)*(.78+.3*max(d,0.))*(.88+.12*z);
 float haze=clamp(d+.2,0.,1.)*pow(1.-z,3.)*.45;
 gl_FragColor=vec4(mix(c*light,vec3(1.,.43,.22),haze),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
let carArt=null;
const art=()=>{if(!carArt){const stars=starTexture();mats.wall.map=mats.wall.emissiveMap=stars;mats.wall.needsUpdate=true;
 carArt=new T.ShaderMaterial({name:'Lift_mars',uniforms:{map:{value:liftMars()}},vertexShader:MARS_VERTEX,fragmentShader:MARS_FRAGMENT});}return carArt;};
const deckName=n=>DECKS.find(d=>d.number===n)?.name;
// A deck's headline room follows its theme (signs.js FEATURED), so the lift's buttons point to it.
export const stopLabel=s=>{if(!s.deck)return s.label;const title=s.title||FEATURED[s.deck];return `Deck ${s.deck} · ${deckName(s.deck)}${title?` · ${title}`:''}`;};

function boxMesh(name,[w,h,d],[x,y,z],m,parent){const o=new T.Mesh(new ReplayGeometry("src/walk/lift-ride.js:0",T.BoxGeometry,w,h,d),m);o.name=name;o.position.set(x,y,z);parent.add(o);return o;}
const boxTris=(w,h,d)=>{const g=new ReplayGeometry("src/walk/lift-ride.js:1",T.BoxGeometry,w,h,d).toNonIndexed();g.translate(0,h/2,0);return Array.from(g.attributes.position.array);};
// A six-blade shutter filling a w x h doorway, drawn in a group whose x runs along the doorway, y up and z out of it,
// with its origin at the middle of the sill. Closed, the blades are six wedges meeting at the doorway's centre: one
// on the sill, one on the lintel and two up each side. Opening, each slides out past its own edge of the frame with a
// small twist, like an iris, and the four planes in `clip` cut off whatever has left the doorway.
const TWIST=.3,BLADE_T=.04;
function shutter(parent,w,h){
 const g=new T.Group();g.name='Lift_shutter';parent.add(g);
 const clip=[new T.Plane(),new T.Plane(),new T.Plane(),new T.Plane()];
 const m=[mats.door,mats.blade].map(m=>{const c=m.clone();c.clippingPlanes=clip;return c;});
 const P=[[-w/2,0],[w/2,0],[w/2,h/2],[w/2,h],[-w/2,h],[-w/2,h/2]],C=[0,h/2];
 const blades=P.map((a,i)=>{const b=P[(i+1)%6],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  // Out across this blade's edge, and how far the centre is from it.
  const out=a[1]===b[1]?[0,Math.sign(a[1]-C[1])]:[Math.sign(a[0]),0],reach=Math.abs(out[0]?w/2:h/2);
  const shape=new T.Shape([new T.Vector2(C[0]-mid[0],C[1]-mid[1]),new T.Vector2(a[0]-mid[0],a[1]-mid[1]),new T.Vector2(b[0]-mid[0],b[1]-mid[1])]);
  const geo=new ReplayGeometry("src/walk/lift-ride.js:2",T.ExtrudeGeometry,shape,{depth:BLADE_T,bevelEnabled:false});geo.translate(0,0,(i%2?.006:-.006)-BLADE_T/2);
  etchShutter(geo,mid,w,h);
  const mesh=new T.Mesh(geo,m[i%2]);mesh.name='Lift_door_blade';g.add(mesh);
  return {mesh,mid,out,travel:reach+Math.hypot(b[0]-a[0],b[1]-a[1])/2*Math.sin(TWIST)+.08};});
 // Shut, the blades lie still in the doorway: one merged mesh per material draws them, two draws instead of six
 // (a lift's shutters were over a hundred draws a frame). The blades themselves take over once it opens.
 // Shut, they lie inside the doorway, so the clipping planes cut nothing: the plain materials draw them, which every
 // lift shares (the feature batches can then draw the shut car doors of every shaft in view as one).
 const shut=[mats.door,mats.blade].map((material,k)=>{const parts=blades.filter((b,i)=>i%2===k).map(b=>new T.BufferGeometry().copy(b.mesh.geometry).translate(b.mid[0],b.mid[1],0));
  const mesh=new T.Mesh(mergeGeometries(parts),material);parts.forEach(p=>p.dispose());mesh.name='Lift_door_shut';g.add(mesh);return mesh;});
 const n=new T.Vector3(),q=new T.Vector3();
 // `merged`: another mesh draws this shutter while it is shut (a lift's landing doors, mergeLandings below).
 const api={group:g,shut,merged:false,isShut:true,
  // Lay the shutter on its doorway (sill middle `base`, `along` the doorway) and open it by `open`, 0 shut to 1 open.
  set(base,along,front,open){
   g.matrix.makeBasis(along,new T.Vector3(0,1,0),front).setPosition(base);g.matrixAutoUpdate=false;g.updateMatrixWorld(true);
   clip[0].setFromNormalAndCoplanarPoint(n.copy(along),q.copy(base).addScaledVector(along,-w/2));
   clip[1].setFromNormalAndCoplanarPoint(n.copy(along).negate(),q.copy(base).addScaledVector(along,w/2));
   clip[2].setFromNormalAndCoplanarPoint(n.set(0,1,0),base);clip[3].setFromNormalAndCoplanarPoint(n.set(0,-1,0),q.copy(base).setY(base.y+h));
   for(const b of blades){b.mesh.position.set(b.mid[0]+b.out[0]*b.travel*open,b.mid[1]+b.out[1]*b.travel*open,0);b.mesh.rotation.z=TWIST*open;}
   api.isShut=open<=0;for(const b of blades)b.mesh.visible=open>0;for(const o of shut)o.visible=api.isShut&&!api.merged;
   // Shut while another mesh draws it (merged), nothing in it draws: hidden, the scene walk skips it.
   g.visible=open<.999&&(open>0||!api.merged);
  }};
 return api;
}
// A lift's shut landing doors draw as one mesh per material down its whole shaft, one geometry group per unbroken run of
// shut stops, not two draws a stop (76 a frame at the open atrium); a stop's own shutter draws only while it opens.
// A doorway laid out mirror-wise (along, up and out make a left-handed basis) mirrors its blades; three turned such a
// shutter's faces back for it, so once its matrix is baked into the merged geometry, two corners of every triangle swap.
function unmirror(g,m){
 if(m.determinant()>=0)return g;
 if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t;}return g;}
 for(const a of Object.values(g.attributes)){const n=a.itemSize,v=a.array;for(let i=0;i+2<a.count;i+=3)for(let c=0;c<n;c++){const p=(i+1)*n+c,q=(i+2)*n+c,t=v[p];v[p]=v[q];v[q]=t;}}
 return g;
}
// Bridge the surround's 5 cm seam to the cab, keeping the shutter's full opening clear.
// The three trim pieces at every stop share one mesh per standard passenger shaft. Visual only.
function landingCasing(l){
 if(!/^(forward|aft)-(port|starboard)$/.test(l.spec.id))return;
 const parts=[],trim=.12,depth=.4;
 for(const s of l.stops){
  const basis=new T.Matrix4().makeBasis(s.along,new T.Vector3(0,1,0),s.frontOf).setPosition(s.base);
  const part=(w,h,x,y)=>{const g=new T.BoxGeometry(w,h,depth);g.translate(x,y,-.06);g.applyMatrix4(basis);parts.push(unmirror(g,basis));};
  for(const side of [-1,1])part(trim,DOOR_H,side*(s.width+trim)/2,DOOR_H/2);
  part(s.width+2*trim,trim,0,DOOR_H+trim/2);
 }
 const mesh=new T.Mesh(mergeGeometries(parts),mats.casing);parts.forEach(g=>g.dispose());
 mesh.name='Lift_landing_casing';mesh.userData.noCollide=true;l.root.add(mesh);
}
function mergeLandings(l){
 const meshes=[0,1].map(k=>{
  const parts=l.stops.map(({shutter:s})=>unmirror(s.shut[k].geometry.clone().applyMatrix4(s.group.matrix),s.group.matrix)),geometry=mergeGeometries(parts,true);parts.forEach(p=>p.dispose());
  // Shut, the blades lie inside the doorway, so its clipping planes cut nothing: the plain material draws them.
  const mesh=new T.Mesh(geometry,[k?mats.blade:mats.door]);mesh.name='Lift_doors_shut';mesh.matrixAutoUpdate=false;l.root.add(mesh);
  return {mesh,ranges:geometry.groups.map(g=>({start:g.start,count:g.count}))};
 });
 for(const s of l.stops){s.shutter.merged=true;for(const o of s.shutter.shut)o.visible=false;if(s.shutter.isShut)s.shutter.group.visible=false;}
 return {update(){
  for(const {mesh,ranges} of meshes){const groups=mesh.geometry.groups;groups.length=0;
   l.stops.forEach((s,i)=>{if(!s.shutter.isShut)return;const r=ranges[i],last=groups.at(-1);if(last&&last.start+last.count===r.start)last.count+=r.count;else groups.push({start:r.start,count:r.count,materialIndex:0});});
   mesh.visible=groups.length>0;}
 },
 // A mesh per material at each stop instead, shown while that stop is shut: the feature batches (main.public.js) draw
 // every shut stop in view, on every shaft, as one draw per material, where the shaft's mesh drew one per unbroken run
 // of shut stops. Without the batches each would be a draw of its own, so only with them.
 split(){
  if(meshes.some(({mesh})=>mesh.geometry.index))return this;
  const doors=l.stops.map(()=>[]);
  meshes.forEach(({mesh,ranges},k)=>{
   const g=mesh.geometry;l.root.remove(mesh);
   ranges.forEach((r,i)=>{const part=new T.BufferGeometry();for(const [name,a] of Object.entries(g.attributes))part.setAttribute(name,new T.BufferAttribute(a.array.slice(r.start*a.itemSize,(r.start+r.count)*a.itemSize),a.itemSize,a.normalized));
    const o=new T.Mesh(part,k?mats.blade:mats.door);o.name='Lift_door_stop_shut';o.matrixAutoUpdate=false;l.root.add(o);doors[i].push(o);});
   g.dispose();
  });
  const api={update(){l.stops.forEach((s,i)=>{for(const o of doors[i])o.visible=s.shutter.isShut;});}};
  api.update();return api;
 }};
}

export function createLifts(scene,colliders,turn=null){
 return buildInTurns(installLifts(scene,colliders),turn);
}
function* installLifts(scene,colliders){
 // One shared enamel and shutter sheet, including the two shutter batches.
 if(!mats.door)mats.door=mats.blade=shutterMaterial();
 yield;
 // Signs go on the walls before this lift's doors exist, so a ray finds the wall and not a door leaf.
 const signs=new T.Group();signs.name='Walk_lift_signs';scene.add(signs);
 const lifts=[];
 for(const spec of LIFTS){
  const {car:c}=spec,root=new T.Group();root.name='Walk_lift_'+spec.id;root.userData.keepLive=true;scene.add(root);
  // The car: floor, panelled walls, a lit roof and a control panel. A car opens on every face one of its stops uses
  // (the crown lift opens on its side at the fin platforms and at the front in the crown lounge). In the passenger lifts
  // the wall opposite the main doors is glass, so riders watch the decks (or the fin) go by.
  const car=new T.Group();root.add(car);
  const faceOf=d=>d.axis+d.sign,faces=[];
  for(const d of [spec.door,...spec.stops.map(s=>s.door).filter(Boolean)])if(!faces.some(f=>faceOf(f.door)===faceOf(d)))faces.push({door:d});
  boxMesh('Car_floor',[c.width,.2,c.depth],[0,-.1,0],mats.floor,car);
  boxMesh('Car_roof',[c.width,.12,c.depth],[0,c.height+.06,0],mats.roof,car);
  boxMesh('Car_light',[c.width*.6,.03,c.depth*.6],[0,c.height-.02,0],mats.glow,car);
  const glass=spec.id==='aft-service'?null:faceOf({axis:spec.door.axis,sign:-spec.door.sign}),tower=spec.id.startsWith('forward-');
  // A passenger car with a side wall opposite its glass (the aft cars) glazes the wall facing the ship too, so riders see out on both sides; Mars goes on the solid wall across from it.
  const side=!!glass&&!spec.id.startsWith('forward-')&&spec.door.axis==='z',glazed=a=>a===glass||tower&&a==='x-1'||side&&a==='x1';
  for(const [a,sg] of [['x',-1],['x',1],['z',-1],['z',1]]){if(faces.some(f=>faceOf(f.door)===a+sg))continue;const m=glazed(a+sg)?mats.glass:tower?mats.warm:mats.wall;
   if(a==='x')boxMesh('Car_wall',[.08,c.height,c.depth],[sg*(c.width/2-.04),c.height/2,0],m,car);else boxMesh('Car_wall',[c.width,c.height,.08],[0,c.height/2,sg*(c.depth/2-.04)],m,car);}
  // Mars fills most of a starfield wall, just in front of its inner face, facing `b`: opposite the crown lounge door on
  // the crown lift, where riders board it; on a side wall where the wall opposite the door is the glass.
  {const t=faces.at(-1).door,b=faceOf({axis:t.axis,sign:-t.sign})===glass?{axis:t.axis==='x'?'z':'x',sign:side?1:-1}:t;
   const across=b.axis==='x'?c.depth:c.width,mars=new T.Mesh(new ReplayGeometry("src/walk/lift-ride.js:3",T.CircleGeometry,Math.min(across,c.height)*.4,64),art());
   mars.name='Car_mars';mars.position.y=c.height*.52;mars.position[b.axis]=-b.sign*((b.axis==='x'?c.width:c.depth)/2-.085);
   mars.rotation.y=b.axis==='x'?b.sign*Math.PI/2:(b.sign>0?0:Math.PI);car.add(mars);
   // Its shader draws the disc where its geometry is: it says so (group-occlusion.js), so it hides with its lift.
   mars.geometry.computeBoundingBox();mars.userData.occlusionBox=mars.geometry.boundingBox.clone();}
  // The first car also paints the Mars map. Give the hall a turn
  // before attaching the gates and landing movers in their baked order.
  yield;
  // Car doors on each open face open with the landing doors; a gate mover closes the face while they're shut.
  for(const f of faces){
   const d=f.door;f.side=d.axis==='z'?new T.Vector3(1,0,0):new T.Vector3(0,0,1);f.front=d.axis==='z'?new T.Vector3(0,0,d.sign):new T.Vector3(d.sign,0,0);
   f.half=(d.axis==='z'?c.depth:c.width)/2-.06;
   f.shutter=shutter(root,d.width,c.height-.05);
   f.gate=colliders.addMover(spec.id+'_gate',boxTris(...(d.axis==='z'?[c.width,c.height,.06]:[.06,c.height,c.depth])));
  }
  const main=faces[0],panel=boxMesh('Car_panel',main.door.axis==='z'?[.24,.5,.05]:[.05,.5,.24],[0,0,0],mats.panel,car);
  panel.position.copy(main.side).multiplyScalar((main.door.axis==='z'?c.width:c.depth)/2-.35).addScaledVector(main.front,main.half-.06).setY(1.25);
  const display=liftDisplay();
  const landings=spec.stops.map(stop=>{
   const d=stop.door||spec.door,frontOf=d.axis==='z'?new T.Vector3(0,0,d.sign):new T.Vector3(d.sign,0,0),along=d.axis==='z'?new T.Vector3(1,0,0):new T.Vector3(0,0,1);
   const half=(d.axis==='z'?c.depth:c.width)/2,base=new T.Vector3(c.x,stop.y,c.z).addScaledVector(frontOf,half+.14),at={base,front:frontOf,along,width:d.width,jamb:d.jamb};
   landingSigns(signs,colliders,stop,at);liftDisplayMount(signs,colliders,display.material,at);
   return {d,frontOf,along,base,light:callLight(signs,colliders,at)};
  });
  const carMover=colliders.addMover(spec.id+'_car',carTriangles(spec,faces.map(f=>f.door)));
  // Landing doors: a shutter per stop, and two unseen leaves, each its own mover, that slide apart as it opens.
  const stops=spec.stops.map((stop,i)=>{
   const {d,frontOf,along,base,light}=landings[i];
   const leaves=[-1,1].map(s=>{
    const size=d.axis==='z'?[d.width/2,DOOR_H,LEAF_T]:[LEAF_T,DOOR_H,d.width/2];
    return {s,mover:colliders.addMover(spec.id+'_door',boxTris(...size))};
   });
   return {...stop,base,along,leaves,shutter:shutter(root,d.width,DOOR_H),light,callAt:base.clone().addScaledVector(frontOf,.9),width:d.width,frontOf,face:faceOf(d)};
  });
  const lift={spec,root,car,carMover,faces,faceOf,stops,display,...liftState(spec)};
  landingCasing(lift);place(lift);lift.landings=mergeLandings(lift);lift.landings.update();
  // One complete car and its leaves. No mover queue is open across turns.
  lifts.push(lift);yield;
 }
 function place(l){
  // Nothing to move while the car rests with its doors still.
  const key=`${l.y}|${l.doors}|${l.phase}|${l.at}|${[...l.calls]}`;if(l.placed===key)return;l.placed=key;
  const c=l.spec.car;l.car.position.set(c.x,l.y,c.z);l.car.updateMatrixWorld(true);
  l.carMover.place(new T.Matrix4().makeTranslation(c.x,l.y,c.z));
  const here=l.stops[l.at];
  for(const f of l.faces){
   const shut=l.phase!=='moving'&&here.face===l.faceOf(f.door)?1-l.doors:1;
   f.shutter.set(f.front.clone().multiplyScalar(f.half).add(l.car.position),f.side,f.front,1-shut);
   f.gate.enabled=shut>.5;const g=f.front.clone().multiplyScalar(f.half);f.gate.place(new T.Matrix4().makeTranslation(c.x+g.x,l.y,c.z+g.z));
  }
  l.stops.forEach((s,i)=>{const open=i===l.at&&l.phase!=='moving'?l.doors:0;
   s.light?.lit(l.calls.has(i));
   s.shutter.set(s.base,s.along,s.frontOf,open);
   for(const leaf of s.leaves){const p=s.base.clone().addScaledVector(s.along,leaf.s*(s.width/4+open*s.width/2*.98));leaf.mover.place(new T.Matrix4().makeTranslation(p.x,p.y,p.z));}
  });
  l.landings?.update();
 }
 const inside=(l,p)=>{const c=l.spec.car;return Math.abs(p.x-c.x)<c.width/2-.1&&Math.abs(p.z-c.z)<c.depth/2-.1&&p.y>l.y-.6&&p.y<l.y+1.2;};
 // The stop the car is at or passing.
 const level=l=>l.stops.reduce((b,s,i)=>Math.abs(s.y-l.y)<Math.abs(l.stops[b].y-l.y)?i:b,0);
 let walker=null;
 const rides={
  lifts,inside,signs,level,
  // Each lift's shut landing doors as a mesh per stop (mergeLandings' split), for the feature batches.
  splitLandings(){for(const l of lifts)l.landings=l.landings.split();},
  // Called with each call this page makes (the multiplayer link passes it to the server).
  onCall:null,
  // Send a lift to stop `index`; its call light there stays lit until the car arrives. `now`: chosen in the car.
  call(l,index,opts){callLift(l,index,opts);rides.onCall?.(l,index,opts);},
  // A lift's state as the server has it (multiplayer). The server's car is a little ahead of or behind this page's,
  // so close by on the way the page keeps stepping its own car (followLift); further off, its word moves the car and
  // whoever stands in it. Left behind, a rider 0.7 m under a car the server put higher stopped counting as aboard and
  // fell down the shaft (feedback-inbox #50, #52, #73-#75).
  apply(id,wire){
   const l=lifts.find(l=>l.spec.id===id);if(!l)return;
   const aboard=walker&&inside(l,walker.position),moved=followLift(l,wire);
   if(aboard&&moved){walker.position.y+=moved;walker.velocity.y=0;}
  },
  // Advance the cars and doors; `w` is the controller, carried along when standing in a moving car.
  update(dt,w){
   walker=w;
   for(const l of lifts){
    const riding=inside(l,walker.position),rose=stepLift(l,l.stops,dt);
    if(riding&&rose){walker.position.y+=rose;walker.velocity.y=0;}
    l.display.show(stopShort(l.stops[level(l)]),l.phase==='moving'?(l.stops[l.target].y>l.y?'up':'down'):'');
    place(l);
   }
  },
  // What the walker could use: a call button at a landing, or the panel inside a car.
  nearest(p){
   let best=null;
   for(const l of lifts){
    if(inside(l,p))return l.phase==='moving'?{lift:l,kind:'riding'}:{lift:l,kind:'inside',label:'Choose a deck'};
    l.stops.forEach((s,i)=>{const d=Math.hypot(p.x-s.callAt.x,p.z-s.callAt.z);
     if(d<2.2&&Math.abs(p.y-s.y)<.6&&(!best||d<best.d)&&!(i===l.at&&l.phase!=='moving'&&l.doors>0)){
      // Once called, the prompt follows the car until it arrives.
      const coming=l.calls.has(i),from=l.stops[level(l)];
      best=coming?{lift:l,kind:'waiting',stop:i,d,label:l.phase==='moving'?`Lift coming · ${from.deck?'Deck '+from.deck:from.label}`:'Lift coming'}:{lift:l,kind:'call',stop:i,d,label:'Call the lift'};
     }});
   }
   return best;
  },
  stopsOf:l=>l.stops.map((s,i)=>({index:i,label:stopLabel(s),here:i===l.at&&l.phase!=='moving',y:s.y})).sort((a,b)=>a.y-b.y),
 };
 return rides;
}
