import * as T from 'three';
import {phase6ParkPath} from '../plan/atrium-v2.js';
import {clumps,foliageAtlas} from './atrium-borders.js';
import {metalwork,gilt,bronze,lit,marine,teak} from './atrium-metalwork.js';
import {seed} from './arrival-botany.js';

// Both rows of lanterns follow the surveyed path edge, one metre per
// sample. Keep the transverse path open at the aft end of the garden.
export function pathLights(){
 const p=phase6ParkPath(),out=[];
 for(let i=4;i<p.length/2-2;i+=8){
  const [x,l]=p[i],[,r]=p[p.length-1-i];
  if(x>-81.4&&x<-76.6)continue;
  out.push([x,l-.098],[x,r+.098]);
 }
 return out;
}
function guides(b,y){
 const p=phase6ParkPath(),n=p.length/2;
 for(let side=0;side<2;side++){
  const steps=p.slice(side*n,side*n+n).map((point,i)=>[point,i]);
  const q=side?-1:1;
  b.rail([[-.02,.009,bronze],[0,.013,gilt],[.021,.013,marine],[.134,.013,gilt],[.154,.013,bronze],[.158,.008]],
   ([x,z],d,h)=>[x,y+h,z+q*d],steps);
 }
 for(const [x,z] of pathLights()){
  b.round(x,y,z,[[.129,.004,bronze],[.128,.022,gilt],[.119,.046,gilt],[.10,.064,marine],[.1,.106,gilt],
   [.087,.13,lit],[.087,.442,bronze],[.105,.449,gilt],[.098,.465,gilt],[.041,.497,bronze],[.031,.522,gilt],[0,.535]],12);
  for(let j=0;j<6;j++)b.round(x,y,z,[[.089,.121,gilt],[.089,.448]],1,j*Math.PI/3-.098,j*Math.PI/3+.098);
 }
}

function gardenBench(b,plan){
 for(const p of plan){
  if(p.part!=='sofa_plinth')continue;
  const [x,y,z]=p.at,w=p.size[0],d=p.size[2];
  b.frame(x,y,z,w,d,[[0,-.15,bronze],[.007,-.113,gilt],[.009,-.1,teak],[.009,.119,gilt],
    [.013,.139,gilt],[.004,.165],[0,.164,[0x855231,7]],[-.39,.164]],p.yaw);
 }
}

export function meadow(root,facade,plan,y,night,gardenMat){
 const lamps=metalwork(night);
 guides(lamps,y);gardenBench(lamps,plan);
 lamps.finish(root,'Atrium / garden path and garden benches');
 const mat=foliageAtlas('Atrium / white & blush cosmos',typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-atrium-meadow.webp'],night);
 if(!mat)return 0;
 mat.alphaTest=.53;
 const r=seed(8171),cover=clumps(),banks=clumps(),at=new T.Matrix4(),spots=new Set(),groups=[];
 const beds=facade.getObjectByName('P6_atrium_gardens');
 // Sample the authored drifts. This preserves grassy gaps, aisles, changes
 // of direction, tree positions and the open lawn. No new room footprints.
 beds?.traverse(o=>{if(o.name==='Park / flowering drifts'&&o.isInstancedMesh)groups.push(o);});
 const list=[];
 groups.forEach((o,type)=>{
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,at);
   const {12:x,14:z}=at.elements;
   list.push([x,z,type,r()]);
  }
 });
 list.sort((a,b)=>a[3]-b[3]);
 for(const [x,z,type] of list){
  const patch=Math.round(x*2.6)*16384+Math.round(z*2.6);
  if(spots.has(patch))continue;
  spots.add(patch);
  const species=type===0?1:type===1?0:r()>.35?3:2;
  const spread=.56+r()*.35,h=.262+.23*r(),a=r()*3.14;
  for(let k=0;k<3;k++)cover.tuft(k===2&&r()>.6?2:species,x,y-.016,z,spread,h*(.76+r()*.48),a+2.094*k,
   .09+r()*.28,.83+r()*.38,r()>.5);
 }
 if(spots.size)for(const o of groups)o.count=0;
 for(const p of plan){
  if(p.part!=='p6_tree_trunk'||p.room!=='atrium6-park'||p.at[2]>-10||p.at[2]<-36)continue;
  const [x,,z]=p.at;
  for(let k=0;k<20;k++){
   const a=2.4*k,R=.4+.87*r(),X=x+R*Math.cos(a),Z=z+R*Math.sin(a);
   if(X>-81&&X<-77)continue;
   const hero=k%4===0,tufts=hero?banks:cover;
   const species=hero?(k%8===0?1:0):(k%3===0?3:2);
   const rise=(hero?.57:.31)*(.72+.52*r());
   for(let i=0;i<3;i++)tufts.tuft(species,X,y-.031,Z,hero?.83:.58,rise,a+i*2.09,.22,.87+r()*.29,i===1);
  }
 }
 cover.mesh(root,mat,'Atrium / meadow underplanting');
 if(gardenMat)banks.mesh(root,gardenMat,'Atrium / understory hydrangeas');
 return spots.size;
}
