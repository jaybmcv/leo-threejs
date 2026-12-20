import {teaCounter,teaTickets} from './dinner-tea.js';
import {diningCasts} from './dining-light.js';
import * as T from 'three';
import {paint,fonts} from '../album.js';
import {albumKit,fixtureStops,lineGlass} from './album-kit.js';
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
 g.fillStyle=paint.chalk;g.font='800 216px '+fonts.title;g.fillText('SECOND SITTING',452,300,1069);
 g.fillStyle=paint.ochre;g.fillRect(454,337,1075,11);g.fillRect(454,73,1075,11);
 for(let j=0;j<6;j++)for(let i=0;i<6;i++){
  g.fillStyle=(i+j)%2?paint.pine:paint.sand;
  g.fillRect(1600+i*60,42+j*60,60,60);
 }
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
 g.save();g.translate(1460,476);g.scale(.688,.688);g.translate(-1460,-476);
 g.fillStyle=paint.paper;g.fillRect(1460,476,580,820);g.fillStyle=paint.walnut;
 g.font='bold 74px '+fonts.label;g.fillText('SHIFT  02',1513,609);
 g.fillRect(1513,662,440,5);g.font='italic 79px '+fonts.body;
 for(const [i,line] of ['Save two','rolls for','late shift','— J.'].entries())g.fillText(line,1514,789+i*137,483);
 g.restore();teaTickets(g);
 g.fillStyle=paint.ink;g.fillRect(0,1870,1976,171);
 g.fillStyle=paint.chalk;g.font='800 158px '+fonts.title;
 g.fillText('COMMUNAL DINING',80,2013,1812);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

// The serving rail turns back just inside the dining room. The chain
// and both return wheels fit between the two existing rows of opals.
// The latch releases a covered tray at its destination. Even with a
// carrier attached there is more than 2.3 m clear under the entire run.
function plateService({box,add,pipe,label},cast,colliders,floor){
 const axle=25.56,returnZ=33.27,pickupZ=55.32,r=1.18;
 const length=pickupZ-returnZ,centre=(returnZ+pickupZ)*.5;
 const yAxis=new T.Vector3(0,1,0);
 const ring=(x,y,z,inside,outside,h,colour,segments=32)=>{
  const profile=[[inside,0],[inside,h],[outside,h],[outside,0],[inside,0]].reverse();
  add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),segments),x,y,z,colour);
 };
 for(const z of [returnZ,pickupZ]){
  // Slotted flywheel. Daylight shows through the spokes.
  ring(axle,3.054,z,r-.139,r+.084,.213,'key');
  add(new T.RingGeometry(r-.089,r+.026,32).rotateX(Math.PI/2),axle,3.049,z,'oak');
  add(new T.CylinderGeometry(r+.093,r+.093,.062,32,1,true),axle,3.147,z,'clay');
  for(let j=0;j<3;j++){
   const rotation=new T.Quaternion().setFromAxisAngle(yAxis,j*Math.PI/3);
   box(axle,3.181,z,2.12,.158,.139,'claret',0,true,rotation);
   box(axle,3.09,z,2.048,.032,.078,'cedar',0,false,rotation);
   const a=j*Math.PI/3,s=Math.sin(a),c=Math.cos(a);
   cast.flange([[-1,-.094],[-1,.094],[1,.094],[1,-.094]].map(([u,v])=>[axle+c*u+s*v,3.166,z+c*v-s*u]));
  }
  ring(axle,3.019,z,.026,.356,.455,'ink',18);
  ring(axle,2.966,z,.065,.264,.059,'clay',18);
  add(new T.CircleGeometry(.131,12).rotateX(Math.PI/2),axle,2.96,z,'paper');
  // Let light through the return as it does in the geometry.
  const rim=(theta,rad)=>[axle+rad*Math.cos(theta),3.126,z+rad*Math.sin(theta)];
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
   cast.flange([rim(a,1.04),rim(a,1.26),rim(b,1.26),rim(b,1.04)]);
  }
  cast.oval(axle,z,.37,.37,3.13);
 }
 for(const s of [-1,1]){
  const x=axle+r*s;
  box(x,3.167,centre,.186,.206,length,'claret',0,true);
  box(x,3.049,centre,.174,.039,length,'ink');
  box(x+s*.096,3.121,centre,.022,.041,length-.55,'oak');
  // Two strips of shadow fall clear of the light sources themselves.
  cast.top(x,centre,.182,length,3.127);
 }
 for(const z of [returnZ,36.46,43.62,50.65,pickupZ]){
  box(axle,3.347,z,3.236,.139,.192,'ink',0,true);
  for(const s of [-1,1]){
   const x=axle+1.479*s;
   box(x,3.422,z,.428,.118,.426,'cedar');
   box(x,3.326,z,.226,.225,.239,'walnut');
   box(x,3.228,z-.128,.152,.117,.025,'sand');
  }
  cast.top(axle,z,3.19,.183,3.338);
 }
 function carrier(x,z,table){
  box(x,3.061,z,.439,.225,.698,'ink',.047,true);
  box(x,2.392,z,1.094,.135,.836,'claret',.048,true);
  box(x,2.472,z,1.069,.051,.827,'oak',.017);
  for(const s of [-1,1]){
   pipe([x+s*.154,3.04,z],[x+s*.507,2.89,z],.039,'ocean');
   box(x+s*.505,2.694,z,.076,.563,.336,'ocean',.022,true);
   box(x+s*.507,2.525,z,.11,.154,.202,'ochre',.014);
  }
  // Stepped enamel cloche, gasket and handle.
  ring(x,2.501,z,.3,.393,.043,'key',20);
  const rim=[[.373,0],[.366,.097],[.301,.197],[.266,.219],[.186,.251],[.044,.266],[0,.266]];
  add(new T.LatheGeometry(rim.map(p=>new T.Vector2(...p)),20),x,2.54,z,'paper');
  ring(x,2.799,z,.012,.059,.059,'clay',12);
  ring(x,2.85,z,.021,.102,.026,'key',12);
  box(x-.392,2.502,z-.412,.271,.302,.071,'ink',.015);
  label([table%8*237,1330+(table>>3)*265,231,252],x-.392,2.502,z-.452,.24,.269,Math.PI);
  box(x+.286,2.371,z-.424,.131,.097,.042,'lit',.011);
  cast.block(x,z,1.071,.829,2.501,2.345);
  cast.oval(x,z,.375,.375,2.674);
 }
 carrier(axle+r,35.42,2);
 // An empty return cradle rides folded against the drive beam.
 const x=axle-r,z=38.68;
 box(x,2.974,z,.462,.184,.661,'ink',.032,true);
 for(const s of [-1,1]){
  box(x+s*.431,2.869,z,.118,.233,.24,'ocean');
  box(x+s*.422,2.769,z,.157,.11,.146,'ochre');
 }
 box(x,2.801,z,1.099,.132,.82,'pine',0,true);
 box(x,2.725,z,.822,.045,.636,'clay');
 cast.top(x,z,1.09,.82,2.77);
 fixtureStops(colliders,'Tray_carriers',[[axle+r,floor+2.323,35.42],[x,floor+2.702,z]]);
 fixtureStops(colliders,'Service_track',[-r,r].map(a=>[axle+a,floor+3.029,centre]));
 fixtureStops(colliders,'Service_return',[returnZ,pickupZ].map(b=>[axle,floor+3.045,b]));
}

export function dinnerFittings(layout,colliders){
 const room=layout.rooms.find(r=>r.id==='d16-dining-7');
 const {box,add,pipe,label,finish}=albumKit(room.y,dinnerSheet());
 lineGlass(add,room);
 const cast=diningCasts(layout,room,{box,add});
 plateService({box,add,pipe,label},cast,colliders,room.y);
 teaCounter({box,add,pipe,label},cast,colliders,room);
 const [cx,,cz]=room.center;
 const front=Math.PI;
 const pot=(x,y,z,r,h,colour)=>add(new T.CylinderGeometry(r,r*.92,h,12),x,y+h/2,z,colour);
 // Clearing trolley parked clear of the entry. The kettle and the
 // push rail break the near silhouette, even in the doorway.
 const tx=cx-3.42,tz=cz-7.33;
 for(const a of [-1,1])for(const b of [-1,1]){
  const x=tx+.561*a,z=tz+.319*b;
  pipe([x,.113,z-.047],[x,.113,z+.047],.106,'ink');
  pipe([x,.113,z-.05],[x,.113,z+.05],.047,'clay');
  pipe([x,.174,z],[x,.987,z],.036,'pine');
  cast.oval(x,z,.124,.082,.01);
  cast.block(x,z,.086,.086,.98);
 }
 box(tx,.533,tz,1.14,.617,.644,'pine',.035,true);
 box(tx,.328,tz,1.175,.034,.683,'ochre');
 label([0,0,1575,442],tx,.605,tz-.329,1.069,.3,front);
 for(const y of [.226,.874]){
  box(tx,y,tz,1.346,.083,.758,'ink',.023,true);
  box(tx,y+.04,tz,1.298,.035,.736,'oak');
  cast.top(tx,tz,1.346,.758,y+.06);
 }
 for(const s of [-1,1])pipe([tx+.56,.947,tz+.316*s],[tx+.72,1.173,tz+.316*s],.031,'pine');
 pipe([tx+.72,1.173,tz-.34],[tx+.72,1.173,tz+.34],.042,'ochre');
 fixtureStops(colliders,'Second_sitting_trolley',[[tx,room.y,tz]]);
 const gx=tx+.274;
 pot(gx,.932,tz,.212,.061,'ink');
 pot(gx,.993,tz,.204,.468,'porcelain');
 pot(gx,1.112,tz,.209,.151,'pine');
 pot(gx,1.461,tz,.219,.032,'ink');
 pot(gx,1.493,tz,.082,.051,'ochre');
 pipe([gx-.106,1.149,tz],[gx-.323,1.377,tz],.058,'ink');
 for(const h of [1.102,1.378])pipe([gx+.155,h,tz],[gx+.311,h,tz],.027,'ink');
 pipe([gx+.311,1.102,tz],[gx+.311,1.378,tz],.026,'ink');
 cast.block(gx,tz,.401,.389,1.5,.937);
 for(let j=0;j<5;j++)box(tx-.318,.967+j*.052,tz,.539,.046,.475,j%2?'clay':'paper',.016,true);
 cast.block(tx-.318,tz,.539,.475,1.22,.93);
 // The bar and window wall anchor the room. Leave the entry clear.
 box(cx,3.083,cz+15,39.26,.703,1.81,'claret',.046);
 box(cx,2.745,cz+14.061,39.12,.074,.088,'ochre');
 box(cx,2.65,cz+14.01,11.81,1.051,.092,'ink',.032);
 label([0,1870,1976,171],cx,2.65,cz+13.95,11.56,1.009,front);
 box(cx,2.127,cz+13.955,11.71,.052,.095,'chalk');
 // Side partitions stop at the hull expansion bay. Cap the utility
 // duct with a wipe-clean rail. Leave both end passages open.
 for(const sign of [-1,1]){
  const x=cx+sign*(room.width/2-.167);
  for(let j=-3;j<=3;j++){
   const z=cz+j*4.78;
   box(x,2.46,z,.081,1.723,4.762,'porcelain',0,true);
   box(x-sign*.066,2.41,z-2.31,.131,1.695,.133,'ink');
   box(x-sign*.075,2.91,z,.093,.123,4.76,'walnut');
   box(x-sign*.087,2.856,z,.078,.05,4.57,'ochre');
   box(x,3.306,z,.123,.251,4.775,'ink');
   box(x,.63,z,.086,1.238,4.762,'claret',0,true);
   box(x,1.425,z,.091,.309,4.762,'cedar',0,true);
   for(const d of [-2.23,2.23])
    pipe([x,1.43,z+d],[x-sign*.056,1.43,z+d],.044,'ochre');
   if(j%2===0)for(let i=0;i<5;i++)
    box(x-sign*.057,.715+i*.076,z,.029,.038,1.136,'plum');
  }
  box(x,1.221,cz,.169,.145,33.46,'ink',.031);
  box(x,1.281,cz,.184,.034,33.46,'ochre');
 }
 // Linen and three opal drops already exist on each native table.
 // Share one atlas for numbers, breakfast orders and serving stations.
 let i=0;
 for(const dz of dinnerZ)for(const dx of dinnerX){
  const x=cx+dx,z=cz+dz,colour=['pine','cedar','ocean','walnut'][(i+(dz>0?2:0))%4];
  for(const s of [-1,1])box(x+s*1.65,.72,z,.082,.089,1.62,colour);
  const a=x-.44;
  box(a,.871,z-.23,.31,.021,.171,colour);
  box(a,.999,z-.23,.253,.264,.04,'walnut');
  label([i%8*237,1330+(i>>3)*265,231,252],a,1.002,z-.253,.231,.251,front);
  // Four little scenes, distributed so no two adjacent diners have
  // the same things on their place mats. Keep the opal vases clear.
  const visit=(i+[0,1,2,0][i>>2])%4;
  if(visit===1){
   const u=x+1.045,v=z-.48;
   pot(u,.884,v,.178,.025,'pine');
   pot(u,.909,v,.147,.014,'paper');
   // Soft egg, two overlapping soldiers, half a citrus and a napkin.
   pot(u-.033,.924,v,.088,.023,'chalk');
   pot(u-.05,.947,v,.052,.019,'ochre');
   for(const s of [-1,1]){
    box(u+.102,.96,v+s*.047,.185,.061,.073,'cedar',.016);
    box(u+.102,.99,v+s*.047,.153,.009,.053,'oak');
   }
   box(u+.273,.863,v,.145,.014,.311,'pine');
   for(let k=0;k<3;k++)box(u+.228+.045*k,.874,v,.012,.008,.301,'mint');
   add(new T.SphereGeometry(.09,12,5,0,2*Math.PI,0,Math.PI/2),u+.393,.86,v+.245,'ochre');
  }else if(visit===2){
   // The travelling game stands above the cleared dishes on four feet.
   const u=x+.996,v=z+.232;
   for(const a of [-1,1])for(const b of [-1,1])
    box(u+a*.321,.899,v+b*.321,.062,.091,.062,'clay');
   box(u+.148,.855,v-.194,.798,.004,.819,'lavender');
   box(u,.963,v,.787,.069,.787,'walnut',.016,true);
   label([1600,42,360,360],u,1.001,v,.74,.74,0,0,-Math.PI/2);
   for(const [j,stack] of [[0,1],[2,1],[9,2],[14,1],[19,2],[25,1],[28,1],[30,2],[35,1]]){
    const a=u+(j%6-2.5)*.124,b=v+(Math.floor(j/6)-2.5)*.124;
    for(let l=0;l<stack;l++)pot(a,1.005+l*.04,b,.051,.037,j<18?'ochre':'paper');
   }
   for(let k=0;k<3;k++)pot(u-.512,.86+.04*k,v,.05,.038,'ochre');
  }else if(visit===0){
   const u=x-1.024;
   for(let j=0;j<3;j++)box(u,.917+j*.054,z+.173,.65,.049,.521,j===1?'clay':'pine',.012,true);
   pot(u,1.054,z+.18,.212,.045,'paper');
   pot(u+.047,1.099,z+.189,.195,.038,'sand');
  }
  // A coat slung over one chair. The folded silhouette is a ruled
  // strip with a turned collar and a loose sleeve, not a decal.
  if(i===1||i===9||i===11||i===15){
   const u=x+(i===1?1:-1),v=z-1.54,cloth=i===1?'ochre':'pine';
   const rings=[[-.112,.419,.174],[-.119,.645,.166],[-.13,.969,.216],
    [-.098,1.103,.213],[.039,1.158,.217],[.211,1.079,.19],[.24,.706,.134]];
   function seam(t){
    return rings.map(([d,y,w],j)=>[u+w*t+.067*j/6,y+.039*t,v+d+.028*Math.sin(8*t)]);
   }
   const hem=seam(-1);
   for(let k=1;k<=16;k++){
    const next=seam(k/8-1),p=[],idx=[];
    for(let j=0;j<hem.length;j++){
     p.push(...hem[j],...next[j]);
     const a=2*j;
     if(j)idx.push(a-2,a,a+1,a-2,a+1,a-1,a+1,a,a-2,a-1,a+1,a-2);
    }
    const panel=new T.BufferGeometry();
    panel.setAttribute('position',new T.Float32BufferAttribute(p,3));
    panel.setIndex(idx);panel.computeVertexNormals();
    add(panel,0,0,0,[1,5,14,16].includes(k)?'cedar':cloth);
    hem.splice(0,hem.length,...next);
   }
   const left=[u-.106,1.087,v],elbow=[u-.291,.764,v-.121];
   pipe(left,elbow,.103,cloth);
   pipe(elbow,[u-.237,.565,v-.177],.093,cloth);
   pipe([u-.237,.565,v-.177],[u-.23,.491,v-.18],.09,'claret');
   pipe([u-.068,1.108,v+.033],[u+.136,1.14,v+.033],.067,'plum');
  }
  // Enamel cups and saucers. Some seats are still set for service.
  for(const sign of [-1,1]){
   if((i+sign)%3===0||(visit===2&&sign===1)||(visit===0&&sign===-1))continue;
   const u=x+sign*1.405,v=z+(i%3-1)*.38;
   if(visit===1&&sign>0)continue;
   pot(u,.852,v,.142,.019,'ochre');pot(u,.871,v,.09,.143,colour);
   pot(u,1.014,v,.092,.011,'chalk');pot(u,1.025,v,.076,.004,'walnut');
   box(u+.115*sign,.947,v,.063,.084,.042,colour,.012);
  }
  if(i%3!==2&&visit!==2){
   const flash=new T.Shape([[-.119,0],[.113,0],[.565,.73],[.334,.73]].map(([a,b])=>new T.Vector2(a,b)));
   add(new T.ShapeGeometry(flash).rotateX(-Math.PI/2),x+.454,.856,z,'lavender');
   const u=x+.454;
   pot(u,.856,z,.116,.276,'teal');pot(u,1.132,z,.07,.102,'ocean');
   pot(u,1.234,z,.081,.047,'ochre');pot(u,.986,z,.122,.05,'paper');
  }
  if(i===1){
   box(x-.47,1.03,z-.456,.245,.358,.026,'sand');
   label([1460,476,399,564],x-.47,1.03,z-.471,.239,.344,front);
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
