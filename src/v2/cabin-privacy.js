import {CabinSight} from '../walk/cabin-sight.js';
import {atriumPrivacy} from './atrium-privacy.js';
import {setInstanceMatrixIfChanged} from '../walk/instance-matrix.js';
import {compactRenderGeometry} from './facade.js';
import * as T from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';import {contains} from '../plan/geometry-v2.js';
const frost=new T.MeshStandardMaterial({name:'V2_local_frost',color:0xe3e8e3,roughness:1,transparent:true,opacity:.94,side:T.DoubleSide,depthWrite:false});frost.forceSinglePass=true;
export function cabinPrivacy(ship,scene,all,templateFor){const byId=new Map(all.map(c=>[c.id,c])),clear=new Set(),cells=new Map(),doors=new Map(),podDoors=new Map(),moving=new Map(),root=new T.Group(),batches=new Map(),entries=new Map();root.name='V2_local_privacy';root.userData.noCollide=true;scene.add(root);
 ship.inside.traverse(o=>{if(!o.isInstancedMesh||!o.userData.cabinIds)return;const target=o.name==='Cabin_v2_ensuite-door'?podDoors:/^Cabin_v2_door(?:-|$)/.test(o.name)?doors:null;if(target)o.userData.cabinIds.forEach((id,i)=>(target.get(id)||target.set(id,[]).get(id)).push({o,i,side:o.userData.doorSide}));});
 for(const c of all){c.inverse=c.matrix.clone().invert();const b=c.polygon?new T.Box3().setFromPoints(c.polygon.map(([x,z])=>new T.Vector3(x,c.y,z))):new T.Box3(new T.Vector3(-1.59,0,-3.7),new T.Vector3(1.59,3.4,3.7)).applyMatrix4(c.matrix);for(let x=Math.floor(b.min.x/8);x<=Math.floor(b.max.x/8);x++)for(let z=Math.floor(b.min.z/8);z<=Math.floor(b.max.z/8);z++){const k=x+','+z;(cells.get(k)||cells.set(k,[]).get(k)).push(c);}const key=[c.key,c.side,c.y].join('|');(batches.get(key)||batches.set(key,{c,list:[]}).get(key)).list.push(c);}
 for(const {c,list}of batches.values()){const groups=new Map();for(const child of templateFor(c).children){if(child.name.includes('manifestation'))continue;child.updateMatrix();const side=child.userData.role?.includes('left')?-1:child.userData.role?.includes('right')?1:0,g=compactRenderGeometry(child.geometry).applyMatrix4(child.matrix).translate(0,0,-c.side*.075);(groups.get(side)||groups.set(side,[]).get(side)).push(g);}for(const[side,geos]of groups){if(!geos.length)continue;const merged=mergeGeometries(geos),o=new T.InstancedMesh(merged,frost,list.length);o.name='V2_default_cabin_frost';o.userData={noCollide:true,privacy:true,y:c.y,doorSide:side};list.forEach((item,i)=>{o.setMatrixAt(i,item.matrix);(entries.get(item.id)||entries.set(item.id,[]).get(item.id)).push({o,i,side});});o.computeBoundingBox();o.computeBoundingSphere();root.add(o);geos.forEach(g=>g.dispose());}}
 const set=(id,slide=0)=>{const c=byId.get(id);for(const e of entries.get(id)||[]){const m=c.matrix.clone();if(clear.has(id))m.scale(new T.Vector3(0,0,0));else if(e.side)m.multiply(new T.Matrix4().makeTranslation(e.side*.62*slide,0,0));setInstanceMatrixIfChanged(e.o,e.i,m);}};
 const inside=p=>(cells.get(Math.floor(p.x/8)+','+Math.floor(p.z/8))||[]).find(c=>Math.abs(p.y-c.y)<.7&&(c.polygon?contains(c.polygon,[p.x,p.z]):(()=>{const q=p.clone().applyMatrix4(c.inverse);return Math.abs(q.x)<1.59&&Math.abs(q.z)<3.7;})()));
 const atrium=atriumPrivacy(root,frost);
 let sight;
 // The desktop view clip reuses the privacy index in residential rows.
 // Look one half-street past a cell edge. The original cabin box may end
 // before the centre of the widened passage. This selects a submission
 // path only. The clip itself still has to prove every omitted range.
 const halfStreet=3.1;
 function inRow(p){
  const right=Math.floor((p.x+halfStreet)/8),far=Math.floor((p.z+halfStreet)/8);
  for(let i=Math.floor((p.x-halfStreet)/8);i<=right;i++){
   for(let j=Math.floor((p.z-halfStreet)/8);j<=far;j++){
    const near=cells.get(i+','+j);
    if(!near)continue;
    for(const c of near){
     if(Math.abs(c.y-p.y)>1.6||!c.id.startsWith('N'))continue;
     const m=c.inverse.elements;
     if(Math.abs(m[0]*p.x+m[8]*p.z+m[12])>1.73)continue;
     // Inverse metres along the fitted cabin. A front can be retracted
     // independently of its opposite neighbour. Retain the window bay.
     const z=(m[2]*p.x+m[10]*p.z+m[14])*c.side;
     if(z>=-3.7?z<=3.72+halfStreet*Math.hypot(m[2],m[10]):
      c.polygon&&contains(c.polygon,[p.x,p.z]))return true;
    }
   }
  }
  return false;
 }
 return{root,inRow,enableSight(){return sight??=new CabinSight(all,moving,clear);},isFrosted:id=>byId.has(id)&&!clear.has(id),toggle(id){if(!byId.has(id))throw Error('Unknown cabin '+id);
  const closed=clear.has(id);
  if(closed)clear.delete(id);else clear.add(id);
  set(id,moving.get(id)||0);
  atrium.set(byId.get(id),closed);
  return closed;
 },inside,near(p){const c=inside(p);if(!c)return null;const q=p.clone().applyMatrix4(c.inverse);if(c.side*q.z<1.85)return null;return{kind:'cabin-glass',cabin:c.id,label:(clear.has(c.id)?'Frost':'Clear')+
  (atrium.has(c.id)||clear.has(c.id)&&c.key.endsWith('-atrium')?' cabin glass':' corridor glass')};},update(p,lens,showBand){
  // The fixed tracks belong to the corridor shell. Keep those on the
  // same deck interval as the door, including halfway up a stair. The
  // moving and clearable glass keeps its own, wider reach.
  for(const o of root.children){
   const {y,fixedTrack}=o.userData;
   o.visible=fixedTrack&&showBand?showBand(y-.14,y+3.5,p.y):Math.abs(y-p.y)<6;
  }
  const near=cells.get(Math.floor(p.x/8)+','+Math.floor(p.z/8))||[],active=new Set();for(const c of near){if(Math.abs(c.y-p.y)>.8)continue;const q=p.clone().applyMatrix4(c.inverse);if(Math.hypot(q.x,q.z-c.side*3.7175)<1.1)active.add(c.id);}for(const id of new Set([...moving.keys(),...active])){const c=byId.get(id),old=moving.get(id)||0,next=active.has(id)||old===1&&sight?.through(c,p,lens)?1:old*.75,slide=next<.005?0:next;if(slide)moving.set(id,slide);else moving.delete(id);for(const d of doors.get(id)||[]){const index=d.o.userData.currentCabinIds?.indexOf(id)??d.i;if(index<0)continue;setInstanceMatrixIfChanged(d.o,index,c.matrix.clone().multiply(new T.Matrix4().makeTranslation(d.side*.62*slide,0,0)));}set(id,slide);}for(const c of near){if(Math.abs(c.y-p.y)>.8)continue;const q=p.clone().applyMatrix4(c.inverse),sign=c.side,open=Math.hypot(q.x-1.015,q.z-sign*1.48)<1.25?1:0,hinge=new T.Vector3(.48,0,sign*1.48),m=c.matrix.clone().multiply(new T.Matrix4().makeTranslation(...hinge.toArray())).multiply(new T.Matrix4().makeRotationY(-sign*Math.PI/2*open)).multiply(new T.Matrix4().makeTranslation(...hinge.clone().negate().toArray()));for(const d of podDoors.get(c.id)||[]){const index=d.o.userData.currentCabinIds?.indexOf(c.id)??d.i;if(index<0)continue;setInstanceMatrixIfChanged(d.o,index,m);}}},snapshot:()=>all.filter(c=>!clear.has(c.id)).map(c=>c.id)};
}
