import {crop} from './cast-sheet.js';
import {paint as p} from '../album.js';
import {sweep,stencil} from './deck-transfer.js';
import {roomKeys,wingLens,receiverLens,chartLens} from './light-sources.js';
import * as T from 'three';
import {fixtureStops,typeFace} from './album-kit.js';
import inscriptions from './album-type.json' with {type:'json'};
import {plates} from './bridge-plates.js';


// Nominal dimensions of each rear instrument carrier. Each assembly
// sits on the original console. Give the player the actual passage
// underneath the cable channels, including on a running jump.
const upper=s=>s<0?2.625:2.72;
// POWER runs farther aft than the voice circuit across the aisle.
// Its shade reaches over the desk hoods as far as the last breaker.
function cablePan(side){
 const aft=side<0?156.42:158.5,hem=side<0?1.48:.94;
 return {x:(aft+171.5)/2,w:171.5-aft,z:24*side+(hem-.592)/2,d:hem+.592,hem};
}
const bankX=[160,165,170],offset=[-.31,-.575,.36,-.16,.12,-.452];
const widths=[1.48,1,1.29,1.56,1.48,1.11];
const tops=[2.23,2.196,2.142,2.344,2.303,2.267];
export function watchStops(colliders,origin){
 const all=new Map();
 const solid=(id,x,base,z,pitch,yaw)=>{
  let batch=all.get(id);
  if(!batch)all.set(id,batch=[]);
  batch.push([x,origin+base,z,pitch,yaw]);
 };
 for(const s of [-1,1]){
  const b=s*24,feed=upper(s);
  const pan=cablePan(s);
  for(const h of [-1,1])solid(s<0?'Bridge_supply':'Bridge_channel',pan.x,feed-.099,pan.z+h*pan.d/4);
  for(const [i,a] of bankX.entries()){
   const n=i+(s>0?3:0);
   solid('Bridge_opal',a,feed-.193,b);
   solid('Bridge_casing',a,.061,b+s*.425);
   solid('Bridge_title_'+n,a+offset[n],tops[n]-.54,b+s*.63);
   for(const h of [-1,1])solid('Bridge_upright',a+h*.94,1.46,b+.376*s);
  }
  const rise=5.701-feed-.337,run=Math.hypot(.57,1.75);
  solid('Bridge_strut',171.465,(feed+.337+5.701)/2-1.61,s*23.125,
   Math.atan2(rise,run),Math.atan2(1.75*s,.57));
 }
 const lamp=receiverLens;
 solid('Bridge_receiver',lamp.x-.1,lamp.y-lamp.rise-.093,lamp.z);
 solid('Bridge_chart_lamp',chartLens.x-.1,chartLens.y-chartLens.rise-.093,chartLens.z);
 solid('Bridge_pouch',158.884,.967,-23.348);
 solid('Bridge_handle',158.599,1.082,-24);
 solid('Bridge_gauges',165.407,1.549,-24.309);
 solid('Bridge_air_wheel',164.255,.27,-24.676);
 solid('Bridge_rams',169.251,1.593,-24.539);
 solid('Bridge_relay',165,1.577,24.187);
 solid('Bridge_spool',170.702,1.306,24.497);
 solid('Bridge_clip',channelClip.x,channelClip.y-.229,channelClip.z,0,channelClip.yaw);
 solid('Bridge_spindle',160,2.842,24);
 for(const side of [-1,1])solid('Bridge_fork',160+side*.919,3,24);
 for(let i=0;i<12;i++){
  const a=Math.PI*(i+.5)/6;
  solid('Bridge_radio',160+.78*Math.cos(a),3.988+.78*Math.sin(a)-.152,24,a+Math.PI/2);
 }
 for(const [name,poses] of all)fixtureStops(colliders,name,poses);
}

// The 2.400 m wide native console is still solid. The service end
// fits between it and the old 1.2215 m half-width. The return of
// the paper enamel takes the same lavender as the deck below.
function serviceEnd({box,add},a,b,n){
 const x=a+1.205;
 box(a+1.151,.52,b,.108,.944,1.09,'paper',.026,true);
 // Depth from the folded face in millimetres. No cap or pull
 // projects more than 16 mm into the space between two desks.
 const panel=(mm,y,z,h,w,tone)=>{
  box(x+(mm-3)*.001,y,b+z,.006,h,w,tone,0,'flat');
 };
 const disc=(mm,y,z,r,tone,steps=24)=>{
  add(new T.CircleGeometry(r,steps).rotateY(Math.PI/2),x+mm*.001,y,b+z,tone,'flat');
 };
 box(x+.002,.123,b,.011,.105,.984,'key',.004);
 panel(9,.168,0,.022,.924,'sky');
 if(n===2||n===3){
  // Umbilical sockets on DRIVE and RADIO. A dark gasket, a steel
  // collar and a folding grip across the centre of the sealed cap.
  const z=n===2?-.147:.109,y=.569;
  add(new T.CylinderGeometry(.278,.278,.004,48).rotateZ(-Math.PI/2),x,y,b+z,'ocean','flat');
  disc(4,y,z,.249,'key',48);
  disc(6,y,z,.186,'sky',40);
  disc(8,y,z,.169,'ocean',40);
  disc(10,y,z,.14,'ink',40);
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),n===2?-.581:.424);
  box(x+.01,y,b+z,.006,.078,.279,'ink',0,false,q);
  box(x+.014,y+.005,b+z,.004,.042,.228,'teal',0,'flat',q);
  for(const hand of [-1,1])disc(6,y+hand*.214,z,.014,'flight',12);
  for(let i=0;i<4;i++)panel(4,.302+i*.076,n===2?.304:-.289,.035,.201,'ink');
 }else if(n===1||n===4){
  // A filter with a release under the louvres.
  panel(3,.6,0,.556,.71,'key');
  for(let i=0;i<4;i++){
   panel(8,.807-.09*i,0,.052,.64,'sky');
   panel(11,.827-.09*i,0,.013,.64,'porcelain');
  }
  panel(8,.406,0,.076,.228,'teal');
 }else{
  // Paired cartridge doors. The handles sit in the shadow of the lip.
  for(const side of [-1,1]){
   panel(3,.563,side*.183,.59,.325,'ink');
   panel(6,.599,side*.183,.467,.282,'sky');
   panel(9,.634,side*.183,.384,.282,'lavender');
   panel(11,.743,side*.183,.091,.198,'key');
   panel(15,.72,side*.183,.03,.147,'teal');
  }
 }
 for(const y of [.31,.819])for(const z of [-.436,.436]){
  disc(3,y,z,.028,'ocean',16);
  panel(5,y,z,.012,.032,'flight');
 }
}

// Six native two-sided consoles. The aisle faces the status repeaters,
// the seats face the operating panels. Keep the cross passages open.
export function watchBank(kit,cast,s,footprint){
 const {box,pipe,label}=kit;
 const b=s*24,feed=upper(s);
 hanger(kit,cast,s,feed,footprint);
 // The return pan closes the two channels over each watch bank.
 // At this angle splitting out the shadow of every junction box
 // cuts a comb into the floor. Project the full folded envelope
 // once, from the two long edges of the tray, including its depth.
 const pan=cablePan(s);
 box(pan.x,feed,b,pan.w-.048,.172,1.016,'ocean',.021,true);
 for(const side of [-1,1]){
  const z=b+side*.533;
  box(pan.x,feed,z,pan.w,.198,.118,'ink',.021);
  box(pan.x,feed-.061,z+.061*side,pan.w-.08,.038,.016,side===s?'teal':'sky');
 }
 // A downturned visor on the lamp side of both banks shields the
 // little opals from the wing light. Its lower lip throws exactly
 // across the joint between desk and channel.
 box(pan.x,feed-.06,b+(.55+pan.hem)*.5,pan.w-.037,.068,pan.hem-.614,'sky',.014);
 box(pan.x,feed-.021,b+pan.hem-.024,pan.w,.154,.048,'ocean');
 cast.block(pan.x,pan.z,pan.w,pan.d,feed+.099,feed-.099);
 const face=s<0?Math.PI:0;
 for(const [i,a] of bankX.entries()){
  const n=i+(s>0?3:0);
  const flag=plates[['power','air','drive','radio','relay','data'][n]];
  const dial=plates['read'+n];
  const u=a+offset[n];
  const span=widths[n];
  const top=tops[n];
  box(a,feed,b,2.44,.291,1.103,'ocean',.04,true);
  box(a,feed-.107,b,2.5,.095,1.13,'key');
  box(a,feed-.172,b-s*.397,2.218,.043,.251,'opal');
  for(const h of [-1,1]){
   box(a+h*.939,(2.213+feed)/2,b+s*.394,.077,feed-2.109,.106,'sky');
   box(a+h*.949,2.214,b+.382*s,.238,.18,.343,'ocean',.023);
  }
  cast.block(a,b,2.37,1.06,1.06);
  cast.block(a,b+s*.32,1.91,.26,1.67,.92);
  cast.block(u,b+s*.63,span,.12,top,1.64);
  cast.block(a,b-s*1.19,.71,.65,.61);
  cast.block(a,b-s*1.49,.71,.13,1.09,.53);
  box(a,.46,b+s*.508,2.33,.806,.085,'porcelain',.036);
  box(a,.514,b+s*.565,2.161,.568,.052,s<0?'lavender':n===3?'flight':'paper',0,true);
  box(a,1.278,b+s*.363,1.891,.682,.083,'ocean',0,true);
  if(n!==1&&n!==2)label(plates.service,a-.767,.519,b+s*.597,.497,.39,face);
  // End repeaters read along the length of each bank.
  box(a-1.242,.61,b,.062,.528,.924,'key',.024);
  label(dial,a-1.28,.68,b,.889,.25);
  for(let j=0;j<5;j++)box(a-1.28,.435,b-.32+.16*j,.022,.053,.12,j<=i?'teal':'sky');
  box(u,top-.27,b+s*.63,span,.54,.125,'ocean',.036);
  const w=span-.06;
  label(flag,u,top-.261,b+s*.71,w,w*.31,face);
  for(const h of [-1,1]){
   const post=u+h*(span/2-.14);
   box(post,(top+1.107)/2,b+s*.614,.074,top-1.99,.086,'sky');
   box(post,1.6,b+s*.477,.074,.08,.264,'key');
   box(a+h*.78,1.018,b-s*.09,.14,.068,.39,'ink',.019);
   for(let j=0;j<3;j++)box(a+h*.78,1.064,b-s*(.22-.123*j),.08,.036,.077,j===1?'lit':'sky');
   box(a+h*.24,.906,b-s*.621,.069,.067,.186,'key');
  }
  pipe([a-.27,.916,b-s*.707],[a+.27,.916,b-s*.707],.031,'teal');
  pipe([a-.074,.916,b-s*.707],[a+.086,.916,b-s*.707],.032,'paper');
  // On the seat face the prepared graphics stand 21 mm clear of
  // Raised_display. Place the new bezel beyond that lip, not between
  // those two native layers. The sheet on the clip faces the operator.
  box(a,1.298,b+s*.246,1.839,.626,.036,'key',.014,true);
  box(a+.621,1.306,b+s*.211,.296,.36,.024,'paper',.006);
  label(plates['log'+n],a+.626,1.291,b+s*.191,.243,.282,face+Math.PI,.075*(i-1));
  box(a+.625,1.453,b+s*.184,.123,.038,.016,'sand');
  // The drawer and palm rest cover the native laminate. Leave
  // narrow end returns and a pull clear of the seat's swept volume.
  box(a,.509,b-s*.509,2.187,.769,.056,'flight',.023,true);
  box(a,.549,b-s*.541,1.881,.516,.016,'ocean',.014);
  box(a,.554,b-s*.559,1.812,.452,.018,'porcelain',.022,true);
  label(plates.service,a+.629,.563,b-s*.576,.406,.303,face+Math.PI);
  for(let j=0;j<4;j++)box(a-.596,.453+j*.064,b-s*.572,.404,.028,.014,'key');
  box(a,.62,b-s*.587,.37,.084,.047,'ink',.021);
  box(a,.599,b-s*.61,.297,.025,.019,'teal');
  const shift=n===4?-.13:n===5?-.32:(i-1)*.26;
  box(a+shift,1.29,b+s*.419,1.23,.475,.045,'key',.018);
  if(n===1){
   label(plates.service,a+.38,1.29,b+s*.445,.389,.318,face);
   label(plates.gas,a-.195,1.31,b+s*.451,.643,.215,face);
  }else if(n===0||n===2){
   label(n===0?plates.bus:plates.load,a+shift,1.29,b+s*.445,1.17,.435,face);
  }else label(dial,a+shift,1.29,b+s*.445,n===3?1.17:1.,n===3?.327:.28,face);
  label(dial,a-.215,1.282,b+s*.214,1.297,.363,face+Math.PI);
  // Four recessed faders. Crop below the attitude captions on the
  // common switch plate so the radio desk never asks for pitch or yaw.
  const [x,y,d,l]=plates.controls;
  box(a,1.021,b-s*.08,1.681,.052,.417,'ink',.012,true,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),s*.17));
  label([x,y+l*.275,d,l*.725],a,1.058,b-s*.08,1.48,.319,face+Math.PI,0,-Math.PI/2-.17);
  if(n!==2){
   if(n!==1)for(let j=0;j<4;j++)box(a+.776,.66-j*.084,b+s*.599,.42,.039,.021,'ocean');
   box(a-.04,.629,b+s*.61,.62,.132,.057,'key',.022);
   box(a-.04,.63,b+s*.658,.49,.062,.056,'teal',.012);
  }
  if(n===0)breaker(kit,cast,a,b);
  if(n===1)airBoard(kit,cast,a,b);
  if(n===2)driveBoard(kit,cast,a,b);
  if(n===3)radio(kit,cast,a,b);
  if(n===4)patchBay(kit,cast,a,b);
  if(n===5)recorder(kit,cast,a,b);
  box(a-1.16,.52,b,.123,.944,1.09,'paper',.04,true);
  serviceEnd(kit,a,b,n);
  for(const h of [-1,1]){
   box(a+h*.911,1.297,b+s*.32,.085,.704,n===3?.19:.169,'sky',0,true);
  }
  box(a,1.619,b+s*.29,1.928,.089,.292,'porcelain',.027);
  // The backs face the watch seats. No blank monitor slabs above them.
  if(n===1||n===4||n===5){
   const width=n===1?.934:n===4?1.834:.794;
   const offset=n===1?.405:n===4?0:.706;
   const edge=n===1?-.091:n===4?-.191:.013;
   const at=a+offset;
   box(at,1.903,b+s*edge,width,.416,.027,'key',.023,true);
   for(let j=0;j<4;j++)box(at-.107,1.801+j*.067,b+s*(edge-.02),width*.46,.021,.022,'sky');
   label(plates.stamp,at+width*.294,1.867,b+s*(edge-.025),.273,.12,face+Math.PI);
  }
 }
}

// The isolating lever is within reach of the approach. A clipped
// overhaul bag hangs by its straps, clear of the orange handle.
function breaker({box,pipe,label},cast,a,b){
 const u=a-1.107,t=b+.652;
 pipe([u+.126,1.982,t],[u-.149,1.982,t],.032,'ink');
 for(const sign of [-1,1]){
  pipe([u-.117,2.009,t],[u-.117,1.61,t+sign*.206],.024,'pine');
  box(u-.009,1.286,t+sign*.251,.329,.655,.049,'key',.02);
 }
 box(u,1.289,t,.292,.622,.783,'teal',.048,true);
 box(u-.158,1.38,t,.027,.216,.417,'key',.012);
 label(plates.stamp,u-.174,1.376,t,.362,.154);
 box(u-.156,1.134,t,.026,.063,.694,'ocean');
 box(u-.182,1.098,t-.12,.033,.12,.054,'ochre',.011);
 cast.block(u,t,.313,.778,1.6,.966);
 box(a-1.23,1.246,b,.213,.439,.349,'ink',.036);
 box(a-1.384,1.259,b,.152,.311,.153,'orange',.024);
 pipe([a-1.487,1.353,b-.19],[a-1.487,1.353,b+.19],.054,'lit');
 for(const h of [-.97,.97]){
  box(a+h,1.497,b,.31,1.115,.54,'ocean',.06,true);
  for(let j=0;j<3;j++)box(a+h,1.649+j*.114,b,.34,.051,.56,'sky');
  pipe([a+h,2.02,b],[a+h*.69,2.21,b],.044,'teal');
 }
 pipe([a-.69,2.21,b],[a+.69,2.21,b],.044,'teal');
 box(a+.57,1.294,b-.455,.27,.324,.017,'ochre',0,true);
 for(let j=0;j<3;j++)box(a+.56,1.342-j*.047,b-.47,.19-j*.032,.014,.009,'ink');
 box(a+.57,1.451,b-.471,.146,.068,.012,'paper');
 label(plates.log0,a+.574,1.284,b-.476,.242,.26,Math.PI);
}

function airBoard({box,pipe,add},cast,a,b){
 // A single differential scale on a dark dial. The disc is recessed
 // so the near edge stays clear of the sight back to the crew door.
 const z=b-.485;
 box(a+.407,1.899,b-.257,.944,.704,.312,'ocean',.044,true);
 const centre=a+.207,h=1.891,r=.222;
 // Read from across the sill and from a hand's breadth at the valve.
 // Use the same turned edge for the lip and the glass, then lay the
 // graduations on one face so their thickness never hides the needle.
 const face=(g,offset,colour)=>add(g.rotateY(Math.PI),centre,h,z-offset,colour,'flat');
 const circle=(radius,offset,colour,segments=128)=>face(new T.CircleGeometry(radius,segments),offset,colour);
 const arc=(radius,width,start,end,offset,colour)=>face(new T.RingGeometry(radius-width,radius,
  Math.ceil((end-start)*22),1,Math.PI/2+start,end-start),offset,colour);
 add(new T.CylinderGeometry(r,r,.083,128,1,true).rotateX(Math.PI/2),centre,h,z+.0415,'ink','flat');
 face(new T.RingGeometry(.203,r,128),0,'ink');
 add(new T.CylinderGeometry(.203,.193,.019,128,1,true).rotateX(Math.PI/2),centre,h,z-.0095,'sky','flat');
 circle(.193,.019,'key');
 arc(.193,.004,-1.21,.17,.0196,'flight');
 arc(.178,.009,-1.08,-.21,.020,'teal');
 arc(.178,.009,1.45,2.04,.020,'ochre');
 for(let i=-6;i<=6;i++){
  const u=i*.336,major=i%2===0;
  const length=major ? .030 : .017;
  face(new T.PlaneGeometry(major ? .006 : .004,length).translate(0,.165-length/2,0).rotateZ(u),
   .021,major?'opal':'porcelain');
 }
 // Minus and plus at opposite stops on the differential scale.
 for(const x of [-.104,.104])box(centre+x,h-.057,z-.021,.021,.004,.002,'paper');
 box(centre-.104,h-.057,z-.021,.004,.021,.002,'paper');
 face(typeFace(inscriptions.pressure,.144,.022).translate(0,-.106,0),.022,'paper');
 const hand=new T.Shape([[-.011,-.046],[.011,-.046],[.005,.106],[0,.15],[-.005,.106]]
   .map(([x,y])=>new T.Vector2(x,y)));
 face(new T.ShapeGeometry(hand).rotateZ(-.672),.029,'teal');
 circle(.024,.031,'ink',48);
 circle(.018,.032,'chalk',48);
 circle(.010,.033,'sky',32);
 face(new T.PlaneGeometry(.015,.004).rotateZ(-.672),.034,'ink');
 for(let j=0;j<4;j++){
  box(a+.628,1.812+j*.065,b-.42,.246,.042,.046,'key');
  box(a+.683,1.812+j*.065,b-.447,.065,.018,.016,j===2?'teal':'sky');
 }
 // Two sight glasses in a shallow recess. Leave room to turn the wheel.
 box(a+.727,.5,b-.603,.42,.426,.035,'ocean',.026,true);
 for(const q of [.649,.813]){
  pipe([a+q,.36,b-.62],[a+q,.666,b-.62],.046,'ink');
  pipe([a+q,.397,b-.62],[a+q,q===.649?.565:.591,b-.62],.048,'frost');
 }
 const x=a-.745;
 pipe([x,.496,b-.591],[x,.496,b-.766],.066,'key');
 add(new T.TorusGeometry(.19,.026,6,22),x,.496,b-.709,'teal');
 for(let i=0;i<3;i++){
  const h=i*Math.PI*2/3;
  pipe([x,.496,b-.71],[x+.187*Math.sin(h),.496+.187*Math.cos(h),b-.71],.019,'teal');
 }
 pipe([x,1.008,b+.235],[x,1.353,b+.235],.082,'ochre');
 pipe([x,1.353,b+.235],[x,1.407,b+.235],.058,'key');
 cast.block(a+.407,b-.309,.958,.431,2.25,1.55);
}
function driveBoard({box,pipe,label},cast,a,b){
 // Three actuators, sleeved at both ends, with witness marks on
 // each rod. Continue the bank down to the three removable drawers.
 for(let i=0;i<3;i++){
  const x=a-1.025+i*.278,y=[1.973,2.106,1.902][i];
  pipe([x,1.61,b-.557],[x,2.378,b-.557],.086,'ocean');
  pipe([x,1.689,b-.557],[x,y,b-.557],.103,'sky');
  pipe([x,y-.061,b-.557],[x,y,b-.557],.106,'teal');
  for(const h of [1.678,2.297])box(x,h,b-.499,.252,.132,.382,'key',.017);
  box(a-.674+i*.676,.499,b-.611,.606,.464,.056,i===1?'ocean':'flight',.013,true);
  box(a-.674+i*.676,.609,b-.651,.302,.093,.037,'key');
  box(a-.674+i*.676,.59,b-.678,.21,.041,.033,'teal');
 }
 for(let i=0;i<3;i++)box(a+.586,1.085+i*.065,b+.218,.53-i*.034,.057,.31,i===1?'paper':'violet');
 label(plates.log2,a+.565,1.253,b+.224,.309,.249,0,.084,-Math.PI/2);
 cast.block(a-.744,b-.557,.824,.217,2.308,1.58);
}

// The channel card is clipped diagonally to the aisle-end post. Its
// turned edge stops a shoulder at the same place as the narrow frame.
const channelClip={x:158.791,y:1.385,z:24.241,yaw:-.92};

function radioCheck({box,label},cast){
 const {x,y,z,yaw}=channelClip;
 const c=Math.cos(yaw),s=Math.sin(yaw),a=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 const at=(u,v,w)=>[x+c*u+s*w,y+v,z-s*u+c*w];
 const part=(u,v,w,l,h,d,t,r=0)=>box(...at(u,v,w),l,h,d,t,r,false,a);
 // Mount the heel of the board on the steel case, just clear of
 // the small channel repeater on the other side of the corner.
 part(.208,0,-.091,.119,.164,.18,'ocean',.012);
 part(0,0,0,.706,.447,.038,'key',.012);
 part(0,-.001,.019,.682,.414,.012,'ochre');
 label(plates.squelch,...at(0,-.006,.027),.652,.37,yaw,-.026);
 part(-.033,.208,.033,.236,.059,.056,'ink',.011);
 part(-.033,.21,.063,.132,.018,.014,'flight');
 // A well-used pencil held in a sleeve down the open end.
 part(-.341,-.016,.021,.027,.327,.036,'cedar');
 part(-.341,.045,.032,.031,.047,.041,'teal');
 cast.block(x,z,.706,.055,y+.225,y-.225,yaw);
}


// The right hanger on the nameplate carries the operator's headset.
// The upturned tongue catches the band. Keep the microphone and both
// cushions inside the existing Bridge_casing stop.
function receiverPhones({add,box,pipe},a,b){
 const x=a+.534,y=1.317,z=b+.524;
 box(a+.48,1.548,b+.454,.072,.114,.075,'ocean',.007);
 box(x,1.48,b+.503,.171,.058,.174,'ocean',.009);
 box(x,1.528,b+.581,.092,.115,.031,'teal',.006);
 const half=.209;
 // Bent cork lining between two cut edges of the same band.
 const outer=half+.022,inner=half-.019;
 for(const hand of [-1,1]){
  const rim=new T.RingGeometry(inner,outer,32,1,0,Math.PI);
  if(hand<0)rim.rotateY(Math.PI);
  add(rim,x,y,z+.039*hand,'sand','flat');
 }
 for(const [r,start,angle,tone] of [[outer,.5,1,'paper'],[inner,1.5,-1,'ochre']]){
  const g=new T.CylinderGeometry(r,r,.078,32,1,true,Math.PI*start,Math.PI*angle);
  add(g.rotateX(Math.PI/2),x,y,z,tone,'flat');
 }
 // The cushions turn inwards. Leave daylight between the two sliders.
 for(const h of [-1,1]){
  const u=x+half*h,v=1.162;
  box(u,y-.057,z,.043,.12,.078,'sand');
  box(u,1.251,z,.067,.076,.093,'teal',.009);
  const cuff=(r,s,t,tone)=>{
   const g=new T.CylinderGeometry(r,r,t-s,24).rotateZ(Math.PI*.5).scale(1,1,.574);
   add(g,u+h*(t+s)*.5,v,z,tone,'flat');
  };
  cuff(.13,-.071,-.022,'key');
  cuff(.103,-.086,-.071,'teal');
  cuff(.056,-.09,-.086,'ink');
  cuff(.122,-.022,.044,'sand');
  cuff(.097,.044,.063,'ocean');
  cuff(.066,.063,.068,'teal');
  box(u,v,z+.071,.043,.032,.008,'key');
 }
 // Short boom, swung up against the left ear.
 const w=z+.062;
 pipe([x-half,1.153,w],[x-.132,1.013,w],.015,'sand');
 pipe([x-.132,1.013,w],[x+.02,1.063,w],.014,'sand');
 box(x+.038,1.067,w,.094,.052,.031,'key',.012);
 box(x+.038,1.067,w+.014,.053,.028,.004,'teal');
}
function radio({add,box,pipe,label},cast,a,b){
 radioCheck({box,label},cast);
 // The illuminated index under RADIO starts the needle on the
 // deck. Recess it in the existing return, just under the drawer.
 box(a-.567,.125,b+.566,.408,.193,.046,'key',.015);
 box(a-.567,.16,b+.591,.351,.072,.011,'sunleaf',0,'flat');
 box(a-.567,.115,b+.594,.046,.162,.009,'teal',0,'flat');
 // The search coil turns in the fork on the overhead rail. Follow the
 // smaller winding on the inside. Show the angle with the index at its heel.
 const y=3.988;
 box(a,2.898,b,1.467,.224,.841,'key',.04);
 pipe([a,2.99,b],[a,3.23,b],.364,'sky');
 pipe([a,3.059,b],[a,3.138,b],.389,'teal');
 box(a,3.046,b+.366,.084,.227,.088,'ochre');
 for(const h of [-1,1]){
  box(a+h*.919,3.51,b,.126,1.028,.217,'ocean',.034,true);
  box(a+h*.777,3.036,b,.438,.165,.528,'key',.031);
  pipe([a+h*.702,y,b],[a+h*1.046,y,b],.139,'ink');
  pipe([a+h*1.04,y,b],[a+h*1.126,y,b],.101,'sky');
  cast.block(a+h*.919,b,.13,.23,y,2.986);
 }
 add(new T.TorusGeometry(.829,.081,8,42),a,y,b,'ocean');
 add(new T.TorusGeometry(.65,.028,6,36),a,y,b,'sand');
 for(const h of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
  pipe([a+.618*Math.cos(h),y+.618*Math.sin(h),b],[a+.81*Math.cos(h),y+.81*Math.sin(h),b],.061,'key');
 }
 box(a-.264,4.736,b,.23,.24,.218,'key',.041);
 box(a-.264,4.747,b+.12,.125,.053,.042,'teal');
 receiverPhones({add,box,pipe},a,b);
 const [dx,dz]=roomKeys.bridge.ray;
 const project=(t,r)=>[a+r*Math.cos(t)+dx*(y+r*Math.sin(t)),b+dz*(y+r*Math.sin(t))];
 for(let i=0;i<28;i++){
  const l=i*Math.PI/14,h=(i+1)*Math.PI/14;
  cast.print([project(l,.742),project(l,.912),project(h,.912),project(h,.742)]);
 }
 cast.block(a,b,.876,.72,3.223,2.72);
}
function patchBay({box,pipe,add},cast,a,b){
 // A clipped meter on the short end. The warm flask stands on the
 // solid cheek, clear of the switches and the operator's hands.
 const x=a-1.06,z=b-.166;
 pipe([x,.99,z],[x,1.055,z],.128,'key');
 pipe([x,1.045,z],[x,1.364,z],.106,'ochre');
 pipe([x,1.285,z],[x,1.314,z],.108,'paper');
 pipe([x,1.364,z],[x,1.403,z],.098,'ink');
 pipe([x,1.404,z],[x,1.414,z],.078,'sky');
 add(new T.TorusGeometry(.078,.016,6,14).rotateY(Math.PI/2),x,1.212,z-.095,'key');
 // One loop left open, two connected. The two ends route to
 // different channels, with cable glands on the upper panel.
 box(a,1.86,b+.187,2.039,.562,.733,'sky',.06,true);
 box(a-1.026,1.857,b+.159,.03,.405,.563,'key',.014,true);
 for(let j=0;j<2;j++){
  const z=b+.046+j*.222;
  pipe([a-1.027,1.917,z],[a-1.11,1.917,z],.088,'sky');
  pipe([a-1.11,1.917,z],[a-1.137,1.917,z],.059,j?'teal':'paper');
 }
 pipe([a-1.14,1.919,b+.268],[a-1.187,1.676,b+.21],.02,'ink');
 pipe([a-1.187,1.676,b+.21],[a-1.16,1.718,b+.411],.02,'ink');
 pipe([a-1.16,1.718,b+.411],[a-1.006,1.487,b+.41],.029,'teal');
 box(a-.913,1.565,b+.46,.22,.75,.2,'sky');
 for(let i=0;i<3;i++){
  const x=a-.924+i*.043;
  const foot=1.413+i*.213;
  pipe([x,foot,b+.484],[x,foot,b+.682],.077,'key');
  pipe([x,foot,b+.678],[x,foot,b+.709],.046,i===2?'paper':'teal');
  if(i===2)continue;
  const y=1.015+i*.114,c=i?'sky':'teal';
  pipe([x,foot,b+.706],[x-.084,1.22,b+.699],.023,c);
  pipe([x-.084,1.22,b+.699],[x+.039,y,b+.711],.023,c);
  pipe([x+.039,y,b+.711],[x+.334,.951,b+.651],.023,c);
  pipe([x+.334,.951,b+.651],[x+.334,.921,b+.452],.031,'key');
 }
 box(a+.711,1.314,b+.47,.346,.449,.069,'ink',.017);
 for(let i=0;i<5;i++)box(a+.711,1.158+.08*i,b+.512,.251,.034,.018,i===3?'paper':'teal');
 cast.block(a,b+.32,2.039,.5,2.12,1.64);
}
function recorder({box,pipe,label},cast,a,b){
 // A narrow roll printer with a receipt left in the tear bar.
 box(a+.702,1.786,b+.3,.86,.96,.553,'ocean',.072,true);
 for(const h of [-1,1])box(a+.701+h*.323,1.856,b+.609,.077,.378,.236,'key',.019);
 pipe([a+.362,1.942,b+.564],[a+1.052,1.942,b+.564],.134,'key');
 pipe([a+.421,1.942,b+.564],[a+.98,1.942,b+.564],.139,'paper');
 box(a+.7,1.656,b+.728,.518,.606,.027,'paper',.01,'flat');
 label(plates.logSlip,a+.701,1.592,b+.748,.431,.43,0);
 box(a+.701,1.826,b+.758,.586,.043,.034,'teal');
 label(plates.log5,a-.72,.514,b+.612,.374,.38,0,-.1);
 cast.block(a+.71,b+.525,.86,.39,2.262,1.319);
}

// The rear of the watch desk is the printer. Its cover fills the
// last gap between the cabinet throw and the edge of the EXIT hood.
// Only the docket is canted. Keep the case inside the desk footprint.
export function watchSlip({box,pipe,label,beginSection},cast,colliders,framing,x,z,origin){
 const u=x-.77,h=1.283,w=.62,d=.9,top=2.125;
 const face=u+w/2;
 fixtureStops(colliders,'Bridge_docket',[[u,h+origin,z]]);
 framing?.row([new T.Box3().setFromCenterAndSize(
  new T.Vector3(u,origin+(top+h)/2,z),new T.Vector3(w,top-h,d))]);
 box(u-.021,(h+top)/2,z,w-.042,top-h,d,'ocean',.026,true);
 box(face-.039,1.962,z,.078,.318,d,'ink',.015);
 box(face-.084,1.421,z,.147,.203,d,'key',.009,true);
 for(const sign of [-1,1]){
  const cheek=z+sign*.445;
  box(u-.04,1.826,cheek,.318,.46,.018,'sky',.005);
  for(const at of [1.722,1.791,1.86,1.929])
   box(u-.052,at,cheek+.011*sign,.152,.022,.011,'key');
 }
 label(plates.signOut,face+.004,1.975,z,.829,.116,Math.PI/2);
 // Paper-feed slot, return lip and the perforated stub under it.
 box(face-.017,1.647,z,.054,.182,.698,'key');
 box(face+.014,1.62,z,.023,.076,.526,'paper');
 box(face+.01,1.507,z,.089,.038,.639,'sky',.009);
 for(const at of [-.21,-.09,.03,.15])box(face+.027,1.619,z+at,.006,.043,.053,'ink');
 cast.block(u,z,w,d,top,h);

 // The countersigned copy goes on the aisle end of the desk.
 const end=x+1.146;
 box(end-.029,.693,z,.049,1.065,.83,'ink',.026,true);
 const dock=beginSection();
 box(0,0,0,.015,.947,.78,'cedar');
 box(.008,-.011,.015,.01,.936,.776,'sand');
 box(.017,-.019,.002,.005,.922,.764,'chalk');
 label(plates.handover,.022,-.019,.002,.751,.899,Math.PI/2);
 dock(new T.Matrix4().makeRotationX(.041).setPosition(end,origin+.686,z+.022)
  .multiply(new T.Matrix4().makeTranslation(0,-origin,0)));
 // Spring clip over the two carbons. The tip of the stylus rests
 // below the return spring, in the blank space beside the sheet.
 box(end+.017,1.17,z+.071,.049,.091,.39,'walnut',.009);
 box(end+.041,1.175,z+.071,.014,.066,.342,'ochre',.008);
 for(const q of [-.058,.205])box(end+.052,1.187,z+q,.007,.024,.019,'key');
 pipe([end+.006,.304,z-.40],[end+.006,.953,z-.40],.017,'ochre');
 pipe([end+.006,.23,z-.40],[end+.006,.304,z-.40],.008,'key');
 pipe([end+.006,.909,z-.40],[end+.006,.955,z-.40],.018,'teal');
 for(const y of [.369,.808])box(end+.005,y,z-.401,.056,.035,.052,'ink');
}

// The transom carries an exit light in the foot of the sliding shutter.
// Two angled glass cheeks show through below the last acoustic baffle.
// The fascia underneath still gives the actual access instruction.
function doorPilot({box,add},x,y,z){
 const inlay=(points,offset,foot,tone)=>{
  const outline=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)));
  add(new T.ShapeGeometry(outline).rotateY(Math.PI/2),x+offset,y,z,tone,'flat');
  const v=[],indices=[];
  for(let i=0;i<points.length;i++){
   const [a,b]=points[i],u=i*2,t=(u+2)%(points.length*2);
   v.push(foot,b,-a,offset,b,-a);
   indices.push(u,u+1,t,t,u+1,t+1);
  }
  const edge=new T.BufferGeometry();
  edge.setAttribute('position',new T.Float32BufferAttribute(v,3));
  edge.setIndex(indices);edge.computeVertexNormals();
  add(edge,x,y,z,'key','flat');
 };
 // The guide shoes share the two existing tracks. Keep the cassette
 // and its winding gear up high where the hanging panels pass.
 box(x+.092,y,z,.263,3.97,3.792,'ink',.049,true);
 box(x+.203,y+.893,z,.198,1.757,3.383,'flight',.064,true);
 box(x+.321,y+.884,z+.32,.091,.717,2.311,'ocean',.032,true);
 // The carrier slides towards the black detent.
 box(x+.387,y+.884,z+.603,.105,.415,1.506,'sky',.033);
 box(x+.437,y+.901,z-.392,.103,.574,.279,'key',.046);
 box(x+.489,y+.852,z-.392,.038,.321,.137,'teal');
 for(let j=0;j<3;j++)box(x+.451,y+.886,z+.159+.212*j,.05,.38,.071,'key');
 for(const hand of [-1,1]){
  const rail=z+hand*1.759;
  box(x+.243,y,rail,.107,3.676,.195,'ocean');
  box(x+.306,y+.576,rail,.032,1.732,.087,'flight');
  for(const k of [-1,1]){
   box(x+.129,y+1.874*k,rail,.437,.255,.254,'sky',.028,true);
   box(x+.358,y+1.874*k,rail,.03,.102,.114,'key');
  }
  box(x+.34,y+.9,z+hand*1.455,.073,.714,.116,'sky');
 }
 for(let i=0;i<4;i++)box(x+.317,y+1.17-.153*i,z-1.107,.065,.074,.389,'key');
 // Recess the pointer in a pressed return. Its two shoulders are a
 // single folded lens so the tip remains legible from the wheel.
 inlay([[-1.603,-.062],[1.603,-.062],[1.603,-1.055],[0,-1.879],[-1.603,-1.055]],.246,.223,'teal');
 inlay([[-1.49,-.188],[1.49,-.188],[1.49,-.977],[0,-1.735],[-1.49,-.977]],.253,.246,'weft');
 inlay([[-1.336,-.272],[0,-.946],[1.336,-.272],[1.336,-.887],[0,-1.56],[-1.336,-.887]],.283,.253,'frost');
}

// A brass pin at each mitre and a lip along the low shutters. Only
// the opaque uprights interrupt the light, with the full projection
// of each blade in the room's existing furniture draw.
function transomLight({box,add},cast,lens){
 const {x,y,z,half:w,rise:h,mitre:r,blades}=lens;
 // On the gallery the pressure glass is clear. Fit the emissive film
 // to the inboard face, with a frame on the four edges. Seen from
 // the passage this leaves all three lights open between the blades.
 if(lens===chartLens){
  add(new T.PlaneGeometry(2*w+.228,2*h+.186).rotateY(Math.PI/2),x-.004,y,z,'key','flat');
  for(const s of [-1,1]){
   box(x-.157,y,z+s*(w+.052),.304,2*h+.186,.119,'ocean');
   box(x-.157,y+s*(h+.041),z,.304,.104,2*w-.009,'key');
   box(x-.314,y+s*(h+.041),z,.019,.041,2*w+.08,'sky');
   // Hang each end from the underside of the pressure rail at 3.24.
   // The shoes overlap the cap and stay behind the inboard print.
   const post=z+s*(w+.052),base=y+h+.067;
   box(x-.228,(3.288+base)*.5,post,.193,3.288-base,.146,'ocean');
   box(x-.199,3.211,post,.26,.151,.296,'key');
   box(x-.336,3.212,post,.027,.075,.156,'sky');
   box(x-.218,base+.043,post,.238,.13,.224,'key');
   box(x-.341,base+.047,post,.015,.067,.093,'ochre');
  }
 }else box(x-.172,y,z,.337,2*h+.186,2*w+.228,'key');
 for(const end of [-1,1]){
  box(x-.098,y,z+end*(w+.132),.23,2*h+.165,.11,'ocean');
  const u=z+end*(w-.15);
  for(const s of [-1,1]){
   box(x+.021,y+s*(h-.117),u,.107,.179,.181,'ocean');
   box(x+.08,y+s*(h-.117),u,.026,.081,.085,'sky');
  }
 }
 const pts=[[-w+r,-h],[w-r,-h],[w,-h+r],[w,h-r],[w-r,h],[-w+r,h],[-w,h-r],[-w,-h+r]];
 const aperture=new T.Shape(pts.map(([u,v])=>new T.Vector2(u,v)));
 add(new T.ShapeGeometry(aperture).rotateY(Math.PI/2),x,y,z,'opal','flat');
 for(const side of [-1,1]){
  box(x+.013,y+side*(h+.045),z,.042,.08,2*w+.11,'ocean');
  box(x+.023,y,z+side*(w+.062),.066,2*h+.184,.112,'sky');
 }
 for(const [offset,width] of blades){
  const d=.126,a=x+.049,u=z+offset;
  box(a,y,u,d,2*h+.127,width,'ocean',.018);
  box(a+.062,y,u,.023,2*h-.11,width*.48,'sky');
  for(const side of [-1,1])box(a+.007,y+side*(h+.013),u,.148,.121,width+.128,'ink');
  cast.block(a,u,d,width,y+h+.064,y-h-.064);
 }
}

// The two covers beside the high lights slide on common rails.
export function wingBanks({box,pipe,add},door,cast){
 for(const lens of [receiverLens,chartLens])transomLight({box,add},cast,lens);
 const {x,y,centres,half:w,rise:h,mitre:e,post}=wingLens;
 for(const z of centres){
  box(x-.249,y,z,.413,2*h+.539,2*w+.634,'ink',.086,true);
  box(x-.054,y,z,.086,2*h+.297,2*w+.374,'ocean',.026,true);
  const contour=[[-w+e,-h],[w-e,-h],[w,-h+e],[w,h-e],[w-e,h],[-w+e,h],[-w,h-e],[-w,-h+e]];
  const outline=new T.Shape(contour.map(([u,v])=>new T.Vector2(u,v)));
  add(new T.ShapeGeometry(outline).rotateY(Math.PI/2),x,y,z,'sunleaf','flat');
  for(let i=0;i<8;i++){
   const [l,a]=contour[i],[r,b]=contour[(i+1)%8];
   pipe([x,y+a,z-l],[x,y+b,z-r],.045,'key');
  }
  box(x+.049,y,z,.171,h*2+.451,post*2,'key');
  box(x+.142,y,z,.038,h*2+.094,.075,'sky');
  for(const s of [-1,1]){
   box(x+.074,y+s*(h+.14),z,.228,.133,2*w+.71,'ocean');
   box(x+.075,y,z+s*(w+.202),.215,2*h+.853,.168,'key');
   for(const d of [-1,1]){
    box(x+.106,y+d*(h+.063),z+s*(w+.195),.348,.34,.356,'sky',.042,true);
    box(x+.295,y+d*(h+.063),z+s*(w+.195),.047,.195,.166,'key');
   }
  }
  // A removable shutter occupies the next frame. A stop at each
  // end takes the weight when the chamber is being serviced.
  const edge=z<0?-30.26:19.81;
  // Both tracks terminate in the same pair of shoes. The glazing
  // beyond the shutter has its own sill, behind the raking stiffener.
  const rail=(edge+z)/2,span=16.98;
  for(const h of [-1,1]){
   box(x-.046,y+h*2.103,rail,.273,.177,span,'ocean');
   box(x+.097,y+h*2.13,rail,.021,.061,span-.004,'sky');
  }
  for(const station of [z+4.176,edge-4.04]){
   box(x-.022,6.22,station,.249,4.99,.217,'ocean');
   box(x+.023,8.637,station,.281,.346,.562,'key');
   box(x-.044,3.851,station,.238,.384,.346,'key');
  }
  box(x-.238,y,edge,.393,3.993,7.89,'ocean',.052,true);
  for(const s of [-1,1]){
   if(z<0&&s>0){
    doorPilot({box,add},x,y,door);
    continue;
   }
   const q=edge+s*1.839;
   box(x-.016,y,q,.111,3.641,3.57,'flight',.038,true);
   box(x+.045,y-.08,q-s*1.331,.025,.997,.184,'key');
   box(x+.057,y-.051,q-s*1.331,.083,.572,.082,'sky');
   for(const h of [-1,1]){
    box(x+.04,y+h*1.583,q+s*1.36,.183,.187,.327,'ocean');
    box(x+.153,y+h*1.584,q+s*1.36,.073,.087,.211,'sky');
   }
   for(let i=0;i<4;i++)box(x+.054,y-.874+i*.177,q+s*.172,.042,.076,1.98,'sky');
  }
 }
}

// The crew stand in one marked place to sight over the port wing.
// Opposite, two short arcs are centred on the real radio loop. Do not
// mirror these or turn the service strokes into a repeating floor tile.
export function watchFloor(patch){
 function stroke(g,c,w,...p){
  g.beginPath();g.moveTo(...p[0]);for(const t of p.slice(1))g.lineTo(...t);
  g.lineWidth=w;g.strokeStyle=c;g.stroke();
 }
 // Heel of the pilot seat. The arcs have the same centre as the swivel.
 patch(184.54,7,3.57,2.32,g=>{
  sweep(g,0,-.24,.755,-.18,2.924,p.ink,.018);
  sweep(g,0,-.24,.819,.47,1.95,p.sky,.042);
  sweep(g,0,-.24,.885,1.36,1.94,p.paper,.022);
  for(const t of [.45,.65,.85,1.05]){
   const u=Math.cos(t),v=Math.sin(t);
   stroke(g,p.ocean,.018,[u*.737,v*.737-.24],[u*.89,v*.89-.24]);
  }
  stencil(g,'LOCK',1.22,-.273,.176);
  g.fillStyle=p.ink;g.fillRect(.991,-.236,.467,.023);
 },134);
 patch(155.06,-31.06,5.7,4.26,g=>{
  // Sight line square to the port glazing. The narrow comb is the
  // vernier, the open side is where to put one's eye.
  g.rotate(.328);
  stroke(g,p.ocean,.036,[-2.817,-.194],[-2.547,.076],[-1.18,.076],[-.879,-.225],[.272,-.225]);
  stroke(g,p.ocean,.018,[-2.823,-.135],[-2.547,.141],[-1.153,.141],[-.85,-.162],[.266,-.162]);
  for(const t of [-1,1]){
   stroke(g,p.ink,.017,[-1.736,t*.396+.105],[-1.826,t*.396+.105],[-1.826,t*.075+.105]);
   stroke(g,p.ink,.023,[-1.58,t*.173+.105],[-1.824,.105]);
  }
  sweep(g,.687,-.233,.337,-1.17,3.497,p.ink,.024);
  sweep(g,.687,-.233,.235,2.627,5.233,p.sky,.074);
  for(let i=-4;i<=3;i++){
   const a=i*.232,dx=Math.cos(a),dy=Math.sin(a);
   stroke(g,p.ink,.017,[.687+.398*dx,-.233+.398*dy],[.687+(i===0?.688:.492)*dx,-.233+(i===0?.688:.492)*dy]);
  }
  g.fillStyle=p.ocean;g.fillRect(.634,-.287,.109,.109);
  stencil(g,'PORT',-.254,.324,.352,p.ocean);
  // The two ears clamp the end of the vernier. Keep the leaves
  // of the sliding door clear. Nothing crosses the sight line.
  stroke(g,p.ink,.031,[1.436,-.409],[1.49,-.409],[1.49,-.101],[1.436,-.101]);
  stroke(g,p.ocean,.026,[1.416,-.233],[1.591,-.233]);
 },109);
 // The painted needle begins at the cartridge under the radio.
 // Keep it and the outer ring unbroken right across the light.
 patch(157.24,27.69,6.82,4.62,g=>{
  g.translate(24-27.69,157.24-160);
  sweep(g,0,0,4.86,.293,1.265,p.ink,.031);
  sweep(g,0,0,4.976,.341,1.214,p.ink,.05);
  for(let i=4;i<=14;i++){
   const a=i*Math.PI/36,c=Math.cos(a),s=Math.sin(a),r=4.84-(i%3?.173:.32);
   stroke(g,p.ink,.026,[r*c,r*s],[4.874*c,4.874*s]);
  }
  g.rotate(Math.PI*.25);
  stroke(g,p.ink,.038,[.699,0],[5.333,0],[5.742,-.416],[6.185,-.416]);
  g.translate(5.515,-.502);g.rotate(-Math.PI/2);
  stencil(g,'RX',.116,.132,.305,p.ocean);
  stencil(g,'02',.106,.413,.211,p.pine);
 },105);
 // A tread ahead of the data bank. A small adjustment and the
 // remains of the old tape, both short of the traffic aisle.
 patch(173.76,23.585,4.76,1.22,g=>{
  stroke(g,p.ink,.019,[-2.295,-.247],[-.864,-.247],[-.384,.197],[1.207,.197],[1.692,-.26],[2.045,-.26]);
  for(const t of [-2.23,1.952]){g.fillStyle=p.ink;g.fillRect(t,-.382,.071,.279);}
  g.fillStyle=p.chalk;g.fillRect(-.078,.122,.947,.149);
  stroke(g,p.ink,.024,[.281,.096],[.236,.306]);
  stroke(g,p.ocean,.021,[.113,-.048],[.286,-.184],[.451,-.088]);
  g.save();g.translate(-1.128,.117);g.rotate(.075);
  g.scale(.001,.001);g.fillStyle=p.ink;g.font='italic 700 230px cursive';g.fillText('B  +2',-290,108);g.restore();
 },117,-Math.PI/2);
 // The supply rail approaching DRIVE. The pull is at the loose end.
 patch(170.814,-27.13,4.1,2.91,g=>{
  stroke(g,p.sky,.042,[-1.886,.634],[-.953,.634],[-.69,.371],[.718,.371],[1.667,1.32],[1.907,1.32]);
  stroke(g,p.ink,.014,[-1.847,.702],[-.933,.702],[-.676,.445],[.704,.445],[1.599,1.383],[1.907,1.383]);
  g.translate(.249,-.059);
  stroke(g,p.ink,.015,[-.59,.292],[-.59,-.23],[-.421,-.399],[.94,-.399],[.94,.292],[-.59,.292]);
  g.fillStyle=p.flight;g.fillRect(-.356,-.344,1.224,.56);
  g.fillStyle=p.ink;g.fillRect(-.513,-.183,.111,.281);g.fillRect(.731,-.463,.173,.12);
  g.fillStyle=p.teal;g.fillRect(-.444,-.137,.05,.184);
  stencil(g,'B  03',.146,.035,.222);
 },117,Math.PI);
 // A patch lead is tested at the plinth. Its rising edge is drawn
 // in the compartment, clear of the foot of the seated operator.
 patch(163.117,23.5,3.62,1.94,g=>{
  stroke(g,p.ocean,.035,[-1.533,-.51],[.49,-.51],[.892,-.108],[.892,.837]);
  g.translate(-.576,-.166);
  g.fillStyle=p.enamel;g.fillRect(-.726,-.412,.824,.731);
  g.lineWidth=.016;g.strokeStyle=p.ink;g.strokeRect(-.726,-.412,.824,.731);
  g.fillStyle=p.ink;g.fillRect(-.842,-.312,.193,.112);g.fillRect(-.842,.082,.193,.112);
  sweep(g,-.315,-.052,.188,0,Math.PI*2);
  stroke(g,p.ink,.024,[-.299,-.178],[-.324,.052]);
  stencil(g,'A  /  B',.776,.074,.239);
 },124);
}

// Cable trunks at the forward end of the two bus rails. The collar
// meets the crossing of the transverse frame and stringer 22.25.
// The elbows leave headroom above the walk between the watch desks.
function hanger({box,pipe},cast,s,feed,footprint){
 const x=171.75,u=22.25*s;
 const [dx,dz]=roomKeys.bridge.ray;
 const high=8.88;
 box(x,8.79,u,1.086,.417,1.316,'ocean',.064,true);
 box(x,8.56,u,.731,.173,.891,'sky',.025);
 for(const a of [-1,1]){
  box(x+.254*a,8.612,u,.089,.522,1.113,'ink');
  pipe([x+a*.184,8.52,u],[x+a*.184,5.681,u],.079,'key');
 }
 box(x,7.194,u,.232,2.541,.309,'flight',.036,true);
 box(x,5.817,u,.662,.531,.754,'ocean',.046,true);
 box(x,5.7,u,.742,.085,.781,'teal');
 const bottom=[171.18,feed+.337,24*s],top=[x,5.701,u];
 const span=new T.Vector3(...top).sub(new T.Vector3(...bottom));
 const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),span.clone().normalize());
 const centre=bottom.map((v,i)=>(v+top[i])/2);
 box(...centre,.466,span.length(),.45,'ocean',.034,true,rotation);
 for(const h of [-1,1]){
  const rail=t=>[t[0]+h*.278,t[1],t[2]];
  pipe(rail(bottom),rail(top),.046,h<0?'sky':'ink');
 }
 box(171.18,feed+.227,s*24,.692,.444,1.146,'key',.055);
 box(171.18,feed+.409,s*24,.755,.091,1.202,'sky');
 // Project only until the shoe reaches the rolled edge of the hull.
 const upper=[x+dx*high,u+dz*high],joint=[x+dx*top[1],u+dz*top[1]];
 const toe=[171.18+dx*feed,s*24+dz*feed];
 const connect=([x,z],[u,v],r)=>{
  const l=Math.hypot(u-x,v-z),a=(u-x)*r/l,b=(v-z)*r/l;
  let p=[[x-b,z+a],[x+b,z-a],[u+b,v-a],[u-b,v+a]];
  // The throw from the high shoe reaches the liner on the port
  // side. Test only the part of the convex bow the shadow crosses.
  for(let i=1;i<footprint.length&&p.length;i++){
   const [k,l]=footprint[i-1],[m,n]=footprint[i];
   if(k>u+1||m<x-1||l>=0||m<=k)continue;
   p=crop(p,([a,b])=>(b-l-.11)*(m-k)-(n-l)*(a-k));
  }
  if(p.length>2)cast.print(p);
 };
 connect(toe,joint,.31);
 connect(joint,upper,.243);
}
