import * as T from 'three';
import {paint as p,fonts} from '../album.js';
import {fixtureStops} from './album-kit.js';
import {roomKeys,fittings} from './light-sources.js';
import {sweep,stencil} from './deck-transfer.js';

const tau=Math.PI*2;
// The second tender and its OUTER nacelle in transfer-finish.
// Survey plane on the engine skin is at z = -33.20.
const motor=[195,-32.1],run=197;
const liftStation=[197,-35.08];
const board=[0,1357,1014,82],ticket=[1024,1357,1014,82];
const stamp=[0,1821,426,83],bench=[432,1821,582,83];
const note=[1025,1821,437,83],ready=[1477,1821,561,83];

export function serviceInk(g){
 g.save();
 g.textAlign='center';
 function plate([x,y,w,h],field,ink,word,size){
  g.fillStyle=field;g.fillRect(x,y,w,h);g.fillStyle=ink;
  g.font='800 '+size+'px '+fonts.label;
  g.fillText(word,x+w*.5,y+h*.74,w-28);
 }
 plate(board,p.key,p.chalk,'02   /   ROTOR  SERVICE',67);
 g.fillStyle=p.key;g.fillRect(...ticket);
 g.fillStyle=p.ochre;g.fillRect(1090,1373,883,52);
 g.fillStyle=p.sunleaf;g.fillRect(1290,1383,482,31);
 g.fillStyle=p.ocean;g.fillRect(1491,1367,80,62);
 plate(stamp,p.ochre,p.key,'02  LIFT',68);
 plate(bench,p.ink,p.paper,'SHAFT     02',66);
 plate(ready,p.key,p.ochre,'BRAKE   ON',67);
 g.fillStyle=p.chalk;g.fillRect(...note);
 g.translate(1087,1881);g.rotate(-.034);
 g.strokeStyle=p.key;g.lineWidth=6;g.lineJoin='round';g.lineCap='round';
 // Grease pencil check and the second shift's 6/6 torque tally.
 const mark=points=>{g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.stroke();};
 mark([[0,-24],[11,-4],[51,-44]]);
 for(const t of [78,164]){
  g.beginPath();g.moveTo(t+28,-44);g.bezierCurveTo(t+4,-43,t-9,-1,t+8,1);
  g.bezierCurveTo(t+31,7,t+31,-29,t+3,-14);g.stroke();
 }
 mark([[149,-44],[117,5]]);
 mark([[231,-9],[244,-7]]);
 mark([[291,-38],[265,-38],[254,-22],[282,-22],[279,2],[250,2]]);
 mark([[307,-25],[319,-39],[337,-39],[338,-26],[305,4],[337,3]]);
 g.restore();
}

const rz=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a);
const rx=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a);

function rotor({add,box,label,pipe},cast,colliders,y){
 // A concentric blade pack on its locking yoke, on the same 197 m
 // section as the open test stand at 02. Both faces can be inspected.
 const x=run,z=-3.32,Y=4.372;
 const along=(r,c,dx,w,n=24)=>add(new T.CylinderGeometry(r,r,w,n),x+dx,Y,z,c,false,rz(Math.PI/2));
 const hoop=(r,w,dx,c)=>add(new T.TorusGeometry(r,w,6,36).rotateY(Math.PI/2),x+dx,Y,z,c);
 along(.387,'ocean',0,1.014);along(.998,'ink',0,.559,36);
 hoop(.953,.134,0,'sky');
 for(const side of [-1,1]){
  const face=side*.295;
  const disc=(a,b,h,c)=>add(new T.RingGeometry(a,b,40).rotateY(side*Math.PI/2),x+h*side,Y,z,c);
  hoop(.973,.123,face,'key');
  hoop(1.03,.044,.414*side,'teal');
  disc(.819,.972,.419,'paper');
  hoop(.803,.036,.415*side,'ink');
  for(let j=0;j<10;j++){
   const a=tau*j/10,c=Math.cos(a),s=Math.sin(a);
   box(x+.327*side,Y+.56*c,z+.56*s,.063,.498,.129,j===4?'ochre':'sky',0,false,rx(a+.395));
   if(j%2===0)pipe([x+.412*side,Y+.907*c,z+.907*s],[x+.439*side,Y+.907*c,z+.907*s],.042,'key');
  }
  along(.398,'key',.403*side,.224);
  along(.302,'ochre',.513*side,.068);
  along(.248,'ocean',.568*side,.073,8);
  along(.176,'key',.617*side,.043,8);
  along(.087,'mint',.64*side,.041,12);
  // Straps rise from the case lugs to a spreader. The sockets on
  // the beam run on the *outside* of the two strips of opal glass.
  box(x,Y,z+.959*side,.984,.397,.221,'key',.048,true);
  box(x,5.085,z+.924*side,.166,1.491,.157,'ochre',.021,true,rx(-side*.13));
  box(x,5.597,z+.862*side,.318,.579,.271,'key',.024,true);
  box(x,6.067,z+.97*side,.981,.298,.329,'ocean',.038,true);
  for(const face of [-1,1])box(x+.506*face,6.22,z+.97*side,.194,.486,.31,'key',.021);
 }
 box(x,5.834,z,.651,.42,2.87,'ocean',.032,true);
 for(const side of [-1,1])label(stamp,x+.331*side,5.827,z,1.527,.289,side*Math.PI/2);
 const [dx,dz]=roomKeys.bay.ray;
 for(const side of [-1,1]){
  const q=Array.from({length:32},(_,i)=>{
   const a=i*tau/32,h=Y+1.09*Math.cos(a);
   return [x+side*.345+dx*h,z+1.09*Math.sin(a)+dz*h];
  });
  cast.print(q);
  cast.block(x,z+side*.939,.164,.161,5.8,4.32);
 }
 cast.block(x,z,.68,2.87,6.036,5.628);
 fixtureStops(colliders,'Bay_rotor',[[x,y+3.307,z]]);
 fixtureStops(colliders,'Bay_crab',[[x,y+5.572,z]]);
}

// Hoist 02 carries the dispatch copy of the socket check on the arm.
// File the original on the bench. The two copies share the tick and
// torque count from the same hand. Clear both faces of the pad number.
export function liftSheet({add,box,pipe,beginSection},cast,x,z,colliders,y){
 const a=x+.382,top=4.241,hook=z+3.079;
 // Small clamp over the inside edge of the case and a free wire bail.
 box(x,top,z+2.795,.779,.23,.195,'key',.027,true);
 box(x+.037,top+.043,hook-.117,.831,.088,.486,'sky');
 pipe([x+.198,top+.038,hook],[a+.071,top+.038,hook],.066,'ink');
 pipe([a+.057,top+.038,hook],[a+.092,top+.038,hook],.047,'ochre');
 pipe([a,top+.035,hook],[a,top-.218,hook],.031,'ink');
 // Use one pivot for the board, loose sheet, tape and clamp shadow.
 const tag=beginSection();
 const part=(u,v,d,w,h,t,c,r=0,edge='flat')=>box(d,v,-u,t,h,w,c,r,edge);
 part(0,0,0,.865,1.216,.074,'key',.035,true);
 part(0,0,.042,.807,1.164,.012,'ochre');
 part(.034,-.026,.06,.769,1.056,.017,'chalk');
 part(0,.463,.071,.411,.169,.022,'lavender');
 part(0,.507,.102,.392,.147,.077,'ocean',.018,true);
 part(0,.569,.143,.206,.077,.035,'sky');
 // Socket order sketched over the counterfoil. One bolt rechecked.
 const washer=(u,v,r,d,c,n=24)=>add(new T.CircleGeometry(r,n).rotateY(Math.PI/2),d,v,-u,c,'flat');
 washer(0,.144,.269,.072,'key',36);
 washer(0,.144,.23,.075,'chalk',36);
 for(let i=0;i<6;i++){
  const turn=i*Math.PI/3;
  washer(.205*Math.cos(turn),.144+.205*Math.sin(turn),.045,.079,i===2?'ochre':'ink',10);
 }
 washer(0,.144,.121,.079,'ocean',6);
 washer(0,.144,.065,.081,'chalk',6);
 part(.035,-.162,.074,.644,.019,.004,'sky');
 add(new T.PlaneGeometry(.625,.194).rotateY(Math.PI/2),.076,-.316,-.018,null,'flat',null,[1054,1821,250,83]);
 part(-.23,-.517,.083,.199,.092,.014,'ochre');
 part(.083,-.491,.073,.327,.019,.004,'ocean');
 const lean=.115;
 const mid=3.479;
 // The batch already includes deck height. Pitch the sheet at the
 // hook, keeping both the upper edge and the steering stop together.
 tag(new T.Matrix4().makeRotationX(lean).setPosition(a,y+mid,hook-Math.sin(lean)*.55)
  .multiply(new T.Matrix4().makeTranslation(0,-y,0)));
 const [dx,dz]=roomKeys.bay.ray;
 cast.print([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
  const h=mid+v*.608*Math.cos(lean)+u*.432*Math.sin(lean);
  const lateral=(v*.608-.55)*Math.sin(lean)-u*.432*Math.cos(lean);
  return [a+dx*h,hook+lateral+dz*h];
 }));
 fixtureStops(colliders,'Bay_lift_ticket',[[a+.044,y+mid-.608,hook-Math.sin(lean)*.55,lean,Math.PI/2]]);
 fixtureStops(colliders,'Bay_lift_clip',[[x+.04,y+top-.224,hook-.113]]);
}

// Light through a steel cage sunk into the existing lane stripe.
// Draw the brass ends and the two cells together. No additive plane.
export function markerLenses({add}){
 for(const x of [156,190])for(const s of [-1,1])for(const z of [s*12,s*34.5]){
  for(let i=0;i<6;i++){
   const a=x+i*4;
   add(new T.PlaneGeometry(.962,.236).rotateX(-Math.PI/2),a,.039,z,null,'flat',null,ticket);
  }
 }
}

// The overhaul light slides on the last complete liner rib at pad 02.
// The folded arms leave the approach to the trolley free even at full
// jump height. The carriage is behind its own shutter. The shutter
// and lower lip cut the beam, never the arms above the light.
function benchLamp({add,box,pipe}){
 const {centres:[[x,z]],height:y,radius:r,lip,bar}=fittings.overhaul;
 const [dx,dz]=roomKeys.bay.ray;
 const beam=-141+81*4.285,heel=-38.22;
 const [a,b]=[6.721,6.147];
 box(beam,6.89,-39.644,.268,.38,8.41,'ocean',.042,true);
 box(beam,a,-39.644,.447,.099,8.58,'key');
 for(const d of [-43.394,-38.24,-35.867]){
  box(beam,6.987,d,.792,.267,.455,'sky',.043,true);
  box(beam,6.85,d,.462,.144,.297,'ink');
 }
 box(beam,6.436,heel,.838,.508,1.71,'key',.084,true);
 for(const j of [-1,1]){
  const u=beam+j*.391;
  box(u,6.554,heel,.208,.455,1.17,'sky',.038,true);
  for(const s of [-1,1])pipe([u,6.568,heel+s*.376],[u+j*.142,6.568,heel+s*.376],.132,'ocean');
 }
 const pivot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),
  new T.Vector3(dx,-1,dz).normalize());
 const lens=(u,v,d)=>new T.Vector3(u,v,d).applyQuaternion(pivot).add(new T.Vector3(x,y,z));
 const hinge=lens(0,.623,0);
 const elbow=new T.Vector3(beam+1.326,5.81,z-1.041);
 const toe=new T.Vector3(beam,b,heel);
 function strut(p,q,w,h,tone){
  const span=q.clone().sub(p);
  const axis=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),span.clone().normalize());
  box(...p.clone().lerp(q,.5).toArray(),w,h,span.length(),tone,.021,true,axis);
 }
 strut(toe,elbow,.265,.314,'ocean');
 strut(elbow,hinge,.236,.301,'ink');
 const lower=p=>p.clone().add(new T.Vector3(0,-.301,0));
 strut(lower(toe),lower(elbow),.099,.115,'teal');
 strut(lower(elbow),lower(hinge),.111,.12,'sky');
 for(const u of [toe,elbow,hinge]){
  const {x:i,y:j,z:k}=u;
  for(const [rad,l,c] of [[.277,.368,'key'],[.217,.397,'sky'],[.124,.428,'ochre']])
   add(new T.CylinderGeometry(rad,rad,l,24).rotateX(Math.PI/2),i,j,k,c,'flat');
 }
 const shell=(lo,hi,width,depth,colour)=>{
  const g=new T.CylinderGeometry(hi,lo,depth,56);
  add(g,...lens(0,width,0).toArray(),colour,'flat',pivot);
 };
 shell(.596,.318,.459,.283,'ocean');
 shell(r+.154,.594,.21,.254,'key');
 shell(r+.178,r+.164,.112,.114,'teal');
 shell(r+.099,r+.159,.048,.089,'key');
 shell(r,r,.004,.04,'opal');
 box(...lens(0,-.033,bar).toArray(),r*1.98,.061,.083,'key',0,false,pivot);
 box(...lens(0,-.042,-(r+lip)*.5).toArray(),1.247,.088,r-lip,'key',0,false,pivot);
 box(...lens(0,-.096,-.797).toArray(),.59,.036,.07,'ochre',0,false,pivot);
}

export function rotorBay(kit,cast,colliders,y){
 markerLenses(kit);
 rotor(kit,cast,colliders,y);
 testArm(kit,cast,colliders,y);
 tools(kit,cast,colliders,y);
 benchLamp(kit);
}

// A test arm lowered against the second port nacelle. The head locks
// on the service rail already modelled on the engine. Its post is
// outside the line of the outer studs. The rest of the wing is open.
function testArm({add,box,pipe,label},cast,colliders,y){
 const [x,z]=liftStation,W=motor[0],Y=1.96;
 const [dx,dz]=roomKeys.bay.ray;
 const shell=(h,r,start,end,c,n=22)=>add(new T.CylinderGeometry(r,r,Math.abs(end-start),n).rotateX(Math.PI/2),W,h,z+(start+end)/2,c);
 const circle=(u,h,v,rad,depth,k,n=22)=>add(new T.CylinderGeometry(rad,rad,depth,n).rotateX(Math.PI/2),u,h,v,k);
 const stud=(u,h,v)=>circle(u,h,v,.041,.044,'ink',8);
 const back=(u,h,v,w,H,d,c,r=0,edge=false)=>box(u,h,v,w,H,d,c,r,edge);
 // Extension shoe, guide track and lead screw. The maintenance
 // board is on the end of this arm, outside the loading gates.
 back(x,6.485,z+.74,.734,.601,2.83,'key',.031,true);
 back(x,6.451,z+.74,.777,.219,2.727,'sky');
 for(const t of [-1,1]){
  const u=x+t*.354;
  back(u,5.76,z,.151,1.439,.791,'ocean',.039,true);
  circle(u,5.592,z-.392,.104,.067,'key');
 }
 back(x,5.033,z,.61,2.27,.523,'ocean',.067,true);
 back(x,4.181,z-.291,.396,1.454,.102,'chalkBlue',.018);
 back(x,4.134,z-.358,.228,1.664,.042,'key');
 for(let i=0;i<5;i++)back(x,4.27+i*.124,z-.381,.141,.049,.017,i===2?'ochre':'teal');
 back(x,2.304,z,.418,3.211,.376,'ocean',.055,true);
 back(x,1.836,z-.201,.201,1.991,.053,'sky');
 back(x,.414,z,.736,.731,.711,'key',.065,true);
 back(x,.088,z,.902,.132,.888,'ocean',.022,true);
 back(x,.61,z,.765,.126,.715,'ochre');
 // Flat latticed rocker between pivot and probe, on both cheeks.
 const span=x-W,mid=(x+W)/2;
 for(const t of [-1,1]){
  const v=z+.213*t;
  for(const h of [2.956,3.448])back(mid,h,v,span,.13,.125,'key');
  for(let i=0;i<4;i++)pipe([W+i*.5,i%2?3.449:2.957,v],[W+(i+1)*.5,i%2?2.957:3.449,v],.055,'sky');
  for(const u of [x,W]){
   circle(u,3.201,v,.371,.204,'key');
   circle(u,3.201,v+.106*t,.297,.061,'ochre');
   circle(u,3.201,v+.149*t,.204,.059,'ocean',8);
   circle(u,3.201,v+.186*t,.077,.028,'sky');
  }
 }
 back(W,2.772,z,.33,.975,.29,'ocean');
 back(W,2.732,z-.186,.136,.637,.132,'sky');
 back(mid,4.201,z-.433,3.979,.634,.348,'ocean',.074,true);
 back(mid,4.2,z-.602,3.82,.482,.086,'key',.032);
 label(board,mid,4.205,z-.647,3.699,.347,Math.PI);
 back(mid,3.874,z-.431,3.645,.064,.338,'opal');
 back(W-.08,3.69,z-.184,.248,.582,.547,'ocean');
 // Contrast between the wound lead and the rigid arm. The cable
 // comes out of a boot on the mast and goes into the collar.
 const path=[[x+.008,5.039,.24],[x-.412,5.396,.21],[W+.12,5.105,.157],
  [W-.891,4.372,.153],[W-1.097,3.144,.136],[W-.84,Y+.504,.093],[W-.399,Y+.121,.012]];
 const curve=new T.CatmullRomCurve3(path.map(([u,h,d])=>new T.Vector3(u,h,z+d)));
 add(new T.TubeGeometry(curve,28,.077,8),0,0,0,'key');
 for(const v of [.152,.72,.83]){
  const a=curve.getPointAt(v),b=curve.getPointAt(v+.021);
  pipe(a.toArray(),b.toArray(),.102,'ochre');
 }
 // Recessed read-out, pressure dial, amber detent and a captive pin.
 const len=motor[1]-1.152-z;
 shell(Y,.212,0,len,'sky');
 for(const f of [len-.18,len-.45])shell(Y,.256,f,f+.079,'key');
 shell(Y,.444,len-.056,len+.014,'ocean');
 shell(Y,.532,-.241,.235,'key');
 shell(Y,.482,-.267,-.202,'teal');
 shell(Y,.414,-.279,-.242,'ocean');
 shell(Y,.34,-.29,-.265,'chalk');
 for(let i=-3;i<=3;i++){
  const a=.57*i;
  pipe([W+.263*Math.sin(a),Y+.263*Math.cos(a),z-.297],[W+.307*Math.sin(a),Y+.307*Math.cos(a),z-.297],.014,'key');
 }
 pipe([W,Y,z-.302],[W+.17,Y+.176,z-.302],.025,'orange');
 shell(Y,.053,-.339,-.289,'key',12);
 for(const a of [0,1,2,3])stud(W+.447*Math.sin(.78+1.57*a),Y+.447*Math.cos(.78+1.57*a),z-.276);
 cast.block(x,z,.764,.734,.731);
 cast.block(x,z,.47,.415,6.27,.612);
 cast.block(mid,z-.433,3.96,.35,4.515,3.876);
 cast.block(mid,z,2.051,.643,3.512,2.913);
 cast.block(W,z,.29,.29,3.206,1.992);
 cast.block(W,z+len*.5,.43,len,2.149,1.745);
 cast.block(W,z,1.022,.49,2.419,1.45);
 // Project each chord of the hanging return in the common direction.
 const project=({x,y,z})=>[x+dx*y,z+dz*y];
 for(let i=0;i<14;i++){
  const a=project(curve.getPoint(i/14)),b=project(curve.getPoint((i+1)/14));
  cast.print([[a[0]-.066,a[1]],[b[0]-.066,b[1]],[b[0]+.066,b[1]],[a[0]+.066,a[1]]]);
 }
 fixtureStops(colliders,'Bay_rig',[[x,y+.023,z]]);
 fixtureStops(colliders,'Bay_pivot',[[mid,y+2.872,z]]);
 fixtureStops(colliders,'Bay_gauge',[[W,y+1.443,z]]);
 fixtureStops(colliders,'Bay_probe',[[W,y+1.734,z+len*.5]]);
 fixtureStops(colliders,'Bay_board',[[mid,y+3.875,z-.433]]);
}


// The six sockets have come out of the small tray. Five are back
// in order. The loose one is still fitted to the torque wrench.
function tools({box,add,pipe,label},cast,colliders,y){
 const x=194.386,z=-35.084;
 const shape=(a,h,v,w,t,d,c,r=0,edge=false,turn=null)=>box(x+a,h,z+v,w,t,d,c,r,edge,turn);
 const socket=(a,v,c)=>pipe([x+a,1.149,z+v],[x+a,1.289,z+v],.064,c);
 for(const s of [-1,1])for(const t of [-1,1]){
  const a=.956*s,v=.316*t;
  add(new T.CylinderGeometry(.151,.151,.119,14).rotateX(Math.PI/2),x+a,.166,z+v,'key');
  add(new T.CylinderGeometry(.081,.081,.124,10).rotateX(Math.PI/2),x+a,.166,z+v,'sky');
  shape(a,.315,v,.141,.277,.144,'ocean',.021);
 }
 shape(0,.691,0,2.29,.742,.912,'key',.039,true);
 shape(0,1.076,0,2.395,.136,1.034,'cedar',.033,true);
 shape(0,1.143,0,2.347,.034,1.015,'oak');
 shape(0,.661,.467,2.117,.467,.054,'ocean',.02,true);
 for(let j=0;j<3;j++){
  shape(.481,.465+j*.236,-.454,1.039,.19,.071,'sky',.022,true);
  shape(.483,.512+j*.236,-.502,.67,.032,.036,'key');
 }
 shape(-.572,.677,-.462,.834,.641,.118,'ocean',.043,true);
 shape(-.913,.676,-.529,.049,.297,.086,'ochre',.018);
 label(bench,x-.532,.81,z-.524,.672,.124,Math.PI);
 for(let j=0;j<5;j++)shape(-.731+j*.095,.544,-.526,.039,.14,.027,'key');
 shape(-.32,1.178,-.023,.928,.037,.462,'ocean',.013,true);
 for(let i=0;i<6;i++){
  const a=-.688+.146*i;
  if(i===3)continue;
  socket(a,.044,i===4?'teal':'sky');
  pipe([x+a,1.28,z+.044],[x+a,1.294,z+.044],.044,'key');
 }
 socket(.206,-.198,'key');
 pipe([x+.206,1.244,z-.198],[x+.95,1.24,z+.132],.041,'sky');
 pipe([x+.716,1.24,z+.029],[x+1.103,1.24,z+.201],.065,'ocean');
 shape(-.691,1.167,-.374,.723,.008,.224,'chalk',0,true);
 label(note,x-.66,1.173,z-.375,.631,.144,Math.PI,0,-Math.PI/2);
 shape(-.992,1.18,-.304,.102,.01,.133,'ochre');
 cast.block(x,z,2.34,1.011,1.158,.256);
 for(const a of [-.956,.956])cast.block(x+a,z,.253,.772,.32);
 fixtureStops(colliders,'Bay_tools',[[x,y+.015,z]]);
}

// With the coupling shut the handbrake folds into the recess between
// the two wheels. The label sits below the release, clear of both bars.
export function tugTools({box,pipe,label},x,z){
 box(x+.138,.692,z+1.232,.812,.438,.024,'key',.008,true);
 label(ready,x+.118,.615,z+1.247,.737,.123,0);
 pipe([x-.124,.823,z+1.225],[x+.302,.823,z+1.239],.033,'sky');
 pipe([x+.088,.823,z+1.233],[x+.44,.823,z+1.239],.054,'orange');
}

export function outboard(patch){
 // One stock number beside the maintenance foot. Two curved guide
 // marks are the swing of the arm about its upright.
 patch(196.93,-39.728,6.618,7.337,g=>{
  g.save();g.translate(4.648,-.07);
  sweep(g,0,0,4.377,2.49,3.695,p.ocean,.034);
  sweep(g,0,0,4.024,2.471,3.712,p.sky,.068);
  for(const a of [2.518,2.66,3.39,3.537,3.661]){
   g.save();g.rotate(a);g.fillStyle=p.ocean;g.fillRect(3.956,-.034,.43,.068);g.restore();
  }
  g.restore();
 },87);
 // The bay code faces the tug driver from the outboard tow approach.
 patch(200.81,-43.27,6.788,6.211,g=>{
  g.rotate(Math.PI/2);g.translate(.19,-.17);
  stencil(g,'02',.183,.746,1.92,p.pine);
  g.fillStyle=p.pine;g.fillRect(-1.513,-.786,.132,1.528);
  stencil(g,'ROTOR',.116,1.287,.447);
  // Wheel stop, alignment arrow and a worn pass under the dolly.
  g.fillStyle=p.ocean;g.fillRect(-2.35,-1.211,4.79,.092);
  g.beginPath();g.moveTo(.242,-1.75);g.lineTo(-.106,-1.21);g.lineTo(.568,-1.21);g.fill();
  for(const side of [-1,1]){
   g.fillStyle=p.pine;g.fillRect(2.328*side,-1.42,.087,.334);
  }
  g.fillStyle=p.causeway;
  for(const [i,k] of [[1.922,.42],[2.046,.73],[1.996,.94]]){
   g.beginPath();g.moveTo(i,-2.753*k);g.lineTo(i+.032,-1.83*k);
   g.lineTo(i+.02,-1.425);g.lineTo(i-.006,-1.613);g.fill();
  }
 },116);

 // A pair of tire transfers into the high-load socket outside pad
 // four. The larger ring takes the left wheel when towing out.
 patch(204.45,4.326,4.21,5.34,g=>{
  g.rotate(Math.PI);
  g.save();g.translate(-.585,-.24);
  const clipped=(w,h,c)=>{
   g.beginPath();g.moveTo(-w+.21,-h);g.lineTo(w,-h);
   g.lineTo(w,h-.215);g.lineTo(w-.215,h);g.lineTo(-w,h);g.lineTo(-w,-h+.21);
   g.closePath();g.fillStyle=c;g.fill();g.stroke();
  };
  clipped(.953,.787,p.ocean);clipped(.867,.693,p.chalkBlue);
  sweep(g,.208,0,.422,0,tau,p.key,.059);
  sweep(g,.208,0,.302,.17,5.76,p.sky,.046);
  g.fillStyle=p.ocean;g.fillRect(.105,-.243,.192,.486);
  g.fillStyle=p.ochre;g.fillRect(.144,-.194,.115,.169);
  for(const t of [-1,1]){
   g.fillStyle=p.key;g.fillRect(-.77,.473*t-.07,.243,.138);
   g.fillStyle=p.teal;g.fillRect(-.733,.473*t-.042,.162,.082);
  }
  g.save();g.rotate(-Math.PI/2);stencil(g,'04 B',0,-.383,.26);g.restore();
  g.restore();
  g.fillStyle=p.pine;g.fillRect(-1.534,.756,1.882,.075);
  stencil(g,'TOW',-.768,1.492,.672,p.pine);
  g.beginPath();g.moveTo(.15,1.407);g.lineTo(.32,1.156);g.lineTo(.15,.908);
  g.lineWidth=.082;g.strokeStyle=p.pine;g.stroke();
  for(let i=0;i<4;i++)sweep(g,9.4,2.88,8.15+i*.093,3.232+i*.054,3.702-i*.043,p.causeway,i===1?.076:.037);
 },117);
 // Standing point for the flagging crew. Leave the boundary and
 // the signal team's feet clear.
 patch(178.734,-10.029,2.302,2.394,g=>{
  g.rotate(Math.PI*.666);
  g.fillStyle=p.ocean;g.fillRect(-.695,.406,1.374,.05);
  stencil(g,'01',-.251,.3,.535,p.ocean);
  for(const j of [0,.212]){
   g.beginPath();g.moveTo(.226+j,-.111);g.lineTo(.364+j,.09);g.lineTo(.226+j,.284);
   g.strokeStyle=p.pine;g.lineWidth=.064;g.stroke();
  }
 },137);
}
