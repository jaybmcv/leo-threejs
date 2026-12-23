import * as T from 'three';
import {fonts,paint} from '../album.js';
import {fixtureStops} from './album-kit.js';
import {galley,roomKeys} from './light-sources.js';

// A hot well between the tea counter and the main pass. Face the menu
// towards the clearing cart. The deeper return takes bowls and spoons.
const badge=[936,478,498,450],slip=[936,936,498,346];
export function soupBoard(g){
 const [x,y,w,h]=badge;
 g.save();g.translate(x,y);
 const rect=(x,y,w,h,t)=>{g.fillStyle=paint[t];g.fillRect(x,y,w,h);};
 const pen=(t,n)=>{g.strokeStyle=paint[t];g.lineCap='round';g.lineWidth=n;};
 const title=(text,x,y,h,w,t,f=fonts.title)=>{
  g.fillStyle=paint[t];g.font='800 '+h+'px '+f;g.fillText(text,x,y,w);
 };
 rect(0,0,w,h,'ink');rect(16,16,w-32,h-32,'pine');
 pen('ochre',3);g.strokeRect(25,25,w-50,h-50);
 // A steaming terrine, two handles and the light catching the ladle.
 g.save();g.translate(249,192);
 g.fillStyle=paint.ochre;g.beginPath();g.arc(0,-19,124,0,Math.PI*2);g.fill();
 function path(coords,t,n){
  pen(t,n);g.beginPath();for(const [u,v] of coords)g.lineTo(u,v);g.stroke();
 }
 for(let i=-1;i<=1;i++){
  const x=i*34;
  pen('ink',10);g.beginPath();g.moveTo(x,-55);g.bezierCurveTo(x+23,-82,x-21,-86,x+2,-113);g.stroke();
 }
 path([[46,-25],[106,-110]],'ink',14);
 for(const a of [-1,1])path([[80*a,-17],[107*a,-17],[132*a,-36]],'ink',16);
 g.beginPath();g.arc(0,-36,97,0,Math.PI);g.closePath();g.fillStyle=paint.paper;g.fill();
 pen('ink',10);g.stroke();path([[-64,-15],[-60,-5],[-50,6]],'cedar',7);
 path([[-53,62],[53,62]],'ink',13);
 g.restore();
 g.textAlign='center';
 title('SOUP',249,414,128,408,'chalk');
 g.translate(0,slip[1]-y);
 rect(0,0,w,slip[3],'paper');
 title('TODAY',249,68,47,307,'pine',fonts.label);
 rect(92,88,314,5,'cedar');rect(60,304,378,5,'ink');
 g.rotate(-.018);g.font='italic bold 94px '+fonts.body;
 g.fillStyle=paint.ink;g.fillText('Squash',247,189,408);g.fillText('& sage',246,275,397);
 path([[47,36],[82,63],[115,58]],'pine',6);
 path([[64,46],[63,24],[86,44],[86,58]],'pine',7);
 path([[446,32],[404,60],[376,56]],'pine',6);
 path([[425,41],[419,24],[402,50],[400,58]],'pine',7);
 g.restore();
}

export function hotWell({box,add,label,pipe},cast,colliders,room,framing){
 const x=galley.x[0],z=galley.z[1]+.56;
 const b=(u,h,v,...a)=>box(x+u,h,z+v,...a);
 const p=(a,c,r,t)=>pipe([x+a[0],a[1],z+a[2]],[x+c[0],c[1],z+c[2]],r,t);
 const turn=(u,h,v,knots,t,n=22)=>{
  const g=new T.LatheGeometry(knots.map(q=>new T.Vector2(...q)),n);
  add(g,x+u,h,z+v,t);
 };
 // The plate shelf overhangs the toe recess. Two tall end housings
 // carry the illuminated lintel and stop either end of the tray rail.
 b(0,.112,0,1.294,.219,2.855,'ink',.04,true);
 b(0,.547,0,1.396,.723,2.986,'pine',.06);
 b(0,.229,0,1.405,.063,2.991,'ochre',.016);
 b(0,.892,0,1.42,.133,2.99,'walnut',.018);
 b(0,.97,0,1.482,.061,3.002,'paper',.016,true);
 for(const s of [-1,1]){
  if(s===-1){
   b(0,1.301,-1.422,1.361,2.349,.171,'ink',.046,true);
   b(0,1.316,-1.49,1.273,2.227,.083,'claret',.016);
   b(0,1.844,-1.527,1.204,1.126,.054,'cedar',.025);
   label(badge,x,1.844,z-1.558,1.188,1.106,Math.PI);
   // Taped card on the wine enamel, with one corner a little low.
   label(slip,x-.013,.848,z-1.541,.882,.616,Math.PI,-.065);
   for(const a of [-1,1]){
    const angle=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.32*a);
    b(.416*a,1.157+.023*a,-1.548,.192,.054,.009,'clay',0,false,angle);
   }
   for(let k=0;k<4;k++)b(0,.268+k*.056,-1.538,1.165,.031,.027,'ink');
  }else{
   // Carry the return open. A little brass fence retains the china,
   // and the long light can pass between the two uprights.
   b(0,.529,1.488,1.299,.543,.025,'walnut',.012,true);
   for(let j=0;j<7;j++)b(0,.323+.064*j,1.509,1.137,.033,.024,'cedar');
   for(let j=0;j<2;j++)p([-.593,1.131+.134*j,1.42],[.593,1.131+.134*j,1.42],.018,'ochre');
   for(const a of [-1,1])b(a*.59,1.611,1.421,.157,1.277,.162,'ink',.026);
  }
  for(const a of [-1,1]){
   b(.643*a,1.381,s*1.443,.058,2.148,.174,'ochre',.018);
   b(.644*a,.338,s*1.439,.082,.283,.18,'ink',.013);
   // A single arched brace under the soffit.
   p([a*.573,1.892,s*1.341],[a*.573,2.244,s*.974],.052,'cedar');
  }
  for(let j=-1;j<=1;j++){
   b(s*.701,.545,j*.912,.012,.535,.857,'ink');
   b(s*.714,.546,j*.912,.024,.5,.825,'pine',.007,true);
   for(let k=0;k<3;k++)b(s*.728,.46-k*.042,j*.912,.014,.021,.48,'ink');
   b(s*.731,.706,j*.912,.029,.063,.234,'ochre',.008);
  }
 }
 b(0,2.352,0,1.39,.278,2.932,'ink',.061,true);
 b(0,2.379,0,1.421,.156,2.978,'garnet',.052);
 b(0,2.474,0,1.408,.034,2.996,'ochre',.012);
 b(0,2.511,0,1.309,.066,2.816,'walnut',.018);
 // The brass mouth steps in under the warming lamp. Keep air
 // between the louvres, with paper at the work surface only.
 b(0,2.585,-.148,1.12,.094,2.387,'cedar',.044);
 b(0,2.67,-.169,.971,.099,2.281,'ink',.021,true);
 b(0,2.732,-.174,.816,.038,2.094,'ochre',.008);
 b(0,2.201,0,1.123,.043,2.462,'chalk',.009);
 for(const s of [-1,1]){
  b(.711*s,2.38,0,.027,.078,2.553,'chalk');
  for(const v of [-.92,-.735,.735,.92])b(.724*s,2.377,v,.031,.16,.039,'walnut');
 }
 // Enamel trough for trays. The rail hangs clear of the doors so
 // their finger pulls can be reached with a full tray in hand.
 for(const v of [-1.21,0,1.21]){
  p([.696,.761,v],[.934,.928,v],.032,'walnut');
  p([.708,.931,v],[.947,.931,v],.027,'cedar');
 }
 for(let j=0;j<3;j++)p([.76+.095*j,.972,-1.26],[.76+.095*j,.972,1.26],.027,'ochre');
 // The overhead diffuser fills the pass. The louvres leave a short
 // hard contact on the white shelf along the room's shadow bearing.
 const {sin,cos}=roomKeys.dining;
 const foot=(u,v,r,h)=>{
  const wash=new T.CircleGeometry(r,20).scale(1,1.16,1).rotateX(-Math.PI/2).rotateY(Math.atan2(sin,cos));
  add(wash,x+u+h*sin,1.003,z+v+h*cos,'lavender');
 };
 // Soup, stock and the last stack of clean bowls.
 for(const [v,t] of [[-.808,'cedar'],[0,'pine']]){
  foot(-.022,v,.353,.118);
  turn(-.022,1,v,[[0,0],[.31,0],[.35,.043],[.35,.095],[.326,.133]],'ink');
  turn(-.022,1,v,[[.304,.094],[.33,.119],[.357,.428],[.352,.452],[.312,.452]],t);
  turn(-.022,1,v,[[.342,.429],[.382,.44],[.382,.47],[.323,.47]],'ink');
  for(const a of [-1,1]){
   const badge=new T.CylinderGeometry(.085,.085,.017,18).rotateZ(Math.PI/2);
   add(badge,x-.022+.344*a,1.258,z+v,'ink');
   add(badge.clone().scale(1,.845,.845),x-.022+.354*a,1.258,z+v,'paper');
   // Scale cut in the enamel. Indicate different temperatures on
   // the simmer and keep-warm wells, readable from either face.
   for(const t of [-1.32,-.66,0,.66,1.32]){
    const at=r=>[.362*a-.022,1.258+r*Math.cos(t),v+r*Math.sin(t)];
    p(at(.054),at(.069),.004,'ink');
   }
   p([-.022+.364*a,1.258,v],[.364*a-.022,1.304,v+(v===0 ? .041 : -.041)],.008,'garnet');
  }
  // Fitted copper band and release ear. Only one well is latched.
  if(v!==0){
   turn(-.022,1,v,[[.342,.166],[.35,.18],[.348,.194]],'walnut');
   p([.269,1.454,v-.17],[.39,1.509,v-.231],.031,'ink');
   p([.392,1.509,v-.231],[.426,1.61,v-.255],.036,'lit');
  }
  turn(-.022,1,v,[[.371,.466],[.371,.504],[.282,.576],[.122,.607],[0,.615]],'ochre');
  turn(-.022,1,v,[[.04,.583],[.07,.669],[.073,.701],[0,.701]],'ink',14);
  for(const s of [-1,1]){
   p([.273*s,1.333,v],[.437*s,1.406,v],.037,'ink');
   p([.433*s,1.404,v-.104],[.433*s,1.404,v+.104],.034,'walnut');
  }
 }
 for(const [u,v,n] of [[-.173,.824,5],[.302,.936,3]]){
  foot(u,v,.18,.014*n);
  for(let j=0;j<n;j++){
   const h=1.006+j*.069;
   turn(u,h,v,[[0,0],[.10,0],[.109,.024],[.186,.085],[.196,.139],[.186,.146],[.156,.086],[.081,.039],[0,.039]],'paper');
   turn(u,h,v,[[.187,.106],[.198,.122],[.196,.135]],'pine');
  }
 }
 // A hooked ladle at the end, off the edge of the serving shelf.
 for(const v of [.391,.532]){
  p([-.41,2.211,v],[-.41,1.692,v],.017,'ink');
  turn(-.41,1.645,v,[[0,0],[.047,.015],[.065,.058],[.061,.064],[0,.018]],'ochre',14);
 }
 cast.block(x,z,1.396,2.986,1);
 cast.top(x+.86,z,.24,2.55,1);
 cast.top(x,z,1.419,2.996,2.49);
 cast.block(x,z-1.422,1.361,.171,2.44);
 for(const a of [-1,1])cast.block(x+a*.59,z+1.421,.157,.162,2.244,1);
 const post=fixtureStops(colliders,'Hot_well',[[x,room.y,z]]);
 if(post)framing?.row(post.items.map(item=>item.box));
 fixtureStops(colliders,'Hot_rail',[[x+.861,room.y+.775,z]]);
}
