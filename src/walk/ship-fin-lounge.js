import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bucket,boundsFor,finishBucket} from './ship-fixture-geometry.js';
import {parts} from './ship-salon-joinery.js';
import {cushion} from './ship-soft-furnishings.js';

// Orient the paired sets from their native table positions. The fringe is
// inside each seating island, clear of the centre route and the glass.
const replaces=new Set(['Passenger_bench','Seat_cushion','Seat_back','Polish_tailored_seam','Coffee_table','Table_support']);
const look='Observatory';
const V=(...q)=>new T.Vector3(...q);
function upholstery(){
 const {d,lamps,solid,box,sweep,edge,lathe}=parts(look);
 const round=(x,y,z,w,h,l,r,k,a=0)=>solid(new RoundedBoxGeometry(w,h,l,2,r).rotateX(a).translate(x,y,z),k);
 const oval=(x,y,z,rx,rz,thick,k)=>solid(new T.CylinderGeometry(1,1,thick,56).scale(rx,1,rz).translate(x,y,z),k);
 // Curved mahogany seat shell. Cut the end cheeks from a continuous
 // swept section so that the concave crest flows into the seat pan.
 round(0,.344,0,4,.178,.908,.087,'walnut');
 round(0,.398,0,4.009,.02,.914,.009,'brass');
 round(0,.69,-.382,3.992,.844,.134,.066,'walnut',-.087);
 box(0,.384,-.474,3.83,.021,.02,'brass');
 box(0,1.09,-.485,3.866,.013,.019,'brass');
 for(const s of [-1,1]){
  for(const z of [-.301,.301]){
   const x=s*1.813;
   edge([V(x*.97,.308,z*.67),V(x*.97,.215,z*.756),V(x,.086,z),V(x+s*.032,.025,z*1.098)],.031,'brass');
   lathe(x+s*.032,0,z*1.098,[[0,.019],[.052,.019],[.048,.038],[.026,.058]],'brass',12);
  }
  const profile=[[-.445,1.01],[-.405,1.071],[-.329,1.083],[-.219,1.047],[-.142,.97],[-.054,.793],[.051,.699],[.193,.629],[.368,.581],[.421,.539],[.441,.438],[.389,.339],[-.36,.33],[-.437,.389],[-.445,1.01]];
  const pts=x=>profile.map(([z,y])=>V(x*s,y,z));
  const contours=[pts(1.883),pts(1.972),pts(1.997)];
  sweep(s<0?contours.slice().reverse():contours,'walnut');
  for(const ix of [0,2]){
   const verts=contours[ix].slice(0,-1),p=verts.flatMap(v=>v.toArray());
   const tri=T.ShapeUtils.triangulateShape(verts.map(v=>new T.Vector2(v.y,v.z)),[]).flat();
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(tri);
   g.computeVertexNormals();
   if(g.attributes.normal.getX(0)*s*(ix?1:-1)<0){g.setIndex(tri.reverse());g.computeVertexNormals();}
   solid(g,'walnut');
  }
  edge(contours[2].slice(0,12),.009,'brass');
 }
 for(let i=0;i<4;i++)cushion(d,look,[(i-1.5)*.941,.508,.046],[.952,.247,.784],'midnight',.025,24);
 for(let i=0;i<16;i++){
  const x=(i-7.5)*.2359;
  round(x,.813,-.239,.251,.636,.249,.116,'midnight',-.136);
  if(i%4===3&&i<15)round(x+.117,.819,-.205,.01,.542,.116,.004,'brass',-.136);
 }
 for(const s of [-1,1]){
  const x=1.515*s;
  solid(new T.CylinderGeometry(.11,.11,.603,20).rotateZ(Math.PI/2).translate(x,.711,.016),'ochre');
  for(const u of [-1,1])solid(new T.TorusGeometry(.105,.007,5,18).rotateY(Math.PI/2).translate(x+u*.29,.711,.016),'brass');
 }
 const lamp=-2.152;
 lathe(lamp,0,-.112,[[0,.02],[.167,.02],[.17,.035],[.148,.052],[.045,.069],[.022,.165],[.018,1.274],[.062,1.284],[.065,1.321],[0,1.321]],'brass');
 solid(new T.SphereGeometry(.159,22,14).translate(lamp,1.453,-.112),'lit');
 const tz=1.4;
 function loop(y,rx,rz,amp){
  return Array.from({length:48},(_,i)=>{
   const a=i*Math.PI/24;return V(rx*Math.sin(a),y+amp*(1+Math.sin(2*a)),tz+rz*Math.cos(a));
  });
 }
 edge(loop(.043,.887,.338,.006),.018,'brass',true);
 edge(loop(.046,.887,.338,.215),.016,'brass',true);
 for(const s of [-1,1])for(const u of [-1,1])edge([V(.618*s,.048,tz+.241*u),V(.624*s,.268,tz+.243*u),V(.67*s,.535,tz+.268*u)],.014,'brass');
 oval(0,.526,tz,1.013,.416,.033,'brass');oval(0,.556,tz,1.007,.412,.041,'alabaster');
 for(const [i,skin]of ['midnight','clay'].entries()){
  const x=-.454+i*.017,y=.599+i*.046;
  box(x,y,tz,.341,.045,.215,skin,.005);box(x,y,tz,.318,.031,.219,'paper');
  box(x-.167,y,tz,.014,.047,.22,skin,.002);
 }
 box(-.437,.671,tz,.246,.007,.165,'nocturne');
 lathe(.403,0,tz,[[0,.575],[.076,.575],[.146,.62],[.152,.703],[.105,.751],[.079,.78],[.084,.797],[.061,.799],[0,.782]],'brass');
 // Each frond hangs from a raised midrib. Two-sided lancelets taper
 // towards the tip, leaving gaps instead of a solid sphere of green.
 for(let j=0;j<11;j++){
  const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a),len=.263+.153*Math.cos(7*j)+.095,fall=.806*len;
  const point=(t,q=0)=>V(.403+dx*len*t-dz*q,.775+.526*t-(.397+fall)*t*t-.24*Math.abs(q),tz+dz*t*len+dx*q);
  edge([point(0),point(.34),point(.7),point(1)],.0032,'cropOuter');
  const p=[],ix=[];
  for(let k=0;k<8;k++)for(const s of [-1,1]){
   const t=k*.093+.117,width=s*(1-.71*t)*.085,i=p.length/3;
   for(const v of [point(t),point(t+.117,width*.55),point(t+.176,width),point(t+.059,width*.55)])p.push(...v.toArray());
   ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(const rev of [false,true]){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(rev?ix.slice().reverse():ix);g.computeVertexNormals();solid(g,j%3===1?'cropHeart':'cropOuter');
  }
 }
 return [d,lamps];
}
function inlays(factory){
 const c=factory?.()||document.createElement('canvas');c.width=2048;c.height=1792;
 const g=c.getContext('2d'),gold='#cdac77',navy='#18293c';
 const ellipse=(x,y,w,h,k,t=0,a=0)=>{
  g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);
  if(t){g.strokeStyle=k;g.lineWidth=t;g.stroke();}else{g.fillStyle=k;g.fill();}
 };
 g.fillStyle=navy;g.fillRect(0,0,2048,1792);
 g.save();g.beginPath();g.rect(0,0,2048,1024);g.clip();
 ellipse(1024,512,1019,509,gold,21);ellipse(1024,512,971,464,'#ebd9b6',38);
 ellipse(1102,484,928,455,navy);ellipse(1024,512,959,460,gold,5);
 for(let j=0;j<5;j++)ellipse(1024,512,628+j*52,215+j*43,'#a98f63',2,.05*(j-2));
 for(let j=0;j<7;j++)ellipse(1024+859*Math.cos(j*.92),512+391*Math.sin(j*.92),9,9,gold);
 function shade(x,y,w,h){
  g.save();g.translate(x,y);g.scale(w,h);
  const v=g.createRadialGradient(0,0,.15,0,0,1);v.addColorStop(0,'rgba(2,6,12,.95)');v.addColorStop(1,'rgba(2,6,12,0)');
  g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
 }
 shade(1024,286,923,235);shade(1024,771,473,212);shade(228,243,113,101);
 g.restore();
 g.save();g.translate(0,1024);g.fillStyle='#0b1b2b';g.fillRect(0,0,2048,768);
 for(let i=0;i<280;i++)ellipse(1024+1013*Math.cos(i*458.03),384+359*Math.sin(i*59.78),1+i%3,1+i%3,'#95b4ba');
 for(let i=0;i<8;i++){
  const w=146+85*i,h=56+33*i,a=(i-4)*.052;
  ellipse(1041,381,w,h,gold,i===2?5:2,a);
  const u=i*2.38,x=w*Math.cos(u),y=h*Math.sin(u),r=9+(i*23)%24;
  ellipse(1041+x*Math.cos(a)-y*Math.sin(a),381+x*Math.sin(a)+y*Math.cos(a),r,r,i===2?'#df8153':'#ffe7a8');
 }
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,r=i%3===0?169:80;
  g.beginPath();g.moveTo(1041,381);g.lineTo(1041+r*Math.cos(a),381+r*Math.sin(a));g.strokeStyle=gold;g.lineWidth=3;g.stroke();
 }
 ellipse(1041,381,43,43,'#ffe7a8');
 g.strokeStyle=gold;g.lineWidth=5;g.strokeRect(21,21,2006,726);g.fillStyle='#ecd4a3';g.font='600 32px "Segoe UI", sans-serif';g.fillText('L E O     /     F I N   L I F T',61,84);
 g.restore();
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
export function finLounge({bands,mat,canvasFactory,contacts,omit,stats}){
 const rows=[],sets=[],tables=[],signs=[];let display,group;
 for(const g of bands.values())for(const o of g.children){
  if(!o.geometry||o.isInstancedMesh)continue;
  for(const r of o.geometry.userData.preparedRanges||[]){
   if(!replaces.has(r.name)&&r.name!=='Fin_route_display'&&r.name!=='Service_wayfinding')continue;
   const room=r.owner?.room||(typeof r.owner==='string'?r.owner:r.patchOwner)?.split('|')[0];
   if(room!=='d17-fin-lounge-aft')continue;
   const b=boundsFor(o.geometry,r.start*3,r.count*3);
   if(r.name==='Service_wayfinding'){
    if(Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>3)signs.push(b);
    continue;
   }
   if(r.name==='Fin_route_display'){display=b;continue;}
   rows.push(r);
   if(r.name==='Passenger_bench'){sets.push(b);group=g;}
   if(r.name==='Coffee_table')tables.push(b.getCenter(V()));
  }
 }
 if(!display||sets.length!==6||tables.length!==6)return;
 const poses=[];
 for(const b of sets){
  const c=b.getCenter(V()),q=tables.find(t=>Math.abs(t.x-c.x)<.01&&Math.abs(Math.abs(t.z-c.z)-1.4)<.01);
  if(!q)return;
  poses.push(new T.Matrix4().makeRotationY(q.z>c.z?0:Math.PI).setPosition(c.x,b.min.y,c.z));
 }
 for(const r of rows)omit.add(r);
 for(const m of poses){
  const p=V(-2.152,0,-.112).applyMatrix4(m);contacts.push([17,p.x,p.z,2.89,.89,1]);
 }
 const [frame,glow]=upholstery(),paper=inlays(canvasFactory);
 function add(name,model,material,positions){
  const o=new T.InstancedMesh(finishBucket(model),material,positions.length);
  positions.forEach((p,i)=>o.setMatrixAt(i,p));o.computeBoundingBox();o.computeBoundingSphere();
  o.name='Ship_fin_salon_'+name;o.userData={shipFixtureFinish:true,noCollide:true};group.add(o);
 }
 add('upholstery',frame,mat,poses);
 add('globes',glow,new T.MeshStandardMaterial({name:'Fin lounge / opal',color:0xceb178,emissive:0xffcf86,emissiveIntensity:.88}),poses);
 const rug=bucket();
 for(let i=-1;i<96;i++){
  const x=i<0?0:Math.sin(i*Math.PI/48),z=i<0?0:Math.cos(i*Math.PI/48);
  rug.p.push(x*2.722,.017,.663+z*1.514);rug.n.push(0,1,0);rug.uv.push(.5+.498*x,1-(512+510*z)/1792);
  if(i>=0)rug.ix.push(0,i+1,(i+1)%96+1);
 }
 add('carpet',rug,paper,poses);
 const chart=bucket(),c=display.getCenter(V());
 for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
  chart.p.push(display.min.x-.015,c.y+(y-.5)*1.372,c.z+(x-.5)*3.756);
  chart.n.push(-1,0,0);chart.uv.push(.002+.996*x,(2+764*y)/1792);
 }
 chart.ix.push(0,1,2,0,2,3);
 add('orrery',chart,paper,[new T.Matrix4()]);stats.finLounge=poses.length;
 // The original signage consists of free-standing dark letters. Supply a
 // light backing and matching hangers while preserving the original type.
 const {d,box}=parts(look),soffit=sets[0].min.y+3.34;
 for(const b of signs){
  const p=b.getCenter(V()),along=b.max.x-b.min.x>3;
  const length=(along?b.max.x-b.min.x:b.max.z-b.min.z)+.387;
  const x=p.x-(along?0:.055),z=p.z+(along?.055:0);
  box(x,p.y,z,along?length:.086,.491,along?.086:length,'enamel',.031);
  for(const s of [-1,1]){
   box(x,p.y+s*.224,z,along?length-.038:.095,.022,along?.095:length-.038,'brass',.008);
   const offset=length*s*.393;
   box(x+(along?offset:0),(p.y+soffit)/2,z+(along?0:offset),.043,soffit-p.y,.043,'nickel',.006);
  }
 }
 for(const s of [-1,1])box(c.x,(soffit+c.y)/2,c.z+s*1.636,.046,soffit-c.y,.064,'nickel',.014);
 add('hangers',d,mat,[new T.Matrix4()]);
}
