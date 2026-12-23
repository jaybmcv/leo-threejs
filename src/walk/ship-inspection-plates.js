import * as T from 'three';
import {inspectionRooms} from './ship-inspection-layout.js';
import {inspectionSample} from './ship-inspection-models.js';

const subjects=[
 ['Roller bearing','Parts inspection','Outer race','Ball cage','Inner race'],
 ['Impeller','Parts inspection','Blade tips','Hub collar','Axle seat'],
 ['Exchanger','Parts inspection','Fin pack','Header','Return'],
 ['Shuttle profile','Hangar inspection','Canopy','Fuselage','Nacelle'],
 ['Flow loop','Service planning','Feed','Cross link','Pump'],
 ['Filter bank','Service planning','Vessels','Manifold','Outlets'],
 ['Dial reference','Calibration','Face','Travel','Index'],
 ['Gauge pair','Calibration','Reference','Test dial','Offset']
];
const turns=Math.PI*2;
function diagram(g,j){
 const [title,area,...items]=subjects[j];
 const blue=j===3?'#102e36':j<3?'#182b38':'#113640';
 const line=j===3?'#edca8a':'#8dd6cf',ivory='#ffeed3',muted='#90b1ba',warm='#eda55d';
 const fill=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
 function path(pts,k=line,w=4,closed=false){
  g.strokeStyle=k;g.lineWidth=w;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  if(closed)g.closePath();g.stroke();
 }
 function box(x,y,w,h,k=line,weight=4){g.lineWidth=weight;g.strokeStyle=k;g.strokeRect(x,y,w,h)}
 function ring(x,y,r,k=line,w=4){g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,turns);g.strokeStyle=k;g.stroke()}
 function text(x,y,s,size,k=ivory,mono=false){
  g.fillStyle=k;g.font='600 '+size+'px '+(mono?'Consolas, monospace':'"Segoe UI", Arial, sans-serif');g.fillText(s,x,y);
 }
 fill(0,0,1024,492,blue);
 for(let i=0;i<24;i++)fill(39+26*i,108,1,323,'#2a4853');
 for(let i=0;i<13;i++)fill(39,109+i*26,599,1,'#2a4853');
 g.lineJoin='round';g.lineCap='round';
 text(38,68,title,48);text(698,64,area.toUpperCase(),25,line,true);
 fill(39,87,946,2,'#56717b');fill(39,87,105,4,warm);
 g.save();g.translate(337,268);
 path([[-284,0],[284,0]],'#527488',1);path([[0,-144],[0,144]],'#527488',1);
 if(j<2){
  for(const r of [132,113,58,44])ring(-72,0,r,r>60?ivory:line);
  for(let i=0;i<(j?9:10);i++){
   g.save();g.translate(-72,0);g.rotate(i*turns/(j?9:10));
   if(!j)ring(0,-85,21,warm,3);
   else path([[-19,-109],[6,-111],[25,-53],[5,-56]],warm,4,true);
   g.restore();
  }
  box(141,-129,56,258,ivory);box(130,-47,80,94,line);box(158,-131,22,262,line,2);
  for(const y of [-118,-76,76,118])path([[132,y],[207,y]],warm,3);
 }else if(j===2){
  for(let i=-6;i<=6;i++)box(-6+i*23,-89,12,178,line,3);
  for(const s of [-1,1]){
   box(s*182-17,-104,34,208,ivory);
   for(const y of [-61,61])box(s*217-19,y-18,38,36,warm);
  }
  for(const y of [-61,0,61])path([[-164,y],[164,y]],warm,4);
 }else if(j===3){
  g.scale(-1,1);
  path([[-256,8],[-223,-31],[-163,-53],[123,-53],[196,-29],[196,36],[121,59],[-168,59],[-233,37],[-256,22]],line,5,true);
  path([[82,-53],[164,-124],[207,-124],[180,-32]],ivory,4);
  path([[-214,-35],[-171,-73],[-125,-73],[-111,-53]],ivory);
  for(let n=-3;n<=3;n++)ring(n*37,-10,12,ivory,3);
  path([[-189,21],[144,21]],warm,4);
  box(38,33,167,46,ivory);box(205,33,24,46,warm);
  path([[-235,112],[202,112]],muted,2);
  for(const x of [-235,202])path([[x,102],[x,122]],line,4);
 }else if(j===4){
  for(const s of [-1,1]){
   box(s*179-44,-12,88,129,ivory);
   for(let i=0;i<5;i++)fill(s*179-29,16+15*i,58,4,line);
   path([[s*136,77],[s*47,77]],warm,6);
  }
  for(const y of [-64,-114])path([[-179,-12],[-179,y],[179,y],[179,-12]],y===-64?warm:line,6);
  ring(0,77,45,ivory);ring(0,77,27,line,3);
 }else if(j===5){
  for(const x of [-157,0,157]){
   const top=x?-64:-115;
   box(x-49,top,98,74-top);box(x-22,top-17,44,17,ivory);
   box(x-11,top+23,22,26-top,ivory,3);path([[x,74],[x,117]],warm,6);
  }
  path([[-224,117],[224,117]],warm,7);
 }else{
  for(const cx of (j===6?[0]:[-124,124])){
   const r=j===6?124:100;
   ring(cx,0,r,ivory);ring(cx,0,r-12,line,3);
   for(let i=-12;i<=12;i++){
    const a=i*.169,b=r-20,c=b-(i%3===0?19:8),point=d=>[cx+d*Math.sin(a),-d*Math.cos(a)];
    path([point(b),point(c)],i>8?warm:line,3);
   }
   const a=cx>0?-.757:.583;
   path([[cx,0],[cx+(r-35)*Math.sin(a),-(r-35)*Math.cos(a)]],warm,7);ring(cx,0,8,warm);
  }
 }
 g.restore();
 for(let i=0;i<3;i++){
  const y=166+i*94;
  text(699,y,'0'+(i+1),23,warm,true);text(750,y,items[i],28);
  fill(699,y+19,275,2,'#486572');
  for(let k=0;k<14;k++)fill(700+k*19,y+29,11,5,k<(8+(j+i*2)%6)?line:'#40616b');
 }
 text(39,466,'LEO    /    '+(j===3?'ORBITAL FLEET':j<3?'SPARES':'ENGINEERING'),20,muted,true);
 text(699,466,'PLATE    /    0'+(j+1),20,muted,true);
}
export function fitInspection({objects,bands,mat,stats,canvasFactory}){
 const groups=new Map(),seen={};
 for(const o of objects){
  if(o.name!=='P4_desk_top'||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns||[]){
   const id=run.room,spec=inspectionRooms[id];if(!spec||run.component?.includes('-escape-'))continue;
   const deck=Number(id.slice(1,3)),group=bands.get(deck-1);if(!group)continue;
   if(!groups.has(group))groups.set(group,{instances:new Map(),inv:group.matrixWorld.clone().invert(),look:deck===1?'Flight Test':deck===2?'Ocean Liner':'White Refit'});
   const {instances,inv}=groups.get(group);
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld).premultiply(inv);
    const n=seen[id]||0,j=spec.models[n%spec.models.length];seen[id]=n+1;
    if(!instances.has(j))instances.set(j,[]);instances.get(j).push(m);
   }
  }
 }
 if(!groups.size)return;
 const c=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!c)return;
 c.width=c.height=2048;const g=c.getContext('2d');
 for(let j=0;j<8;j++){g.save();g.translate(j%2*1024,(j>>1)*512);diagram(g,j);g.restore()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const ink=new T.MeshBasicMaterial({map,toneMapped:false});
 const count=Array(8).fill(0),v=new T.Vector3();
 for(const [group,{instances,look}] of groups){
  const pos=[],uv=[],ix=[];
  function add(o,k){o.name='Ship_metrology_'+k;o.userData={shipFixtureFinish:true,noCollide:true};group.add(o);stats.staticDraws++}
  for(const [j,rows] of instances){
   const sample=new T.InstancedMesh(inspectionSample(j,look),mat,rows.length);
   rows.forEach((m,i)=>{
    sample.setMatrixAt(i,new T.Matrix4().makeTranslation(.626,look==='Flight Test'?.071:.073,-.006).premultiply(m));
    const n=pos.length/3;
    for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
     v.set(-.486-(s-.5)*1.049,.444+(t-.5)*.504,.184).applyMatrix4(m);
     pos.push(v.x,v.y,v.z);uv.push((j%2*1024+3+s*1018)/2048,1-((j>>1)*512+3+(1-t)*486)/2048);
    }
    ix.push(n,n+1,n+2,n,n+2,n+3);count[j]++;
   });
   sample.computeBoundingBox();sample.computeBoundingSphere();add(sample,j);
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals();
  add(new T.Mesh(geom,ink),'plates');
 }
 stats.inspection={models:count,rooms:seen};
}
