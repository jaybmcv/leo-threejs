import {paint} from '../album.js';

// Canvases for the atrium's day/night light (atrium-mood.js). They live with the walk rather than beside
// paintDaylightSky (src/v2/atrium-daylight.js) because they are made in the page from what it loaded: the prepared
// atrium geometry and its authored sky stay exactly as built.

// Concept C's dusk, made from the day sky itself so its clouds stay where they are: lavender over most of the panel,
// turning rose and then peach over the last stretch toward the bow (the panel runs aft to bow along u), so from the
// floor looking forward it reads purple overhead to peach at the far end. The day picture's light and shade are
// recoloured, then mostly covered by the same gradient: concept C's sky is a smooth wash with only a trace of cloud.
// Blend modes only, which every browser canvas has.
export function paintDuskSky(c,day){
 const W=day.width||day.naturalWidth,H=day.height||day.naturalHeight;c.width=W;c.height=H;
 const g=c.getContext('2d');g.drawImage(day,0,0,W,H);
 const along=g.createLinearGradient(0,0,W,0);
 for(const[at,col]of[[0,'#7c72c8'],[.7,'#9282d4'],[.86,'#e094b4'],[.95,'#f6aa92'],[1,'#fabc8c']])along.addColorStop(at,col);
 g.fillStyle=along;g.globalCompositeOperation='color';g.fillRect(0,0,W,H);
 g.globalCompositeOperation='source-over';g.globalAlpha=.7;g.fillRect(0,0,W,H);g.globalAlpha=1;return c;
}

// The twelve brass stays around the promenade lights support a round
// diffuser. Their shoes face the path. Cut the paper at the back of the
// shoe (.21 m from the post) and leave the edge inlay legible through it.
export function paintLampPool(c){
 const S=160;c.width=S;c.height=S;
 const g=c.getContext('2d');
 g.save();
 g.translate(80,80);
 g.beginPath();g.rect(-80,-15,160,95);g.clip();
 g.fillStyle=paint.chalk;
 g.beginPath();g.arc(0,0,77,0,2*Math.PI);g.fill();
 // The uprights mask a little of the light at the outside edge.
 for(let i=0;i<6;i++){
  g.rotate(Math.PI/6);
  g.clearRect(55,-1.55,24,3.1);
 }
 g.restore();
 g.clearRect(0,103,S,14);
 g.fillStyle=paint.lavender;
 g.beginPath();g.arc(80,83,18,0,2*Math.PI);g.fill();
 return c;
}

// The prepared ten-sided pressings already have the right location,
// outer diameter and UVs. Keep the thin lip and the two fixing ears
// inside their edge. From afar they resolve into a single solid pearl.
export function paintDownlightPool(c){
 const S=128;c.width=S;c.height=S;
 const g=c.getContext('2d');
 const lensDisc=(colour,x,y,r)=>{
  g.fillStyle=colour;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
 };
 g.fillStyle=paint.ink;g.fillRect(0,0,S,S);
 lensDisc(paint.sky,64,64,57);
 lensDisc(paint.ink,64,64,49);
 lensDisc(paint.chalk,64,64,44);
 for(const x of [12,116]){
  lensDisc(paint.ink,x,64,9);
  lensDisc(paint.paper,x,64,4);
 }
 return c;
}
