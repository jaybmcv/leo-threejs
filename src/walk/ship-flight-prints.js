import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

// A pair of continuous panoramas cut into three prints each. One texture,
// including the small stars and fine contours, for the entire ready room.
function flightSheet(make){
 const cv=make?.()||globalThis.document?.createElement('canvas');
 if(!cv)return;
 cv.width=2048;cv.height=1024;
 const c=cv.getContext('2d'),tau=Math.PI*2;
 let seed=15339;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const line=(x,y,a,b,w,k)=>{c.lineWidth=w;c.strokeStyle=k;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();};
 const dot=(x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,tau);c.fill();};
 for(let j=0;j<2;j++){
  c.save();c.translate(0,512*j);c.beginPath();c.rect(0,0,2048,512);c.clip();
  const sky=c.createLinearGradient(0,0,0,407);
  sky.addColorStop(0,j?'#0c2132':'#324754');sky.addColorStop(.51,j?'#1f5968':'#c67955');sky.addColorStop(.9,j?'#84c9bc':'#ffd18b');
  c.fillStyle=sky;c.fillRect(0,0,2048,512);
  for(let i=0;i<900;i++)dot(rand()*2048,rand()*286,rand()*1.5,'rgba(255,248,213,'+(.15+rand()*.8)+')');
  const x=j?514:1533,y=j?233:244,r=j?192:142;
  const glow=c.createRadialGradient(x,y,r-3,x,y,r+107);
  glow.addColorStop(0,j?'#fff3b769':'#ffbc5d71');glow.addColorStop(1,'#efbc7100');
  dot(x,y,r+107,glow);dot(x,y,r,j?'#f1d496':'#ffebad');
  if(j){
   c.save();c.beginPath();c.arc(x,y,r,0,tau);c.clip();
   const night=c.createLinearGradient(x-100,y-203,x+178,y+127);
   night.addColorStop(0,'#f4ae5a');night.addColorStop(.4,'#d46638');night.addColorStop(1,'#492438');
   dot(x-6,y+5,r,night);
   for(let l=0;l<64;l++){
    const a=x-203+rand()*414,b=y-216+rand()*376;
    dot(a,b,rand()**3*37+3,'#6b15111e');
   }
   c.restore();
  }
  for(const rad of [r+26,r+30,r+99]){
   c.beginPath();c.arc(x,y,rad,0,tau);c.strokeStyle='#ffeeb86b';c.lineWidth=1.4;c.stroke();
  }
  for(let i=0;i<15;i++){
   const a=rand()*2048,b=144+rand()*157;
   for(let h=0;h<3;h++)line(a+rand()*54,b+h*3,a+110+rand()*250,b+h*3,1.9,'#ffe6ac55');
  }
  for(const [a,b] of [[54,115],[1950,31]]){
   line(a,b,a+103,b-24,2,'#fff2c483');dot(a+102,b-24,3,'#fffbe0');
  }
  const ink=j?['#4f8991','#386675','#1d4757','#102e44','#081e30']:['#cc6d47','#a94b38','#783a35','#4a3032','#1e2930'];
  for(let i=0;i<5;i++){
   c.beginPath();c.moveTo(-10,528);
   const pts=[];
   for(let a=-4;a<=2056;a+=8){
    const h=269+Math.cos(a/109+1.3*i)*48+Math.sin(a/56+i)*16+Math.sin(a/18)*4+rand()*9+i*43;
    c.lineTo(a,h);pts.push([a,h]);
   }
   c.lineTo(2060,530);c.closePath();c.fillStyle=ink[i];c.fill();
   for(const [a,b] of pts)if(rand()>.24){
    const off=rand()*49;
    line(a,b,a-off*1.8,b+off,rand()*6,j?'#c7f7d224':'#ffcd8427');
   }
  }
  // An observatory on the ridge and a string of inhabited lights.
  const u=j?1624:434;
  c.fillStyle=ink[4];c.fillRect(u-138,359,283,167);
  for(const [a,b] of [[-83,64],[23,42],[107,23]]){
   dot(u+a,356,b,ink[4]);c.fillRect(u+a-b,356,b*2,78);
   line(u+a,357-b,u+a,296-b,3,ink[4]);dot(u+a,295-b,3,'#ffc567');
   line(u+a-b*.55,359,u+a+b*.55,359,3,'#ffc76b');
  }
  for(let i=0;i<43;i++)dot(u+(rand()-.5)*455,385+rand()*56,rand()*2.6,'#ffdb8d');
  for(let i=0;i<12600;i++)c.fillStyle=i%2?'#fff5d913':'#1006131c',c.fillRect(rand()*2048,rand()*512,rand()*3,1.3);
  c.restore();
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
export function fitFlightPrints({roomIndex,bands,mat,stats,canvasFactory,finishForRoom,contacts}){
 if(roomIndex.has('d01-new-2')){
  for(const x of [-101.18,-98.82])for(const z of [-64.971,-66.871])
   contacts.push([1,x,z,.54,1],[1,x,z,.83,.66]);
  contacts.push([1,-100,-65.871,2.05,.64]);
  for(const x of [-95,-100,-105])contacts.push([1,x,-70.91,1.15,.86]);
 }
 const r=roomIndex.get('d01-new-4'),group=bands.get(0);
 if(!r?.polygon?.length||!group)return;
 const art=flightSheet(canvasFactory);if(!art)return;
 const xs=r.polygon.map(q=>q[0]),p=kit(finishForRoom(r.id,r.deck));
 const pos=[],uv=[],ix=[],z0=-63.47;
 for(const [j,x] of [Math.min(...xs)+.208,Math.max(...xs)-.208].entries()){
  const s=j?-1:1,y=r.y+1.863;
  const step=2.61,w=step-.186,h=1.843;
  // One side of the lounge is glazed. Return the mounting channels to
  // the floor and ceiling so the prints also have a finished reverse.
  for(const u of [-3.78,-1.31,1.31,3.78]){
   const z=z0+u;
   p.box(x,r.y+1.739,z,.112,3.478,.087,'flightBlue',.019);
   p.box(x+s*.058,r.y+1.739,z,.014,3.466,.038,'amber');
   for(const h of [.058,3.34])p.box(x,r.y+h,z,.193,.108,.236,'aluminium',.022);
  }
  for(const z of [-62.684,-66.49]){
   const cx=j?7.3:-3.3;
   p.box(cx,r.y+.011,z,3.364,.016,2.798,'midnight',.006);
   for(const side of [-1,1]){
    for(const [off,k] of [[1.547,'ochre'],[1.484,'ocean'],[1.408,'ocean']])
     p.box(cx+off*side,r.y+.021,z,off>1.5?.028:.048,.004,2.789,k);
    p.box(cx,r.y+.022,z+side*1.31,2.697,.004,.027,'ocean');
   }
  }
  for(const t of [-1,1])p.box(x,y+t*.718,z0,.063,.092,7.63,'graphite',.017);
  for(let i=-1;i<=1;i++){
   const z=z0-s*step*i,start=pos.length/3;
   p.box(x+.062*s,y,z,.11,h+.158,w+.167,'flightBlue',.043);
   p.box(x+.121*s,y,z,.024,h+.077,w+.075,'amber',.011);
   p.box(x+.143*s,y,z,.023,h+.052,w+.05,'graphite',.008);
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    pos.push(x+.161*s,y+(b-.5)*h,z-s*(a-.5)*w);
    uv.push((i+1+.005+a*.99)/3,1-(j+.991-b*.982)*.5);
   }
   ix.push(start,start+1,start+2,start,start+2,start+3);
   p.box(x+.154*s,y+1.087,z,.286,.092,1.244,'flightBlue',.023);
   p.box(x+.179*s,y+1.034,z,.205,.016,1.146,'opal');
   for(const t of [-1,1])p.box(x+.06*s,y+.98,z+t*.422,.046,.226,.048,'aluminium');
  }
 }
 const paper=new T.BufferGeometry();
 paper.setAttribute('position',new T.Float32BufferAttribute(pos,3));paper.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paper.setIndex(ix);paper.computeVertexNormals();
 for(const [g,m,name] of [[finishBucket(p.d),mat,'frames'],[paper,art,'prints']]){
  const mesh=new T.Mesh(g,m);mesh.name='Ship_flight_'+name;
  mesh.userData.noCollide=true;mesh.userData.shipFixtureFinish=true;group.add(mesh);stats.staticDraws++;
 }
 stats.flightPrints=ix.length/6;
}
