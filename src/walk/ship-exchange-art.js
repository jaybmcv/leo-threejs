import * as T from 'three';
import {line,destination,enamel,brass,ivory,petrol,serif} from './liner-type.js';

// One print sheet for both sides of the aft passage. The parcel numbers retain
// their original order, including the bank seen from the reverse direction.
const S=2048,pi=Math.PI;
function drum(c,palette){
 const shade=c.createRadialGradient(286,312,23,256,256,258);
 shade.addColorStop(0,'#223b40');shade.addColorStop(.58,'#091820');shade.addColorStop(.83,'#476566');shade.addColorStop(1,'#102429');
 c.fillStyle=shade;c.fillRect(0,0,512,512);
 for(let j=0;j<4;j++){
  c.save();c.translate(256,256);c.rotate(j*.078);
  for(let i=0;i<48;i++){
   c.rotate(pi/24);c.fillStyle=j%2?'#637575':'#122329';c.beginPath();
   c.ellipse(0,178+j*13,5.5,3,0,0,pi*2);c.fill();
  }
  c.restore();
 }
 // Soft overlapping folds behind a smoked, convex inspection window.
 for(let i=0;i<6;i++){
  c.save();c.translate(26+85*i,323+Math.sin(i*4.3+palette)*56);c.rotate(Math.sin(i*13+palette)*.83);
  const colors=[['#243943','#689393','#233f46'],['#385668','#8daba7','#344955'],['#40443d','#d4b382','#56503e'],['#203948','#476175','#122535']];
  const col=colors[(i+palette)%4],g=c.createLinearGradient(0,-90,0,105);
  for(const [j,color] of col.entries())g.addColorStop(j*.5,color);
  c.beginPath();c.moveTo(-139,117);c.bezierCurveTo(-86,-63,-53,-108,54,-51);
  c.bezierCurveTo(177,10,124,-57,161,139);c.fillStyle=g;c.fill();
  c.strokeStyle='#d8ebe239';c.lineWidth=4;c.beginPath();c.moveTo(-92,62);c.bezierCurveTo(-31,-55,-4,-48,94,-17);c.stroke();c.restore();
 }
 const glaze=c.createRadialGradient(187,126,36,256,256,261);
 glaze.addColorStop(0,'#ddfffb30');glaze.addColorStop(.75,'#08191b18');glaze.addColorStop(.97,'#061a22ba');glaze.addColorStop(1,'#061a22');
 c.fillStyle=glaze;c.fillRect(0,0,512,512);
 for(const [x,y,w,h,a] of [[175,109,109,35,-.55],[367,367,62,13,-.66],[198,168,57,12,-.46]]){
  c.fillStyle='#eef7df44';c.beginPath();c.ellipse(x,y,w,h,a,0,2*pi);c.fill();
 }
 c.strokeStyle='#ebf4ea88';c.lineWidth=4;c.beginPath();c.arc(256,256,226,3.24,4.68);c.stroke();
}
function ticket(c,w,h,k){
 destination(c,w,h,['Linen Exchange','Parcel Collection','Post & Parcels','Wrap & Label','Return','Paper','Textiles','Folding','Pressing'][k],
 ['CLEAN     /     PRESSED','DECK     /     14','COLLECTION     /     RETURNS','DESPATCH     /     14','PARCELS','RECYCLE','REUSE','LINEN SERVICE','LINEN SERVICE'][k]);
}
export function createExchangeArt(canvasFactory){
 const c=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!c)return;
 c.width=c.height=S;
 const ctx=c.getContext('2d'),slots=new Map(),p=[],uv=[],ix=[],v=new T.Vector3();
 function cell(id,x,y,w,h,draw){
  slots.set(id,[x,y,w,h]);ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();draw(ctx,w,h);ctx.restore();
 }
 for(let i=0;i<4;i++)cell('drum'+i,512*i,0,512,512,c=>drum(c,i));
 for(let i=0;i<216;i++)cell('door'+(i+1),i%16*128,512+Math.floor(i/16)*60,128,60,(c,w,h)=>{
  c.fillStyle=petrol;c.fillRect(0,0,w,h);c.strokeStyle=brass;c.lineWidth=2;
  c.beginPath();c.roundRect(5,5,118,50,6);c.stroke();
  c.fillStyle=ivory;c.font='bold 38px '+serif;c.textAlign='center';c.textBaseline='middle';
  c.fillText(String(i+1).padStart(3,'0'),64,32);
 });
 for(let i=0;i<3;i++)cell('sign'+i,0,1352+180*i,840,180,(c,w,h)=>ticket(c,w,h,i));
 for(let i=3;i<9;i++)cell('sign'+i,840+(i%2)*568,1352+Math.floor((i-3)/2)*139,568,139,(c,w,h)=>ticket(c,w,h,i));
 for(let i=0;i<2;i++)cell('timer'+i,840+i*568,1770,568,126,(c,w,h)=>{
  enamel(c,w,h);line(c,i?'DRY':'WASH',106,65,154,42,{ink:brass,track:.1});
  line(c,i?'24:00':'12:00',423,66,214,60);c.fillStyle=ivory;
  for(let j=0;j<6;j++){c.fillStyle=j<4?'#ebaf62':'#506562';c.fillRect(207+j*14,51,8,27);}
 });
 for(let i=0;i<12;i++)cell('bank'+i,i%6*336,1898+Math.floor(i/6)*74,336,74,(c,w,h)=>{
  enamel(c,w,h);const format=j=>String(j).padStart(3,'0');
  line(c,format(18*i+1)+'  –  '+format(18*i+18),168,39,300,40,{track:.06});
 });
 function face(id,m,x,y,z,w,h,circle=false){
  const n=p.length/3,[a,b,l,t]=slots.get(id);
  function vertex(u,f){
   v.set(x+(u-.5)*w,y+(f-.5)*h,z).applyMatrix4(m);
   p.push(v.x,v.y,v.z);uv.push((a+2+(l-4)*u)/S,1-(b+2+(t-4)*(1-f))/S);
  }
  if(!circle){
   vertex(0,0);vertex(1,0);vertex(1,1);vertex(0,1);ix.push(n,n+1,n+2,n,n+2,n+3);
  }else{
   vertex(.5,.5);
   for(let j=0;j<28;j++){
    vertex(.5+.5*Math.cos(j*pi/14),.5+.5*Math.sin(j*pi/14));ix.push(n,n+1+j,n+1+((j+1)%28));
   }
  }
 }
 function mesh(){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
 }
 return {face,mesh};
}
