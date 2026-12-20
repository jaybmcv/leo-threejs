import {joinBridgeLining} from '../src/walk/bridge-lining.js';
// Read geometry and collision from the same prepared ship. No separate
// surface dump, asset path of a review checkout or browser required.
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {preparedManifest,preparedArrayReader} from './prepared-patch-v2.mjs';
import {Colliders} from '../src/walk/collision.js';
import {fitBridgeLaminate} from '../src/walk/bridge-laminate.js';
import {removeBridgeReturns} from '../src/walk/ship-bridge-returns.js';

// node scripts/check-bridge-window-returns.mjs [prepared-world-dir] [report.json]
const dir=process.argv[2]||'output/leo-interior-v02/prepared-walk';
const output=process.argv[3];
if(output)assert(/\.json$/i.test(output),'expected a .json path for the optional ray report');
const world=await preparedManifest(dir),read=preparedArrayReader(world,dir);
const col=new Colliders(),bands=new Map(),surfaces=[];
const material=new T.MeshBasicMaterial({side:T.DoubleSide});
const bridgeBox=new T.Box3(new T.Vector3(140,34,-42),new T.Vector3(234,55,42));
// Preserve the shared vertex pools just as prepared-codec does.
const shared=new Map();
async function attribute(i){
 if(!shared.has(i))shared.set(i,await read(i));
 return shared.get(i);
}
async function geometry(g){
 const out=new T.BufferGeometry(),a=g.attributes.position;
 out.setAttribute('position',new T.BufferAttribute(await attribute(a.array),3,a.normalized));
 const n=g.attributes.normal;
 if(n)out.setAttribute('normal',new T.BufferAttribute(await attribute(n.array),3,n.normalized));
 if(g.index!=null)out.setIndex(new T.BufferAttribute(await read(g.index),1));
 if(g.bounds)out.boundingBox=new T.Box3(...g.bounds.map(v=>new T.Vector3(...v)));
 return out;
}
for(const [k,b] of world.bands){
 const group=new T.Group();
 for(const n of b.nodes){
  if(n.instanceMatrix!=null)continue;
  const source=world.geometries[n.geometry],rs=source?.userData?.preparedRanges;
  if(!rs?.some(r=>r.owner?.room==='d20-bridge-9'||r.finish==='V2_hull_room_entry_returns'))continue;
  const matrix=new T.Matrix4().fromArray(n.matrixWorld);
  if(source.bounds&&!new T.Box3(...source.bounds.map(p=>new T.Vector3(...p))).applyMatrix4(matrix).intersectsBox(bridgeBox))continue;
  const g=await geometry(source);
  g.userData.preparedRanges=rs;
  const o=new T.Mesh(g,material);
  o.matrixAutoUpdate=false;o.matrix.copy(matrix);group.add(o);surfaces.push(o);
 }
 if(group.children.length){group.updateMatrixWorld(true);bands.set(k,group);}
}
for(const [k,row] of world.colliders.bands){
 const src=world.geometries[row.geometry];
 if(src.bounds&&!new T.Box3(...src.bounds.map(p=>new T.Vector3(...p))).intersectsBox(bridgeBox))continue;
 const g=await geometry(src),roots=[];
 for(const id of row.roots){
  const bytes=await read(id);roots.push(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 }
 const bvh=MeshBVH.deserialize({
  version:row.version,roots,index:row.index==null?null:await read(row.index),
  indirectBuffer:row.indirect==null?null:await read(row.indirect)
 },g,{setIndex:false});
 if(row.windowFlags!=null)bvh.leoWindowFlags=await read(row.windowFlags);
 col.bands.set(k,{band:k,bvh,geometry:g});
}
assert(surfaces.length&&col.bands.size,'missing prepared bridge geometry');
const camera=new T.PerspectiveCamera(62,1000/620,.05,250);
camera.position.fromArray([179.08632077604065,37.927499237060545,-11.08335900445508]);
const h=134*Math.PI/180,a=25*Math.PI/180;
camera.lookAt(camera.position.clone().add(new T.Vector3(Math.sin(h)*Math.cos(a),Math.sin(a),Math.cos(h)*Math.cos(a))));
camera.updateMatrixWorld(true);
const pixels=[[314,544],[327,523],[332,512],[341,502],[358,485],[378,476],[385,467],[395,460],
 [420,455],[268,575],[254,601],[325,544],[335,544],[320,534],[380,450],[262,567]];
function shoot(){
 return pixels.map(([x,y])=>{
  const ray=new T.Raycaster();
  ray.setFromCamera(new T.Vector2(x/1000*2-1,1-2*y/620),camera);
  const hit=ray.intersectObjects(surfaces,false).slice(0,2).map(v=>{
   const range=v.object.geometry.userData.preparedRanges.find(r=>v.faceIndex>=r.start&&v.faceIndex<r.start+r.count);
   return [range?.name,range?.finish,v.point.toArray().map(q=>+q.toFixed(3)),v.face.normal.toArray().map(q=>+q.toFixed(3))];
  });
  const phys=col.raycast(ray.ray,45);
  return {screen:[x,y],hit,collision:phys?.point.toArray()};
 });
}
const before=shoot(),report=removeBridgeReturns({bands},col),after=shoot();
if(output)await writeFile(output,JSON.stringify({before,after,report},null,2)+'\n');
assert(report.drawTriangles>0&&report.collisionTriangles>0,'expected both the visible and solid returns to be trimmed');
let tests=0;
for(let j=0;j<before.length;j++){
 if(before[j].hit[0]?.[1]!=='V2_hull_room_entry_returns'){
  // Two adjacent rays straddle the return. Keep the lining on both sides.
  assert.deepEqual(after[j],before[j],`control at ${pixels[j]} changed`);
  continue;
 }
 tests++;
 assert.equal(after[j].hit[0]?.[1],before[j].hit[1]?.[1]);
 assert.equal(after[j].hit[0]?.[1],'V2_hull_room_hull_wall');
 const visible=new T.Vector3(...after[j].hit[0][2]),solid=new T.Vector3(...after[j].collision);
 assert(visible.distanceTo(solid)<.002,`lining and collision disagree at ${pixels[j]}`);
 assert(Math.abs(after[j].collision[0]-186.38)>.018);
}
assert.equal(tests,14,'expected 14 rays through the wedge and two controls');
console.log(tests,'wedge rays replaced with original curved lining',report);

// The centre rail used to show pinholes and long cracks in reflection at
// grazing incidence. Shoot both shoulders across the middle of the pane.
// Do not reorganise the prepared meshes when constructing the test BVH.
const centre=r=>r.owner?.component==='d20-bridge-9--head'&&r.name==='V2_hull_batch_d20_V2_prototype_hull_glass';
const paneMeshes=surfaces.filter(o=>o.geometry.userData.preparedRanges.some(centre));
function pinholes(){
 const tests=paneMeshes.map(o=>{
  const g=o.geometry;
  const temp=new T.BufferGeometry();
  temp.setAttribute('position',g.attributes.position);
  temp.setIndex(g.index.clone());
  return new MeshBVH(temp);
 });
 const ray=new T.Ray();
 let holes=0,shots=0;
 for(const side of [-1,1]){
  ray.origin.set(194.4,37.927,side*2.2);
  for(let y=50;y<=360;y+=12)for(let x=0;x<780;x++){
   ray.direction.set(1,(450-y-.5)/749,side*(x+.5-800)/749).normalize();
   if(!tests.some(b=>b.raycastFirst(ray,T.DoubleSide,0,12)))holes++;
   shots++;
  }
 }
 return {holes,shots};
}
const tallPane=paneMeshes.some(({geometry:g})=>g.userData.preparedRanges.some(r=>{
 if(!centre(r))return false;
 const p=g.attributes.position;
 for(let j=r.start*3;j<(r.start+r.count)*3;j++){
  const i=g.index.getX(j);
  if(p.getY(i)>42.6&&Math.abs(p.getZ(i))<7.4&&p.getX(i)>188.9)return true;
 }
 return false;
}));
if(tallPane){
 const old=pinholes();
 const collision=[...col.bands.values()].map(b=>b.bvh.geometry);
 const count=fitBridgeLaminate({bands},col);
 assert(count>0,'centre pane not found');
 for(const o of paneMeshes){
  let at=0;
  for(const r of o.geometry.userData.preparedRanges){
   assert.equal(r.start,at,'gap in glass ownership');at+=r.count;
  }
  assert.equal(at*3,o.geometry.index.count);
 }
 let i=0;
 for(const band of col.bands.values())assert.equal(band.bvh.geometry,collision[i++]);
 const current=pinholes();
 assert.equal(current.holes,0,'open seam in bridge optics');
 console.log('Reflected rail',old.shots,'rays, misses',old.holes,'→',current.holes,'on',count,'laminate triangles');
}

// Survey five solid strips at the port shoulder and the bank of slots.
// At a T joint the underlying colour might still be paper, so count rays
// through the actual lining, not just the final pixels.
function liningRays(){
 const pools=new Map(),ray=new T.Raycaster();
 for(const o of surfaces){
  const g=o.geometry,p=g.attributes.position;
  for(const r of g.userData.preparedRanges){
   if(r.owner?.room!=='d20-bridge-9'||r.finish!=='V2_hull_room_hull_wall')continue;
   let pool=pools.get(p.array);
   if(!pool)pools.set(p.array,pool={p,ids:[]});
   for(let i=r.start*3,end=i+r.count*3;i<end;i++)pool.ids.push(g.index.getX(i));
  }
 }
 const walls=Array.from(pools.values(),({p,ids})=>{
  const g=new T.BufferGeometry();g.setAttribute('position',p);g.setIndex(ids);return new MeshBVH(g);
 });
 const eye=new T.PerspectiveCamera(62,16/9,.05,250),uv=new T.Vector2();
 let holes=0,shots=0;
 for(const [x,z,yaw,pitch,u0,v0,w,h] of [
  [176,-22.2,38,10,612,283,208,26],
  [176,22.2,142,10,780,283,208,26],
  [172.41,-25.3,-155,3,660,2,98,70],
  [164.12,-36.44,160,-1,782,135,139,35],
  [172.56,-25.31,86,6,815,3,66,59]
 ]){
  const y=yaw*Math.PI/180,a=pitch*Math.PI/180;
  eye.position.set(x+.12*Math.sin(y),37.9275,z+.12*Math.cos(y));
  eye.lookAt(eye.position.clone().add(new T.Vector3(Math.sin(y)*Math.cos(a),Math.sin(a),Math.cos(y)*Math.cos(a))));
  eye.updateMatrixWorld();
  for(let v=v0+.25;v<v0+h;v+=.5)for(let u=u0+.25;u<u0+w;u+=.5){
   ray.setFromCamera(uv.set(u/800-1,1-v/450),eye);
   if(!walls.some(b=>b.raycastFirst(ray.ray,T.DoubleSide,0,48)))holes++;
   shots++;
  }
 }
 return {shots,holes};
}
if(tallPane){
 const old=liningRays();
 const lining=joinBridgeLining({bands}),current=liningRays();
 console.log('Bridge liner',old.shots,'rays, misses',old.holes,'→',current.holes,lining);
 assert.equal(current.holes,0,'open shoulder lining');
}
