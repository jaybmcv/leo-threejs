import * as T from 'three';
import {coast} from './ship-shore-mural.js';
import {destination,line} from './liner-type.js';

const cream='#fff0cb',aqua='#82d6cc',honey='#f2b15d',navy='#142d3c';
function tools(c,w,h){
 function stroke(pts,k=cream,d=2,loop=false){
  c.strokeStyle=k;c.lineWidth=d;c.beginPath();
  for(const [x,y] of pts)c.lineTo(x,y);
  if(loop)c.closePath();c.stroke();
 }
 function circle(x,y,s,k=cream,d=2){
  c.strokeStyle=k;c.lineWidth=d;c.beginPath();c.arc(x,y,s,0,Math.PI*2);c.stroke();
 }
 function label(text,x,y,max,size,k=cream,align='left'){
  line(c,text,x,y,max,size,{align,ink:k,track:.045});
 }
 c.fillStyle=navy;c.fillRect(0,0,w,h);
 for(let x=16;x<w;x+=24)stroke([[x,0],[x,h]],'#1e3c48',1);
 for(let y=16;y<h;y+=24)stroke([[0,y],[w,y]],'#1e3c48',1);
 return {stroke,circle,label};
}
function routing(c,w,h,layout){
 const {stroke,circle,label}=tools(c,w,h);
 const xy=([x,z])=>[502+(x-20)*1.89,238+z*1.89];
 const shell=layout.decks[0].slab.outline.filter((v,i)=>!(i%7)).map(xy);
 stroke(shell,cream,2,true);c.fillStyle='#234350';c.fill();
 const types=[['consolidat','Freight bays',honey],['packaging','Packaging','#e2987b'],['parcel sorting','Mail rooms',aqua],['supply','Stores','#c7d4ad']];
 for(const r of layout.rooms){
  if(r.deck!==1||!r.polygon?.length||r.aggregate||r.openPlan)continue;
  const color=types.find(([rx])=>r.name?.toLowerCase().includes(rx))?.[2];
  stroke(r.polygon.map(xy),'#51717b',1.4,true);c.fillStyle=color||'#43616a';c.fill();
  if(r.id==='d01-launch-d-34'){
   const [x,y]=xy([r.x,r.z]);circle(x,y,24,honey,3);
   stroke([[x+17,y-17],[x+52,y-52],[x+128,y-52]],honey,2);label('04',x+134,y-52,80,19,honey);
  }
 }
 stroke([[21,239],[982,239]],'#c3d4c9',1.3);
 label('CARGO  /  01',43,44,426,31,cream);label('BOW',918,364,75,16,aqua);label('AFT',37,371,79,16,aqua);
 label('FREIGHT CONSOLIDATION',42,h-40,610,21,aqua);
 stroke([[1008,29],[1008,h-29]],'#567580');
 label('Stowage',1041,69,240,41);label('DECK PLAN',1043,117,244,20,aqua);
 for(const [i,[,title,k]] of types.entries()){
  c.fillStyle=k;c.fillRect(1041,183+i*61,23,22);label(title,1082,194+i*61,219,24);
 }
}
function sort(c,w,h){
 const {label,stroke}=tools(c,w,h);label('Mail sorting',35,48,477,39);label('DECK INDEX',w-32,51,227,22,honey,'right');
 stroke([[33,86],[w-33,86]],aqua);
 for(const [i,[num,title,k]] of [
  ['01 – 02','Cargo & transfer',honey],['03 – 04','Farms & life support',aqua],['05','Medical & shelter','#eca48a'],
  ['06 – 15','Neighborhoods',cream],['16','Education & recreation',aqua],['17 – 19','Gardens & commons','#cbdfac'],['20','Command & operations',honey]
 ].entries()){
  const y=121+46*i;c.fillStyle=k;c.fillRect(37,y-13,7,26);
  label(num,68,y,167,27,k);label(title,266,y,427,25);
 }
}
function diagram(c,w,h,key){
 const {label,stroke,circle}=tools(c,w,h),wheel=key==='wheels';
 const x=253,y=287;
 label(wheel?'Wheel fitting':'Bearing assembly',39,51,557,40);
 label(wheel?'FIT   /   04':'SHOP   /   03',775,53,239,22,honey,'right');
 stroke([[35,90],[774,90]],'#587c86');
 const radii=wheel?[18,31,129,154,162,178]:[39,57,83,129,151,173];
 for(const [i,r] of radii.entries())circle(x,y,r,[aqua,cream,honey][i%3],i%2?2:4);
 for(let i=0;i<24;i++){
  const t=i*Math.PI/12;
  const at=(r,a=t)=>[x+r*Math.cos(a),y+r*Math.sin(a)];
  if(wheel)stroke([at(31,t+(i%2?.38:-.38)),at(153)],aqua,1.6);
  else{
   circle(...at(106),12,aqua,2);
   if(i%3===0)circle(...at(162),5,honey,1.5);
  }
 }
 const list=wheel?['Push rim','Spokes','Hub','Tire']:['Retainer','Ball race','Inner ring','Housing'];
 list.forEach((v,i)=>{
  const a=[-1.04,-.47,.7,1.04][i],r=(wheel?[129,86,27,178]:[146,104,58,172])[i],yy=162+i*85,xx=x+r*Math.cos(a),ty=y+r*Math.sin(a);
  circle(xx,ty,7,honey,3);stroke([[xx,ty],[462,yy],[525,yy]],honey,2);
  label('0'+(i+1),546,yy,48,22,aqua);label(v,598,yy,188,23);
 });
}
function materials(c,w,h){
 const {label,stroke}=tools(c,w,h);label('Packing stock',27,47,359,36);
 label('RETURNABLES',28,93,338,19,aqua);stroke([[26,126],[385,126]],aqua);
 for(const [i,t] of ['Kraft paper','Cotton tape','Reinforced wrap','Felt liners','Flat cartons'].entries()){
  const y=179+70*i;label('0'+(i+1),28,y,48,21,honey);label(t,94,y,300,27);
  stroke([[26,y+32],[385,y+32]],'#44606d',1);
 }
}
const plates=[
 ['Decks 01 – 05','MAIL   /   A'],['Decks 06 – 15','MAIL   /   B'],['Decks 16 – 20','MAIL   /   C'],
 ['Inbound','FREIGHT   /   A'],['Outbound','FREIGHT   /   B'],['Wrap rolls','PACKING   /   04'],
 ['Gear train','MECHANICAL   /   03'],['Hand wheels','FITTING   /   04'],['Grip samples','FITTING   /   04'],
 ['Shafts & couplings','MECHANICAL   /   03'],['Flat cartons','PACKING   /   04'],['Straps & buckles','SORTING   /   02']
];
export function designSheet(make,layout){
 const cv=make?.()||globalThis.document?.createElement('canvas');if(!cv)return;
 const S=2048,slots=new Map();cv.width=cv.height=S;const c=cv.getContext('2d');
 function cell(id,x,y,w,h,fn){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();fn(c,w,h);c.restore();slots.set(id,[x,y,w,h]);
 }
 cell('coast',0,0,S,420,coast);
 cell('freight',0,420,1320,460,(c,w,h)=>routing(c,w,h,layout));cell('post',1320,420,728,460,sort);
 cell('gears',0,880,816,528,(c,w,h)=>diagram(c,w,h,'gears'));
 cell('wheels',816,880,816,528,(c,w,h)=>diagram(c,w,h,'wheels'));cell('packing',1632,880,416,528,materials);
 plates.forEach(([title,cap],i)=>cell(i,(i%4)*512,1412+Math.floor(i/4)*160,512,156,(c,w,h)=>destination(c,w,h,title,cap)));
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return {slots,S,material:new T.MeshBasicMaterial({map,toneMapped:false})};
}
export function printQuads({slots,S}){
 const pos=[],uv=[],ix=[];
 function face(id,x,y,z,w,h,start=0,end=1){
  const i=pos.length/3,[a,b,l,t]=slots.get(id);
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   pos.push(x+(u-.5)*w,y+(v-.5)*h,z);
   uv.push((a+2+(l-4)*(start+u*(end-start)))/S,1-(b+2+(t-4)*(1-v))/S);
  }
  ix.push(i,i+1,i+2,i,i+2,i+3);
 }
 function geometry(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 return {face,geometry};
}
