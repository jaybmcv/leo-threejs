import * as T from 'three';
import {growAtriumTree} from './arrival-garden-sky.js';

// Draw compound leaves once. A curved blade carries a whole pinna or spray.
// Cells have transparent gutters and a common root at bottom centre.
export function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const tau=2*Math.PI;
function nursery(){
 const cv=document.createElement('canvas');cv.width=cv.height=2048;
 const c=cv.getContext('2d'),rand=seed(2117);
 function line(x,y,u,v,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function dot(x,y,r,a,b){
  const g=c.createRadialGradient(x-r*.35,y-r*.45,.2,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 const palettes=[
  ['#122d20','#448137','#acc35b'],['#132d1c','#427e36','#b4c759'],['#123624','#43834b','#adca73'],
  ['#0c3424','#27744e','#91bf64'],['#193818','#678c2e','#cad961'],['#173420','#326336','#92af48'],
  ['#112519','#386a2b','#99c456'],['#18371b','#588b32','#bfc76a'],['#344617','#a3bd4a','#daf284'],
  ['#391d2a','#893739','#ce9061'],['#143432','#36746a','#8eb282'],['#103624','#408644','#9fcb5a'],
  ['#1b522e','#70a740','#cfcf6d'],['#183d1c','#478733','#b9c545'],['#16351c','#326d29','#a4bd54'],['#133925','#437b44','#b6bc47']
 ];
 function leaf(x,y,l,w,a,k,heart=false){
  c.save();c.translate(x,y);c.rotate(a);c.scale(w/100,l/200);
  const [lo,mid,hi]=palettes[k],g=c.createLinearGradient(-50,0,50,-22);
  for(const [n,v] of [[0,hi],[.07,mid],[.39,lo],[.49,mid],[.51,hi],[.57,mid],[.9,mid],[1,hi]])g.addColorStop(n,v);
  c.beginPath();c.moveTo(0,0);
  if(heart){c.bezierCurveTo(-55,49,-77,-70,0,-200);c.bezierCurveTo(77,-70,55,49,0,0)}
  else{c.bezierCurveTo(-59,-34,-72,-122,0,-200);c.bezierCurveTo(67,-138,61,-42,0,0)}
  c.closePath();c.fillStyle=g;c.fill();c.clip();
  const v=c.createLinearGradient(0,0,0,-200);v.addColorStop(0,'rgba(4,23,12,.65)');v.addColorStop(.6,'rgba(25,65,8,0)');v.addColorStop(1,'rgba(236,253,116,.32)');c.fillStyle=v;c.fillRect(-61,-202,122,245);
  for(let j=0;j<12;j++)for(const d of [-1,1]){
   const b=-j*15+5; c.beginPath();c.moveTo(0,b);c.quadraticCurveTo(d*24,b-4,d*54,b-43);c.strokeStyle='rgba(222,241,155,.33)';c.lineWidth=.72;c.stroke();
   if(k===3&&j%2===0){c.globalCompositeOperation='destination-out';c.beginPath();c.moveTo(d*54,b-19);c.lineTo(d*11,b-8);c.lineTo(d*55,b-45);c.fill();c.globalCompositeOperation='source-over'}
   if(k===4||k===7)line(0,b,d*51,b-33,rand()*7,'rgba(228,226,123,.38)');
  }
  line(0,2,0,-194,1.8,'rgba(243,230,145,.72)');c.restore();
 }
 for(let k=0;k<16;k++){
  c.save();c.translate(k%4*512+256,(k>>2)*512+507);
  c.beginPath();c.rect(-251,-503,502,506);c.clip();
  if(k!==7)line(0,0,0,-403,6,'#506d2a');
  if(k<2){
   for(let i=0;i<23;i++)for(const d of [-1,1]){
    const t=i/23,h=54+t*411,L=(k?239:207)*(.65+.35*Math.sin(Math.PI*(.23+t)))*(1-t**3);
    leaf(0,-h+d*4,L+7,13+17*(1-t),d*(1.23-t*.55+rand()*.11),k);
   }
   leaf(0,-440,54,15,.01,k);
  }else if([2,3,4,8,9,10].includes(k)){
   leaf(0,-(k===4?14:95),k===4?478:396,k===4?304:473,0,k,k===2||k===3);
  }else if(k===7){
   // Two sinuous stems with irregular, tapering heart leaves and clear sky between.
   for(const d of [-1,1]){
    let x=0,y=0;
    for(let i=0;i<10;i++){
     const xx=d*(49+32*Math.sin(i*.9)+i*3),yy=-(i+1)*(d===1?44:33);
     line(x,y,xx,yy,4.4-i*.26,'#668044');x=xx;y=yy;
     const size=102-i*5;
     leaf(x,y,size,size*1.29,(i%2?1:-1)*d*(.44+rand()*.98),i%3?2:7,true);
    }
   }
  }else if(k===12){
   for(let i=0;i<19;i++){const x=rand()*202-101;line(x,0,x*2,-220-rand()*270,6+rand()*4,i%2?'#a4c859':'#4d953d')}
  }else{
   for(const d of [-1,1])for(let j=0;j<5;j++){
    const q=55+j*71+rand()*20,ex=d*(155-j*20),ey=-q-rand()*48-28;
    line(0,-q,ex,ey,4,'#59782b');
    for(let i=0;i<5;i++){const t=.27+i*.17;leaf(ex*t,-q+(ey+q)*t,65+rand()*66,38+rand()*49,d*(i%2?1.61:.43),k,i%3===0)}
   }
   leaf(0,-382,109,77,0,k);
   if(k===5||k>=13)for(let i=0;i<(k===5?12:5);i++){
    const x=rand()*305-152,y=-123-rand()*271;
    if(k===5){
     for(let p=0;p<6;p++)dot(x+16*Math.cos(tau*p/6),y+16*Math.sin(tau*p/6),11,i%3?'#ffa435':'#ffdf9c','#c84312');
     dot(x,y,9,'#ffef8b','#d57713');
    }else dot(x,y,k===15?15:24,k===14?'#ffa935':'#ff6a28','#962515');
   }
  }
  c.restore();
 }
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshBasicMaterial({name:'Liner / botanical cutouts',map:t,alphaTest:.39,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true,toneMapped:false});
}
let nurseryMaterial;
export function botany(){
 const material=nurseryMaterial??=nursery();
 return (parent,name,id)=>{
  const r=seed(id),p=[],uv=[],rgb=[],ix=[];
  function frond(k,x,y,z,yaw,reach,h,width,bend=0,steps=2,light=1,roll=0){
   const c=Math.cos(yaw),s=Math.sin(yaw),start=p.length/3,hue=.81+r()*.34,lean=(r()-.5)*width*.25;
   for(let i=0;i<=steps;i++){
    const t=i/steps,d=t*reach,a=light*(.48+.56*Math.sqrt(t)),w=width*.5*(k===7?1.2-.39*t:1);
    for(const side of [-1,1]){
     const u=w*side+lean*t*t+(k===7?Math.sin(t*4.8)*width*.125:0);
     p.push(x+d*c-u*s,y+h*t+bend*4*t*(1-t)+side*w*roll,z+d*s+u*c);
     uv.push((k%4+.01+(side+1)*.49)/4,1-((k>>2)+.99-t*.98)/4);
     rgb.push(a*hue,a*(.93+.11*hue),a*(1.24-hue*.28));
    }
    if(i){const j=start+i*2;ix.push(j-2,j-1,j,j,j-1,j+1)}
   }
  }
  function bush(x,y,z,size,kind=3,n=10,heading=0,arc=tau){
   for(let i=0;i<n;i++){
    const q=(i+.5)/n,a=heading-arc/2+arc*((q*3.618)%1),f=size*(.83+.28*r());
    const fern=kind===0||kind===1,spike=kind===4;
    frond(kind,x,y,z,a,f*(spike?.1+.27*q:fern?.73+.3*q:.25+.52*q),f*(fern?.38-.44*q:1.1-q*.72),
     f*(spike?.18:fern?.44:kind===3?.49:.54),f*(fern?.30:spike?.02:.12),fern?4:3,.82+r()*.31,r()-.5);
   }
  }
  function crown(x,y,z,w,n=11,k=6){
   for(let i=0;i<n;i++){
    const a=i*2.399+r()*.5,t=(i+.5)/n;
    frond(k,x,y,z,a,w*(.55+.58*r()),w*(.84-t*1.32),w*(.83+.5*r()),w*.17,2,1.14-t*.38,r()-.5);
   }
  }
  function trail(x,y,z,len,a,n=3){
   for(let j=0;j<n;j++){
    const direction=a+(r()-.5)*2.1,span=len*(.51+r()*.56);
    frond(7,x+(r()-.5)*.125,y,z+(r()-.5)*.125,direction,.09+r()*.27,-span,.36+span*.21,.05,4,.79+r()*.27,r()-.5);
   }
  }
  function finish(){
   if(!ix.length)return;
   const g=new T.BufferGeometry();g.setIndex(ix);
   for(const [attr,data,sz] of [['position',p,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(attr,new T.Float32BufferAttribute(data,sz));
   const mesh=new T.Mesh(g,material);mesh.name=name;mesh.userData.noCollide=true;parent.add(mesh);return mesh;
  }
  return {bush,crown,trail,frond,finish,r};
 };
}

// Same planting frames as the arrival assembly, including the clear bridge slot.
// Split by bed and shelf row so that a view along the hall never draws all racks.
export function plantArrival(group,make,layout){
 const room=layout.rooms.find(q=>q.id==='d02-arrival-1');
 group.position.set(...room.center);
 const hall=make(group,'Arrival / seating islands',501),{r}=hall;
 function palm(b,x,y,z,h){
  for(let i=0;i<11;i++){
   const a=i*2.4,q=i/11;
   b.frond(1,x,y,z,a,h*(.24+q*.48),h*(1-.61*q),h*.36,h*(.19+q*.16),5,.86+.24*q,.17);
  }
 }
 for(const [i,[x,z]] of [[-13,-9.5],[-12.5,9.5],[13,-9.5],[13.5,9.5],[-2.5,2.2]].entries()){
  const center=i===4,R=center?1.55:.86;
  if(!center){if(i%2)palm(hall,x,.86,z,1.94);else hall.bush(x,.86,z,1.71,3,15)}
  // The white ceramic lip is 0.9 m high. Plant the interior right up to that lip.
  for(let j=0;j<(center?35:21);j++){
   const a=j*2.4,u=(center?.51:.12)+(center?1.26:.95)*Math.sqrt(r());
   hall.crown(x+u*Math.sin(a),.875,z+u*Math.cos(a),.2+r()*.21,7,j%3?6:2);
  }
  for(let j=0;j<(center?19:13);j++){
   const a=j*tau/(center?19:13),dx=x+Math.cos(a)*R,dz=z+Math.sin(a)*R;
   hall.bush(dx,.82,dz,(center?.52:.71)*(.72+r()*.46),[0,2,5,0,4,3][j%6],7,a,4.8);
   hall.bush(dx,.85,dz,.38,7,4,a,3);
  }
 }
 const pots=[[-24.6,-15.6,1.1,1],[24.4,-15.6,1.2,1],[24.4,15.6,1.2,1],[24.6,-4.6,.9,4],[24.6,4.6,.9,4],
  [2.6,-15.9,.9,3],[-6.6,15.9,.9,0],[21.4,-15.9,.9,5],[20.6,15.9,.9,3]];
 for(const [x,z,s,k] of pots){
  if(k===1)palm(hall,x,.54*s,z,1.67*s);
  else hall.bush(x,.54*s,z,s*(k===3?1.17:1),k,13);
  hall.bush(x,.55*s,z,.4*s,2,7);
 }
 hall.finish();
 const lip=make(group,'Garden / spilling fern border',502),top=make(group,'Garden / trellis and pendant baskets',503);
 const oval=(a,d)=>{const x=Math.cos(a),z=Math.sin(a),m=Math.hypot(x/9.5,z/4.1);
  return [-4+x*(9.5+d/(9.5*m)),z*(4.1+d/(4.1*m))]};
 for(let i=0;i<114;i++){
  const a=tau*(i+.2+r()*.6)/114,[x,z]=oval(a,.15),dir=Math.atan2(-z/16.81,-(x+4)/90.25);
  if(z>0&&Math.abs(x+2.5)<1.06)continue;
  lip.bush(x,4.28,z,.47+r()*.27,[0,2,6,0,3][i%5],6,dir,3.5);
  if(i%6===1)lip.bush(x,4.28,z,.42,5,4);
  const [vx,vz]=oval(a,-.035);
  const cascade=Math.pow(.5+.5*Math.sin(7*a+.6*Math.sin(a*11)),2);
  lip.crown(vx,4.32,vz,.22+r()*.31,5,i%3?2:6);
  if(r()>.21)lip.trail(vx,4.32,vz,.28+r()*.58+cascade*1.32,dir,r()>.4?3:2);
 }
 lip.finish();
 for(let i=0;i<16;i++){
  const [x,z]=oval(i/16*tau+.1,.9);if(z>0&&Math.abs(x+2.5)<.8)continue;
  top.bush(x,6.44,z,.52,0,9);
  for(let j=0;j<3;j++)top.trail(x+.19*Math.cos(j*2.094),6.43,z+.19*Math.sin(j*2.094),.5+r()*.4,j*2.094,2);
 }
 for(let i=0;i<125;i++){
  const a=tau*i/125,f=(i%3)*.5,x=-4+(10.15+f*2.55)*Math.cos(a),z=(4.75+f*1.05)*Math.sin(a);
  top.crown(x,7.13,z,.39+r()*.26,6,i%3?6:7);
  if(i%3===0)top.trail(x,7.17,z,.52+r()*.41,a,2);
 }
 top.finish();
 growAtriumTree(group,make(group,'Garden / shade canopy',504));
 for(const side of [-1,1]){
  const bed=make(group,'Garden / citrus beds '+side,510+side);
  for(const x of [-9,0]){
   for(const d of [-1,1]){
    const tx=x+1.4*d,z=side*7;
    bed.crown(tx,6.17,z,.95,19);bed.crown(tx,6.41,z,.76,13);
    for(let j=0;j<6;j++)bed.crown(tx+.51*Math.cos(j*1.047),6.12+r()*.29,z+.47*Math.sin(j*1.047),.58,8);
   }
   for(let j=0;j<27;j++)bed.bush(x-2.13+j*.164,4.61,side*7+(r()-.5)*.95,.47+r()*.58,[0,5,3,2,0][j%5],8);
   palm(bed,x,4.61,side*7,1.43);
  }
  bed.finish();
 }
 // The same sixteen labelled bays and three nutrient film heights as hydroponics.js.
 const bays=[[-18,-12,10],[-18,-7,8],[-18,7,11],[-18,12,15],[-9,-12,9],[-9,12,12],
  [0,-12,13],[0,12,8],[9,-12,11],[9,-7,12],[9,7,9],[9,12,14],[18,-12,8],[18,-7,10],[18,7,11],[18,12,13]];
 for(const line of [-12,-7,7,12]){
  const bed=make(group,'Hydroponics / row '+line,570+line);
  for(const [x,z,k] of bays.filter(b=>b[1]===line)){
   const n=k===12?15:k===13?9:k===11||k===15?12:10;
   for(let shelf=0;shelf<3;shelf++)for(let row=0;row<2;row++)for(let i=0;i<n-row;i++){
    const u=x+4.16*((i+row*.5)/(n-1)-.5),v=z+(row?-.33:.33),y=4.404+shelf*.88;
    const h=(k===13||k===14?.59:k===12?.44:k===10?.405:.30)*(.84+r()*.23);
    for(let j=0;j<(k<11?7:4);j++){
     const a=j*2.4+i,t=(j+1)/7;
     bed.frond(k,u,y,v,a,k<11?.238*t:.107,h*(1-t*.52),k<11?.231:.35,k<11?.036:0,k<11?2:1,.9+r()*.27);
    }
   }
  }
  bed.finish();
 }
}

