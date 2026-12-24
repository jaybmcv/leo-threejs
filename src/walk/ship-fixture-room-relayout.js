import {buildInTurns} from '../v2/yield-to-page.js';
import * as T from 'three';
import {ARENA,ARENA_RESIDENT,GALLEY,changeFor,changePoint,sourceSeatChange,entranceCollision} from '../plan/ship-room-relayout.js';
export function applyDesktopRoomRelayout(loaded,layout,turn=null){
 return buildInTurns(realignment(loaded,layout),turn);
}
function* realignment(loaded,layout){
 const ship=loaded.ship,rooms=new Map(layout.rooms.filter(r=>r.id===ARENA||r.id===GALLEY).map(r=>[r.id,r])),edits=new Map(),directions=new Map(),render=new Set(),collided=new Set(),report={visual:{},collision:{},ground:{},seats:0};
 const raised=new Set();
 const mark=(map,a,index,op)=>{let keys=map.get(a);if(!keys){keys=new Map();map.set(a,keys);}keys.set(index,op);};
 function* transform(g,rs,scope,isCollision=false){
  const p=g.attributes.position,n=g.attributes.normal,ix=g.index;let changed=false,riseOnly=true;
  for(const r of rs||[]){const [id,part]=String(r.patchOwner||r.owner||'').split('|'),loose=isCollision&&id==='feature:mudwater',room=rooms.get(loose?ARENA:id);if(!room||!loose&&part!=='source')continue;
   const o=room.center;
   for(let j=r.start*3,hi=(r.start+r.count)*3;j<hi;j+=3){
    if(((j-r.start*3)%12288)===0)yield;
    const idx=[0,1,2].map(i=>ix?ix.getX(j+i):j+i),first=idx[0];if(loose&&(Math.abs(p.getY(first)-o[1]-1.5)>1.56||p.getX(first)-o[0]<-32.84||p.getX(first)-o[0]>-25.99||Math.abs(p.getZ(first)-o[2])>2.30))continue;const pts=idx.map(k=>[p.getX(k)-o[0],p.getY(k)-o[1],p.getZ(k)-o[2]]),lo=[0,1,2].map(k=>Math.min(...pts.map(t=>t[k]))),mx=[0,1,2].map(k=>Math.max(...pts.map(t=>t[k]))),c=[0,1,2].map(k=>(pts[0][k]+pts[1][k]+pts[2][k])/3),op=loose?entranceCollision(lo,mx):changeFor(id,r.name,c,lo,mx,isCollision);if(!op)continue;
    if(op!=='upperStep')riseOnly=false;
    for(const k of idx){const t=changePoint([p.getX(k)-o[0],p.getY(k)-o[1],p.getZ(k)-o[2]],op);mark(edits,p,k,[o[0]+t[0],o[1]+t[1],o[2]+t[2]]);if(['turn','entrance','standee'].includes(op)&&n)mark(directions,n,k,[n.getZ(k),n.getY(k),-n.getX(k)]);}report[scope][op]=(report[scope][op]||0)+1;changed=true;}
  }
  if(changed&&!isCollision)(riseOnly?raised:render).add(g);return changed;
 };
 for(const band of ship.v2PreparedBake.bands.values())for(const m of band.children)if(m.geometry?.userData.preparedRanges){
  yield* transform(m.geometry,m.geometry.userData.preparedRanges,'visual');
  yield;
 }
 function* collision(col,md,scope){if(!col||!md)return;for(const [k,d] of md.bands){if(![2,3,15,16].includes(k))continue;const b=col.bands.get(k);if(b&&(yield* transform(b.geometry,d.ownerSpans,scope,true)))collided.add(b);yield;}
 }
 const col=ship.v2PreparedColliders;
 yield* collision(col,loaded.manifest.colliders,'collision');
 yield* collision(col?.v2Ground,loaded.manifest.colliders.ground,'ground');
 // Ground, general collision and render attributes can represent the same pooled array.
 // Each target was calculated before any mutation, so shared vertices move exactly once.
 for(const m of [edits,directions])for(const [a,keys] of m){for(const [k,v] of keys)a.setXYZ(k,...v);a.needsUpdate=true;}
 for(const g of render){if(g.boundingBox)g.boundingBox.expandByScalar(31);if(g.boundingSphere)g.boundingSphere.radius+=31;}
 // Body batches share bounds with the theatre. Enclose the original
 // and raised bounds without the broad margin for the full room turn.
 for(const g of raised){
  if(render.has(g))continue;
  if(g.boundingBox)g.boundingBox.max.y+=ARENA_RESIDENT.rise;
  if(g.boundingSphere){
   g.boundingSphere.center.y+=ARENA_RESIDENT.rise/2;
   g.boundingSphere.radius+=ARENA_RESIDENT.rise/2;
  }
 }
 for(const b of collided){yield;b.bvh.refit();if(b.geometry.boundingBox)b.geometry.boundingBox.expandByScalar(31);}
 const room=rooms.get(ARENA);for(const s of ship.v2PreparedRest||[]){const pos=s.point;if(!room||!pos||s.room!==ARENA)continue;const p=pos.isVector3?pos.toArray():pos;if(!Array.isArray(p))continue;const local=p.map((v,i)=>v-room.center[i]),op=sourceSeatChange(local[0],local[2]);if(!op)continue;const a=changePoint(local,op).map((v,i)=>v+room.center[i]);if(pos.isVector3)pos.fromArray(a);else for(let i=0;i<3;i++)pos[i]=a[i];if(op==='turn'&&s.facing){if(s.facing.isVector3){const x=s.facing.x;s.facing.x=s.facing.z;s.facing.z=-x;}else [s.facing[0],s.facing[2]]=[s.facing[2],-s.facing[0]];}report.seats++;}
 ship.root.userData.desktopRoomRelayout=report;return report;
}
