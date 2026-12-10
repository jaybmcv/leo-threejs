import * as T from 'three';
import {benchType} from './ship-bench-register.js';
import {sampleGeometry} from './ship-workshop-models.js';

// A single sheet per deck. The rear drawing and front caption share a cell.
// The last row holds serials for up to 30 stations in any of these rooms.
const labels={
 circuit:['Circuit repair','Sensor board','Capacitors','Terminals'],drive:['Gear train','Drive gear','Axle','Bearing'],
 cartridge:['Water filters','Cartridge','Core','Seal'],reuse:['Fan repair','Guard','Impeller','Switch'],
 motor:['Motor winding','Commutator','Rotor','Coils'],piston:['Piston set','Crown','Rod','Crank'],
 pleats:['Air filters','Frame','Pleats','Gasket'],wheel:['Hand wheels','Tire','Rim','Hub'],
 casters:['Caster fitting','Stem','Fork','Wheel'],grips:['Hand grips','Sleeve','Brake','Post'],
 optics:['Optical bench','Eyepiece','Objective','Stage'],footrest:['Foot supports','Hinge','Stay','Footplate'],
 light:['Exam lamps','Arm','Shade','Base']
};
function plate(c,kind,care){
 const [name,...items]=labels[kind],ink=care?'#92e0c7':'#ffc374',white='#f0f2e6',field=care?'#143e42':'#142f40',mid=care?'#538780':'#457284',tau=2*Math.PI;
 function rect(x,y,w,h,k=white){c.fillStyle=k;c.fillRect(x,y,w,h);}
 function line(x,y,a,b,k=white,w=4){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=k;c.lineWidth=w;c.stroke();}
 function ring(x,y,r,k=white,w=4){c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=k;c.lineWidth=w;c.stroke();}
 function box(x,y,w,h,k=white){c.strokeStyle=k;c.lineWidth=4;c.strokeRect(x,y,w,h);}
 function text(s,x,y,k,size){c.fillStyle=k;c.font='600 '+size+'px Arial';c.fillText(s,x,y);}
 rect(0,0,1024,504,field);rect(31,30,6,61,ink);text(name,58,79,white,46);
 text(care?'CARE    /    05':'SERVICE    /    04',774,70,ink,24);
 rect(31,112,962,2,mid);
 for(let x=39;x<596;x+=36)rect(x,132,1,247,mid);
 for(let y=145;y<387;y+=36)rect(32,y,568,1,mid);
 for(let i=0;i<3;i++){
  text('0'+(i+1),663,193+i*73,ink,23);text(items[i],725,193+i*73,white,27);
  rect(658,217+i*73,328,2,mid);
 }
 if(kind==='casters'){
  for(const x of [152,436]){
   ring(x,282,78);ring(x,282,58);ring(x,282,16,ink);
   line(x,282,x+48,190,ink,12);box(x-5,171,106,17);box(x+32,139,29,32,ink);
  }
 }else if(kind==='wheel'||kind==='reuse'){
  for(const r of [19,33,90,107])ring(309,251,r,r===90?ink:white);
  for(let i=0;i<16;i++){
   const x=Math.cos(i*tau/16),y=Math.sin(i*tau/16);
   line(309+x*33,251+y*33,309+x*90,251+y*90,white,2);
  }
  for(const [x,r] of [[98,28],[516,45]]){
   ring(x,252,r);ring(x,252,r*.4,ink);line(x-46,252,x+46,252,mid,2);
  }
 }else if(kind==='piston'){
  box(79,289,455,19);
  for(const [i,x] of [142,299,456].entries()){
   const y=[200,147,169][i];
   ring(x,298,34);ring(x,298,16);line(x-20,283,x,y+52,ink,10);
   box(x-44,y,88,55);box(x-43,y+9,85,9,ink);ring(x,y+41,7);
  }
 }else if(kind==='motor'||kind==='drive'){
  box(76,234,463,37);
  for(const x of [127,310,486]){
   const h=x===310?184:143;
   box(x-32,252-h/2,64,h,ink);box(x-23,265-h/2,46,h-26);
   for(let i=0;i<8;i++)rect(x-20,270-h/2+i*(h-38)/8,40,3,white);
  }
 }else if(kind==='pleats'||kind==='cartridge'||kind==='circuit'){
  box(91,162,430,183);box(109,180,393,147,ink);
  for(let i=0;i<10;i++){
   const x=125+37*i;
   if(kind==='circuit'){box(x,202+(i%2)*41,23,56);line(x+11,301,x+11,258+(i%2)*41,ink,3);}
   else{line(x,194,x+13,312);line(x+13,312,x+26,194,ink);}
  }
 }else if(kind==='grips'){
  for(const x of [132,398]){
   box(x,314,107,22);box(x+47,206,18,108);box(x-40,166,205,38,ink);
   for(let i=0;i<10;i++)line(x-33+20*i,170,x-33+20*i,200,white,4);
   ring(x+103,224,14);line(x+96,235,x+20,261,ink,8);line(x+20,261,x-29,261,ink,8);
  }
 }else if(kind==='footrest'){
  for(const x of [66,343]){
   box(x,301,190,29);box(x+13,272,162,28,ink);line(x+177,303,x+223,205,white,13);
   ring(x+225,202,18,ink);ring(x+225,202,7);line(x+226,185,x+226,147,white,12);
   for(let i=0;i<8;i++)line(x+23+19*i,276,x+23+19*i,297,white,2);
  }
 }else if(kind==='optics'){
  box(175,340,237,18);line(361,338,407,207,white,13);line(407,207,294,166,white,12);
  box(264,166,72,37,ink);ring(387,249,23,ink);ring(387,249,12);
  line(295,166,260,133,white,15);line(321,166,286,133,white,15);
  for(let x=271;x<337;x+=23)box(x,204,13,23);
  box(205,261,186,14,ink);box(258,306,72,34);box(271,292,46,13,ink);
 }else{
  box(214,342,195,19);line(321,336,439,212,white,9);
  line(439,212,201,161,ink,9);ring(439,212,17);ring(201,161,15,ink);
  rect(194,177,13,32);line(172,209,230,209);line(172,209,142,256);
  line(230,209,260,256);line(142,256,260,256,ink,8);
  for(const delta of [-1,0,1])line(201+delta*33,270,201+delta*65,313,ink,3);
 }
 rect(34,405,956,3,mid);rect(34,431,10,49,ink);text(name,69,474,white,48);
}
function sheet(factory,types,care){
 const c=factory?.()||globalThis.document?.createElement('canvas');if(!c)return;
 c.width=c.height=2048;const ctx=c.getContext('2d');
 for(const [i,k] of types.entries()){
  ctx.save();ctx.translate(i%2*1024,Math.floor(i/2)*504);plate(ctx,k,care);ctx.restore();
 }
 ctx.fillStyle='#112433';ctx.fillRect(1024,1512,1024,536);
 ctx.fillStyle=care?'#b2ebdb':'#ffd493';ctx.font='bold 49px monospace';
 for(let i=0;i<32;i++)ctx.fillText(String(i+1).padStart(2,'0'),1056+(i%8)*128,1595+Math.floor(i/8)*128);
 const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;return map;
}
export function fitWorkshopModels({objects,bands,mat,stats,canvasFactory}){
 const rows=[];
 for(const o of objects){
  if(o.name!=='P4_workbench'||!o.userData.ownerRuns||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns){
   const id=run.room,kind=benchType(id);if(!kind||run.component?.includes('-escape-'))continue;
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);
    rows.push({id,kind,m:m.premultiply(o.matrixWorld)});
   }
  }
 }
 stats.workshopSamples={};
 for(const deck of [4,5]){
  const group=bands.get(deck-1),rack=rows.filter(q=>q.id.startsWith('d0'+deck+'-'));
  if(!group||!rack.length)continue;
  const inv=group.matrixWorld.clone().invert(),types=[...new Set(rack.map(q=>q.kind))];
  const map=sheet(canvasFactory,types,deck===5),p=[],uv=[],ix=[],v=new T.Vector3();
  function add(o,k){o.name='Ship_workshop_'+k;o.userData={shipFixtureFinish:true,noCollide:true};group.add(o);stats.staticDraws++;}
  function print(m,cx,cy,cz,w,h,left,top,width,height){
   const n=p.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    v.set(cx+(a-.5)*w,cy+(b-.5)*h,cz).applyMatrix4(m);p.push(v.x,v.y,v.z);
    uv.push((left+a*width)/2048,1-(top+(1-b)*height)/2048);
   }
   ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  for(const [j,kind] of types.entries()){
   const batch=rack.filter(q=>q.kind===kind),left=j%2*1024,top=Math.floor(j/2)*504;
   const poses=[[],[],[]];
   for(const [i,{m,id}] of batch.entries()){
    m.premultiply(inv);
    const v=i%3;
    poses[v].push(m.clone().multiply(new T.Matrix4().makeTranslation(0,.546,-.111)));
    print(m,0,1.32,.476,1.871,.69,left+8,top+8,1008,389);
    print(m,.022,1.663,.352,-1.741,.13,left+8,top+418,1008,77);
    print(m,-.929,1.663,.352,-.143,.143,1028+(i%8)*128,1516+Math.floor(i/8)*128,120,120);
    stats.workshopSamples[id]=(stats.workshopSamples[id]||0)+1;
   }
   for(const [k,instances] of poses.entries()){
    if(!instances.length)continue;
    const mesh=new T.InstancedMesh(sampleGeometry(kind,k),mat,instances.length);
    instances.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingBox();mesh.computeBoundingSphere();add(mesh,kind+'_'+k);
   }
  }
  if(!map)continue;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  add(new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false})),'registration');
 }
}
