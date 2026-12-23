import * as T from 'three';
// Lettering printed in the existing club sign sheet. The emblem is
// the seam on a ball at the waterline, with a small registration pip.
import {fonts,paint} from '../album.js';

const {ink,key,opal,teal,lit}=paint;
export function surfBall(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);ctx.scale(r,r);
 ctx.lineWidth=.105;
 ctx.fillStyle=opal;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.clip();
 ctx.strokeStyle=ink;ctx.rotate(.42);
 for(let t=0;t<2;t++){
  ctx.beginPath();ctx.arc(-.97,0,.675,0,Math.PI*2);ctx.stroke();
  ctx.rotate(Math.PI);
 }
 ctx.restore();ctx.strokeStyle=teal;
 ctx.beginPath();ctx.moveTo(-1.52,.5);ctx.lineTo(-.63,.5);
 ctx.quadraticCurveTo(.14,.5,.66,.12);ctx.quadraticCurveTo(1.03,-.12,1.57,-.08);ctx.stroke();
 ctx.fillStyle=lit;ctx.beginPath();ctx.arc(1.09,-.735,.16,0,Math.PI*2);ctx.fill();
 ctx.restore();
}

// The small fingerboards hang above the courts and the Loop.
// An activity has the same mark on its close and distant face.
function activity(c,label){
 const circle=(x,y,r,colour)=>{
  c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 };
 const plate=(colour,...vertices)=>{
  c.fillStyle=colour;
  c.beginPath();c.moveTo(vertices[0],vertices[1]);
  for(let i=2;i<vertices.length;i+=2)c.lineTo(vertices[i],vertices[i+1]);
  c.closePath();c.fill();
 };
 c.lineJoin='round';c.lineCap='round';
 if(label==='KEEL LOOP')tubeMark(c);
 else if(label==='5-A-SIDE'){
  circle(64,64,48,opal);
  plate(ink,64,40,87,56,78,83,50,83,41,56);
  for(let i=0;i<5;i++){
   c.translate(64,64);c.rotate(i?Math.PI*.4:0);c.translate(-64,-64);
   c.fillStyle=ink;c.fillRect(60,22,8,25);
   plate(ink,45,16,83,16,72,31,56,31);
  }
 }else if(label==='PADEL'){
  c.translate(64,59);c.rotate(.63);
  c.fillStyle=opal;c.fillRect(-7,21,14,48);
  circle(0,-10,35,opal);
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)circle(i*14,j*14-11,4,ink);
  circle(46,-3,11,teal);
 }else if(label.startsWith('CABANAS')){
  plate(opal,8,56,63,16,120,56,110,65,76,65,62,58,53,65,14,65);
  plate(teal,42,65,63,17,78,65);
  c.fillStyle=opal;c.fillRect(58,58,10,45);c.fillRect(32,98,63,10);
  c.fillStyle=teal;c.fillRect(18,108,95,6);
 }else if(label==='MINI PUTT'||label==='DRIVING RANGE'||label==='GOLF SIMS'){
  const flag=label==='MINI PUTT';
  if(label==='GOLF SIMS'){
   c.strokeStyle=teal;c.lineWidth=9;c.strokeRect(13,22,101,75);
   c.fillStyle=teal;c.fillRect(49,103,32,10);
  }
  c.fillStyle=opal;c.fillRect(35,flag?19:32,9,flag?80:55);
  plate(opal,42,flag?19:32,flag?106:93,flag?42:48,42,flag?66:62);
  circle(81,81,11,opal);
  if(label!=='GOLF SIMS'){
   c.fillStyle=teal;c.fillRect(16,99,95,10);
   if(!flag)plate(teal,68,93,94,93,81,111);
  }
 }else if(label==='CLIMBING WALLS'){
  plate(opal,9,105,49,30,80,105);
  plate(teal,53,105,85,12,118,105);
  plate(ink,49,105,67,65,74,83,64,105);
 }else surfBall(c,64,64,42);
}

function destination(label){
 if(label==='KEEL LOOP'||label==='PADEL'||label==='MINI PUTT'||label==='GOLF SIMS')return 5/1.2;
 if(label==='5-A-SIDE'||label.startsWith('KEEL CLUB'))return 4;
 if(label==='DRIVING RANGE')return 7/1.6;
 if(label==='CLIMBING WALLS')return 6/1.3;
 if(label.startsWith('CABANAS'))return 8/1.2;
 return 0;
}

export function courtBoard(c,label,small=false){
 const span=128*destination(label);
 if(!span)return;
 c.save();
 c.scale(1024/span,1);
 c.fillStyle=key;c.fillRect(0,0,span,128);
 c.save();
 if(small)c.translate((span-128)*.5,0);
 c.fillStyle=ink;c.fillRect(0,0,128,128);
 activity(c,label);
 c.restore();
 if(!small){
  c.fillStyle=teal;c.fillRect(126,0,3,128);
  c.font='900 80px '+fonts.title+',sans-serif';
  const room=span-172,scale=Math.min(1,room/c.measureText(label).width);
  c.fillStyle=opal;c.textAlign='left';c.textBaseline='middle';
  c.translate(149,59);c.scale(scale,Math.max(.81,scale));c.fillText(label,0,0);
  c.fillStyle=lit;c.fillRect(4,44,Math.min(149,room*.42),6);
 }
 c.restore();
}

// Trilinear filtering handles the transition. In the 16-pixel
// rows and below, retain the activity instead of a row of dots.
// One canvas sheet, the original UVs and the original sign draw.
export function courtMarks(map,labels){
 if(!map)return;
 let source=map.image;
 map.generateMipmaps=false;
 map.mipmaps=[source];
 while(source.width>1||source.height>1){
  const next=document.createElement('canvas');
  next.width=Math.max(1,source.width>>1);
  next.height=Math.max(1,source.height>>1);
  const c=next.getContext('2d');
  c.drawImage(source,0,0,next.width,next.height);
  if(next.width===128){
   c.scale(.125,.125);
   for(const label of labels){
    courtBoard(c,label,true);c.translate(0,128);
   }
  }
  map.mipmaps.push(next);
  source=next;
 }
}

export function courtFace(ctx,w,h){
 ctx.save();
 ctx.scale(w/526,h/128);
 ctx.fillStyle=key;ctx.fillRect(0,0,526,128);
 ctx.fillStyle=ink;ctx.fillRect(0,0,123,128);
 ctx.fillStyle=teal;ctx.fillRect(122,0,2,128);
 surfBall(ctx,62,62,34);
 ctx.font='900 81px '+fonts.title+',sans-serif';
 ctx.textAlign='left';ctx.textBaseline='middle';
 ctx.fillStyle=opal;ctx.fillText('TENNIS',149,59,289);
 ctx.fillStyle=lit;ctx.fillRect(152,102,151,6);
 ctx.fillStyle=teal;
 ctx.font='bold 27px '+fonts.label+',monospace';
 ctx.fillText('01',461,39);ctx.fillText('04',461,86);
 ctx.fillRect(462,61,29,3);
 ctx.restore();
}

// One printed face is an origin (bottom left), then the right
// and up vectors. All of these live on existing surfaces.
export function clubFace(sheet,pages,row,origin,right,up,left=0,width=1024){
 const g=new T.BufferGeometry(),p=[],uv=[];
 for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
  for(let i=0;i<3;i++)p.push(origin[i]+s*right[i]+t*up[i]);
  uv.push((left+2+s*(width-4))/1024,1-(row*128+126-t*124)/(128*pages));
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();
 sheet.push(g);
}

// The number plate doubles as the float line of the club emblem.
// The type runs from the control joint to the two outboard ledgers.
export function waveWorks(c){
 c.save();
 c.fillStyle=key;c.fillRect(0,0,1024,128);
 // Keep the two words together on the long shutter. The vertical
 // jamb and the round crest each have their own clear space.
 c.fillStyle=ink;c.fillRect(664,0,360,128);
 c.fillStyle=teal;c.fillRect(664,0,5,128);
 c.fillStyle=opal;
 c.font='900 112px '+fonts.title+',sans-serif';
 c.textAlign='left';c.textBaseline='middle';
 const word='KEEL CLUB';
 c.save();
 c.translate(27,53);
 c.scale(596/c.measureText(word).width,1);
 c.fillText(word,0,0);
 c.restore();
 c.fillStyle=lit;c.fillRect(30,107,226,5);
 surfBall(c,892,62,51);
 c.restore();
}

export function teeBoards(c){
 c.fillStyle=ink;c.fillRect(0,0,1024,128);
 for(let i=0;i<7;i++){
  const a=144*i;
  c.fillStyle=key;c.fillRect(a+4,5,136,118);
  c.fillStyle=teal;c.fillRect(a+8,8,128,7);
  c.font='900 86px '+fonts.title+',sans-serif';c.fillStyle=opal;
  c.textAlign='center';c.textBaseline='middle';c.fillText('0'+(i+1),a+72,62,116);
  c.fillStyle=teal;c.fillRect(a+18,108,108,3);
  c.fillStyle=lit;c.fillRect(a+18+15*i,104,15,10);
 }
}

// The lamp and the two droplets give the firing direction, including
// on the pair aimed up and down the shorter end of the Loop.
export function jetPlate(c){
 c.fillStyle=ink;c.fillRect(0,0,284,128);
 c.fillStyle=teal;c.fillRect(9,8,266,112);
 c.fillStyle=key;c.fillRect(14,13,256,102);
 c.lineJoin='round';c.lineCap='round';c.lineWidth=8;
 c.strokeStyle=teal;c.beginPath();
 c.moveTo(38,95);c.lineTo(49,95);c.quadraticCurveTo(71,69,93,95);
 c.bezierCurveTo(104,109,121,94,123,92);c.stroke();
 c.strokeStyle=opal;c.lineWidth=11;
 c.beginPath();c.moveTo(36,70);c.lineTo(76,45);c.lineTo(112,43);c.stroke();
 c.lineWidth=7;c.beginPath();c.moveTo(116,33);c.lineTo(116,52);c.stroke();
 c.beginPath();c.moveTo(135,42);c.quadraticCurveTo(184,39,213,76);c.stroke();
 c.strokeStyle=teal;c.beginPath();c.moveTo(136,55);c.quadraticCurveTo(162,56,180,78);c.stroke();
 c.fillStyle=opal;for(const [x,y] of [[223,91],[191,91]]){c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fill();}
 c.fillStyle=lit;c.fillRect(231,29,22,12);
}

// The four ties match those on the rack. Keep the badge legible
// end-on, when the long sign turns away behind a court.
export function tubeMark(c){
 c.save();
 c.fillStyle=key;c.fillRect(0,0,128,128);
 c.translate(64,58);
 c.strokeStyle=teal;c.lineWidth=23;
 c.beginPath();c.arc(0,0,35,0,Math.PI*2);c.stroke();
 c.strokeStyle=opal;c.lineWidth=24;
 for(let i=0;i<4;i++){
  c.beginPath();c.arc(0,0,35,-.81,-.42);c.stroke();c.rotate(Math.PI/2);
 }
 c.lineWidth=7;c.lineCap='round';c.strokeStyle=lit;c.beginPath();
 c.moveTo(-53,41);c.bezierCurveTo(-9,67,-14,21,51,42);c.stroke();
 c.restore();
}
export function dockLabel(c,w,h){
 c.save();c.scale(w/405,h/128);
 c.fillStyle=key;c.fillRect(0,0,405,128);
 tubeMark(c);
 c.textAlign='left';c.textBaseline='middle';
 c.font='700 27px '+fonts.label+',monospace';c.fillStyle=teal;c.fillText('FLOAT THE',139,32);
 c.font='900 52px '+fonts.title+',sans-serif';c.fillStyle=opal;c.fillText('KEEL LOOP',137,75,252);
 c.fillStyle=lit;c.fillRect(140,107,97,6);c.restore();
}
// A small two-colour paperback. The horizon and phase marks stay
// in the blank margin, clear of the crease in the jacket.
export function almanac(c){
 c.save();c.translate(458,0);
 c.fillStyle=ink;c.fillRect(0,0,105,128);
 c.fillStyle=opal;
 c.font='900 29px '+fonts.title+',sans-serif';
 c.textAlign='left';c.textBaseline='middle';c.fillText('TIDES',12,24,84);
 c.fillStyle=teal;c.fillRect(5,94,100,34);
 c.fillStyle=lit;c.beginPath();c.arc(66,79,23,0,2*Math.PI);c.fill();
 c.lineCap='butt';c.lineWidth=6;
 for(let j=0;j<3;j++){
  c.strokeStyle=[opal,teal,ink][j];c.beginPath();
  c.moveTo(4,88+j*10);c.bezierCurveTo(45,63+j*10,54,110+j*10,105,78+j*10);c.stroke();
 }
 c.fillStyle=opal;
 for(let n=0;n<4;n++)c.fillRect(14+8*n,47,3,n%2?4:7);
 c.fillStyle=teal;c.fillRect(5,0,3,128);c.restore();
}

// The left end of the lane board is a section through one curling
// breaker. Its narrow gauge uses the actual length of the wave tank.
export function waveSection(c,w,h,length){
 c.save();
 c.scale(w/684,h/128);
 c.fillStyle=key;c.fillRect(0,0,684,128);
 c.fillStyle=ink;c.fillRect(0,0,119,128);
 c.fillStyle=teal;c.fillRect(117,0,2,128);
 c.fillStyle=opal;
 c.beginPath();c.moveTo(12,83);c.bezierCurveTo(51,83,23,23,75,23);
 c.quadraticCurveTo(101,23,102,53);c.quadraticCurveTo(78,37,67,58);
 c.bezierCurveTo(54,82,98,71,106,93);c.lineTo(79,93);c.closePath();c.fill();
 c.fillStyle=teal;c.beginPath();c.moveTo(13,92);c.bezierCurveTo(62,94,36,52,62,48);
 c.bezierCurveTo(44,73,68,85,104,96);c.lineTo(104,103);c.lineTo(13,103);c.fill();
 c.fillStyle=lit;c.beginPath();c.arc(90,62,7,0,Math.PI*2);c.fill();
 c.font='900 78px '+fonts.title+',sans-serif';c.fillStyle=opal;
 c.textAlign='left';c.textBaseline='middle';
 c.fillText('WAVE LAGOON',141,58,425);
 c.fillStyle=lit;c.fillRect(144,102,153,6);
 c.fillStyle=teal;c.fillRect(586,22,2,85);
 c.textAlign='center';c.font='900 38px '+fonts.title+',sans-serif';c.fillText(String(length),633,47,73);
 c.fillRect(606,71,55,3);c.font='700 22px '+fonts.label+',monospace';c.fillText('M',633,94);
 c.restore();
}

// Print directly on four facets of the 16-sided tower below the
// helix. The end joints and horizontal edge agree with that shell.
export function helixLabel(signs,rows,x,y,z,side){
 const off=side<0?0:192;
 const meridian=side>0?10:14;
 const p=(i)=>{
  const t=(meridian-2+i)*Math.PI/8;
  return [x+1.006*Math.sin(t),y+.79,z+1.006*Math.cos(t)];
 };
 for(let i=0;i<4;i++){
  const a=p(i),b=p(i+1);
  clubFace(signs,rows,rows-2,a,[b[0]-a[0],0,b[2]-a[2]],[0,1.132,0],off+4+46*i-2,50);
 }
 if(side>0)clubFace(signs,rows,rows-2,
  [x+2.62,y+4.6/28+.004,z+.046],[-.54,0,.029],[.014,0,.32],384,214);
}

// The line taken by the two flumes loops around the hub of the
// slide mark. The number and rise can be read as you pass.
export function towerNames(c){
 for(let i=0;i<2;i++){
  c.save();c.translate(192*i,0);
  c.fillStyle=ink;c.fillRect(0,0,192,128);
  c.fillStyle=teal;c.fillRect(0,5,192,4);
  c.fillStyle=key;c.fillRect(0,14,192,81);
  c.lineWidth=6;c.lineCap='round';c.strokeStyle=teal;
  c.beginPath();c.moveTo(12,82);c.lineTo(42,82);
  c.bezierCurveTo(71,82,71,66,37,63);c.bezierCurveTo(6,58,6,40,45,42);c.stroke();
  c.strokeStyle=lit;c.beginPath();c.moveTo(25,25);
  c.bezierCurveTo(72,25,73,47,37,48);c.bezierCurveTo(22,49,15,58,20,69);c.stroke();
  c.fillStyle=opal;c.font='900 77px '+fonts.title+',sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillText('0'+(i+1),123,54,98);
  c.font='800 21px '+fonts.title+',sans-serif';c.fillText('SLIDES',57,108,87);
  c.font='700 15px '+fonts.label+',monospace';c.fillStyle=teal;c.fillText('4.6 M',145,108);
  c.restore();
 }
 // A hand-lettered strip of masking tape on the bottom tread.
 c.save();c.translate(384,0);
 c.fillStyle=opal;c.fillRect(0,0,214,128);
 c.fillStyle=paint.paper;c.fillRect(6,5,203,117);
 c.translate(108,62);c.rotate(-.035);
 c.fillStyle=ink;c.font='800 28px '+fonts.title+',sans-serif';
 c.textAlign='center';c.textBaseline='middle';c.fillText('MIND THE',1,-25,173);
 c.lineCap='round';c.lineJoin='round';c.lineWidth=5;c.strokeStyle=ink;
 c.beginPath();
 c.moveTo(-42,6);c.bezierCurveTo(-57,-1,-85,18,-58,21);
 c.bezierCurveTo(-33,22,-66,47,-78,34);
 c.moveTo(-31,4);c.lineTo(0,2);c.moveTo(-16,4);c.lineTo(-23,40);
 c.moveTo(36,3);c.lineTo(14,4);c.lineTo(7,38);c.lineTo(31,36);
 c.moveTo(12,21);c.lineTo(28,20);c.moveTo(46,39);c.lineTo(51,4);
 c.bezierCurveTo(87,-4,81,25,49,23);c.stroke();
 c.fillStyle=teal;c.fillRect(-110,-39,15,52);c.fillRect(87,-10,15,42);
 c.restore();
}

// A practice card for the sixth mat. Pencil ticks in three
// columns match the colours on the tee. Room for one last round.
export function rangeSlip(c){
 c.save();c.translate(582,0);
 c.fillStyle=opal;c.fillRect(0,0,195,128);
 c.fillStyle=teal;c.fillRect(8,7,179,32);
 c.fillStyle=ink;c.textAlign='left';c.textBaseline='middle';
 c.font='900 23px '+fonts.title+',sans-serif';c.fillText('PRACTICE',15,23,108);
 c.fillRect(133,7,54,32);c.fillStyle=opal;c.fillText('06',148,23);
 c.fillStyle=teal;
 for(const x of [68,127])c.fillRect(x,42,2,74);
 for(const y of [75,109])c.fillRect(9,y,179,2);
 c.strokeStyle=ink;c.lineCap='round';c.lineWidth=4;
 for(const [a,b,m] of [[19,50,4],[35,55,6],[52,52,5],[79,52,3],[96,49,5],[142,53,4],[20,86,4],[40,85,5],[82,83,5]]){
  c.beginPath();c.moveTo(a,b+9);c.lineTo(a+m,b+15);c.lineTo(a+13,b);c.stroke();
 }
 c.strokeStyle=lit;c.lineWidth=3;c.beginPath();
 c.ellipse(157,60,25,14,-.075,0,Math.PI*2);c.stroke();c.restore();
}

// One little chalkboard, with a lime wheel and two hand-drawn
// mint leaves. The second line is written up the board at a slant.
export function fizz(c){
 c.save();c.translate(610,0);c.fillStyle=ink;c.fillRect(0,0,171,128);
 c.textAlign='center';c.textBaseline='middle';
 c.fillStyle=teal;c.font='800 18px '+fonts.label+',monospace';
 c.fillText('TODAY',84,19);
 c.fillStyle=opal;c.font='900 40px '+fonts.title+',sans-serif';
 c.fillText('LIME',63,56,99);
 c.strokeStyle=teal;c.lineWidth=3;
 c.beginPath();c.arc(135,57,17,0,Math.PI*2);c.moveTo(118,57);c.lineTo(152,57);
 c.moveTo(134,40);c.lineTo(134,74);c.stroke();
 c.strokeStyle=opal;c.translate(16,91);c.rotate(-.07);
 c.lineJoin='round';c.lineCap='round';
 c.beginPath();c.moveTo(1,13);c.lineTo(19,13);c.moveTo(11,4);c.lineTo(9,22);
 c.moveTo(33,26);c.lineTo(40,0);c.lineTo(47,17);c.lineTo(62,0);c.lineTo(55,27);
 c.moveTo(73,0);c.lineTo(68,26);c.moveTo(81,27);c.lineTo(88,0);
 c.lineTo(98,26);c.lineTo(104,0);c.moveTo(113,2);c.lineTo(140,0);
 c.moveTo(126,2);c.lineTo(120,27);c.stroke();
 c.restore();
}

// The chalk X and O on the apron are repeated on the end of the
// scoreboard. The eight and seven include the strokes across the fours.
export function courtIndex(c,w,h,sand){
 c.save();
 const width=sand?470:675;
 c.scale(w/width,h/(sand?214:128));
 c.fillStyle=key;c.fillRect(0,0,width,128);
 c.fillStyle=ink;c.fillRect(0,0,122,128);
 c.fillStyle=teal;c.fillRect(120,0,2,128);
 c.textAlign='left';c.textBaseline='middle';
 c.fillStyle=opal;
 if(sand){
  // Carry the type in the upper half, clear of the pitch fence.
  // A low tide line keeps the way to the sand visible on the run.
  c.fillStyle=key;c.fillRect(0,120,470,94);
  c.fillStyle=teal;
  c.beginPath();c.moveTo(0,161);c.bezierCurveTo(107,93,271,217,467,133);
  c.lineTo(470,154);c.bezierCurveTo(314,221,149,121,0,193);c.closePath();c.fill();
  c.fillStyle=ink;c.fillRect(0,0,122,214);
  c.fillStyle=teal;c.fillRect(120,0,2,214);
  c.save();c.translate(0,27);c.fillStyle=opal;
  // A folded canopy with a single bent spoke and a strip of sea.
  c.beginPath();c.moveTo(18,58);c.bezierCurveTo(25,5,91,8,104,43);
  c.quadraticCurveTo(91,39,86,49);c.quadraticCurveTo(70,46,58,54);
  c.quadraticCurveTo(39,49,32,56);c.closePath();c.fill();
  c.save();c.translate(58,44);c.rotate(-.21);c.fillRect(-3,0,6,51);c.restore();
  c.fillStyle=teal;c.fillRect(18,88,89,6);c.fillRect(41,102,38,4);
  c.fillStyle=lit;c.beginPath();c.arc(27,77,6,0,2*Math.PI);c.fill();
  c.restore();c.fillStyle=opal;c.font='900 81px '+fonts.title+',sans-serif';c.fillText('BEACH',146,48,298);
  c.fillStyle=lit;c.fillRect(148,96,138,9);
 }else{
  c.beginPath();c.arc(62,60,40,0,2*Math.PI);c.fill();
  c.strokeStyle=ink;c.lineWidth=5;c.beginPath();
  c.moveTo(46,20);c.lineTo(78,100);c.moveTo(22,76);c.lineTo(102,44);
  c.moveTo(29,31);c.bezierCurveTo(46,40,47,74,36,93);
  c.moveTo(91,28);c.bezierCurveTo(79,51,91,84,100,89);c.stroke();
  c.fillStyle=teal;c.fillRect(29,106,67,4);
  c.fillStyle=opal;c.font='900 78px '+fonts.title+',sans-serif';c.fillText('BASKETBALL',143,59,396);
  c.fillStyle=lit;c.fillRect(145,102,174,6);
  c.fillStyle=ink;c.fillRect(557,0,118,128);
  c.textAlign='right';c.fillStyle=teal;c.font='bold 22px '+fonts.label+',monospace';
  c.fillText('X',589,40);c.fillText('O',589,90);
  c.fillRect(570,63,88,3);
  c.fillStyle=opal;c.font='900 40px '+fonts.title+',sans-serif';
  c.fillText('07',654,40);c.fillText('08',654,91);
 }
 c.restore();
}
// Citrus slice and the short order on the table by the falls.
export function soda(c){
 c.save();c.translate(800,0);c.fillStyle=ink;c.fillRect(0,0,109,128);
 c.fillStyle=opal;c.fillRect(5,5,99,118);
 c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='900 32px '+fonts.title+',sans-serif';
 c.fillText('LIME',54,30,86);
 c.fillStyle=teal;c.beginPath();c.arc(54,59,39,0,Math.PI);c.fill();
 c.strokeStyle=opal;c.lineWidth=3;
 for(let k=1;k<6;k++){
  c.beginPath();c.moveTo(54,59);c.lineTo(54+36*Math.cos(k*.524),59+36*Math.sin(k*.524));c.stroke();
 }
 c.font='900 19px '+fonts.label+',monospace';c.fillStyle=ink;c.fillText('SODA',54,111);
 c.fillStyle=lit;c.fillRect(16,49,76,6);c.restore();
}

// A morning leaf left on the clip at the lift-side bench.
export function register(c){
 c.save();c.translate(924,0);
 c.fillStyle=opal;c.fillRect(0,0,96,128);
 c.fillStyle=ink;c.fillRect(4,14,88,27);
 c.textBaseline='middle';c.textAlign='left';
 c.font='900 17px '+fonts.title+',sans-serif';c.fillStyle=opal;
 c.fillText('COURTS',8,28,78);
 c.fillStyle=teal;c.fillRect(5,42,86,4);
 c.font='bold 13px '+fonts.label+',monospace';
 for(const [i,h] of ['08:30','09:00','09:30','10:00'].entries()){
  const y=55+18*i;
  c.fillStyle=ink;c.fillText(h,7,y,44);
  c.fillStyle=teal;c.fillRect(6,y+8,83,1);
 }
 c.fillStyle=ink;c.rotate(-.047);c.font='italic bold 14px '+fonts.body+',sans-serif';
 c.fillText('S.J.',54,59);c.fillText('M.',58,77);
 c.strokeStyle=ink;c.lineWidth=2;
 c.beginPath();c.moveTo(58,95);c.lineTo(62,99);c.lineTo(73,87);c.stroke();
 c.restore();
}
// One grease-pencil maintenance ticket on the lagoon bridge.
export function purged(c){
 c.save();c.translate(807,0);
 c.fillStyle=ink;c.fillRect(0,0,204,128);
 c.fillStyle=opal;c.fillRect(5,5,194,118);
 c.fillStyle=teal;c.fillRect(9,8,31,112);
 c.fillStyle=key;c.textAlign='center';c.textBaseline='middle';
 c.font='900 22px '+fonts.title+',sans-serif';c.fillText('LOOP   /   03',117,28,136);
 c.fillRect(53,44,132,3);
 c.translate(118,70);c.rotate(-.045);
 c.font='italic 700 30px '+fonts.body+',sans-serif';c.fillText('Purged',0,1,120);
 c.font='italic 700 16px '+fonts.body+',sans-serif';c.fillText('S. 2',-41,29);
 c.strokeStyle=ink;c.lineWidth=5;c.beginPath();
 c.moveTo(14,26);c.lineTo(28,36);c.lineTo(52,14);c.stroke();
 c.restore();
}
