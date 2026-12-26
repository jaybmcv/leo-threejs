import {paint as p,fonts} from '../album.js';

// The prepared seat picker uses distance and facing. Through a 200 mm
// partition, even the far side of the wall is within its 1.5 m reach.
// Only test the twelve pressure-bay benches. Their nearest ends are
// farther than reach from either doorway, so crossing the side plane
// always means crossing solid wall. Keep the full reach on the seat side.
export function behindPressureWall(seat,visitor,frame){
 if(!frame||seat.room!=='d02-airlock-3'||seat.kind!=='sit')return false;
 const {origin:[x,,z],yaw}=frame;
 const a=Math.sin(yaw),b=Math.cos(yaw);
 const across=p=>(p.x-x)*a+(p.z-z)*b;
 const u=across(seat.point),axis=Math.sign(u)*10;
 if(Math.abs(Math.abs(u-axis)-3.35)>.01)return false;
 const along=-(seat.point.x-x)*b+(seat.point.z-z)*a;
 const row=Math.round((12-along)/14);
 if(row<0||row>2||Math.abs(along-(12-row*14))>2.5)return false;
 return Math.sign(u-axis)*(across(visitor)-axis)>3.8;
}

// In the seated first-person pose the sightline ends 330 mm from
// the partition. The printed section sits just clear of the grab rail,
// at reading height. Leave space either side for the controls when
// facing forward or looking down from the seat.
export function preparationSeats(shop,fastener){
 const card=cuffSection(shop.sheet);
 return (x,z)=>{
  for(const side of [-1,1]){
   preparationBench(shop,x,z,side,fastener);
   const back=shop.upright(x+side*3.8,z,-side,0);
   back.rect('lavender',-.26,1.456,.16,1.57,.006);
   back.rect('ink',-.253,1.468,.169,1.582,.011);
   back.rect('flight',-.25,1.471,.166,1.579,.013);
   back.rect('ink',-.226,1.476,.142,1.574,.014);
   back.rect(card,-.223,1.48,.139,1.57,.016);
   for(const end of [-.238,.154]){
    back.rect(fastener,end-.008,1.517,end+.008,1.533,.016);
   }
  }
 };
}

// Timber seat, thin upholstered top and a wall-mounted grab rail. The
// strip between the rail and the wall is the actual 100 mm stand-off.
// Both the rail and the bench keep their original centres and extents.
function preparationBench(shop,x,z,side,fastener){
 const across=(u,v,h)=>shop.point(x+side*(3.35+v),h,z+side*u);
 const edge=(dist)=>shop.upright(x+side*dist,z,-side,0);
 const top=shop.face(across),out=edge(3.05);
 // Keep the original wood on the nose and at the ends. A single dark
 // return tucks the toe into the tray below each set of cushions.
 out.rect('ink',-2.46,.084,2.46,.154,.004);
 out.rect('ocean',-2.434,.119,2.434,.148,.007);
 out.rect('ink',-2.459,.425,2.459,.5,.004);
 for(const at of [-1.64,0,1.64]){
  // The lap along the back edge is the same fabric as the rolled front.
  const cover=(stock,b,t,w,r,h)=>top.polygon(stock,[
   [at-w+r,b,h],[at+w-r,b,h],[at+w,b+r,h],[at+w,t-r,h],
   [at+w-r,t,h],[at-w+r,t,h],[at-w,t-r,h],[at-w,b+r,h]]);
  cover('ink',-.271,.274,.803,.062,.544);
  cover('ocean',-.253,.26,.786,.056,.547);
  top.rect('sky',at-.712,.206,at+.712,.226,.55);
  // Recessed pull for the space under the pad.
  out.rect('sky',at-.269,.202,at+.269,.36,.005);
  out.rect('ink',at-.249,.221,at+.249,.343,.008);
  out.rect('flight',at-.216,.301,at+.216,.345,.011);
 }
 const wall=edge(3.8),front=edge(3.66);
 wall.rect('lavender',-2.052,1.086,2.052,1.204,.006);
 front.rect('ink',-1.984,1.161,1.984,1.239,.004);
 front.rect('sky',-1.979,1.183,1.979,1.227,.007);
 front.rect('paper',-1.951,1.209,1.951,1.219,.01);
 for(const at of [-1.913,1.913]){
  // Two sockets trap the ends of the old floating bar.
  wall.rect('ink',at-.133,1.022,at+.133,1.382,.009);
  wall.rect('flight',at-.117,1.04,at+.117,1.364,.012);
  wall.rect('lavender',at-.106,1.091,at+.106,1.273,.015);
  for(const y of [1.074,1.332])wall.rect(fastener,at-.025,y-.025,at+.025,y+.025,.018);
  for(const end of [-1,1]){
   const a=at+end*.098;
   shop.upright(x+side*3.717,z+side*a,0,side*end).rect('ocean',-.077,1.127,.077,1.273);
  }
  top.rect('sky',at-.098,.296,at+.098,.434,1.273);
  const foot=edge(3.64);
  foot.rect('ink',at-.1,1.125,at+.1,1.275,.004);
  foot.rect('teal',at-.069,1.152,at+.069,1.261,.007);
  foot.rect('ink',at-.051,1.17,at+.051,1.234,.01);
 }
}

// A cutaway of the glove coupling hangs just above each handrail.
// The sleeve, split ring, seal and cuff share one axis.
function cuffSection(sheet){
 return sheet(g=>{
  const pen=(d,t,w)=>{g.lineWidth=w;g.strokeStyle=t;g.stroke(new Path2D(d));};
  const paint=(d,t)=>{g.fillStyle=t;g.fill(new Path2D(d));};
  const spot=(x,y,r,t)=>{g.fillStyle=t;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  g.fillStyle=p.paper;g.fillRect(0,0,512,128);
  g.fillStyle=p.ink;g.font='900 39px '+fonts.title;g.fillText('CUFF SEAL',14,49,210);
  pen('M17 66H203',p.sky,2);
  g.font='bold 19px '+fonts.label;
  g.fillText('SLEEVE',15,97,79);
  g.fillText('GLOVE',144,97,68);
  pen('M103 90H133L126 83M126 97L133 90',p.teal,4);
  // One centre mark through the concentric shells.
  g.setLineDash([12,7,2,7]);
  pen('M235 65H500',p.sky,1.6);
  g.setLineDash([]);
  function joint(x,y,w,h,t){
   g.fillStyle=t;g.fillRect(x,y,w,h);
   g.strokeStyle=p.ink;g.lineWidth=2.5;g.strokeRect(x,y,w,h);
  }
  paint('M235 34H284V95H235L244 84L235 72L244 62L235 51L244 43Z',p.flight);
  pen('M235 34H284V95H235M249 48H278M249 82H278',p.ink,3);
  joint(278,26,22,77,p.lavender);
  joint(286,22,7,85,p.paper);
  joint(300,36,19,57,p.sky);
  joint(319,29,5,71,p.ink);
  joint(339,24,13,80,p.teal);
  joint(352,21,18,86,p.paper);
  joint(354,46,14,38,p.sky);
  for(const x of [364,304]){
   const y=x===364?33:58;
   spot(x,y,4.9,p.ink);spot(x,y,2.5,p.paper);
  }
  joint(393,32,19,65,p.flight);
  joint(412,26,11,77,p.teal);
  // Reinforced pinch on the palm of the outer glove.
  const jointLine='M424 36L470 31L492 42L489 55L470 56L494 68L489 90L472 95L424 94Z';
  paint(jointLine,p.flight);pen(jointLine,p.ink,2.6);
  pen('M470 56H451L440 66M441 93V80L457 67L491 77',p.ink,2.8);
  pen('M435 40V90',p.paper,8);
  pen('M336 12L345 19L354 12M336 117L345 110L354 117',p.ocean,3);
 })();
}
