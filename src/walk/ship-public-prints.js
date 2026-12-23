import * as T from 'three';
import {parts} from './ship-salon-joinery.js';
import {bucket,finishBucket} from './ship-fixture-geometry.js';

// A single gallery sheet for the eight service rooms. Each plate occupies
// 768 x 384 pixels, including the small amount cropped by the picture frame.
function prints(canvasFactory){
 const sheet=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!sheet)return;
 sheet.width=1536;sheet.height=1920;
 const c=sheet.getContext('2d'),pi=Math.PI,ivory='#f8e6b9',gold='#d8a457',ink='#112d38';
 function ellipse(x,y,a,b,fill,angle=0){
  c.beginPath();c.ellipse(x,y,a,b,angle,0,2*pi);c.fillStyle=fill;c.fill();
 }
 function line(pts,color=ivory,w=2){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.strokeStyle=color;c.lineWidth=w;c.stroke();
 }
 function shape(pts,color){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.closePath();c.fillStyle=color;c.fill();
 }
 function title(s,y,size,color=ivory){
  c.fillStyle=color;c.textAlign='center';c.font='600 '+size+'px Georgia, serif';c.fillText(s,384,y);
 }
 for(let i=0;i<10;i++){
  c.save();c.translate(i%2*768,Math.floor(i/2)*384);c.beginPath();c.rect(0,0,768,384);c.clip();
  const sky=c.createLinearGradient(0,0,0,365);
  sky.addColorStop(0,[ink,'#392536','#1f4640','#711e31','#2e625e','#733b29','#142639','#542838','#154447','#1c5359'][i]);sky.addColorStop(1,ink);
  c.fillStyle=sky;c.fillRect(0,0,768,384);
  if(i<2||i===9){
   ellipse(i?490:266,150,96,96,i===1?'#f68956':ivory);
   for(let j=0;j<46;j++)ellipse(38+(j*363.37)%692,33+(j*23.81)%127,1+j%3*.58,1+j%3*.58,ivory);
   for(let j=0;j<4;j++){
    const pts=[];
    for(let x=-5;x<=780;x+=5)pts.push([x,183+j*48+Math.sin(x*.01+j+i)*32+Math.sin(x*.027+j*2)*13+Math.cos(x*.055+j)*5]);
    shape([...pts,[780,394],[-5,394]],(i===1?['#b75e4b','#8c4140','#452d39','#231f2d']:['#578682','#306263','#164554','#0e2a38'])[j]);
    line(pts,gold,1.4);
   }
   if(i===9){
    for(let j=0;j<20;j++)line([[448+j*2,224+j*5],[545-j*2,224+j*5]],ivory,1.6);
    for(const [x,y] of [[136,107],[183,139],[212,89]]){
     c.beginPath();c.moveTo(x-21,y-6);c.quadraticCurveTo(x-8,y-10,x,y+3);
     c.quadraticCurveTo(x+7,y-7,x+18,y-6);c.strokeStyle=ivory;c.lineWidth=3;c.stroke();
    }
   }else{
    c.beginPath();c.ellipse(384,143,317,72,-.195,0,pi*2);c.strokeStyle=gold;c.lineWidth=2;c.stroke();
    c.save();c.translate(609,51);c.rotate(-.38);
    shape([[-75,3],[51,-8],[88,2],[40,12],[-53,9]],ivory);
    shape([[-20,0],[-57,-27],[-34,-27],[34,1],[-32,35],[-53,35],[-14,3]],gold);c.restore();
    title(i?'The red coast':'Moonrise',338,43);
   }
  }else if(i<6){
   const orange=i===2||i===3;
   if(orange){
    for(let j=-1;j<=1;j++){
     const x=384+j*154,y=j?179:155,r=j?63:94;
     ellipse(x,y,r,r,'#df7a33');ellipse(x,y,r*.9,r*.9,ivory);
     for(let k=0;k<9;k++){
      const a=k*2*pi/9;c.beginPath();c.moveTo(x,y);c.arc(x,y,r*.842,a+.034,a+2*pi/9-.034);c.closePath();
      c.fillStyle=i===2?(k%2?'#efa233':'#f5b340'):(k%2?'#c84430':'#e36337');c.fill();
     }
     if(j)for(const s of [-1,1])ellipse(x+s*31,y-r-16,42,13,s===1?'#73965c':'#91ab73',s*-.48);
    }
   }else{
    for(let j=-2;j<=2;j++){
     c.save();c.translate(384,259);c.rotate(j*.347);
     line([[0,0],[0,-183]],gold,4);
     for(let k=0;k<6;k++)for(const s of [-1,1])ellipse(s*14,-60-22*k,10,25,k%2?ivory:gold,s*.66);
     ellipse(0,-199,9,24,ivory);c.restore();
    }
    line([[182,247],[586,247]],gold,2);
   }
   title(['Citrus','Blood orange','Field grain','The bakehouse'][i-2],332,49);
  }else{
   for(let y=37;y<365;y+=22)line([[28,y],[740,y]],'#ffffff19',1);
   for(let x=32;x<743;x+=22)line([[x,31],[x,353]],'#ffffff19',1);
   for(let j=-1;j<=1;j++){
    c.save();c.translate(384+j*217,137);c.scale(j?.68:1,j?.68:1);
    for(const s of [-1,1]){
     c.save();c.scale(s,1);
     const outline=[[0,-74],[29,-74],[67,-56],[102,69],[74,77],[48,-22],[52,111],[7,111],[0,92]];
     shape(outline,j?'#00000032':'#00000050');line(outline,ivory,3);
     line([[29,-74],[41,-46],[28,-42],[34,-29],[0,13]],gold,4);
     line([[3,-64],[28,-74],[0,12],[0,91]],ivory,2);
     line([[73,68],[99,61]],gold,4);line([[20,54],[41,54]],ivory);
     for(let k=0;k<3;k++)ellipse(11,25+k*22,4,4,gold);
     c.restore();
    }
    c.restore();
   }
   title(['Dress blues','Claret','Sea green'][i-6],328,46);
  }
  c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(19,16,730,352);c.restore();
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}

// Profiles are drawn from the refitted wall positions. Avoid the approach,
// reception glazing and windows. Side-wall coordinates run along world Z.
const placements={
 'd02-launch-d-11':[['east',[25.6,31.4,37.2,43],[1,0,1,0],3.05]],
 'd02-launch-d-23':[['west',[26.5,30,41,44.5],[0,1,0,1],2.55]],
 'd03-new-2':[['east',[-48.62],[5],3.5]],
 'd03-new-5':[['south',[54.2,60,65.8],[3,2,4],3.12],['west',[8.5,13.86],[4,2],3.06]],
 'd04-launch-d-08':[['west',[61.1,66.9,72.7],[6,7,8],3.26],['east',[61.1,66.9,72.7],[7,8,6],3.26]],
 'd04-launch-d-19':[['east',[-47.1,-52.9],[7,6],3.21],['west',[-47.1,-52.9],[8,7],3.21]],
 'd04-launch-d-29':[['east',[-5.49],[8],3.17],['west',[-5.49],[6],3.17]],
 'd05-new-4':[['west',[-73.69],[9],3.63]]
};
// A freestanding privacy screen supports the spa picture in front of glass.
// Keep the lower half open to the light, with a built-in planter at its foot.
function spaScreen(k,x,y,z){
 const {box,solid}=k;
 for(let j=-17;j<=17;j++){
  box(x+.128,y+1.68,z+.134*j,.088,3.32,.083,'walnut',.009);
 }
 for(const h of [.074,3.279])box(x+.139,y+h,z,.126,.095,4.72,'brass',.012);
 box(x+.39,y+.191,z,.52,.36,4.737,'deepTeal',.037);
 box(x+.39,y+.344,z,.54,.033,4.77,'brass',.011);
 box(x+.395,y+.373,z,.417,.046,4.59,'walnut',.01);
 for(let j=-8;j<=8;j++)for(let n=0;n<7;n++){
  const a=j*3.78+n*2.4,l=.22+.13*Math.cos(n*7+j*2),r=.112+.094*Math.sin(j*2+n);
  const base=new T.Vector3(x+.397,y+.386,z+j*.26);
  const tip=new T.Vector3(Math.sin(a)*r,l+.1,Math.cos(a)*r);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),tip.clone().normalize());
  const leaf=new T.SphereGeometry(1,7,5).scale(.066,tip.length()*.57,.026).rotateY(a).applyQuaternion(q);
  leaf.translate(...base.addScaledVector(tip,.48).toArray());solid(leaf,['cropOuter','emerald','cropHeart','juniper'][n%4]);
 }
}
export function fitServicePrints({roomIndex,bands,mat,stats,canvasFactory,finishForRoom}){
 let art;
 for(const [id,runs] of Object.entries(placements)){
  const room=roomIndex.get(id);if(!room?.polygon?.length)continue;
  const group=bands.get(Math.floor((room.y+40.7)/4));if(!group)continue;
  art??=prints(canvasFactory);if(!art)return;
  const k=parts(finishForRoom(id,room.deck)),page=bucket(),xs=room.polygon.map(q=>q[0]),zs=room.polygon.map(q=>q[1]);
  for(const [side,centres,tiles,w] of runs)centres.forEach((u,j)=>{
   const h=w/2,i=tiles[j],y=room.y+(room.deck===2?1.967:2.03);
   const dx=side==='east'?-1:side==='west'?1:0,dz=dx?0:-1;
   const x=dx>0?Math.min(...xs):dx<0?Math.max(...xs):u,z=dx?u:Math.max(...zs);
   if(id==='d05-new-4')spaScreen(k,x,room.y,z);
   function frame(t,a,b,d,key){k.box(x+t*dx,y,z+t*dz,dx?d:a,b,dx?a:d,key,.009);}
   frame(.128,w+.147,h+.147,.113,'walnut');
   frame(.194,w+.094,h+.094,.029,'brass');
   frame(.216,w+.044,h+.044,.022,'graphite');
   const b=page.p.length/3;
   for(const [s,v] of [[0,0],[1,0],[1,1],[0,1]]){
    page.p.push(x+dx*.231+dz*w*(s-.5),y+(v-.5)*h,z+dz*.231-dx*w*(s-.5));page.n.push(dx,0,dz);
    page.uv.push((i%2+.006+s*.988)/2,1-(Math.floor(i/2)+.988-v*.976)/5);
   }
   page.ix.push(b,b+1,b+2,b,b+2,b+3);
  });
  for(const [data,material,name] of [[k.d,mat,'frames'],[page,art,'prints']]){
   const m=new T.Mesh(finishBucket(data),material);
   m.name='Ship_service_'+id+'_'+name;m.userData.noCollide=true;m.userData.shipFixtureFinish=true;
   group.add(m);stats.staticDraws++;
  }
 }
}
