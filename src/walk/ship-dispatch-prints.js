import * as T from 'three';
import {dispatchRooms} from './ship-dispatch-desks.js';
import {loadModel} from './ship-load-models.js';

const themes={
 gantry:['Gantry lift','Bay 04','Beam','Hoist','Lock','#ffc268'],
 hauler:['Load transfer','Bay 02','Tractor','Pallet','Axle','#83d6e6'],
 line:['Sorting line','Bay 06','Conveyor','Reader','Parcel','#90dec0'],
 parcel:['Parcel register','Stores','Weigh','Record','Label','#ffc268']
};
const keys=Object.keys(themes),two=n=>String(n).padStart(2,'0');
function drawing(c,k){
 const [title,id,...notes]=themes[k],ink=notes[3],white='#f4f1df',muted='#84a4b1',dark='#0b1b25';
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const type=(x,y,t,col,size,font='Arial')=>{c.fillStyle=col;c.font='600 '+size+'px '+font;c.fillText(t,x,y);};
 const line=(points,col=ink,w=4)=>{
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.stroke();
 };
 function wheel(x,y,r,col=white){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=dark;c.fill();c.strokeStyle=col;c.lineWidth=5;c.stroke();
 }
 function caseAt(x,y,w,h,col){
  rect(x,y,w,h,col);rect(x+4,y+4,w-8,h-8,dark);
  for(let j=1;j<=6;j++)rect(x+w*j/7,y+7,3,h-14,col);
 }
 rect(0,0,1024,492,dark);rect(32,30,8,65,ink);
 type(60,43,'L E O     /     C A R G O',ink,18);
 type(59,94,title,white,44);
 type(803,75,id,ink,28,'monospace');
 rect(32,122,960,2,'#49646c');
 for(let i=0;i<=20;i++)rect(52+i*30,148,1,263,'#203741');
 for(let i=0;i<=8;i++)rect(52,160+i*30,602,1,'#203741');
 line([[66,385],[638,385]],muted,3);
 if(k==='gantry'){
  for(const x of [143,559]){
   line([[x-52,379],[x,203],[x+52,379]],ink,7);
   rect(x-65,369,130,14,white);
  }
  rect(78,185,544,18,ink);rect(270,165,111,49,white);
  for(const x of [284,365])rect(x,210,3,46,white);
  rect(235,255,184,10,white);caseAt(247,268,161,71,ink);
 }else if(k==='hauler'){
  rect(83,303,533,36,ink);line([[86,303],[86,237],[123,196],[219,196],[219,303]],white,6);
  rect(128,214,65,43,ink);
  for(const x of [153,292,448,546]){wheel(x,345,36);wheel(x,345,15,ink);}
  for(const x of [244,432])caseAt(x,207,167,84,white);
 }else if(k==='line'){
  for(const x of [122,578])rect(x,314,12,71,white);
  for(let i=0;i<18;i++)wheel(97+i*30,304,12,muted);
  for(const x of [130,342,501])caseAt(x,229,92,55,white);
  line([[293,290],[293,183],[451,183],[451,290]],ink,10);rect(323,200,94,8,ink);
 }else{
  rect(126,335,419,48,white);rect(296,343,130,31,dark);type(319,367,'2.48 kg',ink,21,'monospace');
  rect(168,315,335,12,muted);caseAt(211,190,241,119,ink);rect(245,221,174,56,white);
  for(let i=0;i<33;i++)rect(251+i*5,227,1+i%3,42,dark);
 }
 for(let i=0;i<3;i++){
  const y=186+i*90;rect(706,y-26,61,45,'#223b47');
  type(722,y+4,two(i+1),ink,23,'monospace');type(790,y+6,notes[i],white,27);
  rect(705,y+40,265,2,'#375260');
 }
 rect(32,432,960,2,'#3f606b');
 type(47,468,k==='parcel'?'QUARTERMASTER     /     MANIFEST':'CREW BRIEFING     /     DECK 01',muted,18,'monospace');
 for(let i=0;i<19;i++)rect(788+10*i,455,6,12,i%5===0?ink:muted);
}
export function dispatchDisplays({objects,bands,mat,stats,canvasFactory}){
 const group=bands.get(0);if(!group)return;
 const rows=[],ix=[],uv=[],p=[],v=new T.Vector3();
 const inv=group.matrixWorld.clone().invert();
 for(const o of objects){
  if(o.name!=='P4_desk_top'||!o.userData.ownerRuns||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns){
   if(!dispatchRooms.has(run.room)||run.component?.includes('-escape-'))continue;
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);
    rows.push({id:run.room,m:m.premultiply(o.matrixWorld).premultiply(inv)});
   }
  }
 }
 if(!rows.length)return;
 const c=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!c)return;
 c.width=2048;c.height=984;const ctx=c.getContext('2d');
 function add(o,n){o.name='Ship_dispatch_'+n;o.userData={shipFixtureFinish:true,noCollide:true};group.add(o);stats.staticDraws++;}
 const count={},seen={};
 for(const row of rows)row.lesson=row.id==='d01-new-3'?'parcel':keys[((seen[row.id]=(seen[row.id]||0)+1)-1)%3];
 for(const [cell,k] of keys.entries()){
  const col=cell%2,line=cell>>1,matching=rows.filter(q=>q.lesson===k);
  if(!matching.length)continue;
  ctx.save();ctx.translate(col*1024,line*492);drawing(ctx,k);ctx.restore();
  const mesh=new T.InstancedMesh(loadModel(k),mat,matching.length);
  for(const [j,{m}] of matching.entries()){
   mesh.setMatrixAt(j,new T.Matrix4().makeTranslation(.626,.071,-.006).premultiply(m));
   const n=p.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    v.set(-.486-(a-.5)*1.049,.444+(b-.5)*.504,.184).applyMatrix4(m);
    p.push(v.x,v.y,v.z);uv.push((col+.003+.994*a)/2,1-(line+.992-.984*b)/2);
   }
   ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  mesh.computeBoundingSphere();mesh.computeBoundingBox();add(mesh,k);count[k]=matching.length;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 add(new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false})),'lessons');
 stats.dispatchModels=count;
}
