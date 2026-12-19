import * as T from 'three';
import {ATRIUM_BOULEVARD_TREES,ATRIUM_PROMENADE_LAMPS,ATRIUM_LAKE_BRIDGE} from '../plan/atrium-v2.js';
import {albumKit} from '../walk/album-kit.js';
import {paint,fonts} from '../album.js';

function chart(){
 const c=document.createElement('canvas');c.width=c.height=globalThis.LEO_WALK_PHONE?512:1024;
 const g=c.getContext('2d');g.scale(c.width/2048,c.height/2048);
 g.fillStyle='white';g.fillRect(0,0,2048,2048);
 g.fillStyle=paint.key;g.fillRect(0,0,2048,1030);
 g.fillStyle=paint.frost;g.font='bold 88px '+fonts.label;g.fillText('06   /   REFLECTION LAKE',86,137);
 g.fillStyle=paint.teal;g.fillRect(91,234,1848,229);
 g.fillStyle=paint.key;
 for(let i=0;i<3;i++)g.fillRect(91,244+69*i,330-i*70,31);
 g.fillStyle=paint.paper;g.fillRect(982,216,65,343);
 g.font='bold 76px '+fonts.label;g.fillText('BRIDGE',868,645);
 g.fillStyle=paint.lit;g.beginPath();g.arc(122,508,44,0,7);g.fill();
 g.fillStyle=paint.paper;g.font='bold 169px '+fonts.title;g.fillText('PROMENADE',87,914,1460);g.fillText('→',1685,918);
 g.fillStyle=paint.ocean;g.fillRect(0,1100,2048,455);
 g.fillStyle=paint.frost;g.font='bold 228px '+fonts.label;g.fillText('06   /   LAKE',110,1418);
 for(let i=0;i<9;i++){g.fillStyle=i===7?paint.lit:paint.teal;g.fillRect(213*i+80,1600,150,i===7?360:225);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

export function quayFittings(layout){
 const y=layout.decks[5].y;
 const {box,add,label,finish}=albumKit(y,chart());
 const horizontal=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
 for(const {x,z} of ATRIUM_BOULEVARD_TREES){
  const side=Math.sign(z);
  // The planted pair is 4.8 x 1.1. Wrap the existing bookends and lip.
  for(const end of [-1,1]){
   box(x+end*2.396,.24,z,.17,.419,1.21,'ocean',.034,true);
   box(x+end*2.403,.349,z,.187,.062,1.225,'teal');
  }
  box(x,.262,z-side*.604,4.68,.385,.055,'paper',0,true);
  box(x,.09,z-side*.618,4.7,.086,.059,'key');
  label([0,1100,2048,455],x,.293,z-side*.638,1.22,.258,side>0?Math.PI:0);
  // Single polygon per crown in the lee of the tree, cut off at the curb.
  const shade=new T.Shape();
  for(let j=0;j<24;j++){
   const a=j*Math.PI/12,r=1+.12*Math.cos(5*a+x);
   const u=2.02*r*Math.cos(a)-.57,v=side*Math.max(-.39,1.27+1.78*r*Math.sin(a));
   if(j===0)shade.moveTo(u,v);else shade.lineTo(u,v);
  }
  shade.closePath();add(new T.ShapeGeometry(shade),x,.021,z,'lavender',false,horizontal);
 }
 for(const {x,z} of ATRIUM_PROMENADE_LAMPS){
  box(x,.18,z,.26,.35,.26,'ocean',.032,true);
  box(x,.24,z,.27,.047,.27,'teal');
  if(x===6){
   // Map head on the existing post. Leave the diffuser exposed beneath it.
   box(x,1.098,z,.101,.42,.092,'key');
   box(x,1.575,z,.117,.59,1.18,'ocean',.044,true);
   for(const side of [-1,1])label([0,0,2048,1024],x+side*.063,1.575,z,1.12,.554,side*Math.PI/2);
  }
 }
 const {rise,bounds:[left,right,start,end]}=ATRIUM_LAKE_BRIDGE;
 for(const x of [left,right]){
  box(x,rise,(start+end)/2,.12,.059,end-start,'key');
  for(let z=end-2;z>start;z-=5)box(x,rise+.031,z,.121,.015,.66,'frost');
 }
 for(let x=-90;x<=116;x+=12){
  for(const s of [-1,1])box(x,.021,1.49*s,.76,.009,.13,'teal');
 }
 return finish();
}
