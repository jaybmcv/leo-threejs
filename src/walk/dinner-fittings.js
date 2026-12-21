import {fitDiningGallery,servingBowl,lateTag as aside} from './dining-gallery.js';
import {coatPlace,supperCount,communalRow} from '../plan/dining-places.js';
import {hotWell,soupBoard} from './dinner-pass.js';
import {teaCounter,teaTickets} from './dinner-tea.js';
import {breadBlade,passCrown,diningCasts,guard,china} from './dining-light.js';
import * as T from 'three';
import {paint,fonts} from '../album.js';
import inscriptions from './album-type.json' with {type:'json'};
import {albumKit,fixtureStops,lineGlass,typeFace} from './album-kit.js';
import {dinnerX,dinnerZ,roomKeys,fittings} from './light-sources.js';

// A few slips tucked in the chair backs. Table 15 keeps score.
const pockets=[
 [2,-1,-1,'No ice',-.074],
 [7,-1,1,'Oat',.065],
 [8,1,-1,'2 rolls',.092],
 [14,1,1,'3 – 2',-.052]
];
const slip=i=>[1871,485+135*i,162,122];
function mealSlips(g){
 for(const [i,[,,,word]] of pockets.entries()){
  const [x,y,w,h]=slip(i);
  g.save();g.translate(x,y);g.fillStyle=paint.paper;g.fillRect(0,0,w,h);
  g.fillStyle=i===3?paint.garnet:paint.pine;g.fillRect(0,0,162,8);
  g.fillRect(11,74,140,2);
  g.font='italic 800 44px '+fonts.body;
  g.fillStyle=paint.ink;g.fillText(word,13,58,126);
  g.font='bold 22px '+fonts.label;
  g.fillText(i===3?'ROUND 05':'SHIFT 02',14,103);
  g.restore();
 }
}

// The slip at table 03 has reached the fruit side of
// the pass. One jug stays out of the ice bucket. It sits between two
// platters and the glass, on the far side of the service bar.
function forTheTray({add,pipe,box,label},cx,cz){
 const x=cx-38.2/61,z=cz+15-.402;
 const p=(u,h,v)=>[x+u,h,z+v];
 // Each coloured strip shares its last ring with the next.
 // The inside turns back under the lip, leaving the water visible.
 const course=(tone,profile)=>{
  const g=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),28);
  const a=g.attributes.position;
  for(let i=0;i<a.count;i++){
   const u=a.getX(i),y=a.getY(i),pour=Math.max(0,(u-.046)/.046)*Math.max(0,(y-1.28)/.061);
   a.setXYZ(i,u+.065*pour,y+.024*pour,a.getZ(i));
  }
  g.computeVertexNormals();
  add(g,x,0,z,tone);
 };
 course('ink',[[.081,.978],[.091,.994]]);
 course('pine',[[.091,.994],[.111,1.007],[.12,1.041]]);
 course('ochre',[[.12,1.041],[.123,1.049],[.1218,1.058]]);
 course('pine',[[.1218,1.058],[.105,1.186]]);
 course('ink',[[.105,1.186],[.091,1.232]]);
 course('ochre',[[.091,1.232],[.086,1.246]]);
 course('pine',[[.086,1.246],[.08,1.29],[.092,1.333]]);
 course('ink',[[.092,1.333],[.092,1.341],[.082,1.341],[.074,1.29],[.079,1.246],[.088,1.211]]);
 add(new T.CircleGeometry(.088,28).rotateX(-Math.PI/2),x,1.211,z,'citron');
 // The hook turns in from the left, out of the server's way.
 const ear=[[-.087,1.261],[-.142,1.276],[-.202,1.253],[-.211,1.186],[-.181,1.134],[-.116,1.101]];
 for(let j=1;j<ear.length;j++){
  const [u,h]=ear[j-1],[v,k]=ear[j];
  pipe(p(u,h,0),p(v,k,0),.019,j===1||j===ear.length-1?'ochre':'pine');
 }
 // Ticket on a spring under the collar.
 const roll=.106;
 box(x,1.143,z+.139,.156,.118,.009,'ink',.004,false,
  new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),roll));
 label(slip(0),x,1.143,z+.145,.149,.112,0,roll);
 pipe(p(.024,1.212,.082),p(.024,1.192,.155),.009,'ochre');
 box(x+.024,1.195,z+.153,.036,.027,.012,'teal',.004);
}

// Buffet cards on the original service bar name these three courses.
function tableNumber(i,gallery){
 const columns=gallery?11:8,step=gallery?172:237;
 return [i%columns*step,1330+Math.floor(i/columns)*265,step-6,252];
}
// Raised counters in the capitals stay open beyond the table lamps.
// Turn the whole enamel face into the existing room mesh, so there
// is no texture change or extra draw as the reader approaches.
function windowSeats({box,add},x,z){
 box(x+.08,2.561,z,.153,.593,4.642,'ink',.012);
 const turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2);
 const mark=(g,t)=>add(g,x,2.561,z,t,'flat',turn);
 const path=(pairs,colour)=>{
  const shape=new T.Shape(pairs.map(v=>new T.Vector2(...v)));
  mark(new T.ShapeGeometry(shape),colour);
 };
 // A booth, the porthole and a single distant disc.
 const window=new T.Shape();
 window.moveTo(-2.179,-.144);window.lineTo(-2.179,.122);
 window.quadraticCurveTo(-2.179,.239,-2.062,.239);window.lineTo(-1.827,.239);
 window.quadraticCurveTo(-1.72,.239,-1.72,.13);window.lineTo(-1.72,.068);
 window.lineTo(-1.752,.068);window.lineTo(-1.752,.13);
 window.quadraticCurveTo(-1.752,.207,-1.827,.207);window.lineTo(-2.062,.207);
 window.quadraticCurveTo(-2.147,.207,-2.147,.122);window.lineTo(-2.147,-.144);
 mark(new T.ShapeGeometry(window,5),'teal');
 mark(new T.CircleGeometry(.062,18).translate(-2.032,.079,0),'ochre');
 path([[-2.076,-.086],[-1.864,-.086],[-1.827,.079],[-1.766,.079],[-1.818,-.141],
  [-1.923,-.141],[-1.923,-.2],[-1.847,-.2],[-1.847,-.227],[-2.048,-.227],
  [-2.048,-.2],[-1.972,-.2],[-1.972,-.141],[-2.076,-.141]],'chalk');
 path([[1.828,.034],[2.071,.034],[1.972,.133],[2.022,.179],[2.207,0],
  [2.022,-.179],[1.972,-.133],[2.071,-.034],[1.828,-.034]],'ochre');
 mark(typeFace(inscriptions.windowSeats,3.111,.351).translate(.125,0,0),'chalk');
}

// Crew side of the hot wells. The ticked order corresponds to the
// request already in the second chair pocket.
const dial=[1598,238,435,194];
function passMarks(g){
 const [x,y,w,h]=dial;
 g.save();g.translate(x,y);g.textAlign='left';
 g.fillStyle=paint.ink;g.fillRect(0,0,w,h);
 g.lineWidth=3;g.strokeStyle=paint.ochre;g.strokeRect(12,12,w-24,h-24);
 g.fillStyle=paint.paper;g.font='bold 71px '+fonts.title;g.fillText('HEAT',182,106,218);
 g.fillStyle=paint.ochre;g.font='600 29px '+fonts.label;g.fillText('LOW – HIGH',182,148,218);
 // Cross section through a lidded pan and its water jacket.
 g.lineWidth=7;g.lineJoin='round';g.lineCap='round';
 g.beginPath();g.moveTo(43,90);g.lineTo(48,139);g.lineTo(147,139);g.lineTo(153,90);
 g.moveTo(49,72);g.lineTo(145,72);g.moveTo(91,59);g.lineTo(104,59);g.stroke();
 g.fillStyle=paint.chalk;g.fillRect(61,83,73,24);
 g.strokeStyle=paint.teal;g.beginPath();
 g.moveTo(58,121);
 for(let i=1;i<5;i++)g.quadraticCurveTo(48.25+i*19.5,121+(i%2?-10:10),58+i*19.5,121);
 g.stroke();
 g.restore();
 g.save();g.translate(aside[0],aside[1]);
 g.fillStyle=paint.chalk;g.fillRect(0,0,aside[2],aside[3]);
 g.fillStyle=paint.cedar;g.fillRect(17,63,179,3);g.fillRect(17,144,179,2);
 g.font='600 25px '+fonts.label;g.fillText('LATE',28,50);
 g.fillStyle=paint.ink;g.rotate(-.041);
 g.font='italic 800 52px '+fonts.body;g.fillText('2 rolls',16,130,174);
 g.strokeStyle=paint.pine;g.lineWidth=7;g.beginPath();g.moveTo(143,161);
 g.lineTo(152,180);g.lineTo(188,142);g.stroke();
 g.restore();
}

const menuArea=i=>[14+(i%2)*1016,2052+240*Math.floor(i/2),i===3?608:991,232];
function courses(g){
 const items=[['01','Garden','Citrus  /  basil  /  fennel'],['02','Bakery','Sourdough  /  rye  /  brioche'],['03','Dessert','Cacao  /  vanilla  /  cherry']];
 // Repeat only the artwork. The short reading face needs a round
 // seal and its own measure of type, even at the end of the pass.
 for(const [slot,i] of [0,1,2,1].entries()){
  const [number,heading,ingredients]=items[i];
  const [x,y,w,h]=menuArea(slot),short=slot===3,width=short?744:1152;
  const stamp=width-(short?149:201),textEnd=stamp-(short?121:190);
  g.save();g.translate(x,y);g.scale(w/width,h/288);
  g.fillStyle=paint.ink;g.fillRect(0,0,width,288);
  g.lineWidth=4;g.strokeStyle=paint.oak;g.strokeRect(16,16,width-32,256);
  g.fillStyle=paint.ochre;g.font='bold 34px '+fonts.label;g.fillText('DINING  /  '+number,46,65);
  g.fillRect(336,49,textEnd-336,4);
  g.font='800 137px '+fonts.title;g.fillStyle=paint.opal;g.fillText(heading.toUpperCase(),39,188,textEnd-43);
  g.font='600 45px '+fonts.body;g.fillStyle=paint.paper;g.fillText(ingredients,44,244,textEnd-46);
  g.translate(stamp,144);
  g.strokeStyle=paint.oak;g.lineWidth=5;
  g.beginPath();g.arc(0,0,103,0,2*Math.PI);g.stroke();
  if(i===0){
   for(let j=0;j<9;j++){
    g.rotate(Math.PI*2/9);g.beginPath();g.moveTo(-5,-7);g.lineTo(-25,-68);g.quadraticCurveTo(0,-78,25,-68);g.lineTo(5,-7);g.stroke();
   }
  }else if(i===1){
   // A split batard, stamped into the same card as the course.
   g.rotate(-.63);g.lineCap='round';
   for(const [dy,colour] of [[8,'cedar'],[0,'ochre']]){
    g.fillStyle=paint[colour];g.beginPath();g.ellipse(0,dy,84,46,0,0,2*Math.PI);g.fill();
   }
   g.lineWidth=9;g.strokeStyle=paint.walnut;
   for(const x of [-44,-12,20,50]){
    g.beginPath();g.moveTo(x-11,-24);g.quadraticCurveTo(x-17,-2,x+6,14);g.stroke();
   }
  }else{
   for(const s of [-1,1]){
    g.beginPath();g.arc(34*s,32,28,0,Math.PI*2);g.stroke();
    g.beginPath();g.moveTo(34*s,4);g.quadraticCurveTo(12*s,-33,7,-58);g.stroke();
   }
   g.beginPath();g.ellipse(32,-52,26,10,.4,0,Math.PI*2);g.stroke();
  }
  g.restore();
 }
}

function dinnerSheet(gallery){
 const c=document.createElement('canvas');c.width=globalThis.LEO_WALK_PHONE?1024:2048;
 c.height=c.width*2528/2048;
 const g=c.getContext('2d');g.scale(c.width/2048,c.width/2048);
 g.fillStyle='white';g.fillRect(0,0,2048,2528);
 courses(g);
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
  g.fillRect(1608+i*28,30+j*28,28,28);
 }
 g.save();g.scale(.65,1);
 for(const [i,title] of ['GARDEN','BAKERY','DESSERT','TRAY RETURN'].entries()){
  const y=478+205*i;
  g.fillStyle=[paint.pine,paint.cedar,paint.ocean,paint.walnut][i];g.fillRect(0,y,1400,200);
  g.fillStyle=paint.chalk;g.font='bold 132px '+fonts.title;g.fillText(title,64,y+148,1060);
  g.font='bold 108px '+fonts.label;g.fillStyle=paint.ochre;g.fillText(i===3?'↙':'0'+(i+1),1168,y+143);
 }
 g.restore();soupBoard(g);
 for(let i=0;i<(gallery?supperCount:16);i++){
  const [a,y,w]=tableNumber(i,gallery),x=0;
  g.save();g.translate(a,0);g.scale(w/231,1);
  g.fillStyle=paint.walnut;g.fillRect(x,y,231,252);g.fillStyle=paint.paper;
  g.font='bold 48px '+fonts.label;g.fillText('TABLE',x+40,y+69);
  g.font='bold 141px '+fonts.title;g.fillText(String(i+1).padStart(2,'0'),x+31,y+206,171);g.restore();
 }
 g.save();g.translate(1460,476);g.scale(.688,.688);g.translate(-1460,-476);
 g.fillStyle=paint.paper;g.fillRect(1460,476,580,820);g.fillStyle=paint.walnut;
 g.font='bold 74px '+fonts.label;g.fillText('SHIFT  02',1513,609);
 g.fillRect(1513,662,440,5);g.font='italic 79px '+fonts.body;
 for(const [i,line] of ['Save two','rolls for','late shift','— J.'].entries())g.fillText(line,1514,789+i*137,483);
 g.restore();teaTickets(g);mealSlips(g);passMarks(g);
 g.fillStyle=paint.ink;g.fillRect(0,1870,1976,171);
 g.fillStyle=paint.chalk;g.font='800 164px '+fonts.title;
 g.fillText('COMMUNAL DINING',80,2013,1812);
 // Fold the old 1152×864 course map into 480 rows. Keep the
 // coordinate system of the 2048 square used by every other label.
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 t.repeat.y=2048/2528;t.offset.y=1-t.repeat.y;
 return t;
}

// The long room has three heights. The high centre is clear over the
// tea cart and robot route. Shallow oak ribs lower the side ceilings.
// Each table still has three opals. The four sets along the inner
// approach to the counter sit flush in the track.
function diningBays({box,add},colliders,room){
 const [cx,,cz]=room.center;
 const hoods=[],bays=[],trunks=[],returns=[];
 // Adjacent rings share their endpoints. Only close a free end,
 // leaving out six buried annuli per shade (6,048 triangles).
 function collar(x,y,z,top,bottom,high,low,colour,seal='both'){
  const path=[[top,high],[top-.014,high],[bottom-.014,low],[bottom,low],[top,high]];
  const rim=new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),14);
  if(seal!=='both')rim.setIndex(Array.from(rim.index.array).filter((_,j)=>{
   const side=Math.floor(j/6)%4;
   return side===0?seal==='top':side===2?seal==='bottom':true;
  }));
  add(rim,x,y,z,colour);
 }
 for(const dx of dinnerX){
  const x=cx+dx;
  for(const s of [-1,1]){
   const edge=x+s*1.89;
   // Recessed track. The pale enamel fascia silhouettes
   // the open passage. Stop 1.27 m past each end yoke to clear the
   // nameplate at the top of the service counter.
   box(edge,3.372,cz,.178,.187,22.54,'walnut');
   box(edge,3.317,cz,.186,.102,22.54,'linen');
   trunks.push([edge,room.y+3.265,cz]);
  }
  for(const dz of dinnerZ){
   const z=cz+dz;
   // Four tables immediately below the pass sightline take shallow
   // glass tiles in the yoke. The three windows and their opal edges
   // stay inside the beam, leaving the full view of the counter.
   const flush=dz>0&&Math.abs(dx)<10;
   box(x,3.366,z,3.97,.184,.313,'claret',0,true);
   if(flush){
    box(x,3.294,z,3.706,.069,.413,'claret');
    for(const s of [-1,1])box(x+s*1.454,3.275,z,.493,.061,.422,'roseClay');
   }else box(x,3.279,z,3.706,.068,.372,'roseClay');
   for(const s of [-1,1]){
    box(x+s*1.89,3.274,z,.339,.203,.446,'walnut');
    box(x+s*1.89,3.239,z,.348,.052,.452,'pewter');
    if(flush)continue;
    // Stepped shoulder on each end of the crossbar.
    returns.push([x+s*1.48,room.y+2.936,z]);
    box(x+s*1.537,3.166,z,.466,.183,.24,'garnet');
    box(x+s*1.399,3.026,z,.204,.17,.231,'claret');
    box(x+s*1.4,2.971,z,.215,.065,.247,'roseClay');
   }
   bays.push([x,room.y+3.243,z]);
   for(const delta of [-.77,0,.77]){
    // Across the booth approach all three lips line up. The lower
    // centre shade on the other tables would cover the arrow here.
    const level=dx===16&&dz===5;
    const a=x+delta,h=delta||level?2.823:2.761;
    if(flush){
     box(a,3.285,z,.72,.073,.321,'pewter',.014);
     box(a,3.27,z,.665,.062,.276,'opal',.016);
     continue;
    }
    // One stem into the beam, then an open shade. The table instance
    // ends at the flower vase, so none of this fitting is doubled.
    box(a,3.082,z,.045,.345,.053,'ocean');
    add(new T.CylinderGeometry(.181,.142,.088,20),a,h-.187,z,'opal');
    const inner=delta?.228:.249,outer=delta?.326:.373;
    // Gather the fabric under two lips. The steel collars belong at
    // the neck, never in front of the three globes.
    collar(a,h,z,.12,.12,.265,.095,'claret');
    collar(a,h,z,.126,.126,.224,.178,'pewter');
    collar(a,h,z,.106,inner,.12,.05,'walnut','top');
    collar(a,h,z,inner,inner,.05,.0265,'roseClay','open');
    collar(a,h,z,inner,outer,.0265,-.1605,'chalk','open');
    collar(a,h,z,outer,outer,-.1605,-.2255,delta?'plum':'garnet','bottom');
    collar(a,h,z,outer+.005,outer+.005,-.209,-.235,'walnut');
    hoods.push([a,room.y+h-.234,z]);
   }
  }
 }
 fixtureStops(colliders,'Dining_hood',hoods);
 fixtureStops(colliders,'Dining_yoke',bays);
 fixtureStops(colliders,'Dining_cornice',trunks);
 fixtureStops(colliders,'Dining_return',returns);
}

// Four markings on a fixed collar, one per thermostat setting.
// Leave the rim behind the pointer wide enough to see over the rail.
function steamHeat(add,x,z,setting){
 const angle=n=>Math.atan2(.069,n*.0036);
 function mark(g,colour,depth){
  add(g,x,1.155,z+depth,colour,'flat');
 }
 const barrel=(r,h)=>new T.CylinderGeometry(r,r,h,36,1,true).rotateX(Math.PI/2);
 mark(barrel(.128,.024),'ink',.474);
 mark(new T.RingGeometry(.087,.128,36),'ink',.486);
 for(let n=-15;n<=15;n+=10){
  const tick=new T.PlaneGeometry(.016,.011).translate(.114,0,0).rotateZ(angle(n));
  mark(tick,n===15?'ochre':'chalk',.488);
 }
 mark(barrel(.089,.022),'porcelain',.492);
 mark(new T.CircleGeometry(.089,36),'lavender',.503);
 mark(new T.PlaneGeometry(.075,.022).translate(.04,0,0).rotateZ(angle(setting)),'pine',.506);
 mark(new T.CircleGeometry(.018,18),'ink',.508);
}

// A steam well warms the pan in a water jacket. The control at
// the left sets its heat. At the other end a float gauge shows how
// much water is left. The fourth well carries the clipped order.
function jacketLevel(add,x,z,reading){
 const y=1.151;
 function face(g,colour,depth){
  add(g,x,y,z+depth,colour,'flat');
 }
 // Recessed enamel, rolled lip with a single upper glint.
 face(new T.CylinderGeometry(.12,.12,.023,36).rotateX(Math.PI/2),'ink',.474);
 face(new T.RingGeometry(.104,.114,36),'cedar',.487);
 face(new T.RingGeometry(.104,.114,18,1,2*Math.PI/9,Math.PI),'sand',.489);
 face(new T.CircleGeometry(.096,36),'paper',.489);
 const arc=(start,end,colour)=>face(new T.RingGeometry(.068,.082,12,1,start,end-start),colour,.491);
 arc(-.45,.74,'ink');arc(.74,2.16,'teal');arc(2.16,3.59,'ink');
 for(const a of [-.45,.74,2.16,3.59]){
  face(new T.PlaneGeometry(.025,.008).translate(.07,0,0).rotateZ(a),'ink',.492);
 }
 const drop=new T.Shape();
 drop.moveTo(0,-.022);
 drop.bezierCurveTo(.004,-.033,.017,-.044,.017,-.054);
 drop.bezierCurveTo(.017,-.076,-.017,-.076,-.017,-.054);
 drop.bezierCurveTo(-.017,-.044,-.004,-.033,0,-.022);
 face(new T.ShapeGeometry(drop,6),'pine',.492);
 const pointer=new T.Shape();
 pointer.moveTo(-.028,-.007);pointer.lineTo(.077,-.003);
 pointer.lineTo(.077,.003);pointer.lineTo(-.028,.007);
 face(new T.ShapeGeometry(pointer).rotateZ(reading),'garnet',.494);
 face(new T.CircleGeometry(.015,16),'ink',.496);
 face(new T.CircleGeometry(.007,12),'ochre',.498);
}

// Eight nesting dishes at each end of the service bar. Put the seam
// on the foot alone. Repeating it on the lip above would double the pen
// at the distance across the queue. Leave the curved wall continuous.
function plateStacks(add,cx,cz){
 const {pitch,radius:r,count,end}=china;
 const [dx,dz]=roomKeys.dining.ray;
 const start=Math.atan2(-dx,-dz)-Math.PI/2;
 const steps=40;
 for(const x of [cx-end,cx+end]){
  const z=cz+15-.15;
  for(let i=0;i<count;i++){
   const section=[new T.Vector2(r,0),new T.Vector2(r,pitch)];
   for(const s of [0,1]){
    const g=new T.LatheGeometry(section,steps/2,start+s*Math.PI,Math.PI);
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,.5,uv.getY(j)*.5);
    add(g,x,.98+i*pitch,z,s?'heather':'sunleaf',true);
   }
  }
  // A fine green glaze follows the crockery around the well.
  const y=.98+count*pitch;
  function ring(colour,...points){
   const section=points.map(([a,b])=>new T.Vector2(a,b));
   add(new T.LatheGeometry(section,steps,start),x,y,z,colour,'flat');
  }
  ring('paper',[r,0],[.13,.005],[.119,.005]);
  ring('pine',[.119,.005],[.107,.005]);
  ring('sunleaf',[.107,.005],[.097,.001]);
  add(new T.CircleGeometry(.097,steps).rotateX(-Math.PI/2).rotateY(start-Math.PI/2),x,y+.001,z,'paper','flat');
 }
}

// The two heat lamps are served from the queue side. The clipped
// air slots, catches and the little steam symbol all sit on one
// folded panel. Keep the ink at the bottom fold and the lug bores.
function filterDoors({box,add},z){
 const outward=(x,y,w,h,tone,depth=0)=>{
  add(new T.PlaneGeometry(w,h),x,y,z+depth,tone,'flat');
 };
 function strip(x,y,points,tone,d){
  const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)));
  add(new T.ShapeGeometry(shape),x,y,z+d,tone,'flat');
 }
 for(const [u] of fittings.pastry.centres){
  const x=u-.097,y=passCrown.y;
  box(x,y,z,2.624,.526,.024,'walnut',.009,true);
  outward(x,y-.188,2.577,.083,'claret',.013);
  for(const s of [-1,1]){
   const a=x+s*1.192;
   box(a,y+.004,z+.016,.146,.421,.014,'cedar',.006);
   box(a,y-.075,z+.03,.128,.094,.019,'ink',.009);
   box(a,y-.089,z+.044,.083,.043,.024,'ochre',.008);
   outward(a,y-.083,.061,.004,'sunleaf',.057);
   outward(a,y-.091,.047,.004,'cedar',.057);
   for(const h of [.133,-.169]){
    add(new T.CircleGeometry(.021,20),a,y+h,z+.024,'ink','flat');
    outward(a,y+h,.025,.006,'pewter',.026);
   }
  }
  for(const s of [-1,1]){
   const a=x+s*.641;
   for(const h of [-.096,.005,.106]){
    strip(a,y+h,[[-.431,-.034],[.399,-.034],[.432,0],[.399,.034],[-.431,.034]],'ink',.015);
    strip(a,y+h,[[-.431,.004],[.376,.004],[.399,.026],[-.431,.026]],'cedar',.017);
   }
  }
  outward(x,y,.327,.344,'ink',.015);
  outward(x,y-.079,.217,.015,'ochre',.018);
  for(const t of [-1,0,1]){
   const a=x+t*.069;
   strip(a,y,[[-.007,-.042],[.006,-.005],[-.017,.041],[.001,.097],[.016,.097],
    [-.002,.041],[.022,-.005],[.008,-.042]],'sunleaf',.018);
  }
 }
}

export function dinnerFittings(layout,colliders,framing,features){
 // Only a prepared hull with all the extra seats gets the table
 // extensions. Older mirrors keep their own lights and chair set.
 const gallery=features?.tables===supperCount;
 const room=layout.rooms.find(r=>r.id==='d16-dining-7');
 const {box,add,pipe,label,finish}=albumKit(room.y,dinnerSheet(gallery));
 lineGlass(add,room);
 const cast=diningCasts(layout,room,{box,add},gallery);
 diningBays({box,add},colliders,room);
 if(gallery){
  fitDiningGallery({box,pipe,label,add},colliders,framing,room,i=>tableNumber(i,true));
  servingBowl({add,box},colliders,framing,room.y);
 }
 hotWell({box,add,pipe,label},cast,colliders,room,framing);
 teaCounter({box,add,pipe,label},cast,colliders,room);
 const [cx,,cz]=room.center;
 plateStacks(add,cx,cz);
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
 const gx=tx-.276;
 pot(gx,.932,tz,.212,.061,'ink');
 pot(gx,.993,tz,.204,.468,'porcelain');
 pot(gx,1.112,tz,.209,.151,'pine');
 pot(gx,1.461,tz,.219,.032,'ink');
 pot(gx,1.493,tz,.082,.051,'ochre');
 pipe([gx+.106,1.149,tz],[gx+.323,1.377,tz],.058,'ink');
 for(const h of [1.102,1.378])pipe([gx-.155,h,tz],[gx-.311,h,tz],.027,'ink');
 pipe([gx-.311,1.102,tz],[gx-.311,1.378,tz],.026,'ink');
 cast.block(gx,tz,.401,.389,1.5,.937);
 // The rolled lip on these thin trays already separates the layers.
 for(let j=0;j<5;j++)box(tx+.318,.967+j*.052,tz,.539,.046,.475,j%2?'clay':'paper',.016);
 cast.block(tx+.318,tz,.539,.475,1.22,.93);
 // The bar and window wall anchor the room. Leave the entry clear.
 // The dining room's three original menu boards are at 2.33 m.
 // Keep the whole of each card visible, even from across the room.
 // Only the upper fascia carries the room name.
 // Behind the queue the camera can clear the counter and end up
 // between the raised letters. Only constrain the third-person lens.
 if(framing){
  const panels=[];
  const cap=(x,y,z,w,h,d)=>panels.push(new T.Box3().setFromCenterAndSize(
   new T.Vector3(cx+x,room.y+y,cz+z),new T.Vector3(w,h,d)));
  cap(breadBlade.dx,breadBlade.y,15+breadBlade.dz,...breadBlade.size);
  cap(0,passCrown.y,14.93,passCrown.size[0],.73,1.966);
  cap(0,2.327,14.98,8.452,.775,.197);
  cap(room.width/2-.261,2.561,0,.161,.598,4.642);
  for(const dx of [-15,-8,8,15]){
   cap(dx,2.39,15,4.302,.659,.34);
   cap(dx,guard.y,15,4.08,guard.h,1.11);
  }
  framing.row(panels);
 }
 {
  // Two short clamps over the service face. The matching menu card
  // lives in the original course sheet on both faces of the blade.
  const {dx,dz,y,w,h,depth,size}=breadBlade;
  const x=cx+dx,z=cz+15+dz;
  box(x,y,z,...size,'ink',.018);
  for(const s of [-1,1])label(menuArea(3),x+s*(depth*.5+.001),y,z,w-.057,h-.037,s*Math.PI/2);
  for(const i of [-1,0,1])label(menuArea(1-i),cx+i*2.84,2.327,cz+15-.083,2.651,.664,front);
  box(x,y+.012,z+w/2-.006,depth+.002,h-.101,.019,'clay',.008);
  for(const s of [-1,1]){
   const u=z+s*.386;
   box(x,2.693,u,.034,.177,.042,'walnut');
   box(x,2.615,u,.088,.04,.123,'ochre',.008);
  }
  box(x,2.739,z,.103,.046,1.077,'ink',.011);
  fixtureStops(colliders,'Dining_menu',[[x,room.y+y-h/2,z]]);
 }
 box(cx,passCrown.y,cz+15,...passCrown.size,'claret',.046);
 filterDoors({box,add},cz+15+passCrown.size[2]/2);
 fixtureStops(colliders,'Dining_crown',[[cx,room.y+passCrown.y-passCrown.size[1]/2,cz+15]]);
 box(cx,2.756,cz+14.061,39.12,.045,.088,'ochre');
 box(cx,3.092,cz+14.007,8.49,.739,.092,'ink',.027);
 label([0,1870,1976,171],cx,3.092,cz+13.955,7.57,.705,front);
 box(cx,2.716,cz+13.955,8.54,.043,.095,'chalk');
 for(const s of [-1,1]){
  for(let j=-1;j<=1;j++){
   const w=2.48-.48*Math.abs(j);
   box(cx+s*(3.891+w*.5),3.084+.138*j,cz+13.94,w,.047,.055,'ochre',.014);
  }
  box(cx+s*3.79,3.078,cz+13.958,.037,.543,.111,'ochre',.013);
 }
 // Side partitions stop at the hull expansion bay. Cap the utility
 // duct with a wipe-clean rail. Leave both end passages open.
 for(const sign of [-1,1]){
  const x=cx+sign*(room.width/2-.167);
  for(let j=-3;j<=3;j++){
   const z=cz+j*4.78;
   if(sign===1&&j===0){
    // The passage refit moves this partition and the raised letters
    // by different amounts. Seat the letters in the return, below
    // the opal. Leave 12 mm behind the type for the dark enamel.
    box(x,1.923,z,.081,.649,4.762,'sky',0,'flat');
    box(x,3.11,z,.081,.423,4.762,'sky',0,'flat');
    box(x,2.561,z,.062,.712,4.762,'ink');
    box(x-.072,2.234,z,.094,.072,4.636,'walnut');
    box(x-.096,2.253,z,.054,.025,4.591,'ochre');
    windowSeats({box,add},x-.174,z);
    fixtureStops(colliders,'Dining_transom',[[x-.094,room.y+2.262,z]]);
   }else box(x,2.46,z,.081,1.723,4.762,'sky',0,'flat');
   // A full-height seal closes the 18 mm expansion joint even
   // when the eye at the wall clips the projecting steel cover.
   box(x+sign*.018,1.628,z-2.39,.039,3.23,.05,'ink');
   box(x-sign*.033,2.41,z-2.39,.054,1.695,.133,'ink');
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
 // The place settings on the native tables are still in position.
 // Share one atlas for numbers, breakfast orders and serving stations.
 let i=0;
 for(const dz of dinnerZ)for(const dx of dinnerX){
  const x=cx+dx,z=cz+dz,colour=['pine','cedar','ocean','walnut'][(i+(dz>0?2:0))%4];
  for(const s of [-1,1]){
   if(gallery&&communalRow(dx,dz))box(x+s*1.65,.72,z,.082,.089,1.62,colour);
   else{
    // A tray hides the card from one side and the fan chair hides
    // the number from the other. Print just the digits on the two
    // free corners. Follow the fold from 8 to 54 percent
    // of the drop, clear of both the hem and the gathered point.
    const u=x+s*(dz<0?1.54:-1.54);
    const tilt=Math.atan(.021/(.302*.46));
    const [tx,ty,tw]=tableNumber(i,gallery);
    label([tx+tw*.064,ty+83,tw*.872,146],u,.757,z-s*.812,.213,.141,s>0?front:0,0,-tilt);
   }
  }
  const a=x-.44;
  box(a,.871,z-.23,.31,.021,.171,colour);
  box(a,.999,z-.23,.253,.264,.04,'walnut');
  label(tableNumber(i,gallery),a,1.002,z-.253,.231,.251,front);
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
   label([1608,30,168,168],u,1.001,v,.74,.74,0,0,-Math.PI/2);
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
  if(coatPlace(i)){
   const u=x+coatPlace(i),v=z-1.54,cloth=i===1?'ochre':'pine';
   // The hem falls outside the chair, to one side of the open back.
   const rings=[[-.123,.431,.105,-.293],[-.12,.653,.11,-.287],[-.169,.957,.186,-.184],
    [-.147,1.127,.185,-.16],[.027,1.178,.22,-.126],[.176,1.091,.146,-.236],[.226,.72,.119,-.312]];
   function seam(t){
    return rings.map(([d,y,w,dx])=>[u+dx+w*t,y+.039*t,v+d+.022*Math.sin(8*t)]);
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
   const left=[u-.209,1.084,v],elbow=[u-.396,.764,v-.119];
   pipe(left,elbow,.103,cloth);
   pipe(elbow,[u-.383,.565,v-.177],.093,cloth);
   pipe([u-.383,.565,v-.177],[u-.379,.491,v-.18],.09,'claret');
   pipe([u-.28,1.108,v+.02],[u-.083,1.14,v+.017],.067,'plum');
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
  for(const [j,[table,place,s,,roll]] of pockets.entries()){
   if(i!==table)continue;
   const u=x+place-s*.248,v=z+s*1.615;
   const yaw=s===1?0:Math.PI;
   const turn=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));
   box(u,.918,v,.155,.127,.012,j===1?'mint':'sand',0,false,turn);
   label(slip(j),u,.918,v+s*.0066,.154,.126,yaw,roll);
  }
  i++;
 }
 // The prepared body stops at the counter. When jumping or riding on
 // that ledge, meet the same guard and stanchions seen from the queue.
 const lips=[],pillars=[],extension=[];
 for(let j=0;j<4;j++){
  const x=cx+[-15,-8,8,15][j],z=cz+15;
  const colour=['pine','cedar','ocean','walnut'][j];
  box(x,2.39,z,4.302,.659,.34,colour,.076,true);
  label([0,478+205*j,910,200],x,2.39,z-.176,4.15,.59,front);
  // Above the actual 1.91 m guard. The native trays carry the
  // food. Dropping a second tray into this space buried it.
  box(x,guard.y,z,4.08,guard.h,1.11,'chalk',.029,true);
  lips.push([x,room.y+guard.y-guard.h/2,z]);
  for(const s of [-1,1]){
   const u=x+guard.end*s;
   box(u,(guard.foot+guard.lip)/2,z+guard.back,.09,guard.lip-guard.foot,.098,'walnut');
   pillars.push([u,room.y+guard.foot,z+guard.back]);
   if(j===0&&s===1)extension.push([u,room.y+guard.lip,z+guard.back]);
  }
 }
 fixtureStops(colliders,'Dining_lip',lips);
 fixtureStops(colliders,'Dining_guard',pillars);
 fixtureStops(colliders,'Dining_bracket',extension);
 // A rolled edge and thermostat in each of the four original hot
 // wells. Nothing set on the lip, glass or the pans above.
 for(const dx of [-15,-5,5,15]){
  const x=cx+dx,z=cz+15;
  // The rear thermostat and the folded side handles are recessed
  // behind the counter lip. The real pans above the lid stay open.
  box(x,1.211,z+.426,2.032,.464,.042,'ink',.013,true);
  box(x,1.363,z+.448,2.026,.083,.02,'seaSalt',.008);
  box(x,1.331,z+.457,1.966,.019,.021,'ochre');
  box(x+.258,1.15,z+.445,1.399,.287,.036,'ocean',.014);
  if(dx!==15){
   jacketLevel(add,x+.764,z,1.34+.037*dx);
   for(let i=0;i<4;i++){
    const y=1.078+i*.048;
    box(x+.531,y,z+.464,.148,.024,.016,'ink');
    box(x+.531,y+.012,z+.471,.145,.008,.009,'sky',0,'flat');
   }
  }
  label(dial,x-.691,1.183,z+.449,.506,.231,0);
  for(const d of [-1,1]){
   const edge=x+1.003*d;
   box(edge,1.213,z,.033,.449,.847,'ocean',.012,true);
   box(edge+d*.019,1.226,z,.018,.238,.608,'ink',.006);
   box(edge+d*.032,1.307,z,.047,.072,.559,'sand',.019);
   for(const e of [-1,1])box(edge+d*.052,1.316,z+.262*e,.034,.073,.056,'sky',.009);
  }
  steamHeat(add,x-.229,z,dx);
  for(const d of [-1,1])box(x+.229+d*.139,1.192,z+.479,.052,.06,.094,'key');
  box(x+.229,1.192,z+.523,.385,.071,.06,'clay',.023,true);
  if(dx===15){
   // Hold the completed order under the rail, clear of the hot edge.
   const a=x+.707;
   label(aside,a,1.198,z+.486,.346,.314,0,-.073);
   box(a,1.366,z+.471,.087,.071,.055,'ink',.007);
   box(a,1.363,z+.503,.139,.033,.034,'teal',.005);
  }
  box(x,1.218,z-.433,1.989,.438,.04,'ocean',.019,true);
  box(x,1.396,z-.455,1.954,.057,.024,'sky');
  box(x,1.352,z-.464,1.958,.015,.024,'ochre');
  for(let j=-2;j<=2;j++){
   const u=x-.433+j*.178;
   for(let i=0;i<4;i++)
    box(u,1.093+.047*i,z-.46,.137,.019,.017,'ink');
  }
  for(const u of [x+.249,x+.69]){
   pipe([u,1.188,z-.46],[u,1.188,z-.49],.127,'ink');
   pipe([u,1.188,z-.489],[u,1.188,z-.497],.096,'chalk');
   pipe([u,1.188,z-.506],[u+(u<x+.44 ? .043 : -.027),1.251,z-.506],.011,'garnet');
  }
 }
 forTheTray({box,add,pipe,label},cx,cz);
 return finish();
}
