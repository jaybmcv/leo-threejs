import * as T from 'three';
import {paint as p} from '../album.js';

// The two faces are visible through the glazing and half of the landing
// bases have opposite handedness. Keep the call and deck numbers on their
// live displays. Draw the shutter itself with reversible navigation marks.
function landingLeaf(){
 const panel=document.createElement('canvas');
 panel.width=1024;panel.height=1792;
 const g=panel.getContext('2d');
 function slab(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
 function path(c,poly){
  g.beginPath();
  for(let i=0;i<poly.length;i+=2)g.lineTo(poly[i],poly[i+1]);
  g.closePath();g.fillStyle=c;g.fill();
 }
 function disc(c,x,y,r){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();}
 function bolt(x,y){
  disc(p.ink,x,y,10);disc(p.porcelain,x,y,6);
  slab(p.ink,x-6,y-2,12,4);
 }
 // Recessed, rolled edges. The leading edge of each blade nests
 // underneath the one above it, leaving just one dark contact line.
 g.translate(512,640);
 slab(p.ocean,-512,-640,1024,1280);
 for(const s of [-1,1]){
  g.save();g.scale(s,s);
  path(p.lavender,[-478,-640,478,-640,478,-590,0,1,-478,-596]);
  path(p.paper,[-419,-616,423,-616,423,-543,0,-13,-419,-535]);
  path(p.key,[-507,-639,507,-639,507,-572,351,-572,316,-538,-303,-538,-336,-572,-507,-572]);
  slab(p.ink,-283,-579,566,9);
  slab(p.sky,-281,-570,562,7);
  for(const x of [-297,297])bolt(x,-588);
  slab(p.ocean,-239,-512,478,4);
  for(let x=-178;x<=178;x+=32)slab(p.ocean,x,-493,15,6);
  // A pair of etched chevrons indicates the two directions.
  path(p.ink,[-107,-366,0,-450,107,-366,107,-330,0,-413,-107,-330]);
  path(p.teal,[-78,-320,0,-381,78,-320,78,-284,0,-345,-78,-284]);
  // Fixed jamb rails conceal the pin and limit switch recesses.
  path(p.ink,[0,0,512,-640,512,640]);
  path(p.porcelain,[18,-7,453,-546,453,550,18,9]);
  path(p.paper,[71,7,451,7,451,510,404,458,386,456]);
  path(p.lavender,[37,-26,448,-532,448,-473,419,-487,119,-119]);
  path(p.key,[464,-581,504,-638,504,637,464,580,464,317,433,283,433,-287,464,-312]);
  slab(p.sky,475,-538,8,1081);
  slab(p.ink,448,-225,16,450);
  slab(p.teal,450,-208,10,416);
  slab(p.ink,17,-6,459,12);
  slab(p.sky,198,6,244,8);
  for(const y of [-1,1]){
   g.save();g.scale(1,y);
   path(p.ink,[213,15,421,15,421,92,392,123,306,123,289,108,213,108]);
   path(p.sky,[217,20,417,20,417,89,390,118,310,118,291,103,217,103]);
   path(p.ocean,[217,20,417,20,417,46,217,46]);
   slab(p.porcelain,228,31,156,6);
   bolt(388,73);
   for(let x=235;x<302;x+=17)slab(p.ink,x,58,7,25);
   g.restore();
  }
  g.restore();
 }
 disc(p.ink,0,0,198);disc(p.ocean,0,0,190);disc(p.ink,0,0,154);
 disc(p.teal,0,0,146);disc(p.ink,0,0,124);
 disc(p.key,0,0,114);
 for(let i=0;i<12;i++){
  g.save();g.rotate((i+.5)*Math.PI/6);
  if(i%3===0)bolt(0,170);
  else slab(p.sky,-3,162,6,17);
  g.restore();
 }
 // The seal splits across all six blades. Keep it legible even
 // when looking back at it through the lift car's inner shutter.
 for(let s of [-1,1]){
  g.save();g.scale(s,s);
  path(p.frost,[-53,-42,0,-89,53,-42,33,-26,0,-56,-33,-26]);
  slab(p.ink,119,-3,80,6);g.rotate(Math.atan(1.25));slab(p.ink,119,-4,81,8);
  g.rotate(-2*Math.atan(1.25));slab(p.ink,119,-4,81,8);g.restore();
 }
 // One reset tab, with the paint rubbed away beside the thumb recess.
 slab(p.ink,346,163,52,97);slab(p.key,341,162,52,91);
 slab(p.sky,345,166,5,87);slab(p.orange,351,186,35,47);
 slab(p.ochre,351,186,35,6);slab(p.porcelain,323,205,6,30);
 // The freight shutter is more than twice as wide as the passenger
 // one. Its seams still meet at the blade pivots. Four capture shoes
 // flank the large case pictogram, readable from both sides of a landing.
 g.resetTransform();
 g.translate(512,1536);
 slab(p.key,-512,-256,1024,512);
 for(const s of [-1,1]){
  g.save();g.scale(s,s);
  path(p.ocean,[-505,-232,505,-232,474,-195,400,-195,0,0,-408,-195,-474,-195]);
  path(p.porcelain,[-409,-204,409,-204,0,-6]);
  path(p.paper,[0,-32,334,-191,-408,-191,-334,-182]);
  slab(p.key,-384,-215,768,22);
  slab(p.teal,-247,-202,494,6);
  path(p.ink,[0,0,511,-244,511,244]);
  path(p.sky,[49,0,472,-205,472,205]);
  path(p.paper,[32,-4,460,-204,460,-4]);
  path(p.porcelain,[32,4,460,204,460,4]);
  path(p.ink,[388,-164,405,-182,496,-182,496,182,405,182,388,164]);
  slab(p.ocean,401,-161,83,322);slab(p.sky,412,-149,7,294);
  slab(p.ink,130,-4,313,8);
  for(const v of [-1,1]){
   g.save();g.scale(1,v);
   path(p.ink,[246,5,418,5,418,102,346,102,246,57]);
   path(p.ocean,[255,9,412,9,412,94,348,94,255,51]);
   for(let j=0;j<5;j++)path(p.ochre,[273+j*24,16,286+j*24,16,270+j*24,40,257+j*24,40]);
   slab(p.sky,338,54,32,7);
   bolt(391,71);
   g.restore();
  }
  slab(p.sky,-334,-217,668,5);
  g.restore();
 }
 disc(p.ink,0,0,127);disc(p.sky,0,0,119);disc(p.key,0,0,110);
 path(p.ochre,[0,-71,68,-39,0,-9,-68,-39]);
 path(p.paper,[-68,-29,-6,1,-6,72,-68,42]);
 path(p.porcelain,[6,1,68,-29,68,42,6,72]);
 path(p.key,[-33,-58,28,-28,28,16,40,11,40,-31,-22,-63]);
 for(const s of [-1,1]){
  g.save();g.scale(s,s);
  path(p.teal,[-56,-149,0,-186,56,-149,56,-135,0,-170,-56,-135]);
  bolt(164,39);bolt(164,-39);g.restore();
 }
 slab(p.key,430,27,34,56);slab(p.orange,436,34,22,31);slab(p.ochre,436,34,22,4);
 return panel;
}
export function shutterMaterial(){
 const map=new T.CanvasTexture(landingLeaf());
 map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({name:'Lift_door',map,side:T.DoubleSide,toneMapped:false});
}

// Project while each blade is still local to its hinge. Its UVs then
// follow the moving blade, the closed snapshot and the stop batches.
export function etchShutter(leaf,mid,width,height){
 const {position,normal}=leaf.attributes;
 const freight=width>4,top=freight?1292:8,span=freight?488:1264;
 const uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
 for(let i=0;i<position.count;i++){
  if(Math.abs(normal.getZ(i))<.5)uv.setXY(i,.004,.5);
  else {
   const v=(position.getY(i)+mid[1])/height;
   uv.setXY(i,.5+.992*(position.getX(i)+mid[0])/width,1-(top+(1-v)*span)/1792);
  }
 }
 leaf.setAttribute('uv',uv);
}
