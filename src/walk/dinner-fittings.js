import * as T from 'three';
import {paint,fonts} from '../album.js';
import {albumKit} from './album-kit.js';
import {dinnerX,dinnerZ} from './light-sources.js';

// Buffet cards on the original service bar name these three courses.
function dinnerSheet(){
 const c=document.createElement('canvas');c.width=c.height=globalThis.LEO_WALK_PHONE?1024:2048;
 const g=c.getContext('2d');g.scale(c.width/2048,c.width/2048);
 g.fillStyle='white';g.fillRect(0,0,2048,2048);
 g.fillStyle=paint.walnut;g.fillRect(0,0,2048,442);
 g.fillStyle=paint.ochre;g.beginPath();g.arc(229,235,136,0,Math.PI);g.fill();
 g.fillRect(153,369,152,12);
 g.lineWidth=15;g.strokeStyle=paint.chalk;
 for(let x of [167,226,285]){
  g.beginPath();g.moveTo(x,192);g.bezierCurveTo(x+53,125,x-47,116,x+4,49);g.stroke();
 }
 g.fillStyle=paint.chalk;g.font='800 216px '+fonts.title;g.fillText('COMMUNAL DINING',450,284,1494);
 g.fillStyle=paint.ochre;g.fillRect(454,337,1470,11);g.fillRect(454,73,1470,11);
 for(const [i,title] of ['GARDEN','BAKERY','DESSERT','TRAY RETURN'].entries()){
  const y=478+205*i;
  g.fillStyle=[paint.pine,paint.cedar,paint.ocean,paint.walnut][i];g.fillRect(0,y,1400,200);
  g.fillStyle=paint.chalk;g.font='bold 132px '+fonts.title;g.fillText(title,64,y+148,1060);
  g.font='bold 108px '+fonts.label;g.fillStyle=paint.ochre;g.fillText(i===3?'↙':'0'+(i+1),1168,y+143);
 }
 for(let i=0;i<16;i++){
  const x=i%8*237,y=1330+(i>>3)*265;
  g.fillStyle=paint.walnut;g.fillRect(x,y,231,252);g.fillStyle=paint.paper;
  g.font='bold 48px '+fonts.label;g.fillText('TABLE',x+40,y+69);
  g.font='bold 141px '+fonts.title;g.fillText(String(i+1).padStart(2,'0'),x+31,y+206,171);
 }
 g.fillStyle=paint.paper;g.fillRect(1460,476,580,820);g.fillStyle=paint.walnut;
 g.font='bold 74px '+fonts.label;g.fillText('SHIFT  02',1513,609);
 g.fillRect(1513,662,440,5);g.font='italic 79px '+fonts.body;
 for(const [i,line] of ['Save two','rolls for','late shift','— J.'].entries())g.fillText(line,1514,789+i*137,483);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

export function dinnerFittings(layout){
 const room=layout.rooms.find(r=>r.id==='d16-dining-7');
 const {box,add,pipe,label,finish}=albumKit(room.y,dinnerSheet());
 const [cx,,cz]=room.center;
 const front=Math.PI;
 const pot=(x,y,z,r,h,colour)=>add(new T.CylinderGeometry(r,r*.92,h,12),x,y+h/2,z,colour);
 // The entrance runs between the two table banks. Suspend from the liner
 // above head height with no legs, leaving the welcome robot's path clear.
 const entry=cz-8;
 for(const s of [-1,1]){
  box(cx+2.02*s,3.29,entry,.16,.89,.25,'ocean',.036,true);
  box(cx+s*2.68,2.798,entry,.78,.22,.17,'walnut',.045);
  box(cx+s*2.69,2.796,entry,.77,.057,.184,'ochre');
 }
 box(cx,2.804,entry,4.83,1.112,.25,'cedar',.095,true);
 for(const s of [-1,1])label([0,0,2048,442],cx,2.804,entry+.129*s,4.62,.998,s>0?0:front);
 // Linen and three opal drops already exist on each native table.
 // Share one atlas for numbers, breakfast orders and serving stations.
 let i=0;
 for(const dz of dinnerZ)for(const dx of dinnerX){
  const x=cx+dx,z=cz+dz,colour=['pine','cedar','ocean','walnut'][(i+(dz>0?2:0))%4];
  box(x,3.408,z,3.98,.17,1.244,colour,.08,true);
  box(x,3.509,z,4.12,.081,1.34,'walnut');
  for(const s of [-1,1]){
   box(x+s*1.65,.72,z,.082,.089,1.62,colour);
   box(x,3.406,z+s*.628,3.68,.036,.035,'ochre');
  }
  const a=x-.44;
  box(a,.871,z-.23,.31,.021,.171,colour);
  box(a,.999,z-.23,.253,.264,.04,'walnut',.014);
  label([i%8*237,1330+(i>>3)*265,231,252],a,1.002,z-.253,.231,.251,front);
  // Enamel cups and saucers. Some seats are still set for service.
  for(const sign of [-1,1]){
   if((i+sign)%3===0)continue;
   const u=x+sign*1.405,v=z+(i%3-1)*.38;
   pot(u,.852,v,.142,.019,'ochre');pot(u,.871,v,.09,.143,colour);
   pot(u,1.014,v,.092,.011,'chalk');pot(u,1.025,v,.076,.004,'walnut');
   box(u+.115*sign,.947,v,.063,.084,.042,colour,.012);
  }
  if(i%3!==2){
   const u=x+.454;
   pot(u,.856,z,.116,.276,'teal');pot(u,1.132,z,.07,.102,'ocean');
   pot(u,1.234,z,.081,.047,'ochre');pot(u,.986,z,.122,.05,'paper');
  }
  if(i===1||i===6){
   box(x-.47,1.03,z-.456,.245,.358,.026,'sand');
   label([1460,476,580,820],x-.47,1.03,z-.471,.239,.344,front);
   box(x-.49,1.196,z-.477,.111,.045,.01,'ochre');
  }
  i++;
 }
 for(let j=0;j<4;j++){
  const x=cx+[-15,-8,8,15][j],z=cz+15;
  const colour=['pine','cedar','ocean','walnut'][j];
  box(x,2.39,z,4.302,.659,.34,colour,.076,true);
  label([0,478+205*j,1400,200],x,2.39,z-.176,4.15,.59,front);
  box(x,1.92,z,4.08,.112,1.11,'chalk',.029,true);
  for(const s of [-1,1]){
   box(x+1.886*s,1.53,z,.09,1.133,.098,'walnut');
   const u=x+.89*s;
   box(u,1.093,z,1.456,.205,.88,colour,.04,true);
   if(j===3){
    for(let t=0;t<4;t++)box(u,1.221+t*.049,z,1.24,.031,.75,t%2?'paper':'sand');
   }else{
    pot(u,1.204,z,.351,.279,'porcelain');pot(u,1.483,z,.37,.053,colour);
    pipe([u-.119,1.593,z],[u+.119,1.593,z],.037,'walnut');
    for(const k of [-1,1])box(u+k*.107,1.559,z,.05,.081,.05,'walnut');
   }
  }
 }
 return finish();
}
