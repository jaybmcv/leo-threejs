import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {fixtureStops} from './album-kit.js';
import {roomKeys,fittings} from './light-sources.js';

// The reading wheel lives in the free rows of the lending sheet.
// Match the shelf headings and the volumes actually on the stacks.
const brass=[0,337,912,67],pin=[926,337,474,67],rule=[1428,337,565,67];
const spread=i=>[i*505,748,495,246];
const titles=['07    CARTOGRAPHY','01    ASTRONOMY','09    NATURE','10    ENGINEERING'];
const tau=Math.PI*2;
export function wheelPlates(g){
 g.save();g.textBaseline='alphabetic';
 function mark(points,ink=p.ink,w=3){
  g.beginPath();for(const v of points)g.lineTo(...v);
  g.strokeStyle=ink;g.lineWidth=w;g.stroke();
 }
 const set=(t,x,y,max,size,c=p.ink,f=fonts.label)=>{
  g.font='bold '+size+'px '+f;g.fillStyle=c;g.fillText(t,x,y,max);
 };
 const circle=(x,y,r,c,b=0)=>{
  g.beginPath();g.arc(x,y,r,0,tau);
  if(b){g.strokeStyle=c;g.lineWidth=b;g.stroke();}
  else{g.fillStyle=c;g.fill();}
 };
 g.textAlign='center';
 for(const [a,s,c] of [[brass,'ATLAS   /   INDEX',p.chalk],[pin,'BRAKE',p.ochre],[rule,'01 — 10',p.teal]]){
  const [x,y,w,h]=a;
  g.fillStyle=p.ink;g.fillRect(...a);
  set(s,x+w/2,y+52,w-44,52,c);
 }
 for(const [i,title] of titles.entries()){
  const [x,y,w,h]=spread(i);
  g.save();g.translate(x,y);
  g.fillStyle=p.chalk;g.fillRect(0,0,w,h);
  for(const a of [19,262]){
   g.strokeStyle=p.oak;g.lineWidth=2;g.strokeRect(a,17,214,211);
  }
  g.fillStyle=p.sand;g.fillRect(238,0,13,h);
  set(title,126,51,190,24,p.ink,fonts.title);
  mark([[36,64],[218,64]],p.clay);
  const xy=(a,r)=>[368+r*Math.cos(a),124+r*Math.sin(a)];
  // A route over the contour survey, a star finder, a fern pressing
  // and the exploded diagram of the six carriers.
  if(i===0){
   for(let k=0;k<6;k++){
    const u=16*k;
    mark([[271+u,220],[270+u,180],[280+u,155],[304+u,145],[308+u,118],
     [325+u,107],[363+u,93],[376+u,48],[388+u,25]],p.leaf,2);
   }
   const trail=[[288,49],[330,79],[322,143],[401,178],[449,143]];
   mark(trail,p.ink,4);
   for(const v of trail){circle(...v,7,p.ink);circle(...v,4,p.chalk);}
   mark([[432,81],[443,53],[454,81],[443,74],[432,81]],p.ink,3);
   mark([[273,79],[290,96],[318,57]],p.cedar,4);
  }else if(i===1){
   circle(368,124,91,p.ocean);
   for(let j=1;j<4;j++)circle(368,124,27*j,p.sky,1.3);
   const stars=[[-1,77],[0,44],[2,21],[-2,31],[-2.6,74],[1.8,64]].map(v=>xy(...v));
   mark(stars,p.teal,2);
   for(const v of stars)circle(...v,5,p.chalk);
   circle(...stars[4],11,p.ochre,2);
  }else if(i===2){
   mark([[305,215],[362,137],[399,49]],p.pine,4);
   for(let j=0;j<7;j++){
    const r=182-j*20,b=325+j*12;
    for(const s of [-1,1]){
     g.beginPath();g.ellipse(b+20*s,r+8*s,40-j*3,9,1.01*s-.48,0,tau);
     g.fillStyle=j%2?p.pine:p.leaf;g.fill();
    }
   }
  }else{
   for(let j=0;j<6;j++){
    const a=j*tau/6;
    mark([xy(a,23),xy(a,69)],p.ocean,4);
    circle(...xy(a,72),13,p.clay,4);
   }
   circle(368,124,23,p.ink,4);circle(368,124,11,p.ink);
  }
  for(let j=0;j<=5;j++){
   mark([[38,84+j*12],[j===3?159:212,84+j*12]],p.walnut,2.8);
  }
  set('PL. '+[118,37,212,6][i],85,192,102,21);
  circle(187,184,28,p.teal,4);set('16',187,195,46,26,p.pine);
  g.restore();
 }
 g.restore();
}

const turn=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));

// Six parallel lecterns, each slung on a trunnion between the rims.
// The two lower rests nearest the chairs and stacks face opposite ways.
export function atlasWheel(kit,cast,room,colliders){
 const {add,pipe,box,label,beginSection}=kit;
 const [x,z]=fittings.exhibit.centres[1],y=1.647,R=.976;
 const b=(dx,h,dz,...a)=>box(x+dx,h,z+dz,...a);
 const at=(dx,h,dz)=>[x+dx,h,z+dz];
 const axle=(a,v,h,k,r,c)=>pipe(at(a,h,k),at(v,h,k),r,c);
 // Recessed card file and a coping supporting the two side cheeks.
 b(0,.086,0,2.32,.146,2.727,'ink',.038,true);
 b(0,.293,0,2.153,.314,2.514,'walnut',.027,true);
 b(0,.453,0,2.29,.075,2.654,'oak',.019,true);
 b(0,.49,0,2.263,.05,2.642,'pine');
 cast.block(x,z,2.285,2.69,.507);
 for(const s of [-1,1]){
  const face=s>0?0:Math.PI;
  for(const u of [-.795,-.265,.265,.795]){
   b(u,.298,1.266*s,.506,.248,.037,'cedar',.019,true);
   b(u,.312,1.295*s,.19,.127,.04,'ink',.015,true);
   b(u,.338,1.319*s,.142,.05,.012,'paper');
   b(u,.266,1.326*s,.137,.03,.055,'ochre');
  }
  // The reader can reach the handle without leaning across a book.
  // Two inclined legs cradle the journal of each brass rim.
  for(const q of [-1,1]){
   b(s*.982,1.06,.413*q,.178,1.47,.162,'walnut',.024,true,turn(-q*.62,0,0));
   b(s*1.073,1.06,.413*q,.012,1.45,.063,'oak',0,false,turn(-q*.62,0,0));
   b(.992*s,.57,.753*q,.284,.171,.438,'ink',.021,true);
   cast.block(x+.982*s,z+.735*q,.215,.349,.61);
  }
  b(0,.502,1.335*s,1.48,.142,.069,'ink',.014,true);
  label(brass,...at(0,.508,s*1.372),1.452,.129,face);
  for(const [r,w,k,c] of [[R,.096,.808,'walnut'],[R,.066,.874,'oak'],[R-.106,.022,.837,'ink']]){
   add(new T.TorusGeometry(r,w,5,44).rotateY(Math.PI/2),...at(k*s,y,0),c);
  }
  // Notches mark each detent. One latch is down.
  for(let j=0;j<6;j++){
   const t=tau*(j-.5)/6,v=R*Math.sin(t),u=R*Math.cos(t);
   b(.804*s,y+v/2,u/2,.087,.087,R,'pine',0,false,turn(-t,0,0));
   axle(.68*s,.959*s,y+v,u,.078,'ink');
   axle(.946*s,.971*s,y+v,u,.049,'ochre');
   b(.972*s,y+v,u,.005,.009,.067,'walnut',0,false,turn(-t+.39,0,0));
  }
  axle(.882*s,1.128*s,y,0,.212,'ink');
  axle(1.13*s,1.164*s,y,0,.155,'oak');
  axle(1.155*s,1.177*s,y,0,.078,'key');
  // One hole for each of the six locked positions. The brass
  // tongue points to the rest carrying the map by the reading seat.
  for(let i=0;i<6;i++){
   const t=tau*(i-.5)/6,v=.124*Math.sin(t),k=.124*Math.cos(t);
   axle(1.161*s,1.167*s,y+v,k,.018,'walnut');
   axle(1.166*s,1.17*s,y+v,k,.011,i===0?'lit':'ocean');
  }
  axle(1.19*s,1.23*s,y,0,.037,'oak');
  b(1.229*s,y,0,.012,.017,.054,'ink',0,false,turn(-.5,0,0));
  b(1.139*s,y-.091,.157,.018,.039,.053,'lit',0,false,turn(tau/12,0,0));
  const grip=s;
  b(1.18*s,y-.153,.115*grip,.073,.101,.471,'key',.029,true,turn(.92*grip,0,0));
  axle(1.194*s,1.29*s,y-.3,.227*grip,.055,'clay');
  axle(1.28*s,1.415*s,y-.3,.227*grip,.07,'ochre');
  axle(1.418*s,1.44*s,y-.3,.227*grip,.041,'walnut');
  for(const end of [1.275,1.404])
   axle((end-.004)*s,(end+.004)*s,y-.3,.227*grip,.071,'ink');
  axle(1.439*s,1.444*s,y-.3,.227*grip,.018,'oak');
  b(1.08*s,.379,.007,.042,.179,.891,'ink');
  label(pin,...at(1.104*s,.378,.007),.817,.145,s*Math.PI*.5);
  cast.block(x+1.057*s,z,.186,.287,y);
  cast.block(x+1.275*s,z+.227*grip,.35,.13,y-.231,y-.368);
 }
 axle(-1,1,y,0,.068,'ink');

 const [dx,dz]=roomKeys.library.ray;
 for(let j=0;j<6;j++){
  const t=tau*(j-.5)/6,H=y+R*Math.sin(t),D=R*Math.cos(t);
  const set=beginSection(),folio=[0,1,3,2,4,5][j];
  const angle=folio===5?-Math.PI/2:j===2?-1.11:j===0||j===4?-.823:-.304;
  const yaw=j===3||j===4?Math.PI:0;
  const base=at(0,H,D);
  const tilt=new T.Matrix4().makeRotationFromEuler(new T.Euler(angle,yaw,0,'YXZ'));
  tilt.setPosition(...base);
  box(0,0,0,1.496,.615,.081,'walnut',.019,true);
  box(0,-.286,.081,1.469,.054,.167,'oak',.011,true);
  for(const s of [-1,1]){
   box(.713*s,0,.044,.035,.62,.016,'oak');
   box(.732*s,0,0,.064,.104,.132,'key');
  }
  if(folio<4){
   // A tilted pair of boards with a joint, a page edge and a fold.
   // The atlas stays legible from the other side of the cabinet too.
   const cell=spread(folio);
   for(const side of [-1,1]){
    const hinge=beginSection();
    const u=side*.327;
    box(u,.043,.059,.661,.611,.036,['pine','ocean','claret','key'][folio],.009,true);
    box(u,.047,.104,.63,.565,.065,'sand',.009);
    box(u,.047,.111,.634,.574,.014,'paper');
    label([cell[0]+(side===1?247:0),cell[1],248,cell[3]],u,.047,.139,.631,.568,0);
    hinge(new T.Matrix4().makeRotationY(side*.067).setPosition(0,0,.043));
   }
   if(j===0||j===3){
    box(-.098,-.235,.197,.048,.31,.009,j===0?'cedar':'ocean',0,false,turn(0,0,-.048));
    box(-.093,-.403,.173,.049,.074,.009,'cedar',0,false,turn(.784,0,0));
   }
   box(0,.044,.069,.054,.568,.104,'walnut');
  }else if(folio===4){
   // A closed binding with a chalk-edged page block. The last
   // rest is empty and folded horizontal at the bottom of the wheel.
   box(.107,-.014,.119,.567,.491,.143,'claret',.009,true);
   box(.117,-.014,.116,.561,.46,.104,'paper');
   box(.11,-.014,.194,.507,.412,.012,'walnut');
   label(rule,.117,.01,.205,.406,.081,0);
  }
  // The kit has already placed every vertex on the correct deck.
  // Pivot about that deck, not sea level. The plan projection below
  // still takes heights above the desk's receiver.
  set(tilt.clone().multiply(new T.Matrix4().makeTranslation(0,-room.y,0))
   .premultiply(new T.Matrix4().makeTranslation(0,room.y,0)));
  // Mark the actual four corners of the reading tray on the receiver.
  const far=folio===5?.03:.14;
  cast.print([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,k])=>{
   const v=new T.Vector3(i*.748,k*.31,far).applyMatrix4(tilt);
   return [v.x+dx*v.y,v.z+dz*v.y];
  }));
 }
 // The narrow open spokes admit light through the sides of the wheel.
 for(const s of [-1,1]){
  const f=(a,r,w=0)=>{
   const h=y+r*Math.sin(a)+w*Math.cos(a);
   return [x+.814*s+dx*h,z+r*Math.cos(a)-w*Math.sin(a)+dz*h];
  };
  for(let i=0;i<6;i++){
   const a=tau*(i-.5)/6;
   cast.print([f(a,0,-.056),f(a,R,-.056),f(a,R,.056),f(a,0,.056)]);
  }
  for(let i=0;i<32;i++){
   const a=i*tau/32,b=(i+1)*tau/32;
   cast.print([f(a,R-.103),f(a,R+.099),f(b,R+.099),f(b,R-.103)]);
  }
 }
 // The cheeks run past the centre to seat a brass cap.
 for(const s of [-1,1]){
  b(.939*s,1.997,0,.073,.543,.165,'walnut');
  b(.932*s,2.27,0,.108,.06,.224,'oak');
 }
 fixtureStops(colliders,'Atlas_file',[[x,room.y,z]]);
 fixtureStops(colliders,'Atlas_rest',[[x,room.y+.496,z]]);
 fixtureStops(colliders,'Atlas_brake',[-1,1].map(s=>[x+1.211*s,room.y+1.214,z+.104*s]));
}

// The upper shoes of the original shelf posts are 4.81 metres apart.
// One shallow span closes the two banks over the long browsing aisle.
export function stackRibs({box,add,pipe},cast,room,colliders){
 const z=room.z-9.5,stops=[],half=1.674;
 const top=d=>3.251-.604*d*d/(half*half);
 const [u,v]=roomKeys.library.ray;
 for(let i=-2;i<=2;i++)for(const side of [-1,1]){
  const x=room.x+i*9+side*2.405;
  function bend(width,h,y,key){
   const geo=new T.BoxGeometry(width,h,half*2,1,1,16);
   const a=geo.attributes.position;
   for(let k=0;k<a.count;k++)a.setY(k,a.getY(k)+top(a.getZ(k)));
   add(geo,x,y,z,key);
  }
  bend(.233,.166,0,'walnut');
  bend(.246,.029,-.069,'oak');
  bend(.195,.05,-.101,'pine');
  for(const q of [-1,1]){
   const end=z+1.606*q;
   box(x,2.842,end,.286,.481,.16,'walnut',.022,true);
   box(x,3.082,end,.298,.121,.194,'oak');
   box(x,3.243,end,.226,.308,.198,'pine');
   pipe([x-.159,2.799,end],[x+.159,2.799,end],.094,'ink');
   pipe([x-.169,2.799,end],[x+.169,2.799,end],.062,'oak');
  }
  box(x,3.305,z,.302,.194,.376,'ink',.028,true);
  box(x,3.199,z,.309,.082,.272,'oak',.025,true);
  for(let j=0;j<4;j++){
   const a=half*(j*.5-1),b=a+half*.5,lo=top(a),hi=top(b);
   stops.push([x,room.y+(lo+hi)/2-.113,z+(a+b)/2,Math.atan2(hi-lo,b-a),-Math.PI/2]);
   const A=x+u*lo,B=x+u*hi,C=z+a+v*lo,D=z+b+v*hi;
   cast.print([[A-.147,C],[A+.147,C],[B+.147,D],[B-.147,D]]);
  }
 }
 fixtureStops(colliders,'Stack_rib',stops);
}

// New volumes face the inner reading group, loose numbers on the back.
// The stand lives outside the table mats with room on either side.
const jackets=i=>[12+156*i,1950,147,93];
export function newTitles(g){
 g.save();
 g.textAlign='center';
 g.font='bold 48px '+fonts.label;
 for(const [i,title] of ['06','08','07','01','09','03'].entries()){
  const [x,y,w,h]=jackets(i);
  g.fillStyle=p.ink;g.fillRect(x,y,w,h);
  g.fillStyle=p.chalk;g.fillText(title,x+w*.5,y+62);
  g.strokeStyle=p.oak;g.lineWidth=2;g.strokeRect(x+12,y+11,w-24,h-22);
 }
 g.fillStyle=p.ink;g.fillRect(1400,1944,598,89);
 g.fillStyle=p.chalk;g.font='800 62px '+fonts.title;
 g.fillText('NEW BOOKS',1699,2012,561);
 g.restore();
}

export function newBooks({add,box,pipe,label,beginSection},cast,room,colliders){
 // The catalogue and this display both sit under the opal registered
 // in light-sources. Clear the narrower desktop passage and its rail.
 const [x,z]=fittings.exhibit.centres[0];
 const b=(u,y,w,...q)=>box(x+u,y,z+w,...q);
 const rail=(a,h,k,r,c)=>pipe([x-a,h,z+k],[x+a,h,z+k],r,c);
 b(0,.083,0,1.895,.118,1.137,'walnut',.033,true);
 b(0,.164,0,1.814,.054,1.079,'oak');
 b(0,.34,0,1.787,.336,.969,'ink',.034,true);
 for(const side of [-1,1]){
  const v=side>0?0:Math.PI;
  for(const j of [-1,1]){
   b(.852*j,.755,.273*side,.092,.906,.109,'walnut',.018,true,turn(-side*.48,0,0));
   b(.907*j,.755,.273*side,.017,.906,.06,'oak',0,false,turn(-side*.48,0,0));
  }
  // Inclined book ledge with a lip, four brass thumb nuts and a rail.
  b(0,.798,.28*side,1.759,.901,.061,'pine',.018,true,turn(-side*.48,0,0));
  b(0,.478,.537*side,1.95,.123,.213,'oak',.022,true);
  b(0,.462,.647*side,1.84,.069,.024,'walnut');
  rail(.897,.619,.603*side,.022,'oak');
  b(0,.403,.608*side,1.294,.22,.121,'ink',.016,true);
  for(const u of [-.86,.86]){
   b(u,.58,.604*side,.062,.104,.066,'walnut',.011,true);
   pipe([x+u,.46,z+.654*side],[x+u,.46,z+.686*side],.046,'ink');
   pipe([x+u,.46,z+.678*side],[x+u,.46,z+.699*side],.026,'ochre');
  }
  label([1400,1944,598,89],x,.399,z+.674*side,1.127,.166,v);
  for(let j=0;j<3;j++){
   const i=side>0?j:j+3;
   const subject=['claret','ocean','cedar','key','pine','walnut'][i];
   const h=[.54,.436,.62,.558,.504,.62][i],a=.509*(j-1);
   const end=beginSection();
   box(0,0,0,.457,h,.073,subject,.012,true);
   box(.018,-.007,0,.442,h-.031,.05,'paper');
   box(-.177,0,.038,.022,h-.011,.004,'oak');
   for(const l of [-1,1])box(.017,h*.426*l,.039,.367,.011,.005,'oak');
   label(jackets(i),.026,h*.267,.041,.194,.106,0);
   // Small two-colour block prints under the section number.
   const centre=-h*.098;
   const arc=(u,v,r,colour,l=.042,scale=1,angle=0)=>{
    const disk=new T.CircleGeometry(r,22).scale(1,scale,1).rotateZ(angle);
    add(disk,.021+u,centre+v,l,colour);
   };
   if(i===0||i===2){
    arc(0,0,.114,'ochre');
    arc(.038,0,.096,i?'cedar':'claret',.044);
    if(i===2)for(const dir of [-1,1])
     box(.024,centre,.046,.012,.278,.004,'paper',0,false,turn(0,0,dir*.497));
    else box(.021,centre-.028,.046,.244,.031,.004,'paper',0,false,turn(0,0,-.76));
   }else if(i===5){
    // The hourglass on the end of the History stack.
    arc(0,0,.119,'sand');
    for(const sign of [-1,1]){
     box(.022,centre+sign*.089,.044,.166,.021,.003,'walnut');
     box(.022,centre,.044,.013,.201,.003,'ink',0,false,turn(0,0,sign*.626));
    }
    arc(0,-.061,.042,'walnut',.045,.396);
    arc(0,.046,.016,'walnut',.045,.824);
   }else if(i===1){
    // Literature. Two leaves and a recessed gutter.
    for(const dir of [-1,1]){
     const lean=turn(0,0,.232*dir);
     box(.021+dir*.064,centre-.009,.042,.132,.124,.004,'oak',0,false,lean);
     box(.021+dir*.064,centre+.007,.044,.122,.114,.003,'paper',0,false,lean);
    }
    box(.021,centre-.013,.047,.013,.136,.002,'walnut');
   }else if(i===4){
    for(const dir of [-1,1]){
     arc(.061*dir,0,.101,'sand',.044,.362,dir*1.07);
     arc(.054*dir,-.034,.063,'chalk',.045,.351,dir*.514);
    }
   }else{
    arc(0,0,.115,'ochre');
    arc(0,0,.093,'key',.043);
    for(let n=-1;n<=1;n++)arc(n*.061,-.031*n,n?.014:.025,'ochre',.044);
   }
   const tilt=new T.Matrix4().makeRotationFromEuler(new T.Euler(-.491,v,j===1?-.052:0,'YXZ'));
   end(tilt.multiply(new T.Matrix4().makeTranslation(0,-room.y,0))
    .premultiply(new T.Matrix4().makeTranslation(x+side*a,room.y+.533+h*.449,z+side*(.536-h*.224))));
  }
 }
 rail(.949,1.168,0,.056,'ink');
 for(const side of [-1,1])b(.931*side,1.173,0,.096,.155,.208,'oak',.017,true);
 cast.block(x,z,1.867,1.169,.509);
 cast.block(x,z,1.839,.176,1.241);
 cast.top(x,z,1.904,.113,1.184);
 fixtureStops(colliders,'Library_new',[[x,room.y,z]]);
}

// The printed legend and deck number are the original extruded type
// in areas.js. Seat them against enamel, clear of the Practice studio
// glass so a reader can still see the corridor below the strip.
export function titleRail({box,pipe},room,cast,colliders){
 const {x,y,z}=room;
 // The side wall and its type move with desktop passage
 // refits. Take the finished face rather than the original 52 m bay.
 const u=x-room.width*.5+.109;
 box(u,3.048,z,.098,.492,4.54,'ink',.024,true);
 for(const side of [-1,1]){
  box(u+.046,3.048,z+side*2.153,.044,.477,.071,'oak');
  box(u,3.336,z+side*1.92,.146,.142,.228,'walnut');
  pipe([u+.013,3.05,z+side*2.019],[u+.075,3.05,z+side*2.019],.062,'oak');
 }
 // An upturned brass backing catches the bottom edge of the sign.
 box(u+.001,2.818,z,.178,.057,4.61,'oak');
 fixtureStops(colliders,'Library_lintel',[[u,y+2.796,z]]);
 cast.block(u,z,.146,4.54,3.316,2.81);
}

// Both display lights fit against the overhead battens. The shaded
// opening and the floor beam take their centre from the same register.
export function indexLights({box,pipe},room,colliders){
 const feet=[];
 for(const [x,z] of fittings.exhibit.centres){
  for(const end of [-1,1]){
   box(x+end*.82,3.312,z,.112,.18,1.329,'walnut');
   box(x,3.176,z+end*.511,1.968,.162,.084,'pine',.014,true);
   pipe([x-.992,3.145,z+end*.539],[x+.992,3.145,z+end*.539],.031,'oak');
   for(const t of [-1,1])
    box(x+end*.874,3.164,z+t*.493,.078,.173,.188,'ink');
  }
  box(x,3.219,z,1.776,.142,.96,'ink');
  box(x,3.158,z,1.636,.071,.914,'opal');
  box(x,3.119,z,.091,.056,.965,'walnut');
  feet.push([x,room.y+3.094,z]);
 }
 fixtureStops(colliders,'Library_light',feet);
}
