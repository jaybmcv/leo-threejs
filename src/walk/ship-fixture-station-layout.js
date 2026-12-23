import {finishForumArc} from './ship-forum-seats.js';
import * as T from 'three';
import {contains} from '../plan/geometry-v2.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import {stationsForRoom,stationModel} from './ship-fixture-stations.js';
import records from './ship-fixture-station-bvh.json' with {type:'json'};

import {buildInTurns} from '../v2/yield-to-page.js';

export function installRoomStations(options){
 return buildInTurns(stationSteps(options));
}
// A station's placement probes finish together. The next room or chair
// can wait while the arrival scene draws.
export function* stationSteps({layout,bands,colliders,mat,stats}){
 const seats=[],all=new Map(),installed=[],misses=[],identity=new T.Matrix4(),v=new T.Vector3(),axis=new T.Vector3(0,1,0),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0));
 if(!colliders?.near||!Array.isArray(colliders.groups)||!colliders.raycast)return seats;
 for(const r of layout.rooms||[]){
  const wants=stationsForRoom(r);if(!wants.length||!r.door||!r.polygon?.length)continue;
  const key=Math.floor((r.y+40.7)/4),band=bands.get(key)||bands.get(String(key));if(!band)continue;
  const door=r.door.center,out=r.door.outward,into=[-out[0],-out[1]],side=[into[1],-into[0]];
  const projected=r.polygon.map(([x,z])=>[(x-door[0])*side[0]+(z-door[2])*side[1],(x-door[0])*into[0]+(z-door[2])*into[1]]);
  const xmin=Math.min(...projected.map(v=>v[0])),xmax=Math.max(...projected.map(v=>v[0])),depth=Math.max(...projected.map(v=>v[1]));
  const from=(x,z)=>[door[0]+x*side[0]+z*into[0],door[2]+x*side[1]+z*into[1]],used=[],y=r.y;
  // Try both side bays, working farther into the room. The strip through its
  // main doorway remains at least 3 metres clear; the observatory axis is 6 m.
  const candidates=[],aisle=r.id==='observation-lounge'?3:1.5;
  for(let z=3.0;z<depth-1.5;z+=2.1)for(const s of [1,-1])for(let dx=2.1;dx<(xmax-xmin)*.50;dx+=2.1){const x=s>0?xmax-dx:xmin+dx;if(Math.abs(x)<aisle+.65)continue;candidates.push({x,z,s,score:z*.20+dx*.15});}
  candidates.sort((a,b)=>a.score-b.score);
  for(const [i,type] of wants.entries()){
   yield;
   let rec=all.get(type);if(!rec){rec={...stationModel(type),groups:new Map(),matrices:[]};all.set(type,rec);}
   const bb=rec.geometry.boundingBox,min=bb.min,max=bb.max;
   let placed=false;
   const desiredSide=i%2?-1:1;const sorted=[...candidates].sort((a,b)=>{const rank=p=>p.score+(p.s!==desiredSide?3:0)-Math.min(6,...used.map(t=>Math.hypot(p.x-t.u,p.z-t.v)))*.65;if(wants.length>=6){const span=desiredSide>0?xmax:Math.abs(xmin),row=Math.floor(i/2),u=desiredSide*span*[.23,.72,.47,.89][row%4],v=depth*(.18+.15*((Math.floor(row/4)+row%3)%5));const score=p=>Math.hypot((p.x-u)*.85,p.z-v)-Math.min(4,...used.map(t=>Math.hypot(p.x-t.u,p.z-t.v)))*.70;return score(a)-score(b);}
    return rank(a)-rank(b);});
   if(type==='hydroRow'||r.id==='d16-voyage-forum-bow'){
    const farm=type==='hydroRow',X=farm?-132+(i%5)*8.7:158.4+Math.floor(i/2)*4.3,Z=farm?(i<5?-68.4:-36.6):(i%2?1:-1)*(45.4+Math.floor(i/2)*2.1);
    for(const dz of[0,1.4,-1.4,2.8,-2.8])for(const dx of[0,1.8,-1.8]){const s=X+dx-door[0],t=Z+dz-door[2];sorted.unshift({x:s*side[0]+t*side[1],z:s*into[0]+t*into[1],s:Z<0?-1:1,recording:true,dist:Math.hypot(dx,dz)});}
    sorted.sort((a,b)=>(a.recording?a.dist:999)-(b.recording?b.dist:999));}
   for(const c of sorted){const [x,z]=from(c.x,c.z),yaw=type==='hydroRow'?0:r.id==='d16-voyage-forum-bow'?(z<0?Math.PI:0):Math.atan2(side[0]*c.s,side[1]*c.s),M=new T.Matrix4().makeRotationY(yaw).setPosition(x,y+.035,z),floor=bb.clone().applyMatrix4(M);
    const pts=[[floor.min.x-.28,floor.min.z-.28],[floor.max.x+.28,floor.min.z-.28],[floor.max.x+.28,floor.max.z+.28],[floor.min.x-.28,floor.max.z+.28]];
    if(!pts.every(p=>contains(r.polygon,p))||pts.some(([X,Z])=>Math.abs((X-door[0])*side[0]+(Z-door[2])*side[1])<aisle)||pts.some(([X,Z])=>Math.hypot(X-door[0],Z-door[2])<2.2))continue;
    const front=new T.Vector3(0,0,-.72).transformDirection(new T.Matrix4().makeRotationY(yaw)).multiplyScalar(.72);
    const env=floor.clone().expandByVector(new T.Vector3(.24,0,.24));env.union(env.clone().translate(front));env.min.y=y+.16;env.max.y=Math.max(y+1.75,floor.max.y+.08);
    if(used.some(p=>env.intersectsBox(p.box)))continue;
    const doors=[...(r.bayAccessDoors||[]),...(r.galleryDoors||[])].map(d=>d?.center).filter(Boolean);if(doors.some(p=>env.distanceToPoint(v.fromArray(p).setY(y+.8))<1.35))continue;
    let busy=false;for(const [tree,inv] of colliders.near(env)){if(tree.intersectsBox(env,inv||identity)){busy=true;break;}}if(busy)continue;
    let base=-Infinity,low=Infinity;for(const [xx,zz] of pts.concat([[x,z]])){ray.origin.set(xx,y+.50,zz);const hit=colliders.raycast(ray,.80);if(!hit||hit.normal.y<.85||Math.abs(hit.point.y-y)>.14){busy=true;break;}base=Math.max(base,hit.point.y);low=Math.min(low,hit.point.y);}if(busy||base-low>.05)continue;
    M.setPosition(x,base+.012,z);const poses=rec.groups.get(band)||[];poses.push({id:r.id,M});rec.groups.set(band,poses);rec.matrices.push(M);
    for(const [j,pos] of rec.sits.entries()){const point=new T.Vector3(...pos).applyMatrix4(M),facing=new T.Vector3(0,0,-1).transformDirection(M);seats.push({kind:'sit',room:r.id,id:'desktop-fit-'+r.id+'-'+i+'-'+j,point,height:point.y,facing});}
    used.push({u:c.x,v:c.z,box:env});installed.push({room:r.id,station:type,position:[x,base+.012,z],yaw});placed=true;break;
   }
   if(!placed)misses.push([r.id,type]);
  }
 }
 for(const [type,rec] of all){yield;if(!rec.matrices.length)continue;if(rec.collision.length)placeServiceCollisions(colliders,type,rec.collision,rec.matrices,records,'ship-room-equipment-');for(const [band,poses] of rec.groups){
  // The six pairs on the raised ring occupy one existing instance batch.
  // Use the same placement, collision and sit points as all the other bays.
  const ring=type==='lounge'&&poses.every(p=>p.id==='observation-lounge');
  const geometry=ring?stationModel(type,true).geometry:rec.geometry;
  const m=new T.InstancedMesh(geometry,mat,poses.length);m.name='Ship_room_station_'+type;m.userData.shipFixtureFinish=true;m.userData.rooms=poses.map(p=>p.id);poses.forEach(({M},i)=>m.setMatrixAt(i,M));m.computeBoundingBox();m.computeBoundingSphere();band.add(m);stats.staticDraws++;}}
 if(bands.size)seats.push(...finishForumArc({layout,bands,colliders,mat,stats,records}));
 stats.stations=installed;stats.stationUnplaced=misses;return seats;
}
