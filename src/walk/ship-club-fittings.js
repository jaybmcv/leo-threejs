import * as T from 'three';
import {treeBuilder} from './ship-woody-plants.js';
import {boundsFor,bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';
import {fixtureMaterial} from './ship-fixture-atlas.js';
import {cushion} from './ship-soft-furnishings.js';
import {seed} from './arrival-botany.js';

const colors=[0xf5a9c8,0xa77b4f,0xf3f1ea,0x2a9d9a,0xfbf7ef,0x56733b].map(c=>new T.Color(c));
const V=(...args)=>new T.Vector3(...args);
// Keel splits the baked opaque mesh along X. Match colour runs by shape, then
// require the two halves of an object to agree before retiring the old faces.
// No part of the floor, rails, walls, collision or rest markers is reauthored.
function collect(g){
 const c=g.attributes.color,p=g.attributes.position,idx=g.index,n=idx?.count??p.count;
 const runs=colors.map(()=>[]);
 if(!c)return runs;
 let previous=-1,start=0;
 const ink=new T.Color();
 for(let i=0;i<=n;i+=3){
  let k=-1;
  if(i<n){
   const j=idx?idx.getX(i):i;
   if(p.getY(j)<-42){
    ink.fromBufferAttribute(c,j);
    k=colors.findIndex(q=>Math.abs(ink.r-q.r)+Math.abs(ink.g-q.g)+Math.abs(ink.b-q.b)<.0004);
   }
  }
  if(previous===k)continue;
  if(previous>=0){
   const b=boundsFor(g,start,i-start);
   runs[previous].push({start,end:i,mid:b.getCenter(V()),size:b.getSize(V()),base:b.min.y});
  }
  previous=k;start=i;
 }
 return runs;
}
const close=(x,y)=>Math.abs(x-y)<.006;
export function dressClub(all,isolatedIndex,cell,report){
 const owners=all.filter(o=>o.isMesh&&o.name==='Keel_club_finish');
 if(!owners.length)return;
 const runs=colors.map(()=>[]);
 for(const o of owners)collect(o.geometry).forEach((a,i)=>{for(const p of a)runs[i].push({...p,o});});
 const [crowns,wood,beds,teal,cream,borders]=runs;
 function retire({start,end,o}){
  const index=isolatedIndex(o);
  for(let j=start;j<end;j+=3)index[j+1]=index[j+2]=index[j];
 }
 const trees=treeBuilder(2901);
 let count=0;
 for(const r of crowns){
  if(!close(r.size.x,2.5)||!close(r.size.y,1.875)||r.mid.z<50)continue;
  const {x,z}=r.mid;
  const trunk=wood.find(t=>close(t.size.y,1.6)&&close(t.mid.x,x)&&close(t.mid.z,z)&&close(t.base+2.2,r.mid.y));
  if(!trunk)continue;
  retire(r);retire(trunk);count++;
  const y=trunk.base+.039;
  trees.tree(V(x,y,z),3.03+.13*Math.sin(x),1.419,{pink:true,twist:count*2.39});
  const bed=cell(x,y,z,'Keel Club cherries');
  for(let i=0;i<39;i++){
   const a=2.399*i,f=.24+.75*Math.sqrt(i/39);
   const u=x-bed.x+Math.cos(a)*f*2.03,v=z-bed.z+Math.sin(a)*f*1.23;
   bed.b.bush(u,y-bed.y,v,.277+.173*Math.cos(i*.76)**2,[0,3,2,5][i%4],6,a);
  }
 }
 if(count)owners[0].parent.add(...trees.finish('Keel / flowering cherry'));
 report.clubCherries=count;
 const mat=all.find(o=>o.material?.name==='Ship_fitted_furniture_and_stairs')?.material||fixtureMaterial();
 const sets=new Map();
 const place=(p,name,make)=>{
  const key=name+' / '+(p.base<-49?'beach':p.mid.z>0?'starboard terrace':'cabana');
  if(!sets.has(key))sets.set(key,{template:make(),poses:[]});
  sets.get(key).poses.push(new T.Matrix4().makeTranslation(p.mid.x,p.base,p.mid.z));
 };
 report.sunbeds=report.parasols=report.clubBorders=0;
 for(const p of borders){
  if(!close(p.size.x,5.2)||!close(p.size.z,3.4)||!close(p.base,-47.46)||p.mid.z<50)continue;
  place(p,'river stones',stoneEdge);report.clubBorders++;
 }
 for(const bed of beds){
  const {x,z}=bed.mid;
  if(!close(bed.size.x,1.95)||!close(bed.size.y,.32)||!close(bed.size.z,.68))continue;
  const head=teal.find(t=>close(t.mid.x,x+.75)&&close(t.mid.z,z)&&close(t.base,bed.base+.32)&&close(t.size.x,.45));
  if(!head)continue;
  // A cut can leave an end face on the adjacent mesh. Match that vertical
  // face to the same headrest before removing any geometry.
  const edges=beds.filter(t=>t.size.x<.001&&close(Math.abs(t.mid.x-x),.975)&&close(t.mid.z,z)&&close(t.base,bed.base));
  retire(bed);retire(head);edges.forEach(retire);
  place(bed,'steamer chair',daybed);report.sunbeds++;
 }
 for(const canopies of [teal,cream])for(const p of canopies){
  if(!close(p.size.z,3)||!close(p.size.y,.55)||!close(p.size.x,2.85317)||p.base>-49)continue;
  retire(p);place(p,canopies===teal?'lagoon':'coral',()=>parasol(canopies===teal));report.parasols++;
 }
 for(const [key,{template,poses}] of sets){
  const m=new T.InstancedMesh(template,mat,poses.length);
  m.name='Keel / '+key;m.userData.noCollide=true;
  poses.forEach((p,i)=>m.setMatrixAt(i,p));
  m.computeBoundingBox();m.computeBoundingSphere();owners[0].parent.add(m);
 }
}
const look='Ocean Liner';
function stoneEdge(){
 const d=bucket(),random=seed(317);
 // Keep the central green and its playable perimeter clear. This is the
 // second, smaller oval opposite each flag, underneath the planting.
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,x=2.504*Math.cos(a),z=1.605*Math.sin(a);
  const angle=Math.atan2(-1.605*Math.cos(a),-2.504*Math.sin(a));
  const length=.136*Math.hypot(2.504*Math.sin(a),1.605*Math.cos(a));
  const g=new T.IcosahedronGeometry(1,0).rotateY(random()).scale(.615*length,.057+.057*random(),.114+.026*random()).rotateY(angle).translate(x,.025,z);
  g.computeBoundingBox();appendRange(d,g,0,g.attributes.position.count,look,['nickel','aluminium','graphite','nickel'][i%4],g.boundingBox);g.dispose();
 }
 return finishBucket(d);
}
function daybed(){
 const d=bucket();
 const box=(x,y,z,w,h,l,k,r=0)=>appendBox(d,[w,h,l],[x,y,z],look,k,null,r);
 for(const s of [-1,1]){
  box(0,.168,s*.317,1.949,.089,.055,'walnut',.015);
  box(0,.181,s*.346,1.924,.009,.008,'brass');
  for(const f of [-1,1]){
   box(f*.788,.079,s*.285,.085,.157,.073,'walnut',.014);
   box(f*.788,.028,s*.285,.089,.032,.077,'brass',.007);
  }
 }
 for(let i=-6;i<=6;i++)box(i*.145,.164,0,.123,.057,.60,'oak',.006);
 box(0,.239,0,1.936,.112,.672,'creamCloth',.039);
 cushion(d,look,[0,.29,0],[1.927,.068,.671],'linen',0,32);
 cushion(d,look,[.737,.407,0],[.445,.199,.668],'clinicTeal',0,24);
 cushion(d,look,[.749,.535,0],[.427,.177,.646],'clinicTeal',0,24);
 box(-.576,.325,0,.349,.019,.708,'ocean',.006);
 for(const s of [-1,1]){
  box(-.576,.232,s*.352,.349,.185,.018,'ocean',.006);
  for(const k of [-1,1])box(-.576+.132*s,.247,k*.363,.013,.15,.005,'linen');
  box(-.576+.132*s,.336,0,.013,.004,.715,'linen');
 }
 return finishBucket(d);
}
function parasol(turquoise){
 const d=bucket(),point=(a,r,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r);
 const put=(g,k)=>{g.computeBoundingBox();appendRange(d,g,0,g.index?.count??g.attributes.position.count,look,k,g.boundingBox);g.dispose();};
 const rod=(a,b,r,k)=>{
  const delta=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.clone().normalize());
  put(new T.CylinderGeometry(r,r,delta.length(),7,1,true).applyQuaternion(q).translate(...a.lerp(b,.5).toArray()),k);
 };
 // Bias-cut gores meet at each spoke. The original central pole stops
 // below the canopy, so the brass ferrule bridges that last section.
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  const grid=[],ix=[];
  for(let j=0;j<=6;j++){
   const u=j/6,f=Math.sin(Math.PI*u),t=a+Math.PI*u/6;
   for(const [r,y]of [[.039,.546],[.65,.378-.033*f],[1.46,.036-.036*f],[1.459,-.029-.081*f]]){
    grid.push(...point(t,r,y).toArray());
   }
   if(j)for(let k=0;k<3;k++){const n=4*j-4+k;ix.push(n,n+4,n+1,n+1,n+4,n+5);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(grid,3));g.setIndex(ix);g.computeVertexNormals();
  const skin=i%2?'linen':turquoise?'clinicTeal':'clay';
  const lining=g.clone();lining.index.array.reverse();lining.computeVertexNormals();
  put(g,skin);put(lining,skin);
  rod(point(a,0,.511),point(a,.65,.365),.014,'walnut');
  rod(point(a,.65,.365),point(a,1.47,.032),.014,'brass');
  rod(point(a,.04,.066),point(a,.65,.365),.013,'walnut');
 }
 put(new T.CylinderGeometry(.047,.048,.555,16).translate(0,.28,0),'walnut');
 put(new T.SphereGeometry(.076,16,8).translate(0,.562,0),'brass');
 return finishBucket(d);
}
