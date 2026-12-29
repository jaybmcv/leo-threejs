import * as T from 'three';
import {seed} from './arrival-botany.js';
import {ATRIUM_WATERFALL as A} from '../plan/atrium-v2.js';
import {clumps,foliageAtlas} from './atrium-borders.js';
import {flowers} from './atrium-jasmine.js';

// Both planting rays keep z fixed. Index a narrow shelf of the rock for
// each probe, preserving face order where rays land on an edge.
// Only this temporary mesh changes. Nothing is attached to the scene.
function shelves(rock){
 const g=rock.geometry,p=g.attributes.position,idx=g.index?.array;
 const {min,max}=g.boundingBox||new T.Box3().setFromBufferAttribute(p);
 const count=32,scale=count/(max.z-min.z||1);
 const row=z=>Math.max(0,Math.min(count-1,Math.floor((z-min.z)*scale)));
 const cells=Array.from({length:count},()=>[]);
 for(let i=0,n=idx?.length??p.count;i<n;i+=3){
  const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;
  const za=p.getZ(a),zb=p.getZ(b),zc=p.getZ(c);
  const start=row(Math.min(za,zb,zc)-1e-5),last=row(Math.max(za,zb,zc)+1e-5);
  for(let j=start;j<=last;j++)cells[j].push(a,b,c);
 }
 const bins=cells.map(indices=>new T.Uint32BufferAttribute(indices,1));
 const local=new T.BufferGeometry().setAttribute('position',p);
 local.boundingBox=g.boundingBox;local.boundingSphere=g.boundingSphere;
 const source=new T.Mesh(local,rock.material);
 return z=>{local.setIndex(bins[row(z)]);return source;};
}

// Grow from exposed stone ledges on the existing six-tier outcrop. Work in
// the outcrop's local frame to leave all spillways and the bridge clear.
export function cascadeGarden(scene,root,y,jasmine,night,compact=false){
 const rock=scene.getObjectByName('Atrium cascade / exposed limestone');
 if(!rock||!jasmine)return 0;
 const mat=foliageAtlas('Atrium / spring ferns',typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-atrium-blooms.webp'],night,compact);
 if(!mat)return 0;
 const r=seed(77632),p=rock.geometry.attributes.position,at=new T.Matrix4(),b=clumps(),trails=flowers();
 const ledges=[],down=new T.Vector3(0,-1,0),ray=new T.Raycaster(),origin=new T.Vector3(),hits=[];
 const c=Math.cos(A.yaw),s=Math.sin(A.yaw);
 const shelf=shelves(rock);
 const pos=new T.Vector3(),local=new T.Vector3();
 // Rock is baked at world coordinates. Sample along its upper shoulders,
 // alternating flower colonies and drifts of fern. A vertical ray rejects
 // undercuts, sheltered faces and all points hidden by an overhang.
 for(let i=0;i<320;i++){
  const j=Math.floor(r()*p.count);
  pos.fromBufferAttribute(p,j);
  local.set(pos.x-A.x,pos.y-y,pos.z-A.z);
  const u=local.x*c-local.z*s,v=local.x*s+local.z*c,h=local.y;
  if(h<.58||Math.abs(u)<.38||pos.x>58.05)continue;
  const lane=2.64-h*.246;
  if(v>1.42-.50*h&&Math.abs(u)<lane+.18)continue;
  if(ledges.some(pt=>pos.distanceToSquared(pt)<.69))continue;
  origin.copy(pos);origin.y=y+9;
  hits.length=0;ray.set(origin,down);ray.intersectObject(shelf(origin.z),false,hits);
  if(!hits[0]||Math.abs(hits[0].point.y-pos.y)>.16||Math.abs(hits[0].face.normal.y)<.27)continue;
  ledges.push(pos.clone());
  const [x,Y,z]=pos.toArray(),scale=.76+r()*.56;
  const turn=Math.atan2(x-A.x-.45,z-A.z),type=r()<.72?2:0;
  for(let k=0;k<5;k++){
   const a=k*2.4+turn;
   b.tuft(k===3&&type===0?1:type,x,Y-.137,z,(.79+r()*.45)*scale,(.44+r()*.49)*scale,
    a,.26+r()*.25,.8+r()*.46,k%2===0);
  }
  if(r()<.73){
   at.makeRotationY(turn+Math.PI);at.setPosition(x,Y+.128,z);
   for(let k=0;k<3;k++)trails.spray(at,(k+ledges.length)%4,(k-1)*.21,.073*r(),-.11,
    scale*(.53+r()*.29),Math.min(h-.02,(.73+r()*.93)*scale),r()*.18-.09,(k-1)*.55,r()>.5,0xe2f7bb);
  }
  if(ledges.length>=39)break;
 }
 // Look inward from the timber crossing to find the vertical shelves a
 // top-down ray cannot see. No greenery is placed on the spillway face.
 const inward=new T.Vector3(-1,0,0);
 for(let k=0;k<31;k++){
  const t=k*.91,h=.94+4.4*r(),z=A.z+Math.sin(t)*(2.9-.14*h);
  origin.set(A.x+8,y+h,z);ray.set(origin,inward);hits.length=0;
  ray.intersectObject(shelf(origin.z),false,hits);
  const hit=hits[0];
  if(!hit||hit.point.x<A.x+.53||hit.point.x>58.25||Math.abs(hit.face.normal.y)>.74)continue;
  if(ledges.some(pt=>hit.point.distanceToSquared(pt)<.78))continue;
  ledges.push(hit.point.clone());
  const x=hit.point.x+.054,Y=hit.point.y;
  const turn=Math.PI*.49+Math.sin(t)*.31;
  at.makeRotationY(turn+Math.PI);at.setPosition(x,Y+.07,z);
  for(let n=-1;n<=1;n++){
   trails.spray(at,Math.floor(r()*4),n*.245,.01,-.047,.7+.25*r(),
    Math.min(h-.02,1.03+.89*r()),r()*.1-.05,.39*n,r()>.5,0xbbd489);
   b.tuft(n===0&&k%4===0?0:2,x-.03,Y-.07,z,.71+.32*r(),.48+.41*r(),-turn+n*.66,
    .41+.34*r(),.76+.29*r(),n===1);
  }
 }
 const ivy=trails.build('Atrium / trailing water jasmine',jasmine);
 if(ivy)root.add(ivy);
 b.mesh(root,mat,'Atrium / cascade fern banks');
 return ledges.length;
}
