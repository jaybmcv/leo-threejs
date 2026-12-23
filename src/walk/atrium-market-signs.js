// Enamel shop fronts in the Deck 6 arcade. Read the product from the
// crossing, then the name. Keep the bronze arch and the dark field of
// the original stalls. The lights above the shelf are the bright edge.
import {paint,fonts} from '../album.js';

function trade(g,name,paper,ink){
 const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();};
 const ellipse=(x,y,w,h,a,c)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();};
 const draw=(c,width,...pts)=>{
  g.beginPath();g.moveTo(...pts[0]);
  for(const p of pts.slice(1)){
   if(p.length===2)g.lineTo(...p);
   else if(p.length===4)g.quadraticCurveTo(...p);
   else g.bezierCurveTo(...p);
  }
  if(width){g.strokeStyle=c;g.lineWidth=width;g.stroke();}
  else{g.closePath();g.fillStyle=c;g.fill();}
 };
 const rim=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,Math.min(5,h/2));g.fill();};
 const steam=(x,y)=>draw(paper,6,[x,y],[x-17,y-13,x+12,y-19,x-1,y-34]);
 const sprig=(x,y,a)=>{
  g.save();g.translate(x,y);g.rotate(a);
  draw(paper,0,[0,0],[-23,-14,-16,-36,1,-48],[17,-36,22,-14,0,0]);
  draw(ink,4,[0,-3],[0,-27]);g.restore();
 };
 g.lineJoin='round';g.lineCap='round';
 if(name==='BAKERY'||name==='BREAD'){
  if(name==='BAKERY'){
   draw(paper,0,[-50,25],[-50,-33,-18,-35,0,-35],[24,-35,50,-25,50,25]);
   for(const x of [-20,0,20])draw(ink,6,[x-2,-38],[x+9,-25,x+7,-14]);
   rim(-47,31,94,7,paper);
  }else{
   g.rotate(-.62);g.fillStyle=paper;
   g.beginPath();g.roundRect(-55,-21,110,42,21);g.fill();
   for(const x of [-27,-5,17])draw(ink,6,[x+7,-24],[x-8,-10,x-1,3]);
  }
 }else if(name==='TEA'||name==='COFFEE'){
  if(name==='TEA'){
   ellipse(0,12,32,27,0,paper);
   draw(paper,0,[-25,0],[-50,-10],[-37,16],[-26,20]);
   draw(paper,7,[29,-3],[59,-20,48,26,27,21]);
   rim(-22,-19,44,6,paper);circle(0,-25,6,paper);
   sprig(-22,-13,-.47);
  }else{
   rim(-44,35,79,7,paper);
   draw(paper,8,[24,-1],[62,-9,49,24,25,19]);
   draw(paper,0,[-42,-5],[29,-5],[27,29,7,29],[-20,29],[-38,28,-42,-5]);
   steam(-19,-14);steam(4,-14);
  }
 }else if(name==='NOODLES'||name==='SOUP'){
  rim(-52,-1,104,8,paper);
  draw(paper,0,[-49,12],[47,12],[31,51,-32,51,-49,12]);rim(-22,39,44,6,paper);
  if(name==='SOUP'){steam(-16,-11);steam(13,-11);}
  else{
   draw(paper,6,[-16,-30],[35,-48]);draw(paper,6,[-21,-19],[46,-34]);
   for(const x of [-16,-5,6])draw(paper,5,[x,-6],[x-4,-12,x+6,-16,x,-29]);
  }
 }else if(name==='JUICE'||name==='FRUIT'){
  if(name==='JUICE'){
   draw(paper,0,[-35,-28],[29,-28],[20,47],[-25,47]);
   draw(ink,8,[-24,-17],[18,-17]);draw(paper,6,[6,-28],[13,-49],[28,-46]);
   circle(-23,1,19,paper);circle(-23,1,13,ink);circle(-23,1,7,paper);
  }else{
   circle(-6,9,38,paper);draw(ink,7,[-29,6],[-26,-8,-15,-11]);
   ellipse(15,-36,25,11,-.54,paper);
  }
 }else if(name==='SEED EXCHANGE'||name==='GREENS'||name==='FLOWERS'){
  if(name==='FLOWERS'){
   for(let i=0;i<6;i++)circle(26*Math.sin(i*Math.PI/3),26*Math.cos(i*Math.PI/3),18,paper);
   circle(0,0,17,ink);circle(0,0,8,paper);
  }else{
   const y=name==='GREENS'?10:-3;
   sprig(0,y,.1);sprig(-6,y+8,-1);sprig(5,y+10,1);
   draw(paper,7,[0,y-5],[0,y+26]);
   if(name==='SEED EXCHANGE')ellipse(0,31,19,11,-.43,paper);
  }
 }else if(name==='FRESH MEALS'){
  rim(-49,28,98,8,paper);circle(0,-29,8,paper);
  draw(paper,0,[-43,20],[-42,-34,41,-34,43,20]);draw(ink,6,[-27,10],[-23,-3,-13,-4]);
 }else if(name==='SPICES'){
  draw(paper,13,[10,-1],[36,-39]);rim(-47,-6,88,10,paper);
  draw(paper,0,[-41,10],[35,10],[32,38,-31,43,-41,10]);
  rim(-30,37,54,7,paper);circle(-16,-25,7,paper);circle(-33,-16,4,paper);
 }else{
  rim(-29,-40,58,12,paper);rim(-34,-23,68,65,paper);
  rim(-27,-7,54,30,ink);ellipse(0,8,12,6,-.53,paper);
 }
}

// The painted fascia has a broad trade colour. The pin and the
// corner return belong to the bronze frame and line up on both faces.
export function shopSign(g,name){
 const green=/GREENS|FLOWERS|TEA|SEED/.test(name);
 const oven=/BREAD|BAKERY|COFFEE/.test(name);
 const hearth=/NOODLES|SOUP|SPICES/.test(name);
 const pigment=green?paint.pine:oven?paint.walnut:hearth?paint.claret:paint.ocean;
 const light=green?paint.celadon:oven?paint.chalk:hearth?paint.ochre:paint.frost;
 g.save();
 g.fillStyle=paint.ink;g.fillRect(0,0,1024,208);
 g.beginPath();g.moveTo(46,11);g.lineTo(976,11);
 g.quadraticCurveTo(978,35,1007,36);
 g.lineTo(1007,172);g.quadraticCurveTo(978,173,976,197);g.lineTo(46,197);
 g.quadraticCurveTo(45,173,17,172);g.lineTo(17,36);
 g.quadraticCurveTo(45,35,46,11);
 g.fillStyle=pigment;g.fill();g.lineWidth=4;g.strokeStyle=paint.sand;g.stroke();
 g.save();g.translate(121,104);
 g.beginPath();g.arc(0,0,75,0,Math.PI*2);
 g.strokeStyle=paint.ink;g.lineWidth=6;g.stroke();g.fillStyle=light;g.fill();
 trade(g,name,paint.ink,light);g.restore();
 g.font='900 124px '+fonts.title;g.textAlign='center';g.textBaseline='middle';
 g.fillStyle=paint.chalk;
 const length=Math.min(714,g.measureText(name).width);
 g.fillText(name,591,110,714);
 for(const p of [-1,1]){
  const u=591+p*(length/2+31),w=Math.max(0,337-length/2);
  if(w>16){
   g.fillStyle=paint.sand;g.fillRect(u,102,p*w,5);
   g.beginPath();g.arc(u,104,6,0,Math.PI*2);g.fill();
  }
 }
 g.restore();
}

// Last tray of the lunch service. Everything is on the chalk rail
// or hooked over the edge of the existing counter. The two end cells
// of the twelve/fourteen-shop atlas are free in either season.
export function lunchCount(g){
 g.save();g.translate(2048,624);
 g.fillStyle=paint.ink;g.fillRect(0,0,704,208);
 g.fillStyle=paint.weft;g.fillRect(9,9,686,190);
 g.fillStyle=paint.current;g.fillRect(12,17,676,5);
 g.save();g.translate(110,109);g.rotate(-.08);g.scale(1.33,1.33);
 trade(g,'NOODLES',paint.chalk,paint.weft);g.restore();
 g.lineCap='round';g.strokeStyle=paint.chalk;g.lineWidth=7;
 function stroke(...pts){
  g.beginPath();g.moveTo(...pts[0]);
  for(const p of pts.slice(1)){
   if(p.length===2)g.lineTo(...p);
   else g.quadraticCurveTo(...p);
  }
  g.stroke();
 }
 // Two groups of five and two singles, cancelled as the bowls go.
 for(let i=0;i<10;i++){
  const x=226+21*i+Math.floor(i/4)*23;
  stroke([x,84+i%3*4],[x-5+i%2*6,127],[x-4,148-i%3*3]);
 }
 g.strokeStyle=paint.mint;stroke([207,132],[299,94]);stroke([316,134],[409,88]);
 g.fillStyle=paint.chalk;g.font='700 33px '+fonts.label;
 g.fillText('LUNCH   /   15',214,65);
 // The order slip hangs from the right brass clip. Three left.
 g.translate(572,108);g.rotate(-.088);
 g.fillStyle=paint.ink;g.fillRect(-62,-68,151,148);
 g.fillStyle=paint.paper;g.fillRect(-68,-74,149,148);
 g.fillStyle=paint.fawn;g.beginPath();g.moveTo(51,74);g.lineTo(51,48);g.lineTo(81,48);g.fill();
 g.strokeStyle=paint.ink;g.lineWidth=8;
 stroke([-30,-38],[52,-66,3,-13],[57,-14,11,18],[-9,24,-29,15]);
 g.fillStyle=paint.ink;g.font='900 36px '+fonts.title;g.fillText('LEFT',-42,58,99);
 g.fillStyle=paint.orange;g.fillRect(-17,-88,45,32);
 g.fillStyle=paint.ink;g.fillRect(-5,-85,22,11);g.restore();
}
