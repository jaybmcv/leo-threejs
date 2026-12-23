import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import layout from '../plan/selected-layout.js';

// Each visitor's page moves its own hatch leaves. The leaves stay clear of the
// cabin's existing collision so even a stopped update leaves the doorway passable.
// The casing covers the stern panel edge from inside the original doorway plane.
export const HALF=.9,CASING=.09,DEEP=.15,CASING_SETBACK=.015,SHOULDER_HEIGHT=2.74;
const HEAD=.12;
export const HEIGHT=SHOULDER_HEIGHT-HEAD;
const LEAF=.075,LEAF_AT=.14;
// How far from the doorway a cat opens it: along the wall, out into the walkway, and in among the seats. A moving cat
// opens it that much earlier (its speed times the time a leaf takes), so a run still finds the way open.
export const REACH={along:1.5,outside:3.2,inside:2.4,above:2.5},HOLD=.8,OPEN_TIME=.45,CLOSE_TIME=.7,SLIDE=HALF*1.05;
const casingMaterial=new T.MeshStandardMaterial({name:'V2_shuttle_door_casing',color:0x354550,roughness:.68,metalness:.25});
const leafMaterial=new T.MeshStandardMaterial({name:'V2_shuttle_door_leaf',vertexColors:true,roughness:.59,metalness:.25});
const ease=t=>t*t*(3-2*t);
// The doorways: the cabin's near end, where its wall is left open (model.js), with the way into the cabin.
export function shuttleDoorways(shuttles=layout.shuttles){const out=[];
 for(const s of shuttles){if(!s.hullEnvelope)continue;
  const a=s.polygon[3],b=s.polygon[0],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<1)continue;
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
  // Local x runs along the wall, local z into the cabin.
  let yaw=Math.atan2(-uz,ux);if((-uz)*(s.center[0]-m[0])+ux*(s.center[2]-m[1])<0)yaw+=Math.PI;
  out.push({id:s.id,deck:s.deck,x:m[0],y:s.y,z:m[1],yaw});}
 return out;}
export function createShuttleDoors(toBand,doorways=shuttleDoorways()){
 if(!doorways.length)return null;
 const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
 const withoutJoint=g=>{const p=g.attributes.position,ix=g.index,keep=[];for(let i=0;i<ix.count;i+=3){const ids=[0,1,2].map(k=>ix.getX(i+k));if(!ids.every(id=>Math.abs(p.getY(id)-HEIGHT)<1e-6))keep.push(...ids);}g.setIndex(keep);g.clearGroups();return g;};
 // Keep the frame and both leaves below the shoulder where the hull slopes back.
 const jambs=[-1,1].map(s=>withoutJoint(box(CASING,HEIGHT+.02,DEEP,s*(HALF+CASING/2),HEIGHT/2-.01,0))),head=withoutJoint(box(HALF*2+CASING*2,HEAD,DEEP,0,HEIGHT+HEAD/2,0)),under=new T.PlaneGeometry(HALF*2,DEEP).rotateX(Math.PI/2).translate(0,HEIGHT,0),frame=mergeGeometries([...jambs,head,under]);
 frame.translate(0,0,DEEP/2+CASING_SETBACK);[...jambs,head,under].forEach(g=>g.dispose());
 const w=HALF+.03,doors=[],decks=new Map(),m4=new T.Matrix4();
 const paint=(g,hex)=>{const c=new T.Color(hex),rgb=[];for(let i=0;i<g.attributes.position.count;i++)rgb.push(c.r,c.g,c.b);g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g;};
 const leafGeos=[-1,1].map(s=>{
  const pieces=[paint(box(w,HEIGHT-.02,LEAF,0,HEIGHT/2,0),0x687d88)];
  for(const face of [-1,1]){
   pieces.push(paint(box(.73,1.68,.018,0,1.32,face*.04),0xadbac0));
   pieces.push(paint(box(.72,.16,.023,0,.86,face*.043),0x455963));
   pieces.push(paint(box(.078,.39,.025,-s*.30,1.46,face*.047),0xe9b832));
  }
  const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());return g;
 });
 for(const d of doorways){
  let deck=decks.get(d.y);
  if(!deck){const group=new T.Group();group.name='V2_shuttle_doors';group.position.y=d.y;decks.set(d.y,deck={group,parts:[]});}
  m4.makeRotationY(d.yaw).setPosition(d.x,0,d.z);deck.parts.push(frame.clone().applyMatrix4(m4));
  const root=new T.Group();root.name='V2_shuttle_door_'+d.id;root.position.set(d.x,0,d.z);root.rotation.y=d.yaw;
  const leaves=[-1,1].map((s,i)=>{const o=new T.Mesh(leafGeos[i],leafMaterial);o.name='V2_shuttle_door_leaf';o.userData.noCollide=true;o.position.set(s*w/2,0,LEAF_AT);root.add(o);return {o,s};});
  deck.group.add(root);doors.push({...d,root,leaves,open:0,target:0,hold:0,cos:Math.cos(d.yaw),sin:Math.sin(d.yaw)});
 }
 frame.dispose();
 for(const {group,parts} of decks.values()){
  const casing=new T.Mesh(mergeGeometries(parts),casingMaterial);casing.name='V2_shuttle_door_casings';casing.userData.noCollide=true;group.add(casing);
  parts.forEach(g=>g.dispose());toBand(group);
 }
 let broken=false;
 const place=d=>{const e=ease(d.open);for(const {o,s} of d.leaves)o.position.x=s*(w/2+SLIDE*e)};
 let lastX=NaN,lastZ=NaN;
 const inside=(d,p,ahead)=>{const dx=p.x-d.x,dz=p.z-d.z,lx=dx*d.cos-dz*d.sin,lz=dx*d.sin+dz*d.cos;
  return Math.abs(p.y-d.y)<REACH.above&&Math.abs(lx)<REACH.along+ahead&&lz>-REACH.outside-ahead&&lz<REACH.inside+ahead;};
 return {doors,
  // Steps every doorway. Only doorways with the cat near, or still moving, do any work.
  update(dt,p){if(broken)return;try{
   // Speed from the last frame; a jump of several metres is a teleport or a fall, not walking.
   const step=Math.hypot(p.x-lastX,p.z-lastZ),ahead=dt>0&&step<4?Math.min(12,step/dt)*OPEN_TIME:0;lastX=p.x;lastZ=p.z;
   for(const d of doors){const near=inside(d,p,ahead);
    if(near){d.hold=HOLD;d.target=1;}else if(d.hold>0){d.hold-=dt;if(d.hold<=0)d.target=0;}
    if(d.open===d.target)continue;
    const step=dt/(d.target?OPEN_TIME:CLOSE_TIME);d.open=d.target?Math.min(1,d.open+step):Math.max(0,d.open-step);place(d);}
  }catch(e){broken=true;for(const d of doors)d.root.visible=false;console.warn('shuttle doors stopped',e);}},
  get broken(){return broken;},
  // The doorways' state for tests: 0 shut to 1 wide.
  state(){return doors.map(d=>({id:d.id,open:d.open,target:d.target}));}};
}
