import * as T from 'three';
import {stores} from './ship-supply-plan.js';
import {heightOfPrints,drawPrints,fitPrints} from './ship-supply-hang.js';
import {upperTray} from './ship-supply-loads.js';

// Illustrated inventory cards share one texture. Both ends of the same
// carrier read the same serial, with the emblem visible from the opposite aisle.
const legend={
 mail:['#8d3533','SHIP POST','POSTAL TUBES','LETTERS'],
 cargo:['#263d51','FREIGHT','CONDUIT','REEL'],
 liner:['#14434c','LEO LINE','PORTERS','TRANSFER'],
 linen:['#306666','CLEAN LINEN','BATH','HAND']
};
const w=288,h=96,cols=8;
function card(c,{kind,variant,index}){
 const [base,name,left,right]=legend[kind],pale='#fff3d4',gold=kind==='linen'?'#b6dace':'#ffce81';
 function fill(x,y,a,b,k){c.fillStyle=k;c.fillRect(x,y,a,b);}
 function path(points,k,width){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.lineJoin='round';c.lineCap='round';c.lineWidth=width;c.strokeStyle=k;c.stroke();
 }
 fill(0,0,w,h,base);fill(77,17,2,62,gold);
 if(kind==='mail'){
  path([[14,33],[61,33],[61,64],[14,64],[14,33],[38,51],[61,33]],gold,4);
 }else if(kind==='cargo'){
  path([[38,20],[63,34],[63,62],[38,76],[13,62],[13,34],[38,20]],gold,4);
  path([[13,34],[38,48],[63,34]],gold,4);path([[38,48],[38,76]],gold,4);
 }else if(kind==='liner'){
  for(const s of [-1,1])for(let j=0;j<3;j++)path([[38,62-j*11],[38+s*(17+j*5),52-j*13]],gold,4);
  fill(17,69,42,3,gold);
 }else{
  for(let j=0;j<3;j++)path([[61,29+j*18],[19,29+j*18],[14,35+j*18],[19,40+j*18],[61,40+j*18]],gold,4);
 }
 c.textAlign='left';c.fillStyle=pale;c.font='bold 26px "Segoe UI", sans-serif';c.fillText(name,92,42,180);
 c.fillStyle=gold;c.font='bold 17px Consolas, monospace';c.fillText(variant?left:right,93,71);
 c.textAlign='right';c.font='bold 21px Consolas, monospace';c.fillText(String(index+1).padStart(3,'0'),268,73);
}
export function fitStores({objects,bands,mat,stats,canvasFactory}){
 const decks=new Map(),labels=[],counts={},typeIndex={};
 for(const o of objects){
  if(!['P4_supply_crate','P4_cabinet_screen'].includes(o.name)||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns||[]){
   const id=run.room,s=stores[id];if(!s||run.component?.includes('-escape-'))continue;
   const {kind}=s,soft=kind==='linen',deck=Number(id.slice(1,3)),group=bands.get(deck-1);
   if(!group||soft!==(o.name==='P4_cabinet_screen'))continue;
   if(!decks.has(group))decks.set(group,{rows:[],loads:new Map(),inv:group.matrixWorld.clone().invert()});
   const {rows,loads,inv}=decks.get(group);
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld).premultiply(inv);
    const index=typeIndex[kind]||0,n=counts[id]||0;
    counts[id]=n+1;typeIndex[kind]=index+1;
    const variant=(n+Math.floor(n/4))%2;
    rows.push({m,soft,id,slot:labels.length});labels.push({kind,variant,index});
    if(soft)continue;
    const key=kind+variant;
    if(!loads.has(key))loads.set(key,{kind,variant,places:[]});
    loads.get(key).places.push(m);
   }
  }
 }
 if(!labels.length)return;
 const canvas=canvasFactory?.()||globalThis.document?.createElement('canvas');
 const top=h*Math.ceil(labels.length/cols);
 let ink;
 if(canvas){
  canvas.width=w*cols;canvas.height=top+heightOfPrints;
  const g=canvas.getContext('2d');drawPrints(g,top);
  labels.forEach((row,i)=>{g.save();g.translate(w*(i%cols),h*Math.floor(i/cols));card(g,row);g.restore()});
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  ink=new T.MeshBasicMaterial({map,toneMapped:false});
 }
 for(const [group,{rows,loads}] of decks){
  const add=(mesh,key)=>{mesh.name='Ship_stores_'+key;mesh.userData={shipFixtureFinish:true,noCollide:true};group.add(mesh);stats.staticDraws++};
  for(const [key,{kind,variant,places}] of loads){
   const load=new T.InstancedMesh(upperTray(kind,variant,kind==='liner'?'Ocean Liner':'Flight Test'),mat,places.length);
   places.forEach((m,i)=>load.setMatrixAt(i,m));load.computeBoundingBox();load.computeBoundingSphere();add(load,key);
  }
  if(!ink)continue;
  const p=[],uv=[],ix=[],v=new T.Vector3();
  fitPrints(group,new Set(rows.map(q=>q.id)),mat,stats,canvas,top,p,uv,ix);
  for(const {m,soft,slot} of rows)for(const side of (soft?[-1]:[-1,1])){
   const n=p.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    v.set(side*(a-.5)*(soft?.471:.59),(soft?.043:-.241)+(b-.5)*(soft?.144:.195),soft?-.039:side*.676).applyMatrix4(m);
    p.push(v.x,v.y,v.z);uv.push((w*(slot%cols)+3+(w-6)*a)/canvas.width,1-(h*Math.floor(slot/cols)+3+(h-6)*(1-b))/canvas.height);
   }
   ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  add(new T.Mesh(g,ink),'cards');
 }
 stats.stores={counts,typeIndex};
}
