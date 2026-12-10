import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';
import {cushion,coverlet} from './ship-soft-furnishings.js';

// The old box pillows had two flat decorative strips at 0.77 m. That
// geometry is batched with stitching on unrelated furniture. Keep the
// original material and all other indices, including the chair seams.
export function trimCabinStitching(mesh,cache){
 const source=mesh.geometry;
 if(cache.has(source)){mesh.geometry=cache.get(source);return;}
 const p=source.attributes.position,ix=source.index,kept=[],spans=[];
 for(const part of source.userData.finishParts||[{start:0,count:ix?.count||p.count}]){
  const start=kept.length;
  for(let j=part.start;j<part.start+part.count;j+=3){
   const i=ix?ix.getX(j):j;
   if(Math.abs(p.getY(i)-.768)<.004&&Math.abs(Math.abs(p.getZ(i))-1.28)<.21)continue;
   kept.push(i,ix?ix.getX(j+1):j+1,ix?ix.getX(j+2):j+2);
  }
  if(kept.length>start)spans.push({...part,start,count:kept.length-start});
 }
 const next=source.clone();next.setIndex(kept);next.userData.finishParts=spans;
 cache.set(source,next);mesh.geometry=next;
}

// All offsets are local to the fitted cabin template, never world axes. +v
// always runs towards the picture window, regardless of the door handedness.
export function cabinFitting(dst,name,b){
 const look='White Refit',c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
 const [w,h,d]=size.toArray(),[x,y,z]=c.toArray(),sign=z>=0?1:-1,side=Math.sign(x);
 const add=(a,e,f,u,t,v,skin,r=0)=>appendBox(dst,[a,e,f],[x+u,y+t,z+v*sign],look,skin,null,r);
 const object=(g,skin)=>{g.computeBoundingBox();appendRange(dst,g,0,g.index?.count||g.attributes.position.count,look,skin,g.boundingBox);g.dispose();};
 const key=name.replace(/^Cabin_v2_/,'');
 if(key==='pillow'){
  cushion(dst,look,[x,.802,z+sign*.089],[w+.079,.197,d+.054],'down',-sign*1.092,20);
  cushion(dst,look,[x,.73,z-sign*.103],[w*.76,.153,.315],'sage',-sign*.906,16);
 }else if(key==='mattress'){
  add(w,h,d,0,0,0,'down',.038);
 }else if(key==='bed_cover'){
  coverlet(dst,look,c.toArray(),[w,h,d],'ticking','juniper',sign<0);
 }else if(key==='upholstered_headboard'){
  add(w,h,d*.67,0,0,d*.145,'oak',.029);
  add(w-.016,h-.021,.053,0,.001,-.026,'brass',.018);
  add(w-.033,h-.036,.071,0,0,-.028,'ribbing',.021);
  // The small arc-light and shelf now terminate on a common back plate.
  add(.105,.64,.046,0,.684,.031,'oak',.008);
  for(const u of [-.341,.341])add(.044,.125,.105,u,.442,0,'brass',.006);
  // The print fits inside the solid centre stretch of the party wall.
  const wall=1.59*side;
  appendBox(dst,[.048,.592,1.33],[wall-.024*side,1.555,.517*sign],look,'oak',null,.009);
  appendBox(dst,[.012,.552,1.292],[wall-.049*side,1.555,.517*sign],look,side<0?'garnet':'nocturne');
 }else if(key==='bedside_controls'){
  add(w,h,d,0,0,0,'graphite',.007);
  add(w-.024,h-.031,.01,0,0,-.016,'blackglass',.003);
  add(.078,.007,.007,0,.042,-.023,'lamp');
  for(let j=-1;j<=1;j++)add(.016,.012,.006,j*.034,-.058,-.024,j?'brass':'amber');
 }else if(key==='personal_shelf'){
  add(w,.05,d,0,.015,0,'oak',.008);
  add(.48,.02,.05,0,-.016,-.088,'brass');
  add(.446,.012,.036,0,-.027,-.088,'lamp');
  const u=.245*side;
  add(.167,.222,.139,u,.151,.009,'juniper',.004);
  add(.165,.221,.003,u,.151,-.061,'volumes');
  // A few tapered, two-sided leaves cut from one shared atlas. These
  // are instanced with the shelf, so a distant closed cabin has no extras.
  const potX=x-u*.88,base=y+.04;
  const pot=new T.CylinderGeometry(.074,.054,.104,10).translate(potX,base+.052,z);
  object(pot,'creamCloth');
  object(new T.CylinderGeometry(.068,.067,.006,10).translate(potX,base+.106,z),'oak');
  const points=[],ix=[];
  for(let j=0;j<13;j++){
   const a=j*2.4,r=.048+(j%5)*.018,up=.17-.017*(j%5),dx=Math.cos(a),dz=Math.sin(a);
   const push=(l,k,e)=>points.push(potX+l*dx-k*dz,base+.106+e,z+l*dz+k*dx);
   const n=points.length/3;
   push(0,0,-.006);push(r*.55,-.027,up*.72);push(r*.6,0,up*.83);push(r*.55,.027,up*.72);push(r,0,up-(j%5)*.024);
   for(const [a,b,c] of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])ix.push(n+a,n+b,n+c);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(ix);g.computeVertexNormals();
  object(g,'cropOuter');
  const other=new T.BufferGeometry();other.setAttribute('position',new T.Float32BufferAttribute(points,3));other.setIndex(ix.slice().reverse());other.computeVertexNormals();
  object(other,'cropHeart');
 }else if(key==='bed_base'){
  add(w-.045,.094,d-.045,0,-.163,0,'graphite');
  add(w,.327,d,0,.046,0,'enamel',.019);
 }else if(key==='bed_storage_drawer'){
  add(w,h,d,0,0,0,'oak',.006);
  add(w*.3,h-.021,d-.022,-side*w*.48,0,0,'enamel');
 }else if(key==='desk'){
  add(w,h,d,0,0,0,'oak',.012);add(w*.61,.007,d*.435,.055,.043,0,'juniper',.002);
  add(.172,.019,.157,.033,.05,.413,'clay',.005);add(.154,.025,.136,.034,.071,.413,'down');
 }else if(key==='runner'){
  add(w,h,d,0,0,0,'braid');
 }else if(/chair_seat|chair_back|lounge_padded_arm|lounge_footstool/.test(key)){
  add(w,h,d,0,0,0,key.includes('lounge')?'clay':'juniper',.029);
 }else return false;
 return true;
}
