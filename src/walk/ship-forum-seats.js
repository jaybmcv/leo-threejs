import * as T from 'three';
import {contains} from '../plan/geometry-v2.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import {stationModel} from './ship-fixture-stations.js';
import {forumSideChair} from './ship-forum-fittings.js';
export function finishForumArc({layout,bands,colliders,mat,stats,records}){
 const r=layout.rooms.find(q=>q.id==='d16-voyage-forum-bow'),seats=[],matrices=[],rests=[];if(!r)return seats;
 const band=bands.get(Math.floor((r.y+40.7)/4));if(!band)return seats;
 const f=stationModel('forumChair'),g=f.geometry,bb=g.boundingBox,ident=new T.Matrix4(),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),used=[];
 // Follow the two ends of the existing 18 ellipses. Leave a cross-aisle
 // between the native audience blocks and these two accessible side blocks.
 for(let row=0;row<18;row++){const rx=11+row*1.75,rz=15+row*1.35,N=2+Math.floor(row/6);
  for(let i=0;i<N;i++)for(const sign of[-1,1]){const a=sign*(1.353+.215*i/(N-1)),x=158+rx*Math.cos(a),z=rz*Math.sin(a),yaw=Math.atan2(x-158,z);
   if(![[x-.55,z-.55],[x+.55,z+.55]].every(p=>contains(r.polygon,p)))continue;
   ray.origin.set(x,r.y+.48,z);const hit=colliders.raycast(ray,.65);if(!hit||hit.normal.y<.94||Math.abs(hit.point.y-r.y)>.27)continue;
   const y=hit.point.y+.012,M=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z),b=bb.clone().applyMatrix4(M).expandByScalar(.06);b.min.y=y+.15;
   if(used.some(box=>box.intersectsBox(b)))continue;let clear=true;for(const [tree,inv] of colliders.near(b))if(tree.intersectsBox(b,inv||ident)){clear=false;break;}if(!clear)continue;
   used.push(b);matrices.push(M);const point=new T.Vector3(...f.sits[0]).applyMatrix4(M),facing=new T.Vector3(0,0,-1).transformDirection(M);
   seats.push({kind:'sit',room:r.id,id:'desktop-forum-arc-'+row+'-'+sign+'-'+i,point,height:point.y,facing});rests.push([x,y,z]);}}
 g.dispose();
 if(matrices.length){const o=new T.InstancedMesh(forumSideChair(),mat,matrices.length);o.userData.shipFixtureFinish=true;o.name='Voyage Forum / side galleries';o.userData.room=r.id;matrices.forEach((m,i)=>o.setMatrixAt(i,m));o.computeBoundingSphere();o.computeBoundingBox();band.add(o);placeServiceCollisions(colliders,'forumChair',f.collision,matrices,records,'ship-room-equipment-');stats.staticDraws++;}stats.forumSideSeats=rests;return seats;
}
