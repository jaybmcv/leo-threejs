import fs from 'node:fs/promises';
import * as T from 'three';
import {addPreparedMover,readPreparedWorld} from '../src/v2/prepared-codec.public.js';
import {gotoFloor} from '../src/v2/goto-floor.js';
import {plannedStanding} from '../src/v2/standing.js';
import {restrictedAt} from '../src/walk/public-area.js';
import layout from '../src/plan/selected-layout.js';

// Reuse the fitted ship's own floor, furniture, wall and lift collision. The host keeps the local prepared walk.
export async function loadPaintballCollision(lifts,base='output/leo-interior-v02/prepared-walk'){
 const files=await fs.readdir(base),metadataName=files.includes('world.bin')?'world.bin':'world.json.gz';
 const {colliders}=await readPreparedWorld(null,{metadataName,collisionsOnly:true,prefetch:0,fetchBytes:name=>fs.readFile(`${base}/${name}`)});
 const matrix=new T.Matrix4(),ray=new T.Ray(),end=new T.Vector3();
 const moving=[];
 for(const l of lifts){
  const {id,car:c,door,stops}=l.spec;
  const get=kind=>colliders.v2PreparedMovers.get(id+'_'+kind)||[];
  if(!get('car').length)throw Error('Missing prepared lift collision: '+id);
  const mount=r=>addPreparedMover(colliders,id,r.bvh,r.matrix);
  const car=mount(get('car')[0]),faces=[...new Map([door,...stops.map(s=>s.door||door)].map(d=>[d.axis+d.sign,d])).values()];
  const gates=get('gate').map((r,i)=>({m:mount(r),...faces[i]}));
  const leaves=get('door').map((r,i)=>({m:mount(r),i:Math.floor(i/2),side:i%2?1:-1}));
  moving.push(()=>{
   const s=l.state,current=stops[s.at].door||door,travel=s.phase==='moving';
   car.place(matrix.makeTranslation(c.x,s.y,c.z));
   for(const {m,axis,sign} of gates){
    m.enabled=travel||current.axis!==axis||current.sign!==sign||s.doors<.5;
    m.place(matrix.makeTranslation(c.x+(axis==='x'?sign*(c.width/2-.06):0),s.y,c.z+(axis==='z'?sign*(c.depth/2-.06):0)));
   }
   for(const {m,i,side} of leaves){
    const stop=stops[i],d=stop.door||door,open=!travel&&i===s.at?s.doors:0;
    const gap=side*d.width*(.25+open*.49),x=d.axis==='x'?d.sign*(c.width/2+.14):gap,z=d.axis==='z'?d.sign*(c.depth/2+.14):gap;
    m.place(matrix.makeTranslation(c.x+x,stop.y,c.z+z));
   }
  });
 }
 // Walk-local movers use their prepared transforms on the server.
 for(const [name,parts] of colliders.v2PreparedMovers){
  if(lifts.some(({spec})=>name.startsWith(spec.id+'_')))continue;
  for(const p of parts)if(p.enabled)addPreparedMover(colliders,name,p.bvh,p.matrix);
 }
 colliders.v2PreparedMovers.clear();colliders.v2Ground?.v2PreparedMovers.clear();
 return {
  update(){for(const place of moving)place();},
  stand(at){
   const result=gotoFloor(colliders,at,{planned:(x,y,z)=>!restrictedAt([x,y,z])&&plannedStanding(layout,x,y,z)});
   return result.ok?result.at:null;
  },
  wall(from,to){
   ray.origin.fromArray(from);ray.direction.copy(end.fromArray(to)).sub(ray.origin);const distance=ray.direction.length();
   if(!distance)return null;ray.direction.divideScalar(distance);
   const solid=colliders.raycast(ray,distance),floor=colliders.v2Ground?.raycast(ray,solid?.distance??distance),hit=floor||solid;
   return hit?{t:hit.distance/distance,point:hit.point.toArray(),normal:hit.normal.toArray()}:null;
  },
 };
}
