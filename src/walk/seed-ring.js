import * as T from 'three';
import {paint,fonts} from '../album.js';
import {fixtureStops} from './album-kit.js';
import {roomKeys} from './light-sources.js';

// Reserve the two right corners of the existing nursery sheet.
const plate=[816,1863,589,146],tag=[1417,1863,271,146];
const dial=[1738,1480,300,300],tea=[1701,1863,299,146];
export function nurseryLabels(g){
 scaleFace(g);
 g.save();
 function badge(uv,id,c,sz){
  const [l,t,w,h]=uv;
  g.fillStyle=paint[c];g.fillRect(...uv);
  g.fillStyle=paint.chalk;g.font='800 '+sz+'px '+fonts.title;
  g.textAlign='center';g.textBaseline='middle';g.fillText(id,l+w*.5,t+h*.52,w-53);
 }
 badge(plate,'GERMINATION','ink',93);
 badge(tag,'TRAY 03','pine',75);
 g.restore();
}

// A single hanging scale at the orchard's west end. It clips to the fork on
// the sunny side, entirely inside the cross aisle's outer line. Keep the
// balance open between the two wires so the fruit shows from the valve.
function scaleFace(g){
 const {ink,clay,chalk,pine,cedar,mint,paper}=paint;
 g.save();
 g.translate(dial[0]+150,dial[1]+150);
 g.fillStyle=paper;g.fillRect(-150,-150,300,300);
 // Five kilos full scale with ticks at every 100 grams.
 g.lineWidth=5;g.strokeStyle=ink;g.beginPath();g.arc(0,0,131,.73,Math.PI-.73,true);g.stroke();
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';
 g.font='bold 30px '+fonts.label;
 for(let i=0;i<=50;i++){
  const a=Math.PI-.73+(Math.PI+1.46)*i/50;
  const u=Math.cos(a),v=Math.sin(a);
  const k=i%10===0?102:i%5===0?111:120;
  g.lineWidth=i%10?3:6;g.beginPath();g.moveTo(u*128,v*128);g.lineTo(u*k,v*k);g.stroke();
  if(i%10===0)g.fillText(String(i/10),u*84,v*84);
 }
 g.fillStyle=pine;g.fillRect(-43,45,86,45);
 g.font='800 32px '+fonts.title;g.fillStyle=chalk;g.fillText('kg',0,67);
 // Leave the tare mark on the zero end of the scale.
 g.rotate(-.73);g.fillStyle=clay;g.fillRect(-144,-6,18,12);g.restore();
 // The shift and request travel with the pan. One folded corner.
 g.save();g.translate(tea[0],tea[1]);
 g.fillStyle=chalk;g.fillRect(0,0,tea[2],tea[3]);
 g.fillStyle=mint;g.fillRect(3,4,32,141);
 g.fillStyle=ink;g.font='bold 36px '+fonts.label;g.fillText('S2',226,129);
 g.font='italic 30px '+fonts.body;g.fillText('for',143,33);
 g.beginPath();g.moveTo(247,0);g.lineTo(300,0);g.lineTo(300,51);g.fillStyle=clay;g.fill();
 g.strokeStyle=ink;g.lineWidth=7;g.lineJoin='round';g.lineCap='round';
 g.beginPath();
 g.moveTo(52,65);g.bezierCurveTo(66,9,143,25,64,108);g.lineTo(49,122);g.lineTo(105,109);
 g.moveTo(137,41);g.quadraticCurveTo(120,130,151,95);g.moveTo(116,70);g.lineTo(157,59);
 g.moveTo(153,87);g.bezierCurveTo(206,61,173,42,161,76);g.bezierCurveTo(146,111,185,99,200,74);
 g.moveTo(232,58);g.bezierCurveTo(222,32,180,89,205,91);g.quadraticCurveTo(219,92,232,52);g.quadraticCurveTo(227,104,251,74);
 g.stroke();
 g.strokeStyle=cedar;g.lineWidth=4;g.beginPath();g.moveTo(120,128);g.lineTo(208,112);g.stroke();
 g.restore();
}

export function orchard({add,pipe,box,label},cast,colliders,room){
 const x=room.x-11.098,z=room.z+7.71,head=2.091;
 const yaw=-.655,u=Math.cos(yaw),v=Math.sin(yaw);
 const Q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 const centre=(a,h,b)=>[x+u*a+v*b,h,z-v*a+u*b];
 const [dx,dz]=roomKeys.grow.ray;
 const project=([x,h,z])=>[x+dx*h,z+dz*h];
 function line(a,b,r,c){
  pipe(a,b,r,c);
  const [x,z]=project(a),[X,Z]=project(b),l=r/Math.hypot(x-X,z-Z);
  const p=l*(Z-z),q=l*(x-X);
  cast.print([[x+p,z+q],[X+p,Z+q],[X-p,Z-q],[x-p,z-q]]);
 }
 const top=room.x-11.38,riser=room.z+7.46;
 for(const h of [2.057,2.307])box(top,h,riser,.152,.097,.143,'key',.019,true);
 line([top,2.307,riser],[x,2.307,z],.04,'ocean');
 line([top,2.057,riser],[x,2.307,z],.022,'pine');
 line([x,2.307,z],[x,2.208,z],.039,'ochre');
 const disc=(r,from,to,swatch)=>add(new T.CylinderGeometry(r,r,to-from,32).rotateX(Math.PI/2),
  ...centre(0,head,(from+to)*.5),swatch,false,Q);
 disc(.194,-.075,.044,'pine');disc(.198,.021,.069,'ink');disc(.178,.045,.072,'sand');
 add(new T.CircleGeometry(.162,36),...centre(0,head,.073),'chalk',false,Q,dial);
 // A real spindle and counterweight put the needle just off the scale face.
 line(centre(-.135,head-.032,.079),centre(.043,head+.01,.079),.006,'garnet');
 disc(.022,.074,.088,'ink');disc(.01,.087,.093,'ochre');
 disc(.159,-.084,-.074,'ocean');
 for(const a of [-.06,0,.06])box(...centre(a,head,-.087),.022,.139-Math.abs(a),.018,'teal',0,false,Q);
 const rim=[];
 for(let i=0;i<26;i++){
  const a=i*Math.PI/13;
  rim.push(project(centre(.19*Math.cos(a),head+.19*Math.sin(a),0)));
 }
 cast.print(rim);
 line(centre(0,1.867,0),centre(0,1.977,0),.024,'key');
 const y=1.337;
 for(const s of [-1,1]){
  line(centre(0,1.881,0),centre(s*.217,y,0),.009,'ink');
  box(...centre(s*.217,y,0),.043,.087,.068,'pine',.011,false,Q);
 }
 // Spun metal pan. The brass rolled edge sits above a blue lower return.
 const bowl=(a,b,p,q,m)=>add(new T.CylinderGeometry(b,a,q-p,28),x,(p+q)/2,z,m);
 bowl(.128,.186,1.22,1.257,'ink');
 bowl(.186,.221,1.257,y,'teal');
 bowl(.221,.229,y-.009,y+.014,'ocean');
 bowl(.229,.224,y+.014,y+.024,'sand');
 bowl(.199,.202,y+.023,y+.026,'pine');
 for(const h of [1.25,y])cast.oval(x,z,h===y?.225:.177,h===y?.225:.177,h);
 // Pair each little sunlit cap with a single darker skin. No fruit texture.
 function fruit(a,h,b,r,rot){
  const p=centre(a,h,b);
  const q=new T.Quaternion().setFromEuler(new T.Euler(rot*.18,yaw,rot,'YXZ'));
  const citrus=(l,c)=>add(new T.LatheGeometry(l.map(([x,y])=>new T.Vector2(x*r,y*r)),10),...p,c,false,q);
  citrus([[0,-1.15],[.4,-1.02],[.83,-.72],[1,-.32]],'clay');
  citrus([[1,-.32],[1,.22],[.82,.706]],'citron');
  // A single glint on the skin. The three sectors share a latitude.
  const arc=Math.PI/5;
  for(const [first,n,colour] of [[-6,5,'citron'],[-1,1,'chalk'],[0,4,'citron']]){
   const edge=[new T.Vector2(.82*r,.706*r),new T.Vector2(.545*r,.937*r)];
   add(new T.LatheGeometry(edge,n,first*arc,n*arc),...p,colour,false,q);
  }
  citrus([[.545,.937],[.34,1.05],[.178,1.23],[0,1.24]],'citron');
  cast.oval(p[0],p[2],r,r,h);
 }
 fruit(-.117,y+.045,.016,.068,-.45);
 fruit(-.039,y+.06,-.098,.069,.71);
 fruit(.024,y+.059,.078,.072,1.31);
 fruit(.108,y+.04,-.048,.076,.22);
 fruit(-.022,y+.163,-.025,.067,.48);
 // A leaf still on the top fruit, with the blade folded along its vein.
 const branch=centre(-.067,y+.254,-.026);
 line(centre(-.048,y+.205,-.027),branch,.005,'pine');
 line(branch,centre(-.022,y+.244,-.012),.004,'pine');
 const tip=centre(.083,y+.263,-.004);
 for(const [d,tone] of [[-1,'pine'],[1,'leaf']]){
  const points=[branch,centre(-.009,y+.277+.028*d,-.013+.013*d),tip,centre(-.013,y+.274,-.013)];
  const g=new T.BufferGeometry().setFromPoints(points.map(q=>new T.Vector3(...q)));
  g.setIndex([0,1,3,3,1,2,0,3,1,3,2,1]);g.computeVertexNormals();
  add(g,0,0,0,tone);
 }
 const note=centre(.031,1.288,.23);
 box(...note,.271,.128,.018,'sand',0,true,Q);
 label(tea,...centre(.031,1.288,.242),.263,.124,yaw);
 box(...centre(-.063,1.351,.241),.037,.049,.029,'pine',.004,false,Q);
 cast.block(note[0],note[2],.17,.108,1.351,1.221);
 fixtureStops(colliders,'Orchard_pan',[[x,room.y+1.216,z]]);
 fixtureStops(colliders,'Orchard_meter',[[x,room.y+1.493,z]]);
}

// A travelling test rack. The baskets hang level on their trunnions.
// The empty jaw below the valve is the loading position. From the fig
// side the feed divides, leaving the side of the chain guard visible.
export function seedRing({pipe,box,label,add},cast,colliders,room){
 const X=room.x-20.615,Z=room.z-3.24,Y=1.449,R=.916;
 const [sx,sz]=roomKeys.grow.ray;
 const at=(x,y,z)=>[X+x,y,Z+z];
 const vec=Math.PI/2;
 const beam=(p,q,r,c)=>pipe(at(...p),at(...q),r,c);
 const face=(x,y,z,...args)=>box(...at(x,y,z),...args);
 const fit=(x,y,z,w,h,d,t,b=0)=>face(x,y,z,w,h,d,t,b,true);
 const point=(a,r)=>[Y+Math.sin(a)*r,Math.cos(a)*r];
 const shadow=([u,y,v])=>[X+u+sx*y,Z+v+sz*y];
 const ring=(x,ri,ro,t,c,n=44)=>{
  const shape=[[ri,-t/2],[ro,-t/2],[ro,t/2],[ri,t/2],[ri,-t/2]];
  add(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),n).rotateZ(vec),X+x,Y,Z,c);
 };
 const stamp=(theta,r,x)=>shadow([x,...point(theta,r)]);
 // Floor shoes and the removable bath, with a lip over the drain.
 fit(0,.095,0,1.047,.174,2.258,'ink',.059);
 fit(.031,.277,0,.891,.294,2.124,'pine',.044);
 fit(0,.425,0,1.012,.095,2.17,'ocean',.034);
 for(const d of [-1,1]){
  fit(0,.279,d*.784,.966,.218,.422,'ink',.019);
  beam([-.457,.279,d*.784],[-.494,.279,d*.784],.059,'teal');
  face(-.498,.287,d*.784,.015,.077,.018,'chalk');
  fit(.323,1.007,d*.232,.158,1.224,.139,'key',.023);
  cast.block(X+.323,Z+d*.232,.158,.139,1.627);
 }
 label(plate,...at(-.42,.272,.041),.941,.185,-vec);
 cast.block(X,Z,1.042,2.222,.448);

 // One mechanical rail with six pins, a keeper and a loading gate.
 ring(.109,.791,1.022,.163,'ink');
 ring(-.002,.844,.976,.088,'ocean');
 ring(.197,.839,.921,.023,'sky');
 ring(-.052,.982,1.013,.034,'teal');
 const station=(i,r)=>point((i+.5)*(Math.PI/3),r);
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
  cast.print([stamp(a,.791,.14),stamp(a,1.023,.14),stamp(b,1.023,.14),stamp(b,.791,.14)]);
 }
 for(let i=0;i<3;i++){
  const a=i*(Math.PI*2/3)+.156;
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-a);
  face(.148,...point(a,.461),.137,.106,.865,'key',.016,true,rotation);
  const tip=point(a,.877);
  beam([.024,...tip],[.28,...tip],.068,'oak');
  const strip=(r,h)=>shadow([.148,Y+Math.sin(a)*r+Math.cos(a)*h,Math.cos(a)*r-Math.sin(a)*h]);
  cast.print([strip(.1,-.05),strip(.881,-.05),strip(.881,.05),strip(.1,.05)]);
 }
 beam([-.192,Y,0],[.462,Y,0],.22,'key');
 beam([-.196,Y,0],[-.246,Y,0],.183,'teal');
 beam([-.248,Y,0],[-.263,Y,0],.113,'ink');
 // Folding crank latched against the face of the axle.
 fit(-.277,Y,.042,.043,.072,.259,'sky',.016,true);
 beam([-.257,Y,.149],[-.329,Y,.149],.048,'ink');
 beam([-.322,Y,.149],[-.416,Y,.149],.034,'orange');
 beam([-.416,Y,.149],[-.432,Y,.149],.037,'clay');
 cast.block(X+.123,Z,.693,.391,Y+.204,Y-.202);
 // A quick-disconnect on the rear leg feeds the bath from above.
 const pipeY=2.984;
 beam([.406,1.431,0],[.406,pipeY,0],.068,'pine');
 beam([-.06,pipeY,0],[.42,pipeY,0],.069,'pine');
 for(const h of [1.743,2.399,2.927])beam([.406,h,0],[.406,h+.112,0],.102,'ink');
 cast.block(X+.406,Z,.132,.132,pipeY,Y);

 // Narrow to broad. The cotyledons face up. The larger leaves fold
 // outward over the cup, with a pale vein along one side of the fold.
 const plant=(y,z,stage)=>{
  const sizes=[.141,.204,.262,.324,.398];
  const pairs=[['shoot','leaf'],['leaf','mint'],['shoot','mint']];
  // Direction, reach, lift and twist vary by tray. Lower leaves
  // droop over the rim, while the upper fans open to the lamp.
  const h=sizes[stage],x=-.295;
  for(let j=0;j<stage+2;j++){
   const side=(j%2)*2-1;
   const scale=[.96,.88,1,.79,.93,.68][j];
   const length=h*scale,tilt=[1.37,1.02,.768,.412,.18,.742][j]+(stage===3?.16:0);
   const twist=.032*(2-j)+.074*side;
   const dz=side*length*Math.sin(tilt),dy=length*Math.cos(tilt)+.061;
   const center=[x+twist*.5,y+dy*.52+length*.255,z+dz*.496];
   const span=length*(.101+.021*stage);
   const geometry=new T.BufferGeometry();
   const verts=[];
   for(const [a,k] of [[0,0],[.36,.87],[.6,1],[.81,.681],[1,0]]){
    const u=x+twist*a,v=y+dy*a+length*1.07*a*(1-a);
    const spread=dz*a+dy*a*(1-a)*side*.23;
    for(const side of [-1,0,1]){
     verts.push(u+Math.abs(side)*k*span*.56,v-dz*k*side*span/length,z+spread+dy*k*side*span/length);
    }
   }
   geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   for(const s of [0,1]){
    const indices=[];
    for(let a=s;a<=s+9;a+=3)indices.push(a,a+1,a+3,a+1,a+4,a+3,a+3,a+1,a,a+3,a+4,a+1);
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    add(geometry,X,0,Z,s?pairs[Math.floor(j/2)][(j+stage)%2]:(stage>1?'pine':'leaf'));
   }
   // One shape per blade at the actual tip and root of this cutting.
   const mid=shadow(center);
   cast.print([shadow([x,y,z]),[mid[0]+span,mid[1]],shadow([x+twist,y+dy,z+dz]),[mid[0]-span,mid[1]]]);
  }
 };

 const basket=(i,stage)=>{
  const [y,z]=station(i,R);
  const x=-.297;
  beam([.066,y,z],[-.218,y,z],.049,'key');
  beam([-.081,y,z],[-.114,y,z],.112,'oak');
  fit(-.188,y,z,.114,.229,.071,'ocean',.024);
  if(stage===null){
   // Just a bent spring on the open peg by the valve.
   fit(-.259,y-.081,z,.157,.063,.156,'ochre',.018);
   beam([-.339,y-.088,z],[-.339,y+.018,z],.032,'ink');
   cast.block(X-.183,Z+z,.338,.132,y+.082,y-.128);
   return;
  }
  const height=i===4?.093:.201;
  const collar=(r,b,h,c)=>add(new T.CylinderGeometry(r,b,h,12),...at(x,y+h/2,z),c);
  add(new T.CylinderGeometry(.164,.123,height,12),...at(x,y-height/2+.059,z),stage===2?'oak':'chalk');
  // A detachable dark shoe sits below the ceramic cup.
  add(new T.CylinderGeometry(.135,.115,.032,12),...at(x,y-height+.059,z),'ocean');
  collar(.186,.179,.064,'pine');
  collar(.147,.131,.071,'ink');
  beam([x-.174,y+.012,z],[x-.202,y+.012,z],.035,'ocean');
  if(stage===2){
   fit(x-.195,y-.069,z,.038,.112,.282,'pine',.013);
   label(tag,...at(x-.218,y-.069,z),.275,.106,-vec);
  }
  plant(y+.061,z,stage);
  cast.block(X+x,Z+z,.358,.357,y+.064,y-height+.057);
 };
 basket(1,null);
 for(const [i,stage] of [[0,3],[2,4],[3,1],[4,0],[5,2]])basket(i,stage);
 fixtureStops(colliders,'Seed_bath',[[X,room.y,Z]]);
 fixtureStops(colliders,'Seed_hub',[[X-.063,room.y+.461,Z]]);
 fixtureStops(colliders,'Seed_crown',[[X+.009,room.y+2.059,Z]]);
 fixtureStops(colliders,'Seed_takeoff',[[X+.407,room.y+2.466,Z]]);
}
