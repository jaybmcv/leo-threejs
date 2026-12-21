import {cover,stencil,sweep} from './deck-transfer.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import stops from './album-stops.json' with {type:'json'};
import * as T from 'three';
import {paint,fonts} from '../album.js';
import {fittings,horizonArm,sightLamp,roomKeys} from './light-sources.js';

// Deck 17. The horizon is the actual sill. Its cap, the index at the
// top and the feet of the inclined stays all follow the prepared bow.
const tau=2*Math.PI,up=new T.Vector3(0,1,0);
const radians=a=>a*Math.PI/180;
const plate=[1182,1668,819,205],arcTag=[43,425,804,184];
export function observationScales(g){
 g.save();
 g.fillStyle=paint.key;g.fillRect(...plate);
 g.textAlign='center';g.fillStyle=paint.paper;
 g.font='800 151px '+fonts.title;
 g.fillText('000°',1583,1829,638);
 for(const s of [-1,1]){
  const x=1592+354*s;
  g.fillStyle=paint.teal;
  g.fillRect(x-10,1706,20,125);
 }
 g.fillStyle=paint.ocean;g.fillRect(...arcTag);
 g.fillStyle=paint.chalk;
 g.font='800 103px '+fonts.label;g.fillText('AZ   /   17',arcTag[0]+400,arcTag[1]+131,742);
 g.fillStyle=paint.ochre;g.fillRect(1624,1906,370,118);
 g.fillStyle=paint.key;g.font='800 79px '+fonts.label;
 g.fillText('FOCUS',1809,1991,338);
 g.fillStyle=paint.teal;g.fillRect(58,1782,1040,91);
 g.fillStyle=paint.ink;g.font='800 68px '+fonts.label;
 g.fillText('L E N S    /    0 3',578,1851,920);
 g.restore();
}

function tube(kit,a,b,r,hue,n=12){
 const d=new T.Vector3().subVectors(b,a);
 kit.add(new T.CylinderGeometry(r,r,d.length(),n),...a.clone().lerp(b,.5).toArray(),hue,false,
  new T.Quaternion().setFromUnitVectors(up,d.normalize()));
}

// The optical axis, centre and diameter come from the prepared
// Shared_telescope_base in ship-fixture-lounges. The fork sits over
// the plinth. Nothing steps out into the approach or over the compass.
export function trackingHead(kit,cast){
 const {add,box,pipe,label}=kit;
 const dir=new T.Vector3(Math.sin(Math.PI/2.8),Math.cos(Math.PI/2.8),0);
 const at=(u,l=0,v=0)=>new T.Vector3(203+dir.x*u-dir.y*l,1.26+dir.y*u+dir.x*l,v);
 const cuff=(a,b,r,c)=>tube(kit,at(a),at(b),r,c,32);
 // The bronze support around the native post hides a coincident joint.
 tube(kit,new T.Vector3(203,.797,0),new T.Vector3(203,1.126,0),.151,'cedar',22);
 tube(kit,new T.Vector3(203,.799,0),new T.Vector3(203,.838,0),.155,'ochre',22);
 cuff(-.607,-.532,.237,'ink');
 cuff(-.574,-.558,.239,'ochre');
 cuff(-.526,-.499,.238,'sky');
 cuff(.296,.415,.247,'key');
 cuff(.321,.339,.251,'frost');
 cuff(.516,.566,.275,'ocean');
 cuff(.683,.707,.279,'ink');
 for(let i=-3;i<=3;i++){
  const y=.24*Math.cos(i*.214),z=.24*Math.sin(i*.214);
  tube(kit,at(-.61,y,z),at(-.545,y,z),.009,'sky',6);
 }
 for(const side of [-1,1]){
  const v=side*.345;
  // The open cheek rotates with the pinion. The sighting tube at
  // +.28 sits behind the graduated face.
  const disc=(r,a,b,c)=>pipe([203,1.26,side*a],[203,1.26,side*b],r,c);
  box(203,1.011,v,.257,.579,.109,'ocean',.037,true);
  box(203.002,.811,v,.373,.113,.169,'key',.02,true);
  box(202.862,.974,v,.039,.286,.067,'sky',.012);
  disc(.184,.35,.436,'key');
  disc(.14,.434,.458,'ochre');
  disc(.095,.456,.481,'ocean');
  disc(.062,.478,.487,'teal');
  const rb=.307,place=(a,r=rb,h=.453)=>[203+Math.cos(a)*r,1.26+Math.sin(a)*r,side*h];
  const ring=(a,b,s,c)=>{
   const g=new T.RingGeometry(a,b,28,1,.125,Math.PI-.25);
   if(side<0)g.rotateY(Math.PI);
   add(g,203,1.26,side*s,c,'flat');
  };
  const rim=(r,z,c)=>add(new T.TorusGeometry(r,.017,6,28,Math.PI-.25).rotateZ(.125),203,1.26,side*z,c);
  ring(.242,.337,.447,'key');
  const back=new T.RingGeometry(.242,.337,28,1,.125,Math.PI-.25);
  if(side>0)back.rotateY(Math.PI);
  add(back,203,1.26,side*.441,'ocean','flat');rim(.337,.447,'key');rim(.238,.447,'ocean');
  for(const a of [.154,Math.PI-.154,1.214]){
   pipe(place(a,.168,.416),place(a,.313,.435),.021,'key');
  }
  for(let i=1;i<18;i++){
   const a=radians(i*10);
   pipe(place(a,.32),place(a,i%3?.297:.261),.008,i%3?'sky':'chalk');
  }
  pipe(place(Math.PI/2-Math.PI/2.8,.088,.482),place(Math.PI/2-Math.PI/2.8,.338,.467),.013,'orange');
  // Steel chamfer, brass screw bush and one safety loop.
  for(const dz of [-.363,.363])pipe([203+dz,.649,v],[203+dz,.672,v],.046,'ink');
  cast.block(203,v,.253,.112,1.38,.77);
 }
 // A pocket for the filter packs. The hinge and plate are visible
 // from a seated approach as well as from the eyepiece.
 box(203.15,.698,-.362,.45,.098,.311,'key',.023,true);
 label([36,1774,1088,118],203.157,.748,-.362,.327,.048,Math.PI/2,0,-Math.PI/2);
 box(202.91,.713,-.36,.058,.078,.17,'teal',.008);
 box(202.803,.814,.347,.032,.103,.239,'key',.009);
 label([1620,1899,379,131],202.784,.817,.347,.203,.067);
}

// scripts/v2-plugin strips the window records out of the public walk.
// Keep only the nine web centrelines per side (sill and head in metres),
// and the two ends of the four shoulder panes. check-album-stops
// compares both banks with the selected full layout.
export function sightStays(){
 const sides=[
  [53.149,44.583],[51.507,42.765],[49.615,40.662],[47.462,38.274],
  [45.086,35.574],[42.46,32.519],[39.54,28.992],[36.236,24.794],[32.484,19.526]
 ];
 const stays=[];
 for(const s of [-1,1]){
  const lo=new T.Vector3(212.23,.45,s*6.45),hi=new T.Vector3(204.396,7.1,s*6.45);
  const sill=new T.Vector3(202.85,.45,s*28.348),head=new T.Vector3(202.85,7.1,s*12.425);
  for(let k=0;k<=4;k++)stays.push([lo.clone().lerp(sill,k/4),hi.clone().lerp(head,k/4),k]);
  for(const [j,[a,b]] of sides.entries()){
   const x=173.3+j*3.3;
   stays.push([new T.Vector3(x,.45,s*a),new T.Vector3(x,7.1,s*b),6+j]);
  }
 }
 return stays;
}

// Two leaves expose a narrow field on the lens. A cursor below it
// points to the working side of the sight.
export function bearingLamp({box,add,pipe},cast){
 const {height,centres:[[x,z]],radius:r,stop,limit}=fittings.sight;
 const {aim,normal,across,deck}=sightLamp();
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4()
  .makeBasis(...[aim,normal,across].map(a=>new T.Vector3(...a))));
 const at=(a,y,b)=>new T.Vector3(a,y,b).applyQuaternion(q).add(new T.Vector3(x,height,z)).toArray();
 const slab=(u,y,v,w,h,d,c,ink=false)=>box(...at(u,y,v),w,h,d,c,0,ink,q);
 // The upper saddle stands clear of both neighbouring opal slots.
 box(x,6.968,z,2.982,.269,.742,'key',.048,true);
 box(x,6.838,z,2.794,.066,.444,'sky');
 for(const side of [-1,1]){
  const p=at(0,.132,side*.99);
  const top=[x-.665,6.849,z+side*.253];
  pipe(p,top,.096,'ocean');
  slab(0,.131,side*.94,.36,.259,.414,'key',true);
  pipe(at(0,.131,side*1.127),at(0,.131,side*1.204),.12,'ochre');
 }
 const glass=(lo,hi,y,d,c)=>add(new T.CylinderGeometry(hi,lo,d,56),...at(0,y,0),c,'flat',q);
 // A return of the same opal at the back reads from the door.
 glass(r+.125,r+.112,.223,.086,'opal');
 glass(r+.111,.541,.341,.161,'ocean');
 glass(.544,.529,.441,.063,'key');
 glass(.445,.432,.48,.059,'sky');
 glass(.208,.182,.522,.031,'key');
 glass(.121,.121,.541,.012,'teal');
 glass(r+.147,r+.125,.114,.151,'key');
 glass(r+.111,r+.133,.058,.056,'ochre');
 glass(r+.111,r+.111,.011,.052,'key');
 glass(r,r,-.015,.018,'opal');
 // The lower edge of the slot is nearly twice as open as the upper.
 function shutter(h,s){
  const points=[];
  const a=Math.asin(h/(r+.037));
  for(let i=0;i<=24;i++){
   const t=a+(Math.PI-2*a)*i/24;
   points.push(new T.Vector2((r+.037)*Math.cos(t),s*(r+.037)*Math.sin(t)));
  }
  const plate=new T.ShapeGeometry(new T.Shape(points)).rotateX(Math.PI/2);
  add(plate,...at(0,-.032,0),'ocean','flat',q);
  const w=2*Math.sqrt((r+.037)**2-h*h);
  slab(0,-.055,s*(h+.042),w,.067,.084,'key');
  for(let i=-3;i<=3;i++)slab(i*.143,-.044,s*(h+.142),.032,.034,i%3?.062:.109,'chalk');
 }
 shutter(stop,1);shutter(limit,-1);
 const tip=-.262,lock=.228;
 const blade=[[lock-.074,stop],[lock+.074,stop],[.345,tip+.117],[.281,tip],[.23,tip+.113]];
 const plate=new T.ShapeGeometry(new T.Shape(blade.map(([i,j])=>new T.Vector2(i,j)))).rotateX(Math.PI/2);
 add(plate,...at(0,-.079,0),'key','flat',q);
 cast.print(blade.map(([i,j])=>deck(i,j)));
 slab(lock,-.081,stop+.073,.286,.132,.174,'key');
 slab(lock,-.145,stop+.073,.136,.026,.057,'teal');
}

// Gimbal track concentric with the observation point. The front rail
// is just inside the top of the glass, high enough for the complete
// disc of Mars from the approach. The two lamps share a travelling
// carrier with a brass leading edge.
export function horizonRail(kit,colliders,origin){
 windowStops(colliders,origin);
 const {add,box,label}=kit;
 const Y=6.716;
 const yaw=a=>new T.Quaternion().setFromAxisAngle(up,-a);
 const track=(a,y,r=30.4)=>[173+r*Math.cos(a),y,r*Math.sin(a)];
 function slab(a,r,y,l,h,w,colour,ink=false){
  box(...track(a,y,r),w,h,l,colour,0,ink,yaw(a));
 }
 function rail(a,b,r,y,h,w,c,N){
  const dt=(b-a)/N;
  // Mitred ends on the chords. No overlap on the engraved face.
  for(let j=0;j<N;j++){
   const centre=a+(j+.5)*dt;
   const g=new T.BoxGeometry(w,h,1),q=g.attributes.position;
   for(let i=0;i<q.count;i++)q.setZ(i,q.getZ(i)*2*(r+q.getX(i))*Math.tan(dt/2));
   add(g,...track(centre,y,r),c,false,yaw(centre));
  }
 }
 for(const [r,y,h,w,c] of [[30.38,Y,.37,.51,'ocean'],[30.37,Y-.186,.079,.56,'ink'],[30.11,Y+.119,.025,.06,'ochre'],[30.35,Y+.219,.084,.357,'key']]){
  rail(-.35,.35,r,y,h,w,c,20);
 }
 for(let i=-3;i<=3;i++){
  const a=i*.105;
  slab(a,30.34,6.975,.39,.311,.556,'key',true);
  slab(a,30.05,6.974,.205,.186,.045,'sky');
  slab(a,30.029,6.967,.07,.096,.05,'key');
 }
 for(let j=-25;j<=25;j++)if(Math.abs(j)>=3){
  const h=j%5?.071:.184;
  slab(j*.0125,30.11,Y-.111+h*.5,j%5?.041:.083,h,.056,j%5?'returnFace':'chalk');
 }
 slab(0,30.02,Y,2.034,.519,.24,'key',true);
 label(plate,...track(0,Y,29.889),1.901,.489);
 // The pointer on the scale and the eyepiece share the bearing.
 slab(0,30.02,Y-.289,.125,.168,.226,'lit');
 for(const side of [-1,1]){
  const a=side*horizonArm;
  for(const s of [-1,1])slab(a+.039*s,30.284,6.576,.146,.708,.82,'key',true);
  slab(a,30.245,6.357,2.335,.367,.626,'ocean',true);
  slab(a,29.898,6.344,2.095,.183,.081,'frost');
  slab(a,30.236,6.158,2.058,.052,.422,'opal');
  slab(a-.039*side,29.836,6.348,.071,.147,.113,'teal');
 }
 // A pair of thin stays and three contact strips under the canopy.
 // Use real endpoint coordinates, including the tapered side panes.
 for(const [A,B,k] of sightStays()){
  const offset=A.clone().setY(0).sub(new T.Vector3(151,0,0)).normalize().negate();
  const dir=B.clone().sub(A).normalize();
  const edge=offset.clone().cross(dir).normalize();
  const normal=dir.clone().cross(edge).normalize();
  const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,dir,edge));
  const at=(t,inset,u=0)=>A.clone().lerp(B,t).addScaledVector(normal,inset).addScaledVector(edge,u);
  const bracket=(t,x,z,w,h,d,c,ink=false)=>box(...at(t,x,z).toArray(),w,h,d,c,0,ink,rotation);
  const thick=k===0||k===4||k===9,run=A.distanceTo(B);
  // Pale blue section, one return, glints only on the exposed metal.
  // Wrap the stepped cut where the side row meets the shoulder
  // panes. The two banks expose opposite edges of this section.
  const turn=k===14?0.08:0;
  bracket(.505,.143,-Math.sign(A.z)*turn*.5,.223,.986*run,.231+turn,'key');
  bracket(.505,.251,0,.042,.987*run,.178,thick?'sky':'ocean');
  // A satin return closes the outboard edge of the cap. On the
  // oblique wing sections the backing plate used to peek through on
  // both sides of a thin inset strip. Fold the rim over that edge.
  const wing=k>=6,rim=wing?.054:k>=3?.04:.026;
  bracket(.505,.281,-.092+rim/2,.023,.986*run,rim,wing?'porcelain':'flight','flat');
  for(const t of thick?[.085,.565,.926]:[.092,.919]){
   bracket(t,.213,0,.309,.515,.352,'key',true);
   bracket(t,.381,0,.061,.273,.266,'sky',true);
   bracket(t+.007,.43,0,.058,.054,.145,'chalk');
   if(t>.5&&t<.6){
    bracket(t,.264,0,.371,.162,.622,'ocean',true);
    for(const s of [-1,1])tube(kit,at(t,.355,.246*s),at(t,.47,.246*s),.06,'ochre');
   }
  }
  // The underside sits over the window's existing opaque kick plate.
  bracket(.03,.156,0,.269,.387,.427,'ocean',true);
 }
}

// Short contacts on the reading table, in the direction of the sight.
// The cylinder's footprint and its displaced rim form one convex mark.
export function readingContact(cast,x,z,r){
 const [dx,dz]=roomKeys.lounge.ray;
 const ring=Array.from({length:24},(_,i)=>{
  const a=i*Math.PI/12,u=Math.cos(a),v=Math.sin(a),h=dx*u+dz*v>0?r*.47:0;
  return [x+r*u+dx*h,z+r*v+dz*h];
 });
 cast.print(ring,'lavender',.804);
}

// A visual log is open under the lamp on the way out. The later shift
// left a marked-up copy at the other end of the crescent. The native
// table, lamp and the seated player's hands keep their own space.
export function nightLogs({add,box,label,pipe},cast){
 for(const [x,z,s] of [[203,11,1],[203,-11,-1],[186,35,-1],[186,-35,1]]){
  const a=s*(x===203?.13:-.107);
  const turn=new T.Quaternion().setFromAxisAngle(up,a);
  box(x-.188,.804,z-.291*s,.588,.008,.338,'lavender',0,false,turn);
  box(x-.207,.823,z-.298*s,.576,.045,.316,'ocean',.012,true,turn);
  box(x-.207,.85,z-.298*s,.538,.017,.283,'chalk',0,false,turn);
  label([52,658,1104,1104],x-.269,.86,z-.278*s,.258,.258,a+Math.PI/2,0,-Math.PI/2);
  box(x-.14,.858,z-.312*s,.014,.009,.275,'ocean',0,false,turn);
  for(let i=0;i<4;i++)box(x-.108+i*.037,.857,z-.313*s,.008,.009,.151+i*.022,'sky',0,false,turn);
  const u=x+.275,v=z+(z===11?.396:.293)*s;
  if(z===11||z===-35){
   readingContact(cast,u,v,.076);
   readingContact(cast,u-.188,v-.125*s,.067);
   // Insulated flask and cap.
   pipe([u,.794,v],[u,.838,v],.074,'key');
   pipe([u,.827,v],[u,1.081,v],.084,z<0?'ocean':'teal');
   pipe([u,.973,v],[u,1.006,v],.087,'paper');
   pipe([u,1.07,v],[u,1.144,v],.087,'key');
   pipe([u,1.139,v],[u,1.157,v],.079,'sky');
   const m=u-.188,n=v-.125*s;
   pipe([m,.802,n],[m,.865,n],.067,'ocean');
   pipe([m,.822,n],[m,.838,n],.068,'teal');
   pipe([m,.865,n],[m,.874,n],.069,'ochre');
   pipe([m,.874,n],[m,.877,n],.058,'walnut');
  }else{
   box(u+.031,.804,v-.016,.312,.005,.193,'lavender',0,false,turn);
   box(u,.858,v,.297,.123,.186,'ink',.03,true,turn);
   box(u,.913,v,.289,.056,.191,'sky',.018,false,turn);
   box(u-.023,.888,v-.102*s,.043,.047,.028,'ochre');
  }
  const z1=z+.08*s,z2=z+.287*s;
  cast.print([[x-.513,z1],[x-.284,z2],[x-.248,z2-.024],[x-.481,z1-.029]],'lavender',.804);
  const dir=new T.Vector3(.229,0,.207*s).normalize();
  const nip=new T.Quaternion().setFromUnitVectors(up,dir);
  const tip=d=>[x-.284+dir.x*d,.818,z2+dir.z*d];
  pipe([x-.513,.818,z1],tip(-.047),.016,'ochre');
  pipe([x-.506,.818,z1+.006*s],[x-.489,.818,z1+.022*s],.017,'ink');
  add(new T.CylinderGeometry(.004,.016,.033,12),...tip(-.031), 'ash','flat',nip);
  add(new T.ConeGeometry(.006,.018,12),...tip(-.007),'ink','flat',nip);
 }
}

// The glazing was raked further inboard at bake time after taking the
// hull contact mesh. On the shoulders, the baked skin can lie 1.1 m
// beyond the visible laminate. Give the two tapered shoulders their
// own inner stop. Subdivide along the changing rake, keeping every
// triangle on its own glazing bay. Local origin is 200, floor, 0.
export function wingLaminate(){
 const data=[],posts=sightStays().filter(([v,,k])=>v.z>0&&k<=4);
 const point=(i,t)=>posts[i][0].clone().lerp(posts[i][1],t).sub(new T.Vector3(200.086,.026,.041)).toArray();
 for(let j=0;j<4;j++)for(let i=0;i<4;i++){
  const a=point(i,j/4),b=point(i+1,j/4),c=point(i+1,(j+1)/4),d=point(i,(j+1)/4);
  data.push(...a,...b,...c,...a,...c,...d);
 }
 return new Float32Array(data);
}

function windowStops(colliders,origin){
 if(!colliders)return;
 const poses=[1,-1].map(side=>new T.Matrix4().makeScale(1,1,side).setPosition(200,origin,0));
 const group=placeServiceCollisions(colliders,'Lounge_laminate',wingLaminate(),poses,stops,'album-');
 // Treat the new contacts like the original glass for sight rays.
 group.bvh.leoWindowFlags=new Uint8Array(stops.Lounge_laminate.index.length/3).fill(1);
 if(colliders.v2Ground&&colliders.v2Ground.groups!==colliders.groups)colliders.v2Ground.groups.push(group);
}

// Keep the community compass visible all the way round. The scale
// picks up its OUTER crease on the port and starboard cheeks only.
// The long arc aft is the line of sight to the wing reading lamps.
export function floorSight(patch){
 const {ochre,key,sky,ocean,pine}=paint;
 const arc=(g,j,r,a,b,c,w)=>sweep(g,0,j,r,radians(a)-Math.PI/2,radians(b)-Math.PI/2,c,w);
 const tooth=(g,u,v,w,h,c)=>{g.fillStyle=c;g.fillRect(u-w/2,v,w,h);};
 // The eye approaches from aft. The radius of these two quadrants
 // comes directly from the compass centre at x 206.24246.
 patch(203.215,0,9.93,3.67,g=>{
  const j=-3.02746;
  for(const [a,b] of [[-66,-7],[26,66]]){
   arc(g,j,4.226,180+a,180+b,ocean,.024);
   arc(g,j,4.283,180+a,180+b,sky,.052);
   for(let i=Math.ceil(a/3)*3;i<b;i+=3){
    const major=i%15===0;
    g.save();g.translate(0,j);g.rotate(radians(i));
    tooth(g,0,3.793,major?.069:.031,major?.352:.145,major?key:ocean);
    if(i===-45||i===45){
     stencil(g,i>0?'315°':'045°',0,4.688,.321,pine);
     tooth(g,0,4.83,.61,.048,ochre);
    }
    g.restore();
   }
  }
 },103);
 // Spectacle table spur. Each tick is a degree of azimuth on
 // the portable finder. Its zero is the tangent along the ship.
 patch(187.2,30.42,7.72,7,g=>{
  const u=-3.47,v=-7.8;
  g.save();g.translate(u,v);
  sweep(g,0,0,8.641,.73,1.543,key,.027);
  sweep(g,0,0,8.723,.73,1.543,sky,.064);
  for(let a=43;a<=88;a++){
   const maj=a%5===0;
   g.save();g.rotate(radians(a-90));
   tooth(g,0,8.433,maj?.041:.026,maj?.196:.106,maj?ocean:sky);
   g.restore();
  }
  g.save();g.rotate(radians(-30));
  tooth(g,0,8.327,.104,.302,pine);
  g.beginPath();g.moveTo(0,8.77);g.lineTo(.202,9.142);g.lineTo(-.202,9.142);g.closePath();g.fill();
  stencil(g,'060°',0,9.673,.374,key);
  g.restore();g.restore();
  // Small warm service lock, with two empty witness holes where
  // the field instrument was bolted down.
  g.save();g.translate(1.182,-1.596);g.rotate(.38);
  sweep(g,0,0,.382,0,tau,ocean,.026);sweep(g,0,0,.281,0,tau,sky,.051);
  for(const side of [-1,1])sweep(g,.177*side,0,.038,0,tau,key,.029);
  tooth(g,0,-.352,.152,.164,ochre);
  stencil(g,'S  2',0,.658,.212,key);g.restore();
 },124);
 patch(196.72,27.32,1.328,2.212,g=>{
  cover(g,1.14,1.873,'LIGHT  8',-1);
 },118);
}

// A punched brass planetarium on the low table behind the starboard
// pair. Its perforated shell follows the lamp's axis. The floor mark
// indexes the power box.
export const lantern=[195,26.95];
export function starLight({add,box,pipe,label},cast){
 const [x,z]=lantern,Y=1.132;
 const turn=new T.Quaternion().setFromAxisAngle(up,-.307);
 const bar=(a,b,r,c)=>pipe([x,a,z],[x,b,z],r,c);
 box(x,.476,z,.959,.032,.657,'cedar',.014,true);
 bar(.491,.552,.241,'key');bar(.547,.58,.218,'ochre');
 bar(.579,.66,.053,'key');
 const set=(g,tone)=>add(g,x,Y,z,tone,'flat',turn);
 const coords=(a,r=.469)=>new T.Vector3(r*Math.cos(a),r*Math.sin(a),0).applyQuaternion(turn).add(new T.Vector3(x,Y,z));
 // Equatorial hoop and tilted polar axis. The quarter rings set
 // the direction of the brass star punched beside the largest lens.
 set(new T.TorusGeometry(.468,.026,6,40),'key');
 set(new T.TorusGeometry(.429,.015,6,40),'ochre');
 set(new T.TorusGeometry(.352,.012,5,28).rotateX(Math.PI/2).rotateZ(-.373),'key');
 for(const a of [-.24,Math.PI-.24])tube({add},coords(a,.411),coords(a,.482),.056,'ocean');
 const unit=new T.Vector3(0,1,0).applyAxisAngle(new T.Vector3(0,0,1),-.373).applyQuaternion(turn);
 const o=new T.Vector3(x,Y,z),rod=t=>o.clone().addScaledVector(unit,t);
 tube({add},rod(-.468),rod(.47),.018,'key');
 tube({add},rod(.399),rod(.489),.045,'ochre');
 // Compression bands shade only the lower part of the globe.
 set(new T.SphereGeometry(.278,24,14,0,tau,0,1.86).rotateZ(-.373),'sunleaf');
 set(new T.SphereGeometry(.278,24,7,0,tau,1.86,Math.PI-1.86).rotateZ(-.373),'teal');
 set(new T.TorusGeometry(.27,.014,6,26).rotateX(Math.PI/2).translate(0,-.079,0).rotateZ(-.373),'ocean');
 for(let i=1;i<=21;i++){
  const a=i*2.39996,dy=.088+1.86*(i-.6)/21;
  const dir=new T.Vector3(Math.sin(a)*Math.sin(dy),Math.cos(dy),Math.cos(a)*Math.sin(dy)).applyAxisAngle(new T.Vector3(0,0,1),-.373);
  add(new T.CircleGeometry(i%4?.012:.025,8),...o.clone().addScaledVector(dir,.279).toArray(),'ocean','flat',
   new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),dir));
 }
 cast.block(x,z,.431,.421,.601,.48);
 cast.block(x,z,.094,.108,.904,.601);
 cast.oval(x,z,.374,.297,Y);
 box(x-.33,.52,z+.068,.22,.037,.4,'paper',.009,true);
 label(arcTag,x-.33,.54,z+.068,.38,.112,Math.PI/2,.08,-Math.PI/2);
}
