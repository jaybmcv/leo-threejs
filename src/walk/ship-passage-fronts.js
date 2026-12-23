import {buildInTurns} from '../v2/yield-to-page.js';
import * as T from 'three';
import plan from '../plan/desktop-passage-data.json' with {type:'json'};
// Some original outer and triple-height rooms were batched by envelope before
// the room-owner metadata was recorded. Identify their real planar frontages.
const byId=new Map(plan.rooms.map(r=>[r.id,r])),fronts=[];
function side(id,n,span){const r=byId.get(id),x=r.b[n],dist=r.cut[n]*(n?-1:1),y=-43.7+4*r.d;
 fronts.push({id,x,dist,y,top:y+(r.d===17?11.2:3.84),z0:span?.[0]??r.b[2]-3,z1:span?.[1]??r.b[3]+3});}
side('d04-control-8',0);side('d16-new-1',1);side('d16-new-2',1);side('d20-planning-aft',1);side('d20-recovery-aft',1);
for(let j=1;j<=10;j++)for(const n of [0,1]){const id='commons-'+j;if(byId.get(id)?.cut[n]>0)side(id,n);}

export function fitLooseFronts(ship){
 const commit=buildInTurns(looseFrontSteps(ship));
 return ()=>buildInTurns(commit());
}
export function* looseFrontSteps(ship){
 const edits=new Map(),draw=new Set(),coll=new Set(),bounds=new T.Box3(),report={drawTriangles:0,collisionTriangles:0,groundTriangles:0};
 const record=(p,i,X)=>{let a=edits.get(p.array);if(!a){a={p,v:new Map()};edits.set(p.array,a);}a.v.set(i,X);};
 const shape=(g,d,F,how)=>{const p=g.attributes.position,ix=g.index,indices=[0,1,2].map(k=>ix?ix.getX(d*3+k):d*3+k),xs=indices.map(i=>p.getX(i)),ys=indices.map(i=>p.getY(i)),zs=indices.map(i=>p.getZ(i));
  let count=0;for(const s of F){const X=s.x;if(Math.min(...ys)<s.y-.071||Math.max(...ys)>s.top+.15||Math.max(...zs)<s.z0||Math.min(...zs)>s.z1)continue;
   const edge=xs.map(x=>Math.abs(x-X)<=.135),planar=edge.every(Boolean);
   // Only the authored room shells can have a second, attached face stretched
   // to its shifted corner. Never drag the ship pressure skin across a room.
   if(!planar&&!(how==='attached'&&edge.some(Boolean)))continue;
   for(let j=0;j<3;j++)if(edge[j]){record(p,indices[j],xs[j]+s.dist);count++;}}
  return count>0;};
 const seen=new Set();
 for(const band of ship.v2PreparedBake.bands.values())for(const o of band.children){const g=o.geometry,rs=g?.userData.preparedRanges;if(!rs?.length||o.isInstancedMesh||seen.has(g))continue;seen.add(g);
  const F=fronts.filter(s=>!g.boundingBox||s.x>=g.boundingBox.min.x-.2&&s.x<=g.boundingBox.max.x+.2&&s.y<=g.boundingBox.max.y+.08&&s.top>=g.boundingBox.min.y-.15&&s.z0<=g.boundingBox.max.z&&s.z1>=g.boundingBox.min.z);if(!F.length)continue;
  for(const r of rs){const roomSurface=r.userData?.batchedEnvelope||r.name==='V2_retired_clubhouse_lift_wall';
   if(!roomSurface)continue;const how=/ceiling|floor|side_wall|entry_return/i.test(r.finish||r.name)?'attached':'plane';for(let i=r.start,end=i+r.count;i<end;i++)if(shape(g,i,F,how)){report.drawTriangles++;draw.add(g);}}
 }
 function* scan(col,scope){if(!col)return;for(const b of col.bands.values()){
   yield;const g=b.geometry;for(const s of fronts){
   bounds.min.set(s.x-.14,s.y-.071,s.z0);bounds.max.set(s.x+.14,s.top+.15,s.z1);
   if(g.boundingBox&&!bounds.intersectsBox(g.boundingBox))continue;
   b.bvh.shapecast({intersectsBounds:q=>q.intersectsBox(bounds),intersectsTriangle:(_,i)=>{if(shape(g,i,[s],'plane')){report[scope]++;coll.add(b);}return false;}});}
  }yield* scan(col.v2Ground,'groundTriangles');}
 yield* scan(ship.v2PreparedColliders,'collisionTriangles');
 return function* commit(){for(const {p,v}of edits.values()){for(const [i,x]of v)p.setX(i,x);p.needsUpdate=true;}for(const g of draw){if(g.boundingBox)g.boundingBox.expandByScalar(3.1);if(g.boundingSphere)g.boundingSphere.radius+=3.1;}for(const b of coll){yield;b.bvh.refit();if(b.geometry.boundingBox)b.geometry.boundingBox.expandByScalar(3.1);}return report;};
}
