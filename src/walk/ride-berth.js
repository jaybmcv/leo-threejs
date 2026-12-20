import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {albumKit} from './album-kit.js';
import {BALL} from './hamster-ball.js';

// The two tab labels on the home ring fit below the chart. Leave the
// solid swatch at the extreme right of the sheet clear.
export function berthPrint(g){
 g.save();
 g.fillStyle=p.key;g.fillRect(0,1888,1590,160);
 g.strokeStyle=p.teal;g.lineWidth=14;
 g.beginPath();g.arc(108,1968,54,0,2*Math.PI);g.stroke();
 g.beginPath();g.ellipse(108,1968,25,54,0,0,2*Math.PI);g.stroke();
 g.font='800 124px '+fonts.title;g.fillStyle=p.paper;
 g.fillText('ROLL',222,2013,390);
 g.fillStyle=p.teal;
 for(let i=0;i<2;i++){
  const x=682+88*i;
  g.beginPath();g.moveTo(x,1923);g.lineTo(x+62,1968);g.lineTo(x,2013);
  g.stroke();
 }
 g.fillStyle=p.teal;g.fillRect(940,1894,550,146);g.fillStyle=p.key;
 g.font='800 112px '+fonts.label;g.fillText('BALL',1048,2004,372);
 g.restore();
}


// Flush floating marks around the parked ride, registered to the
// existing waterline. Leave both bridges, the moving toy and koi alone.
// No feet, use targets, solid edges or collision surfaces.
export function rideBerth(kit){
 // Garden deck + 300 mm is the pond surface. The little arched
 // sign faces up the two approaches, above the paint on the rim.
 const [x,y,z]=BALL.home,h=y+.323;
 const {add,box,label,finish}=albumKit(0,kit.map);
 function ring(a,b,from,to,tone,level=0){
  const face=new T.RingGeometry(a,b,Math.ceil((to-from)*12),1,from,to-from);
  face.rotateX(-Math.PI/2);add(face,x,h+level,z,tone);
 }
 const pi=Math.PI;
 // Broad gaps between floats open onto the water on both sides.
 for(const end of [0,pi]){
  const l=end+.096,r=end+pi-.096;
  ring(.788,1.279,l,r,'ink');
  ring(.849,1.209,l+.067,r-.067,'teal',.004);
  ring(.911,1.148,l+.124,r-.124,'chalk',.008);
  // Two slip pads on either side of each opening.
  for(const a of [l+.19,r-.21])ring(.907,1.151,a,a+.024,'ocean',.011);
  for(const a of [l+.31,r-.395]){
   ring(.829,1.264,a,a+.085,'key',.012);
   ring(1.015,1.186,a+.019,a+.066,'frost',.015);
  }
 }
 for(const side of [-1,1]){
  const yaw=side>0?0:pi;
  // Teal seating marks and two different reading distances. Each
  // tab pitches only enough to catch the eye from the bridge.
  const tilt=-1.272;
  const q=new T.Quaternion().setFromEuler(new T.Euler(tilt,yaw,0,'YXZ'));
  const mid=z+side*1.064;
  box(x,h+.064,mid,1.683,.31,.047,'key',.019,false,q);
  label([0,1888,895,160],x,h+.091,mid+side*.009,1.618,.282,yaw,0,tilt);
  // The small legend sits on the tongue, clear of moving glass.
  box(x,h+.018,z+side*1.34,.926,.018,.244,'ink',.008);
  label([940,1896,550,145],x,h+.029,z+side*1.34,.88,.214,yaw,0,-pi/2);
 }
 const mark=finish();mark.name='Deck 17 / rolling berth';
 mark.material.dispose();mark.material=kit;
 return mark;
}
