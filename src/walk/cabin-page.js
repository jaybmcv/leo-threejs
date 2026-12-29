import {drawEquipmentTile} from './ship-fixture-swatches.js';
import {paint as p,fonts} from '../album.js';

// The cabin's desk, reading light and bedside controls are one fitted
// electrical set. Nothing here is a new switch or a live status. The desk
// diagram points guests to the existing privacy action at the door.
const S=1024,HANDSET=1536;
const cloth={
 face:[6,400,388,266],belt:[406,400,284,209],pocket:[701,400,312,207],
 garnet:[6,685,290,123],nocturne:[307,685,290,123],volumes:[607,670,90,121],
 leaf:[722,701,0,0],stem:[766,701,0,0],ceramic:[809,701,0,0],
};
// The window seats are a second, independent set of pieces. Leave a
// border around each UV island down to the phone's small mip levels.
const finishes=['current','ink','ocean','pine','mint','cedar','oak','clay','paper','opal','tuck','sky','lavender'];
const reading={
 ...Object.fromEntries(finishes.map((name,i)=>[name,[418+i*47,644,0,0]])),
 back:[6,822,166,176],seat:[183,822,166,176],outside:[360,822,166,176],
 writing:[538,822,213,176],mat:[763,822,244,176],
 lamp:[843,661,162,131],stood:[706,734,124,62],
};
// Handset copies of the desktop end locker and washroom inlays. Use
// the back half of the same small page, outside the print on the beds.
const phoneTiles={
 locker:[6,1034,232,428],linen:[248,1034,136,428],
 wet:[519,1474,183,56],feed:[394,1034,89,428],bath:[496,1034,211,428],pad:[718,1034,113,256],
 cover:[841,1034,176,247],intake:[6,1474,141,56],apron:[170,1474,156,56],heel:[346,1474,154,56],
 curve:[718,1300,294,220],canopyGreen:[755,1478,0,0],
 // All four shoulders turn out of one roll. The door end and left hand
 // wind in reverse so the inner edge joins the flat centre precisely.
 arch:[718,1300,294,220],archBack:[1012,1300,-294,220],
 turn:[718,1520,294,-220],turnBack:[1012,1520,-294,-220],
};
const sheet={
 ...phoneTiles,
 transverse:[6,685,290,123],transverseFeed:[307,685,290,123],
 ...reading,
 ...cloth,
 glass:[6,6,654,380],early:[674,6,157,234],late:[841,6,157,234],
 task:[674,254,324,50],rail:[674,320,324,52],
};
function* cabinPage(phone){
 const page=document.createElement('canvas');
 const m=phone ? .5 : 1.5;
 page.width=S*m;page.height=(phone?HANDSET:S)*m;
 const g=page.getContext('2d');
 g.scale(m,m);
 function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h);}
 function disc(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();}
 function line(col,w,...points){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.stroke();
 }
 function text(s,x,y,size,col,font=fonts.title,style=800){
  g.fillStyle=col;g.font=style+' '+size+'px '+font+',sans-serif';g.fillText(s,x,y);
 }
 function tile(key,col,paint,bleed=0){
  const [x,y,w,h]=sheet[key];
  rect(x-4,y-4,w+8,h+8,col);
  g.save();g.translate(x,y);
  g.beginPath();g.rect(-bleed,-bleed,w+2*bleed,h+2*bleed);g.clip();
  paint(w,h);g.restore();
 }
 function head(x,y){
  disc(x,y,6,p.ink);disc(x,y,4,p.sky);line(p.key,2,x-3,y+1,x+3,y-1);
 }
 rect(0,0,S,page.height/m,p.key);
 tile('glass',p.ink,(w,h)=>{
  rect(4,4,w-8,h-8,p.ocean);
  rect(13,14,w-26,h-29,p.key);
  rect(23,27,w-46,43,p.teal);
  rect(30,33,36,31,p.ink);rect(36,38,24,21,p.teal);
  rect(46,39,4,20,p.ink);
  text('CABIN GUIDE',81,59,29,p.key);
  text('01',576,59,30,p.key,fonts.label);
  text('Corridor glass',47,137,55,p.paper);
  text('Change it at the door',49,171,25,p.frost,fonts.body,600);
  // Cleared glass shows the street stripe. The two sliding leaves
  // are the same outline in both states.
  for(const x of [48,369]){
   rect(x,199,232,109,p.sky);
   rect(x+5,204,222,99,p.ink);
   const clear=x<300;
   rect(x+10,209,212,89,clear?p.ocean:p.paper);
   if(clear){
    rect(x+10,261,212,12,p.mint);
    for(let i=0;i<3;i++)rect(x+154+i*16,261,7,12,p.ocean);
    line(p.frost,7,x+35,245,x+53,216);
    line(p.frost,4,x+48,245,x+66,216);
   }else{
    rect(x+10,261,212,8,p.sky);
    line(p.key,8,x+42,251,x+67,251);
    line(p.key,7,x+57,239,x+42,251,x+57,263);
    line(p.key,8,x+190,251,x+165,251);
    line(p.key,7,x+175,239,x+190,251,x+175,263);
   }
   rect(x+113,207,6,92,p.ink);
   for(const dx of [94,121]){
    rect(x+dx,234,17,43,p.ink);rect(x+dx+6,238,5,34,p.teal);
   }
  }
  line(p.paper,5,297,251,357,251);
  for(const d of [-1,1])line(p.paper,5,327+d*15,240,327+d*27,251,327+d*15,262);
  g.textAlign='center';text('CLEAR',164,345,31,p.paper);text('FROST',485,345,31,p.paper);
  for(const x of [11,w-11])for(const y of [11,h-11])head(x,y);
 });
 yield;
 for(const early of [true,false])tile(early?'early':'late',p.ink,(w,h)=>{
  rect(4,4,w-8,h-8,p.ocean);
  rect(11,11,w-22,130,p.key);
  g.textAlign='center';
  text(early?'ALARM':'READ',78,40,23,p.paper);
  if(early){
   text('06:10',78,99,41,p.frost,fonts.label,700);
   rect(52,113,52,6,p.ochre);
  }else{
   // A two-page spread, with a little folded bookmark.
   line(p.paper,7,30,60,30,114,79,121,127,114,127,60,79,67,30,60);
   line(p.paper,5,79,68,79,119);
   rect(99,60,14,31,p.ochre);
   for(let y of [80,93])line(p.teal,4,44,y,64,y+3);
  }
  for(let x of [33,78,123]){
   rect(x-18,155,36,47,p.ink);
   rect(x-12,160,24,30,x===78?p.clay:p.sky);
   rect(x-12,160,24,10,x===78?p.ochre:p.porcelain);
  }
  head(14,219);head(w-14,219);
 });
 tile('task',p.ink,(w,h)=>{
  rect(4,4,w-8,h-16,p.ocean);
  rect(43,9,w-86,29,p.paper);
  rect(49,13,w-98,21,p.opal);
  for(const x of [23,w-23])head(x,19);
  rect(70,42,182,6,p.frost);
 });
 tile('rail',p.ink,(w,h)=>{
  rect(2,4,w-4,h-9,p.cedar);
  rect(22,5,w-44,h-20,p.walnut);
  rect(62,10,w-124,20,p.opal);
  head(12,18);head(w-12,18);
 });
 // The shelf sits just ahead of the upholstery. The cast on the cloth
 // is the shape of its lip and two short supports. Both stop at the seam.
 tile('face',p.pine,(w,h)=>{
  rect(0,0,11,h,p.weft);rect(w-11,0,11,h,p.weft);
  for(let x of [20,w-21]){
   rect(x,0,3,h,p.mist);rect(x+3,0,4,h,p.ink);
  }
  rect(0,0,w,18,p.weft);
  g.fillStyle=p.weft;g.beginPath();
  for(let v of [[34,15],[355,15],[381,50],[367,57],[354,57],[347,73],[331,73],[323,57],[94,57],[84,71],[69,71],[65,57]])g.lineTo(...v);
  g.closePath();g.fill();
  line(p.ink,3,62,56,87,56,94,62,308,62);
  line(p.ink,3,161,56,168,119,178,132,226,132,240,122,240,57);
  for(const x of [54,334]){
   line(p.weft,4,x,92,x,216);
   line(p.mint,2,x-3,100,x-3,204);
   rect(x-6,85,14,12,p.weft);
   rect(x-6,209,14,11,p.weft);
  }
  rect(17,h-29,w-34,3,p.weft);rect(22,h-20,w-44,2,p.mint);
 });
 // The two backs are not a matched set. A strap and folded timetable
 // fit one, a pair of pockets under the other take a marked-up book.
 for(const name of ['belt','pocket'])tile(name,p.walnut,(w,h)=>{
  rect(6,6,w-12,h-12,p.cedar);rect(13,10,w-26,h-19,p.walnut);
  for(const x of [22,w-22])for(const y of [20,h-20])head(x,y);
  rect(19,44,w-38,2,p.cedar);
  if(name==='belt'){
   g.save();g.translate(104,29);g.rotate(-.094);
   rect(5,6,119,104,p.ink);rect(0,0,116,105,p.paper);rect(0,0,116,20,p.celadon);
   text('06:10',9,41,22,p.key,fonts.label);
   for(let j=0;j<4;j++){
    rect(8,52+j*9,49-j*4,3,p.sky);rect(67,52+j*9,32,3,p.clay);
   }
   g.restore();
   rect(14,94,w-28,36,p.ink);rect(14,91,w-28,24,p.ripple);
   rect(15,93,w-32,3,p.mist);rect(60,89,32,29,p.ink);
   rect(66,92,18,21,p.brass);rect(67,97,13,10,p.weft);
   rect(20,151,w-40,2,p.cedar);
  }else{
   rect(34,82,246,84,p.ink);
   rect(40,43,64,71,p.mint);rect(49,49,64,68,p.oak);
   rect(51,57,59,3,p.cedar);
   g.save();g.translate(180,45);g.rotate(.095);
   rect(-7,3,72,120,p.ink);rect(-4,1,70,117,p.paper);
   rect(0,0,72,117,p.ocean);rect(6,0,4,117,p.key);
   line(p.frost,4,24,38,36,28,43,37,51,28,67,46);
   rect(37,-9,9,37,p.ochre);
   g.restore();
   for(const x of [35,161]){
    rect(x,99,116,69,p.ink);rect(x+3,102,110,60,p.clay);
    line(p.paper,2,x+10,112,x+10,149,x+101,149,x+101,112);
    rect(x+5,102,106,6,p.ochre);rect(x+57,100,14,20,p.walnut);
   }
  }
 });
 yield;
 if(phone){
  for(const [i,v] of [p.pine,p.mint,p.paper].entries())rect(702+44*i,680,42,44,v);
  // Use the same two landscape plates and the same book spines.
  for(const name of ['garnet','nocturne','volumes']){
   tile(name,p.walnut,(w,h)=>{
    g.scale(w/192,h/192);
    drawEquipmentTile(g,192,name);
   });
   yield;
  }
 }

 // A pair of low chairs facing the stars. The turned upholstery edge
 // repeats around the three panels. Only the back has a carrying strap.
 finishes.forEach((name,i)=>rect(399+47*i,622,43,36,p[name]));
 for(const panel of ['back','outside','seat'])tile(panel,p.ink,(w,h)=>{
  rect(3,3,w-6,h-6,p.pine);
  rect(6,6,w-12,h-12,p.current);
  rect(8,8,w-16,h-17,p.pine);
  rect(11,8,w-22,2,p.mint);
  if(panel==='outside'){
   rect(10,13,w-20,h-29,p.current);
   rect(10,14,w-20,70,p.ocean);
   rect(58,16,50,6,p.sky);
   rect(8,113,w-16,44,p.ink);rect(12,120,w-24,33,p.pine);
   line(p.vapour,2,18,127,18,146,w-19,146,w-19,127);
  }else if(panel==='back'){
   rect(12,22,w-24,62,p.weft);rect(11,19,w-22,57,p.ink);
   rect(14,21,w-28,51,p.mist);rect(14,63,w-28,8,p.vapour);
   rect(21,22,w-42,3,p.paper);
   for(const x of [53,w-53]){rect(x-1,95,2,65,p.ink);rect(x+2,95,2,65,p.ripple);}
  }else{
   rect(8,h-24,w-16,15,p.weft);
   line(p.current,3,17,147,23,140,28,126,46,137);
   line(p.mint,2,112,33,137,28,147,17);
  }
 });
 tile('stood',p.ink,(w,h)=>{
  rect(4,4,w-8,h-10,p.ocean);
  rect(6,39,w-12,2,p.lavender);
  for(let i=0;i<5;i++)rect(15+12*i,24,6,9,p.key);
  head(100,25);
 });
 tile('lamp',p.ink,(w,h)=>{
  rect(0,13,w,104,p.opal);
  rect(0,93,w,21,p.warmPool);
  rect(0,6,w,4,p.sky);
  for(const x of [9,w-11])rect(x,13,2,104,p.custard);
  rect(0,121,w,6,p.cedar);
 });
 // A page left at the low table, half plotted. The pencil lies to
 // the right of the paper, clear of its folded edge.
 tile('writing',p.ink,(w,h)=>{
  rect(3,3,w-6,h-6,p.clay);rect(7,7,w-14,h-14,p.oak);
  g.save();g.translate(27,32);g.rotate(-.113);
  rect(4,6,130,117,p.walnut);rect(0,0,128,116,p.paper);
  rect(7,6,114,104,p.ocean);rect(7,6,114,17,p.key);
  text('23:40',12,18,14,p.paper,fonts.label);
  g.beginPath();g.arc(60,65,34,0,Math.PI*2);g.strokeStyle=p.sky;g.lineWidth=2;g.stroke();
  line(p.mint,2,15,88,45,76,60,46,96,65);
  for(const [x,y,r] of [[15,88,2],[45,76,4],[60,46,4],[96,65,3],[103,38,2],[22,50,2],[78,91,2]])disc(x,y,r,p.paper);
  rect(72,102,55,9,p.custard);
  g.restore();
  line(p.walnut,10,186,31,171,127);line(p.ink,5,183,29,168,122);
  line(p.teal,3,182,31,169,110);
 });
 tile('mat',p.ocean,(w,h)=>{
  rect(3,3,w-6,h-6,p.sky);
  rect(5,5,w-10,h-10,p.flight);
  rect(11,11,w-22,h-22,p.watchBlue);
  rect(13,13,w-26,h-26,p.causeway);
  // The floor lamp sits beyond the near right corner. Keep the cast
  // inside the hem and directly under the fixed chair plinths.
  for(const x of [35,209]){
   g.fillStyle=p.lavender;
   g.beginPath();g.moveTo(x-25,151);g.lineTo(Math.max(3,x-55),127);
   g.lineTo(Math.max(3,x-55),77);g.lineTo(x+2,77);
   g.lineTo(x+25,105);g.lineTo(x+25,151);g.fill();
  }
  rect(109,155,26,7,p.ocean);rect(115,157,14,3,p.mint);
 });
 if(phone){
  yield;
  cabinStorage({g,tile,rect,disc,line});
  cabinCove({g,tile,rect});
 }
 wetLeaf(phone,{g,tile,rect,line,disc});
 showerPanel(phone,{g,tile,rect,line,disc});
 return page;
}

// The wet compartment pivots at the first jamb in the cabin’s own
// coordinates. The brass pull is on x=1.47, 990 mm across the leaf.
// Paint the guard behind that pull, including on the opposing row.
// The desktop page has a spare landscape slot where handsets print
// their two pictures. Turn the same design on its side to fit.
function wetLeaf(phone,{g,tile,rect,line,disc}){
 tile(phone?'bath':'transverse',p.ink,(w,h)=>{
  if(phone)g.scale(w/214,h/440);
  else{g.translate(0,h);g.rotate(-Math.PI/2);g.scale(h/214,w/440);}
  rect(3,3,208,434,p.cedar);
  rect(6,5,202,424,p.oak);
  rect(16,15,168,391,p.walnut);
  rect(18,18,164,380,p.paper);
  rect(23,18,155,380,p.linen);
  rect(6,25,7,53,p.current);rect(6,322,7,53,p.current);
  // Blue-black shoulder strip and a cut-down end over the latch.
  g.fillStyle=p.weft;
  g.beginPath();
  for(const [x,y] of [[15,77],[184,77],[184,137],[139,137],[128,149],[73,149],[62,137],[15,137]])g.lineTo(x,y);
  g.closePath();g.fill();
  rect(16,78,167,6,p.mint);
  // Shower, spray and drain. An icon rather than type so it can
  // turn with the hinges when seen from the other side.
  line(p.paper,5,121,123,121,99,114,92,104,92,98,98,98,102);
  rect(85,102,26,5,p.paper);
  for(const x of [87,98,109]){
   disc(x,114,2.6,p.mint);disc(x,123,2.6,p.mint);
  }
  line(p.paper,4,78,127,78,132,82,136,119,136,123,132,123,128);
  // The narrow bent lip at the grip turns into an escutcheon.
  rect(176,181,35,78,p.ink);
  rect(178,184,29,72,p.pine);
  rect(182,190,25,60,p.weft);
  for(const y of [190,251])disc(187,y,2,p.oak);
  rect(6,392,202,36,p.ocean);
  rect(6,393,202,5,p.current);
  for(const y of [329,340,351,362]){
   rect(52,y,96,6,p.ink);rect(56,y+2,89,4,p.sky);
  }
  rect(21,399,3,22,p.cedar);
  line(p.sky,3,109,418,152,418,163,414);
 });
}

// The brass rail stands proud of a removable enamel back. Keep the
// water marks large enough for the 44 px wide handheld impression.
// The pale stripe on the right is a level window, not a switch.
function showerPanel(phone,{g,tile,rect,line,disc}){
 tile(phone?'feed':'transverseFeed',p.ink,(w,h)=>{
  if(phone)g.scale(w/122,h/420);
  else{g.translate(0,h);g.rotate(-Math.PI/2);g.scale(h/122,w/420);}
  rect(3,3,116,414,p.current);
  rect(7,8,106,386,p.paper);
  rect(7,41,106,26,p.mint);
  rect(7,64,106,5,p.pine);
  rect(11,295,98,97,p.ocean);
  rect(10,295,99,72,p.ink);
  // The mirror lamp to the side picks out the back of the pipe.
  rect(56,21,24,361,p.lavender);
  rect(47,16,28,362,p.weft);
  rect(51,16,19,342,p.sky);
  for(const y of [30,235,334]){
   rect(33,y-4,58,26,p.ink);
   rect(35,y,53,16,p.pine);
   rect(37,y,49,3,p.mint);
   for(const x of [42,81])disc(x,y+9,3,p.paper);
  }
  // Blue and white marks on the return. A single brass witness tick.
  rect(17,88,21,157,p.weft);
  rect(19,92,16,147,p.ocean);
  rect(23,108,9,117,p.ash);
  rect(23,155,9,72,p.teal);
  rect(16,151,17,5,p.ochre);
  for(const y of [118,136,174,192,210])rect(32,y,6,3,p.paper);
  for(const x of [14,106])for(const y of [17,404])disc(x,y,4,p.ink);
  // A wrapped bar and the folded end of the wrapper in the tray.
  rect(75,310,28,19,p.oak);rect(77,312,25,11,p.ochre);
  rect(72,328,34,6,p.mint);
  line(p.paper,3,17,379,83,379,99,376);
 });
}

function cabinStorage({g,tile,rect,disc,line}){
 // The turned-down sheet always meets the pillow. The small blanket
 // across the foot picks up the binding in the aisle.
 tile('cover',p.pine,(w,h)=>{
  rect(3,3,w-6,h-6,p.mint);
  rect(3,3,6,h-6,p.teal);
  for(const x of [37,71,105,139]){
   rect(x,30,2,h-31,p.pine);
   rect(x+2,30,2,h-33,p.mist);
  }
  rect(0,0,w,31,p.weft);rect(1,0,w-2,28,p.opal);
  rect(1,19,w-2,4,p.tuck);
  line(p.pine,2,10,114,24,108,44,105);
  line(p.pine,2,9,121,16,118);
  line(p.teal,4,w-6,44,w-30,61,w-50,65);
  rect(0,173,w,48,p.weft);
  rect(1,175,w-2,42,p.ocean);
  rect(1,181,w-2,3,p.ash);rect(1,204,w-2,2,p.tuck);
  rect(30,196,15,21,p.gilt);
 });
 // Raised catches on the frame, with a dark recess under each one.
 tile('apron',p.weft,(w,h)=>{
  rect(0,2,w,41,p.ocean);rect(0,2,w,3,p.ash);
  rect(11,12,w-22,17,p.weft);rect(14,15,w-28,10,p.current);
  rect(46,17,w-92,4,p.ash);
  for(const x of [13,w-36]){
   rect(x-2,32,27,22,p.ink);
   rect(x,33,23,10,p.cedar);
   rect(x+2,34,19,5,p.oak);
  }
 });
 // An inset kick below the book pocket. Its lip hides the slides
 // when the storage drawer is shut.
 tile('heel',p.ink,(w,h)=>{
  rect(0,2,w,45,p.ocean);
  rect(0,3,w,4,p.sky);
  rect(11,13,w-22,29,p.weft);
  rect(12,14,w-27,22,p.current);
  for(const x of [18,29,40,51])rect(x,20,7,12,p.ink);
  rect(w-43,18,20,4,p.tuck);
  rect(11,42,w-22,4,p.sky);
 });
 // A hanger faces the droplet across the entry. Keep the centre of
 // the stripe at shoulder height and let the actual handle sit proud.
 tile('locker',p.ink,(w,h)=>{
  rect(3,3,w-6,h-6,p.sand);rect(4,4,4,h-8,p.paper);
  rect(4,90,w-8,48,p.weft);
  rect(4,329,w-8,2,p.walnut);
  rect(w/2-37,345,74,41,p.tuck);
  for(let i=0;i<4;i++)rect(w/2-29,351+i*8,58,3,p.weft);
 });
 tile('linen',p.ink,(w,h)=>{
  rect(3,5,w-6,h-22,p.sand);
  rect(3,6,w-6,62,p.ash);rect(10,55,w-20,5,p.opal);
  rect(6,67,w-12,82,p.ink);
  rect(7,70,w-14,74,p.weft);
  rect(20,122,98,21,p.mint);rect(30,98,78,22,p.paper);
  rect(90,98,6,22,p.mint);
  rect(9,148,w-18,3,p.weft);
  rect(66,129,38,70,p.cedar);rect(69,124,34,71,p.opal);
  for(const y of [182,187])rect(69,y,34,2,p.pine);
  rect(9,323,118,70,p.walnut);rect(12,326,112,64,p.biscuit);
  rect(50,335,36,7,p.weft);
 });
 tile('wet',p.ink,(w,h)=>{
  // Just the fixed stripes. Keep their metres as the blank field narrows.
  g.translate(0,h);g.rotate(-Math.PI/2);g.scale(h/313,w/428);
  w=313;h=428;
  rect(3,4,w-6,h-8,p.paper);
  rect(4,254,w-8,5,p.mint);rect(4,259,w-8,7,p.weft);
  rect(4,401,w-8,20,p.weft);
 });
 tile('pad',p.walnut,(w,h)=>{
  rect(4,3,w-8,h-6,p.cedar);
  rect(22,67,72,171,p.key);
  rect(25,70,66,164,p.ocean);
  rect(43,15,51,36,p.walnut);
  rect(41,13,48,35,p.opal);rect(44,39,42,5,p.mint);
  rect(9,153,4,63,p.walnut);rect(9,157,3,50,p.sand);
  disc(87,77,2,p.sky);
 });
}
// One half of the curved moulding used in ship-print. The handset has
// two actual coves but no ceiling UVs. Use this corner at all four ends
// of the shared bed canopy. Keep the unlit centre and panels flat.
function cabinCove({g,tile,rect}){
 tile('curve',p.paper,(w,h)=>{
  g.scale(w/1.411,h/.76);
  const bow=.68*(1.44-.57)**2;
  function arc(col,y){
   g.beginPath();g.moveTo(-.04,y);g.lineTo(.57,y);
   g.quadraticCurveTo(1.005,y,1.44,y+bow);
   g.lineTo(1.44,.80);g.lineTo(-.04,.80);g.closePath();
   g.fillStyle=col;g.fill();
  }
  arc(p.ink,.080);arc(p.oak,.093);arc(p.paper,.134);
  arc(p.pine,.159);arc(p.celadon,.212);
  rect(1.30,-.025,.14,.83,p.ink);
  rect(1.312,-.025,.10,.83,p.biscuit);
  rect(1.379,-.025,.061,.83,p.current);
  rect(1.177,.577,.27,.22,p.ink);
  rect(1.187,.589,.25,.21,p.oak);
  rect(1.27,.587,.008,.22,p.walnut);
 },4);
 tile('intake',p.paper,(w,h)=>{
  for(const [col,inset] of [[p.ink,0],[p.linen,2],[p.causeway,6]]){
   g.fillStyle=col;g.beginPath();
   g.roundRect(3+inset,1+inset,w-6-inset*2,h-2-inset*2,12);
   g.fill();
  }
  for(const y of [15,28,41])rect(33,y,w-66,5,p.current);
 });
}

export {S,HANDSET,sheet,cabinPage};
