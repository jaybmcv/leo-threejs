import * as T from 'three';
import {parts} from './ship-salon-joinery.js';
import {bucket,finishBucket} from './ship-fixture-geometry.js';
import {printSheet,sheetHeight} from './ship-study-plates.js';
export {studyModel} from './ship-study-instruments.js';

// Explicit opt-in. The source batches also contain pieces from unrelated rooms.
const rooms={
 'd16-launch-d-03':'piano','d16-launch-d-04':'organ',
 'd16-launch-d-05':'orbit','d16-launch-d-06':'clay','d17-launch-d-03':'flower',
 'd03-launch-d-19':'seed','d03-launch-d-29':'seed','d17-launch-d-01':'seed',
 'd16-launch-d-01':'physics','d16-launch-d-02':'astronomy','d16-launch-d-07':'waves'
};
export function studyRecipe(id,name){
 const type=rooms[id];if(!type)return;
 if(type==='piano'||type==='organ'){
  if(name==='P4_music_stand')return 'study/'+type;
  if(name==='P4_stage_pad')return type==='piano'?'study/stage':'study/tealStage';
  if(name==='P4_console_screen')return 'study/score';
 }
 if(['orbit','clay','flower'].includes(type)){
  if(name==='P4_exhibit')return 'study/base';
  if(name==='P4_console_screen')return 'galleryLabel';
 }
 if(type==='seed')return {P4_rack_back:'study/archive',P4_rack_shelf:'study/shelf',P4_rack_post:'study/post',P4_crop_tray:'study/tray'}[name];
 if(['physics','astronomy','waves'].includes(type)&&name==='P4_console_screen')return type==='waves'?'screen/monitor':'screen/nav';
}
const pi=Math.PI;
function caption(ink,type,i,{x,y,z}){
 const tile=i+({clay:5,orbit:0,flower:10})[type],dx=type==='flower'?1:0,dz=dx?0:type==='clay'?-1:1;
 const start=ink.p.length/3;
 for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
  const u=(a-.5)*.644;
  ink.p.push(x+u*dz+.574*dx,y-.595+(b-.5)*.149,z-u*dx+.574*dz);
  ink.n.push(dx,0,dz);
  ink.uv.push((tile%4+.01+.98*a)/4,1-(3072+128*Math.floor(tile/4)+125-122*b)/sheetHeight);
 }
 ink.ix.push(start,start+1,start+2,start,start+2,start+3);
}
function specimen(k,type,index,{x,y,z}){
 const {solid,lathe,edge}=k;
 const local=(g,key)=>solid(g.translate(x,y,z),key);
 const ball=(u,v,w,r,key)=>local(new T.SphereGeometry(r,16,10).translate(u,v,w),key);
 if(type==='orbit'){
  const tilt=(index-2)*.29;
  lathe(x,y,z,[[.14,-.286],[.085,-.23],[.025,-.207],[.025,.23]],'brass');
  ball(0,.219,0,.164,['clay','petrol','ochre','cobalt','red'][index]);
  for(let j=0;j<3;j++){
   const a=.39+j*.73+tilt,b=.54+j*.49,c=(index+.43)*1.21+j*1.38,r=.32+j*.073;
   local(new T.TorusGeometry(r,.013,6,48).rotateX(a).rotateY(b).translate(0,.219,0),j===1?'enamel':'brass');
   const p=new T.Vector3(Math.cos(c)*r,Math.sin(c)*r,0).applyAxisAngle(new T.Vector3(1,0,0),a).applyAxisAngle(new T.Vector3(0,1,0),b);
   ball(p.x,.219+p.y,p.z,.047,j===0?'amber':'enamel');
  }
 }else if(type==='clay'){
  const vases=[
   [[.127,0],[.145,.08],[.317,.21],[.369,.46],[.309,.623],[.112,.73],[.093,.89],[.137,.947]],
   [[.185,0],[.236,.18],[.211,.395],[.125,.532],[.244,.706],[.206,.849]],
   [[.157,0],[.17,.1],[.261,.43],[.275,.68],[.101,.887],[.094,1.056]],
   [[.163,0],[.217,.092],[.37,.185],[.424,.368],[.266,.566],[.193,.635]],
   [[.187,0],[.205,.085],[.155,.257],[.160,.469],[.3,.57],[.326,.77],[.209,.924]]
  ];
  const a=vases[index],clay=['petrol','red','midnight','sage','deepTeal'][index];
  const curve=new T.SplineCurve(a.map(([r,h])=>new T.Vector2(r,h)));
  for(let j=1;j<a.length;j++){
   const mix=f=>curve.getPoint((j-1+f)/(a.length-1)).toArray();
   lathe(x,y-.286,z,[0,.225,.45,.675,.9].map(mix),j===3?'enamel':clay,32);
   lathe(x,y-.286,z,[mix(.9),mix(1)],'brass',32);
  }
  const [r,h]=a.at(-1);
  lathe(x,y-.286,z,[[r,h],[r-.02,h],[r-.025,h-.06],[0,h-.11]],'graphite',36);
  if(index%2===0)for(const s of [-1,1]){
   const pts=a.slice(2,-1).map(([u,v],j)=>new T.Vector3(x+s*(u+.12*Math.sin(j*pi/(a.length-4))),y+v-.286,z));
   edge(pts,.022,'brass');
  }
 }else{
  lathe(x,y,z,[[.14,-.286],[.185,-.106],[.193,-.065],[0,-.065]],'oak');
  const p=t=>new T.Vector3(x+.089*Math.sin(4*t),y-.08+t,z+.047*t);
  edge([p(0),p(.29),p(.68),p(.99)],.022,'emerald');
  for(let i=0;i<9;i++){
   const a=i*2.4,q=p(.06+i*.083);
   solid(new T.SphereGeometry(1,12,6).scale(.211,.019,.085).translate(.192,0,0).rotateZ(.54).rotateY(a).translate(...q.toArray()),i%2?'sage':'emerald');
  }
  const q=p(.985);
  for(let j=0;j<18;j++)solid(new T.SphereGeometry(1,12,6).scale(j<10?.224:.148,.038,.095).translate(.152,0,0).rotateZ(j<10?.17:.69).rotateY(j*2.4).translate(...q.toArray()),index?'alabaster':'clay');
  ball(q.x-x,q.y-y+.082,q.z-z,.103,'amber');
 }
}
function dressWalls(k,ink,r,type){
 const xs=r.polygon.map(p=>p[0]),zs=r.polygon.map(p=>p[1]),west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs);
 const cx=(west+east)/2,cz=(north+south)/2,base=r.y;
 let prints=0;
 // Horizontal coordinate on the wall, height, and distance from its centre plane.
 function wall(x,z,dx,dz){
  const pos=(u,v,t)=>[x+u*dz+t*dx,base+v,z-u*dx+t*dz];
  const box=(u,v,t,w,h,d,key)=>k.box(...pos(u,v,t),dx?d:w,h,dx?w:d,key);
  function plate(u,i,w=3.64,y=1.844){
   const h=w/2;
   box(u,y,.13,w+.22,h+.22,.115,'walnut');
   box(u,y,.19,w+.134,h+.134,.03,'brass');
   box(u,y,.209,w+.071,h+.071,.02,'graphite');
   const start=ink.p.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    ink.p.push(...pos(u+(a-.5)*w,y+(b-.5)*h,.224));ink.n.push(dx,0,dz);
    ink.uv.push((i%2+.008+.984*a)/2,1-(Math.floor(i/2)+.984-.968*b)*512/sheetHeight);
   }
   ink.ix.push(start,start+1,start+2,start,start+2,start+3);
   const top=y+h*.5+.218;
   for(const s of [-1,1])box(u+s*w*.186,top,.201,.046,.053,.252,'brass');
   box(u,top,.333,w*.61,.076,.094,'brass');
   box(u,top-.046,.339,w*.58,.02,.08,'opal');
   prints++;
  }
  function reeds(u,accent){
   box(u,1.851,.128,3.91,2.26,.091,accent);
   for(let j=-15;j<=15;j++){
    const y=.72+.69*Math.cos(.419*j)**2+.65*Math.cos(.206*j)**2;
    box(u+j*.121,1.851,.205,.073,y,.083,j%4?'oak':'brass');
   }
   for(const s of [-1,1])box(u,1.851+s*1.118,.195,3.91,.041,.085,'brass');
  }
  // Teaching models built as a shallow relief, under the suspended room sign.
  function demonstration(){
   const width=type==='waves'?4.41:7.98,mid=1.317;
   box(0,mid,.141,width,1.655,.126,'walnut');
   box(0,mid,.21,width-.095,1.556,.029,'brass');
   box(0,mid,.237,width-.163,1.49,.031,'deepTeal');
   box(0,.528,.252,width+.065,.093,.357,'walnut');
   box(0,.536,.431,width,.018,.011,'brass');
   const sphere=(u,y,r,key)=>k.solid(new T.SphereGeometry(r,18,12).scale(1,1,.57).translate(...pos(u,y,.264)),key);
   if(type==='astronomy'){
    const radii=[.42,.062,.117,.135,.088,.319,.285,.19,.17];
    const hues=['opal','nickel','ochre','petrol','clay','oak','enamel','cobalt','indigo'];
    for(let i=0;i<9;i++){
     const u=(i-4)*.82+(i?0:-.03);
     sphere(u,mid,radii[i],hues[i]);
     if(i===6)k.solid(new T.TorusGeometry(.376,.016,5,36).scale(1,.3,1).rotateZ(.34).translate(...pos(u,mid,.45)),'brass');
     box(u,mid-.536,.267,.18,.028,.028,'brass');
    }
   }else if(type==='physics'){
    for(let i=-7;i<=7;i++){
     const x=i*.473,gap=.33+.35*Math.sin(i*.68);
     box(x,mid+.54-gap/2-.121,.285,.013,gap+.242,.014,'brass');
     sphere(x,mid+.30-gap,.122,i%3?'enamel':'brass');
    }
    box(0,mid+.54,.301,7.21,.058,.094,'brass');
   }else{
    for(let i=-20;i<=20;i++){
     const dy=.48*Math.sin(.29*i)*Math.cos(.09*i);
     box(i*.094,mid,.283,.038,.10+Math.abs(dy)*2,.047,'brass');
     sphere(i*.094,mid+dy,.047,'opal');
    }
   }
  }
  return {plate,reeds,demonstration};
 }
 const left=wall(west,cz,1,0),right=wall(east,cz,-1,0),near=wall(cx,north,0,1),far=wall(cx,south,0,-1);
 if(['piano','organ','orbit','clay'].includes(type)){
  const reverse=type==='clay',side=reverse?right:left,other=reverse?left:right;
  const picks={piano:[1,10,3,0],organ:[2,8,10,1],orbit:[11,0,8,1],clay:[3,2,1,0]}[type];
  for(let j=0;j<4;j++)side.plate((j-1.5)*6.93,picks[j],4.16);
  if(type==='piano'||type==='organ'){
   for(let j=0;j<5;j++)other.reeds(9.9-j*5.8,type==='piano'?'claret':'deepTeal');
  }else for(let j=-1;j<=1;j++)other.plate(j*8.51,type==='orbit'?9+j:6+j);
 }else if(type==='seed'||type==='flower'){
  const side=r.id==='d03-launch-d-29'||type==='flower';
  const [a,b]=side?[near,far]:[left,right];
  a.plate(0,4);b.plate(0,6);
  const back=side?left:near;
  for(const j of [-1,1])back.plate(j*1.83,j<0?5:7,2.86,1.195);
 }else{
  const focus=type==='physics'?8:type==='astronomy'?11:10;
  const back=cz<0?near:far,span=east-west;
  back.demonstration();
  for(let j=-1;j<=1;j++){
   left.plate(j*8.38,8+(focus+j+1)%4,4.2);
   right.plate(j*8.38,(focus+j+1)%4,4.2);
  }
  for(const s of [-1,1])back.plate(s*span*.362,s===1?focus:9,span>20?4.03:2.6,span>20?1.84:1.29);
 }
 return prints;
}
export function fitStudies({roomIndex,bands,objects,mat,stats,canvasFactory,finishForRoom}){
 const anchors=new Map(),matrix=new T.Matrix4();
 for(const o of objects)if(o.name==='P4_exhibit')for(const run of o.userData.ownerRuns||[]){
  if(!rooms[run.room])continue;
  if(!anchors.has(run.room))anchors.set(run.room,[]);
  for(let i=run.start;i<run.start+run.count;i++){
   o.getMatrixAt(i,matrix);anchors.get(run.room).push(new T.Vector3().setFromMatrixPosition(matrix));
  }
 }
 stats.studies=[];let prints;
 for(const [id,type] of Object.entries(rooms)){
  const r=roomIndex.get(id);if(!r?.polygon?.length)continue;
  const group=bands.get(Math.floor((r.y+40.7)/4)),look=finishForRoom(id,r.deck);if(!group||!look||look==='Preserve')continue;
  const k=parts(look),ink=bucket(),a=anchors.get(id)||[];
  a.sort((p,q)=>type==='flower'?q.x-p.x:Math.abs(p.z)-Math.abs(q.z));
  prints??=printSheet(canvasFactory);
  a.forEach((p,i)=>{specimen(k,type,i,p);if(prints)caption(ink,type,i,p);});
  const count=prints?dressWalls(k,ink,r,type):0;
  for(const [data,material,part] of [[k.d,mat,'joinery'],[ink,prints,'art']]){
   if(!data.ix.length)continue;
   const mesh=new T.Mesh(finishBucket(data),material);
   mesh.name='Ship_studies_'+id+'_'+part;
   mesh.userData.shipFixtureFinish=true;mesh.userData.noCollide=true;
   group.add(mesh);stats.staticDraws++;
  }
  stats.studies.push({id,type,prints:count,exhibits:a.length});
 }
}
