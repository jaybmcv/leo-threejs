// Deck 5 · the teaching bay. The compact ship retains the seats, plain
// desks and solid outside wall. Its print goes into the existing phone
// wayfinding draw after boarding, without the desktop fixture batches.
import * as T from 'three';
import {paint} from '../album.js';
import {registerBay} from './service-light.js';
import {kit} from './ship-maker-rooms.js';
import {study} from './ship-consultation-studies.js';
import {roomEnamel} from './room-enamel.js';
import {EAR_CLASSROOM,workrooms} from './ship-workroom-plan.js';
import {mountedAt} from './ship-workroom-hang.js';
import {panorama} from './ship-workroom-panels.js';
import {consultationCaption,consultationPanel} from './ship-consultation-prints.js';

// Right along the desks is +Z. The second coordinate runs towards
// the door (-X). The paired chair is 1.3 m in front of its desk.
const stations=[[2.1,.49],[-3.7,.225]];
const seats=[[5,6.5],[.2,6.5],...stations.map(([w])=>[-3,w+1.3])];

function* windowMount(shop,room){
 // Use the original hanging plan, including its clearance checks.
 const fit=mountedAt(room.id,[{
  name:'V2_glass_wall',a:room.polygon[0],b:room.polygon[1],
  lo:room.y,hi:room.y+room.height,depth:.1,deck:room.deck
 }]);
 if(!fit)return;
 const {x,y,z,face,w,height,nx,nz}=fit;
 const wall=shop.face((u,v,d)=>[x+nz*u+nx*d,y+v,z-nx*u+nz*d]);
 // A flush mount leaves the phone's near plane in front of the glass
 // even with the walker against the wall. Keep the desktop mat width.
 const corners=(i,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[(w/2-i)*a,(height/2-i)*b,face+d]);
 let back=corners(0,-.002);
 for(const [inset,d,colour] of [[0,.01,'ink'],[.023,.013,'ink'],[.035,.013,'enamel'],[.044,.011,'ink'],[.084,.008,'paper'],[.094,.007,'ink']]){
  const front=corners(inset,d);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   wall.polygon(colour,[back[i],back[j],front[j],front[i]]);
  }
  back=front;
 }
 yield;

 // Print the same ungraded forest, seed, crop and orientation as the
 // desktop workroom. Use six small, overlapping samples of that one
 // canvas. The overlap feeds the mip filter on both sides of every join.
 const paper=document.createElement('canvas');
 paper.width=768;paper.height=240;
 panorama(paper.getContext('2d',{willReadFrequently:true}),workrooms.get(room.id),768,240);
 yield;
 const dx=(w-.187)/2,dy=(height-.187)/3;
 const sx=(768-4)/2/480,sy=(240-4)/3/112;
 for(let row=0;row<3;row++){
  for(let col=0;col<2;col++){
   const u=col*32,v=row*8;
   const block=shop.sheet(g=>{
    g.drawImage(paper,2+(480*col-u)*sx,2+(112*row-v)*sy,512*sx,128*sy,0,0,512,128);
   });
   wall.rect(block(u,v,480,112),dx*(col-1),dy*(.5-row),dx*col,dy*(1.5-row),face+.007);
  }
  yield;
 }
}

// On the seated side the stock panel is a metre wide and faces -X.
// Match the diagram and reverse placard used on the desktop desks. A
// shallow tilt clamp and foot span the actual gap below each screen.
function* displays(shop,room){
 const key=workrooms.get(room.id),glass=[];
 for(let row=0;row<2;row++){
  const crop=shop.sheet(g=>{
   g.scale(512/768,240/408);g.translate(0,-row*112*408/240);
   consultationPanel(g,key,{largeList:true});
  });
  glass.push(crop(1,8*row,510,120));
  yield;
 }
 const title=shop.sheet(g=>{
  g.scale(512/768,128/208);consultationCaption(g,key);
 })(1,1,510,126);
 // Same centres as the two solid P4 desks, measured in the room
 // frame. Keep the screen face just outside the native blue insert.
 for(const [offset] of stations){
  const front=shop.face((u,v,d)=>shop.point(u-3,v+1.18,offset-.26+d));
  const back=shop.face((u,v,d)=>shop.point(-u-3,v+1.18,offset-.26-d));
  function casework(face,tone){
   face.pressing(tone,[[-.50,-.28,.041],[.50,-.28,.041],[.53,-.25,.041],[.53,.25,.041],
    [.50,.28,.041],[-.50,.28,.041],[-.53,.25,.041],[-.53,-.25,.041]],0);
   face.rect('flight',-.485,.263,.485,.269,.042);
   face.rect('ink',-.478,-.269,.478,-.255,.042);
   face.rect('teal',-.415,-.266,-.36,-.257,.043);
   if(face===front)for(const x of [-.512,.512]){
    for(const y of [-.223,.223])face.rect('enamel',x-.006,y-.006,x+.006,y+.006,.042);
   }
  }
  casework(front,'ink');
  for(let j=0;j<2;j++)front.rect(glass[j],-.496,-.248*j,.496,.248*(1-j),.043);
  casework(back,'ocean');
  back.rect('ink',-.47,-.175,.47,.112,.044);
  back.rect(title,-.458,-.157,.458,.094,.046);
  for(let i=0;i<12;i++)back.rect('ink',-.354+.06*i,.154,-.307+.06*i,.207,.043);
  // Close both sides of the clamp even when seen level from a seat.
  for(const side of [front,back]){
   side.pressing('underside',[[-.126,-.33,.033],[.126,-.33,.033],[.08,-.266,.033],[-.08,-.266,.033]],0);
   side.pressing('ink',[[-.204,-.356,.105],[.204,-.356,.105],[.187,-.322,.076],[-.187,-.322,.076]],0);
   side.rect('enamel',-.163,-.343,.163,-.337,.097);
  }
  yield;
 }
}

// The two boards share the desk mat. Keep the long thumb key, the row
// of four source switches and the jog wheel on the operator's right.
// One student has left the bottom switch in the other position.
function controls({rect,polygon,pressing},first){
 function bar(l,b,r,t,h){
  const c=.013;
  pressing('ink',[[l+c,b,h],[r-c,b,h],[r,b+c,h],[r,t-c,h],[r-c,t,h],
   [l+c,t,h],[l,t-c,h],[l,b+c,h]],.051);
  rect('ocean',l+.009,b+.009,r-.009,t-.009,h+.001);
 }
 // The paired rows stop short of the clamp.
 polygon('weft',[[-.061,-.269,.054],[.752,-.286,.054],[.746,-.04,.054],[-.052,-.013,.054]]);
 bar(-.004,-.293,.755,-.056,.101);
 for(let j=0;j<4;j++)for(let i=0;i<12;i++){
  if(!j&&i>1&&i<10)continue;
  const x=.696-.058*i,y=-.251+.049*j;
  rect(j===3?'flight':i===11?'gilt':'paper',x-.025,y-.019,x+.025,y+.018,.104);
 }
 rect('chalk',.15,-.271,.597,-.231,.104);
 bar(.889,-.008,1.036,.226,.102);
 for(let i=0;i<4;i++){
  const y=.032+i*.048;
  const chosen=i===(first?3:0);
  rect('ink',.905,y-.019,1.018,y+.018,.105);
  const l=chosen ? .949 : .911;
  pressing(chosen?'lit':'enamel',[[l,y-.011,.114],[l+.063,y-.011,.114],
   [l+.063,y+.011,.114],[l,y+.011,.114]],.104);
 }
 function rim(r,z){
  return Array.from({length:14},(_,i)=>{
   const a=2*Math.PI*i/14;
   return [.91+r*Math.cos(a),-.196+r*Math.sin(a),z];
  });
 }
 pressing('ink',rim(.063,.09),.051);
 polygon('flight',rim(.05,.092));
 rect('ocean',.906,-.198,.915,-.158,.094);
}

// One student has been matching the outline to label 02. Leave
// the tracing clipped to the right rail, clear of the actual chart.
// Use the space next to the swatches on the common layer.
function tracing(shop){
 const frame=shop.inset(g=>{
  g.fillStyle=paint.chalk;
  g.fillRect(0,0,300,128);
  g.save();g.scale(4/3,1);
  const pen=(path,w=3,c='ocean')=>{
   g.strokeStyle=paint[c];g.lineWidth=w;g.stroke(new Path2D(path));
  };
  pen('M38 72 Q56 55 44 43 M29 52 C12 25 53 8 83 20 S88 75 74 95 S43 110 41 83',4);
  pen('M75 74 Q82 50 65 45 M60 35 C76 55 31 41 49 77 C57 94 72 74 61 68',3);
  pen('M108 52 L95 64 L76 65 M81 59 L74 65 L81 70',3,'cedar');
  pen('M117 36 C115 9 93 44 107 44 Q117 43 117 34 M125 25 Q143 15 139 26 Q137 30 123 44 L143 41',3.3);
  pen('M156 27 C158 8 188 14 174 32 Q162 40 163 49 M162 57 L162 60',4);
  pen('M113 85 L142 81 M147 80 L180 78 M117 94 L165 91',2,'flight');
  g.restore();
 })(4,4,271,120);
 return front=>{
  const corners=(x,y,h)=>[[.595+x,1.103+y,h,0,0],[1.026+x,1.063+y,h,1,0],
   [1.047+x,1.326+y,h,1,1],[.614+x,1.367+y,h,0,1]];
  front.polygon('ink',corners(-.017,-.014,-.309));
  front.polygon(frame,corners(0,0,-.305));
  front.rect('ink',.76,1.315,.867,1.386,-.297);
  front.rect('gilt',.775,1.325,.853,1.368,-.294);
 };
}

// Fold the housing around both monitor posts. The cut end and
// the top are the two broad faces when walking right up to a desk.
function hood(front){
 const profile=[
  [1.532,-.209,'ink'],[1.544,-.186,'ocean'],[1.583,-.186,'underside'],
  [1.602,-.202,'flight'],[1.614,-.233,'underside'],
  [1.614,-.366,'ocean'],[1.594,-.397,'current'],
  [1.544,-.397,'ink'],[1.532,-.38,'ocean']
 ];
 for(let i=0;i<profile.length;i++){
  const [y,z,fill]=profile[i],[v,d]=profile[(i+1)%profile.length];
  front.polygon(fill,[[-1.166,y,z],[1.166,y,z],[1.166,v,d],[-1.166,v,d]]);
 }
 for(const hand of [-1,1]){
  // The die-cast end sits in a dark gasket, offset from the post.
  for(const [j,colour] of ['ink','flight','paper'].entries()){
   const at=hand*(1.166+.003*j),t=1-j*.165;
   front.polygon(colour,profile.map(([y,z])=>[at,1.573+(y-1.573)*t,-.291+(z+.291)*t]));
  }
  const x=hand*1.084;
  front.polygon('ink',[[x-.009,1.615,-.364],[x+.009,1.615,-.364],[x+.009,1.615,-.234],[x-.009,1.615,-.234]]);
 }
}
function postEnd(front,hand){
 // A single return of folded steel with an exposed pivot. The
 // dark edge is the existing upright, not a second ink overlay.
 const end=(tone,d,coords)=>front.polygon(tone,coords.map(([z,y])=>[hand*d,y,z]));
 end('underside',1.178,[[-.397,.873],[-.375,.836],[-.325,.836],[-.304,.868],
  [-.304,1.531],[-.395,1.531]]);
 end('flight',1.179,[[-.375,.843],[-.325,.843],[-.304,.875],[-.304,1.534],[-.333,1.534]]);
 end('ocean',1.18,[[-.383,.922],[-.373,.902],[-.363,.922],[-.363,1.376],[-.383,1.376]]);
 for(const [colour,d,r] of [['ocean',1.18,.038],['paper',1.182,.026],['brass',1.184,.014]]){
  end(colour,d,Array.from({length:8},(_,i)=>{
   const a=(i+.5)*Math.PI/4;return [-.35+r*Math.cos(a),1.444+r*Math.sin(a)];
  }));
 }
}
// The section model is deliberately backed with dark blue. Retain
// a clear opening on both sides of the screen, including its caption.
// Leave the bottom of the two wings open for passing tools.
function benchLight(front,rear,wrap){
 for(const hand of [-1,1]){
  const x=1.134*hand;
  wrap('ink',x-.042,.82,x+.042,1.557,-.294,-.409);
  front.rect('flight',x-.031,.842,x+.024,1.531,-.291);
  rear.rect('underside',-x-.032,.847,-x+.032,1.531,.412);
  rear.rect('flight',-x-.029,.851,-x-.006,1.531,.414);
  postEnd(front,hand);
  const l=hand<0?-1.113:.518,r=hand<0?-.518:1.113;
  // The screen is forward of the wings by 75 mm. Lap the two
  // flanges behind the bezel so the study cannot show through
  // when looking from the aisle past the stepped inner edge.
  wrap('ocean',hand<0?-.544:.503,.918,hand<0?-.503:.544,1.471,-.285,-.368);
  wrap('ocean',l,.928,r,1.48,-.319,-.376);
  front.rect('ink',l+.006,.949,r-.006,1.467,-.315);
  front.rect('current',l+.022,.97,r-.022,1.44,-.313);
  rear.rect('flight',-r+.021,.963,-l-.021,1.445,.38);
  rear.rect('ocean',-r+.035,.99,-l-.035,1.434,.382);
  for(let j=0;j<3;j++){
   const v=1.143+j*.11;
   front.rect('flight',l+.022,v,r-.022,v+.017,-.312);
  }
 }
 // The bridge web sits behind the glass on both sides of the
 // monitor, extending up into the underside of the light.
 wrap('ocean',-1.117,1.437,1.117,1.547,-.237,-.304);
 // The opal ends at .307 on the reverse. Step the folded lip
 // past it and leave a slim continuous band of the diffuser above.
 rear.rect('underside',-1.09,1.471,1.09,1.501,.313);
 hood(front);
 front.rect('flight',-1.086,1.562,1.086,1.572,-.184);
 rear.rect('flight',-1.08,1.57,1.08,1.581,.4);
 // Seat the diffuser under the front lip. A housing that continues
 // through it shows a row of dark specks at sitting height.
 wrap('chalk',-1.046,1.486,1.046,1.532,-.2,-.307);
}

// Both ends of the bench are inside the original top's footprint.
// The cable chase stops above the knees. Carry the same handles and
// the same inset toe as the teaching desks on desktop.
function supports(shop,offset,card){
 const front=shop.face((u,v,d)=>shop.point(-3+u,v,offset+d));
 const rear=shop.face((u,v,d)=>shop.point(-3-u,v,offset-d));
 const wrap=(tone,l,b,r,t,h,back)=>{
  const c=Math.min(.019,(t-b)*.24);
  const boundary=[[l+c,b,h],[r-c,b,h],[r,b+c,h],[r,t-c,h],
   [r-c,t,h],[l+c,t,h],[l,t-c,h],[l,b+c,h]];
  front.pressing(tone,boundary,back);
  front.polygon(tone,boundary.map(([u,v])=>[u,v,back]));
 };
 benchLight(front,rear,wrap);
 if(offset>0)card(front);
 // Steel standards and the levelling shoe under the study.
 wrap('ink',-1.172,.006,-.88,.118,.347,-.382);
 front.rect('flight',-1.145,.044,-.909,.103,.35);
 wrap('ocean',-1.11,.098,-.946,.747,.339,-.359);
 front.rect('ink',-1.07,.113,-.96,.735,.341);
 front.rect('flight',-1.08,.123,-1.065,.736,.343);
 // Duct on the far side. Its ribs are grouped at the power inlet.
 wrap('ocean',-.949,.408,.567,.743,-.285,-.377);
 rear.rect('ink',-.427,.455,.76,.669,.38);
 for(let i=0;i<8;i++)rear.rect('flight',-.375+.061*i,.48,-.352+.061*i,.64,.383);
 rear.rect('brass',.672,.5,.709,.636,.384);
 // Cut into the existing metal box, with all three pulls inside
 // the top edge even when the walker presses against the drawers.
 wrap('ink',.563,.012,1.096,.076,.359,-.355);
 // Fold the ink frame around the stock 550 by 720 mm carcass.
 // The fronts keep their own light, with the first and last edges
 // in the same shadow even when seen against the pale floor.
 wrap('ink',.551,.038,1.13,.741,.369,-.362);
 const end=shop.face((u,v,d)=>shop.point(-3+d,v,offset-u));
 end.rect('ocean',-.335,.079,.337,.728,1.132);
 end.rect('flight',-.335,.702,.337,.713,1.133);
 for(let i=0;i<3;i++){
  const y=.62-.2*i;
  wrap('enamel',.579,y-.092,1.081,y+.092,.383,.36);
  front.rect('paper',.593,y+.064,1.066,y+.078,.385);
  front.rect('ocean',.713,y-.012,.948,y+.051,.386);
  wrap('ink',.724,y+.018,.937,y+.058,.411,.383);
  front.rect('flight',.734,y+.042,.926,y+.055,.413);
 }
 front.rect('ocean',.588,.053,1.07,.111,.369);
 rear.rect('ink',-1.104,.069,-.555,.72,.363);
 rear.rect('ocean',-1.072,.101,-.586,.69,.365);
 for(let i=0;i<3;i++)rear.rect('ink',-1.023,.561+i*.032,-.65,.574+i*.032,.368);
}

function relief(mould,g,skin,x,z){
 const {position:p,normal:n}=g.attributes,ix=g.index;
 const groups=skin.map(tone=>({tone,ids:new Map(),points:[],tri:[]}));
 // Split the relief along its smooth terminator, so the tint never
 // picks out the diagonal of a triangle on a fold seen edge on.
 const field=new Float32Array(p.count);
 for(let j=0;j<p.count;j++){
  const nx=n.getX(j),nz=n.getZ(j);
  field[j]=n.getY(j)*.76-(nx*x+nz*z)*.58-(nz*x-nx*z)*.15-.152;
 }
 const point=j=>[p.getX(j),p.getY(j),p.getZ(j)];
 function pin(group,j){
  if(!group.ids.has(j)){
   group.ids.set(j,group.points.length);
   group.points.push(point(j));
  }
  return group.ids.get(j);
 }
 function cut(group,a,b){
  if(a>b)[a,b]=[b,a];
  const key=p.count*(a+1)+b;
  if(!group.ids.has(key)){
   const t=field[a]/(field[a]-field[b]),q=point(b);
   group.ids.set(key,group.points.length);
   group.points.push(point(a).map((v,i)=>v+(q[i]-v)*t));
  }
  return group.ids.get(key);
 }
 function slice(a,b,c){
  const i=field[a]<0?1:0;
  const one=groups[i],both=groups[1-i];
  one.tri.push(pin(one,a),cut(one,a,b),cut(one,a,c));
  const u=cut(both,a,b),v=pin(both,c);
  both.tri.push(u,pin(both,b),v,u,v,cut(both,a,c));
 }
 const shaded=j=>field[j]<0;
 for(let i=0;i<ix.count;i+=3){
  const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);
  if(shaded(a)===shaded(b)&&shaded(a)===shaded(c)){
   const g=groups[shaded(a)?1:0];
   g.tri.push(pin(g,a),pin(g,b),pin(g,c));
  }else if(shaded(a)===shaded(b))slice(c,a,b);
  else if(shaded(a)===shaded(c))slice(b,c,a);
  else slice(a,b,c);
 }
 for(const {tone,points,tri} of groups)if(tri.length)mould.polygon(tone,points,tri);
}

// On the student side the relief hides the stand. From the next
// bench one can see the brass post. Run a split clamp up its back
// to a slotted fixing on the mould. Keep it inside the turntable.
function retainer({polygon,pressing}){
 // Dog-leg the head towards the wide shoulder of the mould, so
 // the screw can be reached from the aisle past the near post.
 const rim=[[.021,.164],[.099,.399],[.033,.418],[-.031,.226],[-.021,.164]];
 pressing('ink',rim.map(([x,y])=>[x,y,.107]),.044);
 polygon('brass',[[.011,.174,.108],[.086,.399,.108],[.047,.413,.108],[-.018,.222,.108],[-.012,.174,.108]]);
 polygon('gilt',[[.001,.254,.109],[.009,.251,.109],[.047,.365,.109],[.039,.368,.109]]);
 const edge=(r,z)=>Array.from({length:12},(_,i)=>{
  const a=(i+.5)*Math.PI/6;
  return [.066+Math.cos(a)*r,.405+Math.sin(a)*r,z];
 });
 pressing('ocean',edge(.064,.11),.092);
 polygon('gilt',edge(.048,.113));
 polygon('brass',edge(.033,.114));
 polygon('ink',[[.035,.394,.115],[.038,.382,.115],[.097,.416,.115],[.094,.428,.115]]);
}

// Run the station's actual study through the compact sign stock. The
// turntable, stem and relief are one casting. Only the tilt on its
// vertical pin differs between the two benches.
function* models(shop){
 const tones={
  graphite:['ocean','ink'],brass:['gilt','brass'],deepTeal:['current','ink'],
  clay:['clay','plum'],alabaster:['biscuit','cedar'],ochre:['tuck','plum'],
  creamCloth:['chalk','tuck'],walnut:['walnut','ink']
 };
 const shapes=[],card=tracing(shop);
 const form=kit();
 // The regular kit already calls solid for both the turntable and the
 // pin. Use the same five-sided tube for the rim as the desktop joinery.
 form.solid=(g,k)=>shapes.push([g,tones[k]]);
 form.edge=(path,r,k)=>form.solid(new T.TubeGeometry(new T.CatmullRomCurve3(path),path.length+3,r,5),k);
 study(form,0,'ear');
 yield;
 for(const [offset,angle] of stations){
  const x=Math.cos(angle),z=Math.sin(angle);
  // Sit the 58 mm heel in the 52 mm mat. At the other side of
  // the desk keep the last of the 24 segments off the screen clamp.
  const mould=shop.face((u,v,d)=>shop.point(-3.75-u*x-d*z,.78-.0065+v,offset-d*x+u*z));
  // A single shadow from the forward side of the table. The round
  // foot masks the start of the cast on the cutting mat.
  const top=shop.face((u,v,d)=>shop.point(-3+u,.78+d,offset-v));
  top.rect('ocean',-1.195,-.419,1.195,.421,.047);
  top.rect('paper',-1.168,-.395,1.168,.393,.049);
  top.rect('ripple',-1.13,-.352,1.13,.36,.052);
  // The foot pin casts across the upper disc. Its single fixed
  // index and the two brass stops sit on the near edge of the dial.
  const u=-.75-.047*z,v=.047*x;
  top.polygon('ink',[[u+.022,v-.023,.1315],[u+.021,v+.028,.1315],[-.855,.15,.1315],[-.925,.056,.1315],[-.866,.006,.1315]]);
  top.rect('paper',-.76,-.218,-.74,-.161,.132);
  for(const at of [-.813,-.687])top.rect('gilt',at-.006,-.204,at+.006,-.183,.132);
  supports(shop,offset,card);
  yield;
  controls(top,offset>0);
  const shoe=Array.from({length:24},(_,i)=>{
   const t=2*Math.PI*i/24;
   return [-.794+.277*Math.cos(t),.018+.265*Math.sin(t),.054];
  });
  top.polygon('weft',shoe);
  top.polygon('weft',[[-.82,-.156,.055],[-.814,.115,.055],[-1.09,.222,.055],[-1.117,.18,.055],[-1.07,.053,.055]]);
  yield;
  retainer(mould);
  for(const [g,skin] of shapes){
   relief(mould,g,skin,x,z);
   yield;
  }
 }
 for(const [g] of shapes)g.dispose();
}

// Compact version of the desktop clinical study chair. Keep the native
// pedestal, back and rest point inside the returned edges of the shell.
// The seat surface meets the authored rest within 4 mm.
function studentChair(shop,u,d){
 const front=shop.face((x,v,a)=>shop.point(u+x,v,d-a));
 const rear=shop.face((x,v,a)=>shop.point(u-x,v,d+a));
 const top=shop.face((x,a,v)=>shop.point(u+x,v,d-a));
 function rim(x,y,w,h,b){
  const l=x-w/2,r=x+w/2,a=y-h/2,t=y+h/2;
  return [[l+b,a],[r-b,a],[r,a+b],[r,t-b],[r-b,t],[l+b,t],[l,t-b],[l,a+b]];
 }
 function solid(side,tone,r,a,b,cap){
  side.pressing(tone,r.map(([x,y])=>[x,y,a]),b);
  if(cap)side.polygon(tone,r.map(([x,y])=>[x,y,b]));
 }
 // The 300-square column sits in a rolled cuff and a swaged foot.
 const loop=(r,h)=>Array.from({length:16},(_,i)=>{
  const t=i*Math.PI/8;
  return [r*Math.cos(t),r*Math.sin(t),h];
 });
 top.pressing('ink',loop(.245,.049),.006);
 top.pressing('cedar',loop(.227,.071),.048);
 solid(top,'ocean',rim(0,0,.32,.32,.021),.414,.07);
 solid(top,'cedar',rim(0,0,.336,.336,.025),.162,.141);
 // Keep the seam underneath the cushion. A single pull at the
 // right arm. Fitted to the desk and both seats by the door.
 solid(top,'ink',rim(0,0,.654,.626,.019),.452,.377,true);
 solid(top,'current',rim(0,0,.64,.616,.014),.573,.449);
 top.polygon('pine',rim(0,.008,.62,.579,.044).map(([x,y])=>[x,y,.574]));
 front.rect('brass',-.28,.476,.28,.488,.31);
 for(const s of [-1,1]){
  const x=s*.326;
  solid(front,'cedar',rim(x,.57,.039,.282,.013),.099,.053,true);
  solid(front,'cedar',rim(x,.57,.039,.282,.013),-.147,-.19,true);
  solid(top,'cedar',rim(x,-.027,.065,.405,.018),.688,.652,true);
  solid(top,'ocean',rim(x,-.027,.076,.426,.026),.73,.686);
 }
 rear.rect('flight',-.214,1.018,.214,1.029,.382);
 front.rect('gilt',.301,.656,.346,.673,.18);
 solid(rear,'ocean',rim(0,.79,.65,.527,.025),.379,.23,true);
 // A soft, dark insert behind the tail. Both retaining strips
 // finish beside it so no metal appears across the seated tail.
 solid(rear,'cedar',rim(0,.806,.565,.368,.037),.386,.378);
 solid(rear,'current',rim(0,.81,.428,.332,.064),.39,.384);
 solid(rear,'ink',rim(0,.81,.372,.29,.06),.393,.387);
 for(const s of [-1,1]){
  const x=.243*s;
  for(let i=0;i<3;i++)rear.rect('ink',x-.018,.71+.084*i,x+.018,.742+.084*i,.389);
  rear.rect('gilt',x-.01,.885,x+.01,.904,.391);
 }
 for(let i=-2;i<=2;i++){
  const x=i*.117;
  solid(front,'current',rim(x,.776,.118,.405,.035),-.201,-.237);
  front.rect('pine',x-.046,.599,x+.05,.948,-.199);
 }
 solid(front,'ripple',rim(0,1.016,.563,.108,.041),-.18,-.353,true);
}

// The launch D spine is centred on z = -49.5. This wide task lens
// feeds both desks on its desk side. Across u is world Z, along v
// is world X. Each row describes the left and right spring at v.
const lens={
 name:'clinical teaching spine',pieces:['desk','task panel','ear','seat','cabinet'],
 ray:[.225,-.945],height:3.048,ground:.014,
 slots:[[-5.54,-.191,.136],[-5.292,-.318,.267],[-1.88,-.318,.267],
  [-1.508,-.191,.136],[.511,-.191,.136],[.853,-.318,.267],
  [4.328,-.318,.267],[4.568,-.191,.136]]
};
function section({polygon},material,y,inset=0,thrown=false){
 const points=[],indices=[];
 const run=thrown?lens.height-y:0;
 const [dx,dz]=lens.ray;
 const end=lens.slots.length-1;
 for(let i=0;i<=end;i++){
  const [at,l,r]=lens.slots[i],v=at+dx*run+(i===0?-inset:i===end?inset:0);
  points.push([l-inset+dz*run,v,y],[r+inset+dz*run,v,y]);
  const a=2*i;
  if(i)indices.push(a-2,a-1,a,a,a-1,a+1);
 }
 polygon(material,points,indices);
 return points;
}
// Use the same centres and the same mitres as pressurePanel on
// desktop (3.12 by 2.65 m). On phones cut the returns into the
// existing sign mesh instead of adding a program to every ceiling.
function lessonCeiling(under){
 const soffit=3.352;
 const [left,right,start,end]=[-6.18,6.18,-8.79,8.79];
 under.rect('flight',left,start,right,end,soffit);
 // The table of centres is in this room's frame. Crop the last
 // leaf at the edge of the cove rather than stretching the course.
 for(let i=-1;i<=4;i++)for(let j=-2;j<=3;j++){
  const u=-3.5+2.65*i,v=-1.28+3.12*j;
  const l=Math.max(left,u-2.65*.446),r=Math.min(right,u+2.65*.446);
  const a=Math.max(start,v-3.12*.446),b=Math.min(end,v+3.12*.446);
  if(r-l<.25||b-a<.48)continue;
  const clip=.446-.401;
  const cut=(tone,t,h)=>{
   const x=l+t,y=r-t,z=a+t,w=b-t;
   const p=2.65*clip-.5*t,q=3.12*clip-.5*t;
   under.polygon(tone,[[x+p,z,h],[y-p,z,h],[y,z+q,h],[y,w-q,h],
    [y-p,w,h],[x+p,w,h],[x,w-q,h],[x,z+q,h]]);
  };
  cut('ocean',0,soffit-.004);
  cut('underside',.021,soffit-.008);
 }
 const cap=(l,r,a,b,y)=>[[l,a,y],[r,a,y],[r,b,y],[l,b,y]];
 // finish-kit leaves a 400 mm extrusion with a slot at +3.206.
 // Sleeve its entire length, right through to both end locks.
 under.pressing('ocean',cap(-.236,.236,-8.452,8.452,3.177),soffit);
 under.rect('flight',-.205,-8.393,.205,8.393,3.173);
 // The two short launch-D lamps over the door aisle survive
 // in the compact payload. Retain the actual emitting faces.
 for(const v of [-4.9,4.1]){
  under.pressing('ocean',cap(2.529,3.871,v-.189,v+.189,3.143),soffit);
  under.rect('flight',2.558,v-.167,3.842,v+.167,3.141);
 }
}
function opal(shop){
 const under=shop.floor(0,0),h=lens.height;
 lessonCeiling(under);
 // A single diffuser between two collars. The top of the tray
 // meets the old spine and the rim returns to the underside.
 const rim=section(under,'ink',h+.018,.084),count=rim.length;
 function returnLip(i,j,k){
  const a=rim[i],b=rim[j];
  under.polygon(k,[a,b,[b[0],b[1],3.19],[a[0],a[1],3.19]]);
 }
 for(let i=2;i<count;i+=2){
  returnLip(i-2,i,'ocean');
  returnLip(i-1,i+1,'underside');
 }
 returnLip(0,1,'flight');
 returnLip(count-2,count-1,'ocean');
 section(under,'flight',h+.013,.057);
 section(under,'ocean',h+.008,.029);
 section(under,'chalk',h);
 // A rolled edge in the glass, cut from the aperture itself.
 for(let i=1;i<lens.slots.length;i++){
  const lip=(n,side,d)=>{
   const [v,l,r]=lens.slots[n];
   return [side?r-d:l+d,v,h-.003];
  };
  for(let side=0;side<2;side++){
   const d=side?.031:.055;
   under.polygon(side?'paper':'enamel',[lip(i-1,side,0),lip(i,side,0),
    lip(i,side,d),lip(i-1,side,d)]);
  }
 }
 // The spring clips grip the outer rim of the tray on both
 // supports. Leave the glass and its projection uninterrupted.
 const cap=(l,r,a,b,y)=>[[l,a,y],[r,a,y],[r,b,y],[l,b,y]];
 for(const v of [-4.9,4.1]){
  under.pressing('ocean',cap(-.45,.414,v-.145,v+.145,h+.02),3.376);
  under.pressing('ocean',cap(-.466,-.326,v-.097,v+.097,h-.042),h+.027);
  under.rect('gilt',-.438,v-.054,-.362,v+.054,h-.045);
  under.pressing('ocean',cap(.275,.403,v-.076,v+.076,h-.033),h+.027);
  under.rect('flight',.294,v-.047,.381,v+.047,h-.035);
 }
}
function roomFloor(shop){
 const deck=shop.deck(0,0),cast=.018;
 deck.rect('stoneware',-6.327,-8.827,6.327,8.827,.010);
 section(deck,'warmPool',lens.ground,0,true);
 const [dx,dz]=lens.ray;
 // Sweep each upright in the direction of the raked light. The
 // overlapping masks use the same swatch and actual caster height.
 function piece(x,y,w,t,b,h){
  const l=x-w/2,r=x+w/2,a=y-t/2,c=y+t/2;
  const point=(u,v,k)=>[u+(k-cast)*dz,v+(k-cast)*dx,cast];
  b=Math.max(b,cast);
  deck.polygon('lavender',[point(l,a,b),point(r,a,b),point(r,c,b),
   point(r,c,h),point(l,c,h),point(l,a,h)]);
 }
 for(const [offset] of stations){
  const v=-offset;
  piece(-3,v,2.4,.85,.735,.825);
  piece(-4.028,v,.164,.698,0,.735);
  piece(-4.028,v+.02,.289,.748,0,.118);
  piece(-2.17,v,.55,.72,0,.739);
  piece(-3,v+.255,2.268,.2,.918,1.614);
  piece(-3.75,v,.3,.156,.92,1.46);
 }
 for(const [u,row] of seats){
  const v=-row;
  piece(u,v,.321,.321,0,.422);
  piece(u,v,.66,.626,.377,.724);
  piece(u,v-.294,.65,.18,.538,1.056);
  deck.polygon('lavender',Array.from({length:14},(_,i)=>{
   const a=i*Math.PI/7;
   return [u+.25*Math.cos(a),v+.25*Math.sin(a),cast];
  }));
 }
}

export function* phoneClassroomSteps(rooms,bands){
 const room=rooms.find(r=>r.id===EAR_CLASSROOM);
 if(!room)return [];
 const shop=roomEnamel(room,bands,true,['ink','enamel','paper','underside','flight','teal','ocean',
  'gilt','brass','current','tuck','clay','biscuit','chalk','plum','cedar','walnut','ripple','weft','lit','pine','stoneware','lavender','warmPool'],{},true);
 if(!shop)return [];
 yield* windowMount(shop,room);
 yield* displays(shop,room);
 yield* models(shop);
 for(const [u,w] of seats){
  studentChair(shop,u,w);
  yield;
 }
 opal(shop);
 yield;
 roomFloor(shop);
 registerBay(room,lens);
 // The clinic's continuous liner covers the access wells, including
 // the last partial hatch under the skirting. Keep the structural seams.
 return shop.finish().map(page=>({...page,printed:true,lining:!!page.platePrint}));
}
