import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {roomKeys} from './light-sources.js';
import {fixtureStops} from './album-kit.js';

// Bearing card in the reading-table atlas, also full size in the
// brass alidade at the chart rail. Fore is always the zero mark.
const tau=Math.PI*2;
export function finderCard(g){
 g.save();g.translate(604,1210);
 const arc=(r,c,w=5,start=0,end=tau)=>{g.beginPath();g.arc(0,0,r,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 const line=(a,b,c,d,col,w=4)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()};
 const words=(s,x,y,font,size,col,w=1040)=>{
  g.fillStyle=col;g.font='800 '+size+'px '+font;g.fillText(s,x,y,w);
 };
 g.textAlign='center';g.fillStyle=p.key;g.fillRect(-554,-554,1108,1108);
 arc(522,p.ochre,12);arc(432,p.sky,6);
 for(let i=0;i<72;i++){
  g.save();g.rotate(i*tau/72);
  const mark=i%6===0;
  line(0,-497,0,mark?-455:i%3===0?-467:-481,mark?p.ochre:p.paper,mark?10:5);
  if(mark)words(String(i*5).padStart(3,'0'),0,-384,fonts.label,i%18?38:54,p.paper);
  g.restore();
 }
 // Oblique horizon mask and three declination arcs.
 g.fillStyle=p.ocean;g.beginPath();g.arc(0,0,347,0,tau);g.fill();
 g.save();g.clip();
 g.translate(79,78);
 for(const a of [86,193,288,395])arc(a,p.sky,4);
 for(let i=0;i<16;i++){g.rotate(tau/16);line(0,-23,0,-512,p.sky,2)}
 for(const [a,b,c] of [[-310,-184,11],[-117,-138,7],[-135,-64,13],[-52,-103,7],[-16,113,14],[53,-136,7],[92,-158,13],[105,-95,7],[184,12,10],[-233,-39,7],[-234,-336,9],[-125,-187,8],[-131,-221,6],[40,72,10]]){
   g.fillStyle=p.paper;g.beginPath();g.arc(a,b,c,0,tau);g.fill();
 }
 g.translate(-79,-78);
 g.rotate(-.24);
 g.beginPath();g.arc(0,-214,392,0,Math.PI);g.lineTo(-400,405);g.lineTo(400,405);g.closePath();
 g.fillStyle=p.pine;g.fill();

 g.beginPath();g.arc(0,-214,392,0,Math.PI);g.strokeStyle=p.frost;g.lineWidth=10;g.stroke();
 g.restore();
 arc(347,p.teal,6);
 line(0,0,0,-311,p.chalk,7);
 line(-16,-286,0,-318,p.chalk,9);line(16,-286,0,-318,p.chalk,9);
 line(-112,0,112,0,p.chalk,6);arc(46,p.chalk,5);
 g.fillStyle=p.key;g.fillRect(-128,-263,256,69);
 words('FWD',1,-210,fonts.title,56,p.frost);
 words('MARS',-8,272,fonts.title,71,p.chalk);
 g.restore();
}
// A sighting card at the end of the reading-room rail. The handrail and the strip between the two uprights
// remain open. The real scope and the direction of Mars are unchanged.
export const finder={x:179.34,z:4.13,y:1.274,r:1.012,yaw:-.41};
export function skyFinder({add,box,pipe,label},cast,colliders,deck){
 const {x,z,y,r,yaw}=finder;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 const facing=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw-Math.PI/2);
 // Positive depth is the face toward the entry.
 const mark=(d,h,a)=>[x-c*d+s*a,h,z+s*d+c*a];
 const slab=(d,h,a,w,H,depth,t,b=0,keyline=false)=>box(...mark(d,h,a),depth,H,w,t,b,keyline,rotation);
 const disc=(d,q,t,length=.026)=>add(new T.CylinderGeometry(q,q,length,56).rotateX(Math.PI/2),...mark(d,y,0),t,false,facing);
 const tube=(r,t,d)=>add(new T.TorusGeometry(r,.017,6,48),...mark(d,y,0),t,false,facing);
 // A rolled collar, recessed card and the fixed index. The map is also
 // the folding chart already left open at two reading tables.
 disc(0,r,'key',.169);
 disc(.087,r-.028,'sky',.022);
 disc(.103,r-.049,'ink',.018);
 add(new T.CircleGeometry(.934,64),...mark(.114,y,0),null,false,facing,[52,658,1104,1104]);
 tube(.956,'ochre',.124);
 // Pivot. A reticle is locked at the current forward transit.
 pipe(mark(.118,y,0),mark(.162,y,0),.058,'ochre');
 pipe(mark(.161,y,0),mark(.172,y,0),.041,'key');
 slab(.138,y+.952,0,.11,.126,.07,'teal',.014);
 slab(.177,y+.939,0,.021,.143,.01,'paper');
 // Obverse support legs, mechanical clamps and the fold-out on the back.
 slab(-.051,.449,0,1.14,.86,.263,'ocean',.069,true);
 slab(-.019,.126,0,1.373,.238,.496,'key',.028);
 slab(.003,.195,0,1.38,.038,.489,'sky');
 slab(.041,.306,0,1.374,.063,.401,'ochre');
 for(const side of [-1,1]){
  slab(-.106,.786,side*.55,.112,1.173,.286,'key',.025,true);
  slab(.029,.819,side*.55,.02,.974,.04,'lavender');
  slab(-.108,1.204,side*.599,.685,.08,.111,'sky');
  pipe(mark(-.181,y,side*.54),mark(-.214,y,side*.54),.079,'ochre');
  pipe(mark(.149,.196,side*.67),mark(.147,.569,side*.67),.047,'key');
  pipe(mark(.143,.553,side*.67),mark(.143,.601,side*.67),.062,'teal');
 }
 slab(-.159,1.37,0,.538,1.648,.117,'ink',.019,true);
 slab(-.221,1.55,0,1.167,.064,.076,'sky');
 slab(-.213,.994,0,.829,.812,.071,'ink',.024);
 label([1201,815,774,849],...mark(-.255,.998,0),.729,.684,yaw+Math.PI/2);
 // Indexing ring and sprung card clip on the reverse.
 add(new T.TorusGeometry(.936,.022,5,56),...mark(-.1,y,0),'sky',false,facing);
 for(const a of [0,.62,-.62,1.222,-1.222,1.96,-1.96,2.68,-2.68]){
  const h=y+.893*Math.cos(a),b=.893*Math.sin(a);
  pipe(mark(-.087,h,b),mark(-.124,h,b),.033,'ochre');
 }
 slab(-.239,1.361,.0,.186,.112,.061,'teal',.011,true);
 slab(-.265,1.346,.0,.142,.017,.023,'key');
 // Same raking aft light as the posts on either side. Project the
 // outline at the ring's edge instead of the rectangular stop.
 const [dx,dz]=roomKeys.lounge.ray;
 const project=([a,h,b])=>[a+h*dx,b+h*dz];
 cast.print(Array.from({length:48},(_,i)=>project(mark(.0,y+r*Math.cos(tau*i/48),r*Math.sin(tau*i/48)))));
 cast.block(x,z,.598,1.29,.788);
 fixtureStops(colliders,'Lounge_finder',[[x,deck,z,0,yaw]]);
}
// The little card on the reverse is the key to the chart. The same
// print is visible at the reading lamps, before walking to the scope.
export function watchCard(g){
 g.save();g.translate(1208,826);
 const block=(col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const text=(s,x,y,size,w,col,font=fonts.label)=>{
  g.fillStyle=col;g.font='800 '+size+'px '+font;g.fillText(s,x,y,w);
 };
 block(p.paper,4,4,747,819);
 block(p.teal,4,4,747,146);
 text('FINDER',38,111,106,462,p.key,fonts.title);
 text('17',565,110,112,170,p.key);
 text('SCOPE',46,278,91,352,p.ink,fonts.title);
 text('24 M',467,278,96,250,p.ink);
 block(p.key,42,310,675,7);
 text('Bearing',45,395,64,350,p.ocean);
 text('000°',478,398,78,252,p.key);
 block(p.sky,42,434,675,5);
 text('Deck',46,512,62,380,p.ocean);
 text('17',587,514,74,145,p.key);
 // A carbon copy of the last check sticks out at the foot.
 g.translate(379,650);g.rotate(-.046);
 block(p.ochre,-336,-82,659,219);
 block(p.ink,-290,-19,71,78);
 block(p.ochre,-282,-11,55,62);
 text('ALIGNED',-179,54,64,343,p.ink);
 g.lineWidth=14;g.strokeStyle=p.ocean;
 g.beginPath();g.moveTo(-284,16);g.lineTo(-251,44);g.lineTo(-172,-59);
 g.moveTo(200,37);g.quadraticCurveTo(198,-5,267,-34);
 g.bezierCurveTo(278,-7,229,55,201,69);g.quadraticCurveTo(236,57,272,41);
 g.moveTo(209,96);g.lineTo(308,57);g.stroke();
 g.restore();
}
