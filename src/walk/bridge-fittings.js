import {bridgeCasings} from './bridge-casings.js';
import {paint as p} from '../album.js';
import {deckTransfer,stencil,sweep,cover} from './deck-transfer.js';
import stops from './album-stops.json' with {type:'json'};
import {castSheet} from './cast-sheet.js';
import {roomKeys,optic,canopy,fittings} from './light-sources.js';
import * as T from 'three';
import {albumKit,fixtureStops,lineGlass} from './album-kit.js';
import {bridgePlates,plates} from './bridge-plates.js';

// Fitted shells sit on the existing command furniture. Keep native
// colliders, rest spots, plaques and the crew barrier exactly in place.
export function bridgeFittings(layout,colliders,overhead=Infinity){
 const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
 const {box,pipe,finish,label,add,beginSection}=albumKit(room.y,bridgePlates(globalThis.LEO_WALK_PHONE));
 lineGlass(add,room,36);
 const [x,,z]=room.door.center;
 // Incline both opals along the inverse of the lamp ray. Each
 // point of its lens still casts at the same place on the floor.
 const tall=!!room.hullFacadeContract?.reveal;
 const lift=tall&&overhead-room.y>6.7?2.44:0;
 const [dx,dz]=roomKeys.bridge.ray,[pivot,,tip]=optic.ends;
 // In the low bay, recess the lens into the lining, leaving its
 // lower face below the ceiling and clear of the scale in front of it.
 const lampRise=lift||(tall?Math.max(0,Math.min(.36,overhead-room.y-3.28)):0);
 const ramp=lampRise/(tip-pivot);
 const incline=drift=>new T.Matrix4().set(
  1-dx*ramp,0,0,pivot*dx*ramp,
  ramp,1,0,-pivot*ramp,
  -drift*dz*ramp,0,1,pivot*drift*dz*ramp,
  0,0,0,1
 );
 // The return and pressure lining meet on a raking joint. A folded
 // cover spans the two backing depths, closing the slivers between them.
 const rear=room.envelope[0].polygon[2][0];
 const widthAt=section=>-section.polygon[2][1];
 // Continue the same stroke along the glazing below the transom.
 // Leave a quarter metre for the bottom bevel and floor clearance.
 const lower=room.envelope.find(section=>section.rise>=.25);
 const upper=room.envelope.at(-1);
 const run=widthAt(lower)-widthAt(upper),rise=upper.rise-lower.rise;
 const length=Math.hypot(run,rise);
 for(const side of [-1,1]){
  // Fold over the stepped tops of the clear returns. The opaque head
  // occupies depth as well as colour, unlike a stripe on the glazing.
  box(rear,3.445,side*25.45,.235,.41,32.5,'ocean',.02,true);
  box(rear,3.252,side*25.45,.25,.06,32.54,'key');
  const beam=(a,b)=>{
   box((a+b)/2,3.582,side*5.4,b-a,.144,.56,'ocean',.022,true);
   box((a+b)/2,3.501,side*5.4,b-a-.16,.031,.23,'chalk');
  };
  const setBeam=beginSection();
  beam(156,186);
  if(lift)setBeam(incline(0));
  for(const a of canopy){
   const h=lift?Math.max(0,a-pivot)*ramp:0;
   box(a-dx*h,3.53+h,side*5.4,1.22,.194,.51,'ocean',.032);
  }
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),side*Math.atan2(rise,run));
  const y=(lower.rise+upper.rise)/2,z=side*((widthAt(lower)+widthAt(upper))/2-.12);
  box(rear+.105,y,z,.19,.53,length+.12,'key',.034,true,q);
  box(rear+.208,y,z,.047,.38,length+.06,'sky',0,false,q);
 }
 // Frosted safety return on the gallery side of the pressure door.
 // Keep the clear opening and the sliding panels entirely free.
 const glassEnd=-widthAt(lower)+.46,edge=z-2.184;
 if(edge>glassEnd){
  const w=edge-glassEnd,v=(glassEnd+edge)/2;
  // The outer face has to sit ahead of both native gallery panes.
  box(x-.09,1.603,v,.054,3.188,w,'sky');
  for(const h of [.186,2.956])box(x-.135,h,v,.074,.164,w,'ink');
  for(let at=edge-.12;at>glassEnd;at-=2.98){
   box(x-.139,1.579,at,.084,2.741,.091,'ink');
   for(const offset of [.55,.78])if(at-2>glassEnd)
    pipe([x-.131,.63,at-offset],[x-.131,2.49,at-offset-1.01],offset>.7?.016:.047,'porcelain');
  }
  box(x+.082,1.602,v,.078,3.189,w,'porcelain');
  for(const h of [.204,2.942])box(x+.137,h,v,.068,.143,w,'ocean');
  for(let at=edge-3;at>glassEnd+.4;at-=4.48){
   box(x+.13,1.54,at,.025,2.675,.046,'sky');
   for(const q of [0,.224])
    pipe([x+.139,.858,at+.67+q],[x+.139,2.616,at+1.641+q],q?.022:.056,'paper');
  }
 }
 // Pocket doors, including their returns on the glass partition.
 for(const s of [-1,1]){
  box(x,1.26,z+s*2.06,.4,2.52,.24,'ocean',.05);
  box(x,1.27,z+s*1.917,.32,2.5,.066,'sky');
  for(const face of [-1,1]){
   const faceX=d=>x+face*d;
   box(faceX(.083),1.035,z+s*.954,.051,1.91,1.886,'paper',0,true);
   box(faceX(.117),.28,z+s*.954,.02,.39,1.88,'sky',0,true);
   box(faceX(.123),1.055,z+s*.124,.032,1.91,.19,'key');
   box(faceX(.15),1.08,z+s*.34,.042,.62,.17,'ocean',.02);
   pipe([faceX(.205),.87,z+s*.34],[faceX(.205),1.29,z+s*.34],.034,'lit');
   for(const y of [.87,1.29])box(faceX(.18),y,z+s*.34,.1,.06,.088,'key');
  }
 }
 box(x,2.45,z,.42,.145,4.31,'ocean',.038);
 box(x+.097,2.15,z,.065,.55,3.78,'key',0,true);
 box(x+.139,2.43,z,.042,.053,3.7,'teal');
 box(x+.151,2.153,z,.062,.128,3.58,'teal');
 // Recessed lock and runner. The native crew-only lintel remains visible.
 for(const side of [-1,1]){
  for(const h of [-1,1]){
   box(x+side*.22,1.22,z+h*2.017,.18,2.44,.192,'porcelain',.027,true);
   box(x+side*.19,1.17,z+h*1.87,.1,2.33,.087,'key');
   for(const y of [.38,1.88])box(x+side*.318,y,z+h*2.017,.028,.19,.124,'sky',.012);
   box(x+side*.119,.615,z+h*1.23,.019,.39,.91,'porcelain',0,true);
   for(let i=0;i<4;i++)box(x+side*.136,.518+i*.061,z+h*1.23,.026,.019,.66,'ocean');
  }
  box(x+side*.189,1.985,z,.17,.08,3.82,'key');
 }
 box(x-.142,1.36,z-.79,.066,.32,.192,'ink',.026);
 box(x-.185,1.4,z-.79,.02,.046,.128,'lit');
 box(x,2.899,z,.185,.797,3.57,'key',.028);
 for(const side of [1,-1])label(plates.bridge,x+side*.105,2.9,z,3.48,.776,side*Math.PI/2);
 // Match the native icosahedron rather than a larger smooth sphere, so
 // the old projection does not show through or bury the graticule.
 const globe=new T.IcosahedronGeometry(1.105,2);
 globe.setIndex(Array.from({length:globe.attributes.position.count},(_,i)=>i));
 add(globe,162,1.9,12,'teal');
 // A louvred box and its milk-glass lens share their stations with
 // the deck projection, including the two mitres at the forward end.
 for(const [i,a] of canopy.entries()){
  const {height:y,half:w,clip,ends}=optic;
  const z=-y*roomKeys.bridge.ray[1],l=ends[i]+.17,r=ends[i+1]-.17;
  const fit=beginSection();
  const shape=new T.Shape();
  shape.moveTo(l+clip,-w);shape.lineTo(r-clip,-w);shape.lineTo(r,-w+clip);
  shape.lineTo(r,w-clip);shape.lineTo(r-clip,w);shape.lineTo(l+clip,w);shape.lineTo(l,w-clip);shape.lineTo(l,-w+clip);shape.closePath();
  box((l+r)/2,y+.173,z,r-l+.32,.31,w*2+.32,'porcelain',.052);
  // A narrow edge follows the clipped corners, without filling
  // the four triangles between the milk glass and its carrier.
  const rim=shape.getPoints();
  for(let i=1;i<rim.length;i++)
   pipe([rim[i-1].x,y,z+rim[i-1].y],[rim[i].x,y,z+rim[i].y],.042,'ink');
  // Face the luminous side down without tinting it like an enamel panel.
  add(new T.ShapeGeometry(shape).rotateX(Math.PI/2),0,y,z,'opal');
  box((l+r)/2,y-.047,z+optic.spine,r-l+.31,.105,optic.web*2,'ocean');
  box((l+r)/2,y-.101,z+optic.spine,r-l+.28,.016,.052,'sky');
  for(const s of [-1,1]){
   box((l+r)/2,y,z+s*(w+.115),r-l+.22,.142,.102,'ocean');
   box(l-.166,y+.141,z+s*w/2,.026,.157,w-.108,'chalk');
  }
  if(lampRise)fit(incline(1));
  const seat=beginSection();
  for(const s of [-1,1])box(a,3.484,s*5.4,.673,.274,.47,'ocean',.039);
  // Cap the cross bearer at the rail shoes. Keep its lower face flat
  // and let the shallow porcelain carrier close the mitres below.
  box(a,3.55,0,.39,.173,11.12,'ink');
  if(lift)seat(incline(0));
 }
 // Pilot station shoulders and the protective hood that connects them.
 for(const [x,z] of fittings.task.centres){
  const side=Math.sign(z),aft=Math.abs(z)>20;
  const h=aft?2.28:1.8,dx=aft?0:.35,dz=aft?-side*.39:0;
  pipe([x+dx,1.48,z+dz],[x+dx,h,z+dz],.036,'sky');
  pipe([x+dx,h,z+dz],[x,h,z],.034,'key');
  box(x,h,z,aft?1.86:.24,.113,aft?.26:1.14,'ocean',.031);
  box(x,h-.051,z,aft?1.79:.21,.064,aft?.225:1.09,'chalk');
 }
 // The rear acoustic plates hang below the cove at 6.95 m. Capture
 // their bevels inside a common folded rail and hook it directly to
 // the fore-and-aft stringers of the tall shell. The middle pair of
 // risers continues down to the back of the two status displays.
 if(tall&&upper.rise>=8.5)for(const side of [-1,1]){
  const boxAt=(y,z,w,h,l,t)=>box(156.145,y,z*side,w,h,l,t);
  boxAt(7.045,13.34,.263,.265,19.79,'ocean');
  box(156.282,7.049,14*side,.033,.092,17.73,'returnFace');
  boxAt(6.948,13.34,.286,.063,19.79,'key');
  for(let i=0;i<4;i++){
   const station=3.65+6.2*i,head=i?9:8.9;
   boxAt((head+7.01)/2,station,.159,head-7.21,.132,'ocean');
   boxAt(head-.113,station,.326,.223,.394,'ink');
   boxAt(7.249,station,.233,.23,.288,'sky');
   if(i===1||i===2)box(156.153,5.837,station*side,.076,2.224,.105,'ocean');
  }
  // Removable fibre cassettes. Keep the grilles facing the room.
  for(const panel of [6,11,16,21]){
   box(156.094,6.197,panel*side,.063,1.254,3.49,'sky',0,true);
   for(const lug of [-1,1]){
    box(156.049,6.644,(panel+1.51*lug)*side,.035,.526,.141,'ocean');
    box(156.028,6.469,(panel+1.51*lug)*side,.016,.07,.067,'porcelain');
   }
  }
 }
 // Throw from the aft lip of the transverse light well.
 for(const s of [-1,1]){
  box(156.36,3.337,s*13.6,.5,.49,15.76,'key',.055);
  box(156.621,3.327,s*13.6,.04,.247,15.53,'chalk');
  for(let i=0;i<7;i++)box(156.66,3.321,s*(7+2.2*i),.093,.326,.105,'ink');
 }
 const cast=castSheet(roomKeys.bridge,{add});
 // Inside the airlock, the long edge of a breaker cabinet faces the
 // open channel. Its sill is the returned side of the pressure door.
 fixtureStops(colliders,'Bridge_jamb',[-1,1].map(s=>[x+.516,room.y,z+s*2.179]));
 const locker=x+2.77,wall=z+2.41;
 fixtureStops(colliders,'Bridge_watch',[ [locker,room.y,wall] ]);
 box(locker,.125,wall,2.16,.239,.73,'key',.027);
 box(locker,.713,wall,2.39,1.021,.853,'ocean',.058,true);
 box(locker,1.252,wall,2.412,.093,.884,'ink',.029);
 box(locker,1.299,wall,2.18,.026,.732,'sky');
 box(locker-.242,1.332,wall,.64,.047,.331,'paper',.009);
 label(plates.stamp,locker-.24,1.36,wall,.503,.253,0,.042,-Math.PI/2);
 cast.block(locker,wall,2.4,.89,1.34);
 for(const s of [-1,1]){
  const h=wall+s*.441,yaw=s<0?Math.PI:0;
  box(locker,.722,h,2.29,.878,.041,'key',.016);
  box(locker-.48,.68,h+.03*s,1.195,.663,.034,'porcelain',.022,true);
  label(plates.bus,locker-.249,.913,h+.049*s,.589,.246,yaw);
  for(let j=0;j<6;j++)box(locker+.414,.43+.071*j,h+.047*s,.36,.033,.046,'sky');
  box(locker+.929,.761,h+.033*s,.272,.626,.104,'ink',.026,true);
  pipe([locker+.93,.627,h+.119*s],[locker+.93,.935,h+.119*s],.057,'teal');
  box(locker+.93,.935,h+.08*s,.113,.095,.121,'sky',.016);
  box(locker+.93,.627,h+.08*s,.113,.095,.121,'sky',.016);
 }
 // Captive column and latch at the end of the handrail.
 box(locker+1.168,.703,wall,.121,1.099,.791,'paper',.032,true);
 for(const h of [-1,1]){
  box(locker+.96,1.361,wall+h*.183,.112,.307,.11,'ink',.014);
 }
 pipe([locker+.96,1.53,wall-.197],[locker+.96,1.53,wall+.197],.05,'teal');
 box(x+.48,2.719,z,.95,.618,5.26,'ink',.037,true);
 box(x+.48,2.376,z,.825,.053,3.62,'chalk');
 for(const sign of [-1,1]){
  const t=z+sign*2.179;
  box(x+.516,1.237,t,.966,2.473,.31,'ink',.026);
  box(x+1.009,1.22,t,.028,2.37,.216,'teal');
  for(let j=0;j<3;j++)box(x+.598,.426+j*.677,t-sign*.153,.647,.47,.069,'sky',.023,true);
  cast.block(x+.51,t,.95,.321,.44);
 }
 box(x+1.008,2.735,z,.163,.88,5.64,'teal',.061);
 label(plates.exit,x+1.093,2.735,z,5.51,.773,Math.PI/2);
 for(const s of [-1,1]){
  box(x+1.044,1.24,z+s*2.143,.06,2.317,.187,'teal');
  for(let j=0;j<4;j++)box(x+1.082,.511+j*.461,z+s*2.143,.034,.095,.129,'chalk');
 }
 box(x+1.064,1.118,z-2.143,.086,.451,.231,'key',.024);
 pipe([x+1.155,.979,z-2.143],[x+1.155,1.267,z-2.143],.061,'orange');
 // Two switchboards share a high bus trunk. It spans the service
 // passages above the walking capsule. Each bay still has two exits.
 for(const side of [-1,1]){
  const b=side*24;
  box(165,2.448,b,13,.365,1.127,'ink',.05);
  box(165,2.278,b,12.7,.094,.793,'ocean');
  box(165,2.421,b+.568*side,12.89,.073,.019,'teal');
  for(const a of [160,165,170]){
   box(a,2.243,b+.436*side,1.94,.218,.242,'ocean',.04);
   box(a,2.298,b,2.386,.114,1.167,'key');
   box(a,2.223,b-.395*side,1.918,.042,.193,'chalk');
   cast.top(a,b,2.386,1.167,2.35);
  }
  cast.top(165,b,13,1.127,2.448);
 }
 cast.block(182.4,0,.64,.48,.57);
 cast.block(182.1,0,.151,.56,1.41,.5);
 for(const side of [-1,1])cast.block(182.43,side*.316,.489,.082,.84,.55);
 // A single receiver inside the steel pedestal ring. No pale facets
 // should break the back edge of this dark foot.
 add(new T.CylinderGeometry(.828,.828,.012,48),182.4,.029,0,'ocean');
 // The raised receiver interrupts the same beam. Preserve the navy
 // perimeter beyond the chair and the two command arms.
 for(const side of [-1,1]){
  const start=optic.spine+side*optic.web;
  box(170,.122,(start+side*optic.half)/2,5.5,.004,optic.half-side*start,'warmPool');
 }
 const dais=castSheet(roomKeys.bridge,{add},{bounds:[167.36,172.64,-3.18,3.18],lift:.126});
 dais.block(170,0,.93,.91,1.23);
 // An open-sided chart pedestal to port and the folding rails around
 // the command step. Leave the approach, both ends and the inner aisle free.
 const chartX=162.77,chartZ=-4.36;
 fixtureStops(colliders,'Bridge_chart',[[chartX,room.y,chartZ]]);
 fixtureStops(colliders,'Bridge_rails',[-1,1].map(s=>[170,room.y,s*3.106]));
 box(chartX,.093,chartZ,1.581,.174,2.12,'key',.054);
 box(chartX,.552,chartZ,1.136,.765,1.706,'ocean',.113,true);
 box(chartX-.581,.586,chartZ,.051,.564,1.56,'ink',.012);
 for(let j=0;j<10;j++)box(chartX-.618,.551,chartZ+.117*j-.526,.057,.273,.048,'sky');
 box(chartX,.991,chartZ,1.841,.249,2.47,'key',.068,true);
 box(chartX,1.066,chartZ,1.852,.045,2.48,'teal',.016);
 box(chartX,1.127,chartZ,1.683,.036,2.316,'pine');
 // Planisphere etched on a ceramic disc. Tick blocks are long at quarters.
 for(const [r,c] of [[.714,'paper'],[.558,'teal'],[.326,'paper']])
  add(new T.TorusGeometry(r,.009,5,56).rotateX(Math.PI/2),chartX,1.155,chartZ,c);
 for(let j=0;j<24;j++){
  const a=j*Math.PI/12;
  box(chartX+.661*Math.sin(a),1.154,chartZ+.661*Math.cos(a),.016,.019,j%3?.054:.13,'paper',0,false,
   new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a));
 }
 for(const s of [-1,1]){
  box(chartX+s*.601,1.424,chartZ-.988,.116,.632,.128,'ocean',.018);
  box(170,.239,s*3.106,3.91,.211,.164,'ink',.023);
  for(const d of [-1.82,-.6,.6,1.82]){
   box(170+d,.681,s*3.106,.115,1.069,.13,'ocean',.031);
   box(170+d,1.162,s*3.106,.153,.128,.153,'sky',.021);
   cast.block(170+d,s*3.106,.115,.13,1.2);
  }
  pipe([168.11,1.233,s*3.106],[171.89,1.233,s*3.106],.057,'ink');
  pipe([168.32,1.236,s*3.106],[169.71,1.236,s*3.106],.063,'teal');
  box(170,.753,s*3.106,3.61,.074,.082,'ink',.019);
  box(168.35,.719,s*3.106,.382,.848,.178,'key',.037,true);
  box(168.139,.919,s*3.106,.052,.118,.126,'teal');
  cast.top(170,s*3.106,3.83,.131,1.22);
  for(const d of [-1.82,-.6,.6,1.82])dais.block(170+d,s*3.106,.115,.13,1.08);
  dais.top(170,s*3.106,3.83,.131,1.1);
 }
 box(chartX,1.681,chartZ-1,1.657,.66,.225,'ink',.047,true);
 label(plates.nav,chartX,1.68,chartZ-.879,1.542,.51,0);
 label(plates.plot,chartX,1.68,chartZ-1.118,1.102,.243,Math.PI);
 label(plates.log6,chartX+.25,1.151,chartZ+.876,.285,.323,0,.18,-Math.PI/2);
 pipe([chartX-.44,1.167,chartZ+.885],[chartX-.1,1.167,chartZ+.83],.016,'ochre');
 cast.block(chartX,chartZ,1.294,1.849,.996);
 cast.top(chartX,chartZ,1.84,2.47,1.124);
 cast.block(chartX,chartZ-1,1.66,.225,2.01,1.411);
 // Suspended heading repeater. Its short outer drums hang below the
 // beam, leaving the central pane and upward view of Mars unobstructed.
 const fore=183.63,hang=beginSection();
 // Collimated index on the near side of the tape, seen against
 // the distant heading even from the offset aisle.
 add(new T.BoxGeometry(.026,.313,.082),fore-.362,2.996,0,'lit','index');
 box(fore,3.391,0,1.17,.31,15.7,'ocean',.07,true);
 box(fore,3.036,0,.64,.49,11.13,'ink',.062);
 box(fore,2.771,0,.403,.059,10.94,'sky');
 for(let j=-24;j<=24;j++){
  const height=j%6===0?.267:j%3===0?.159:.089;
  box(fore-.333,2.863+height*.5,j*.202,.024,height,.049,j%6?'paper':'teal');
 }
 for(const s of [-1,1]){
  box(fore,3.472,s*6.84,.711,.219,.73,'key',.05);
  box(fore,2.952,s*5.306,.804,.887,.586,'ocean',.066,true);
  box(fore,2.676,s*5.306,.843,.106,.619,'teal');
  pipe([fore,2.635,s*5.62],[fore,3.346,s*7.214],.122,'ink');
  box(fore,3.156,s*7.13,.736,.149,1.43,'ink');
  box(fore,3.064,s*7.13,.67,.049,1.275,'chalk');
 }
 // Two guide channels and the service cover on the return face.
 box(fore+.341,3.042,0,.039,.203,10.19,'ocean');
 for(let i=-5;i<=5;i++){
  box(fore+.372,3.04,i*.886,.063,.248,.135,'sky');
  box(fore+.407,3.046,i*.886,.018,.09,.078,'key');
 }

 if(lift){
  // Register the repeater to the high head on its own rails.
  // The tape hangs above the full disc from the back of the dais,
  // while the opal's own crosshead still terminates the deck throw.
  const beam=184.62,rise=3.08,shoe=fore-dx*lift,end=shoe-.206;
  hang(new T.Matrix4().makeTranslation(beam-fore,rise,0));
  box(shoe,3.345+lift,0,.64,.441,11.401,'ocean',.039,true);
  box(shoe,3.13+lift,0,.671,.074,11.153,'ink');
  cast.top(shoe,0,.64,11.153,3.13+lift);
  for(const sign of [-1,1]){
   const s=sign*5.306,span=beam-end;
   // Both ends of the crosshead terminate at their rails. Their
   // fork closes on the shoe instead of overhanging the walkway.
   box(shoe,6.002,s,.672,.331,.81,'ocean',.041,true);
   box(shoe,5.665,s,.438,.043,.734,'sky',.012);
   box(shoe,5.626,s,.178,.048,.414,'ink',.012);
   // A pair of rolled channels run from the rail shoes to the repeater.
   // The inboard return catches the same warm light as the flight lens.
   box((beam+end)/2,5.992,s,span+.278,.4,.407,'ocean',.038,true);
   box((beam+end)/2,5.821,s,span+.25,.12,.462,'ink');
   box((beam+end)/2,5.753,s,span-.4,.024,.113,'chalk');
   box(shoe+.08,5.916,s,.794,.651,.707,'ink',.044);
   box(shoe-.34,5.902,s,.074,.162,.476,'sky',.014);
   // Two drop hangers close against the 9 m ceiling. A stepped
   // collar under each top shoe breaks up the backlit silhouette.
   box(beam,7.55,s,.418,2.827,.476,'ocean',.033,true);
   box(beam,8.731,s,.646,.414,1.188,'ink',.044,true);
   box(beam-.033,8.582,s,.672,.113,1.194,'sky');
   box(beam-.205,7.613,s,.083,1.84,.139,'ink');
   box(beam,6.59,s,.842,.371,.833,'key',.052,true);
   box(beam-.445,6.596,s,.075,.165,.612,'teal',.015);
  }
 }else{
  // Shallow transom under a distribution soffit. Keep the tape below
  // the measured stock and the corner shoes just touching it.
  const scale=tall ? .48 : 1,offset=tall?overhead-(room.y+3.58)*scale:0;
  if(tall)hang(new T.Matrix4().makeScale(1,scale,1).setPosition(0,offset,0));
  cast.top(fore,0,.64,11.13,(room.y+3.036)*scale+offset-room.y);
 }
 cast.block(170,0,.93,.91,1.42);
 for(const s of [-1,1]){
  dais.block(170,s*1.1,1.056,.66,.88);
  cast.block(170,s*1.1,1.056,.66,1.01);
  cast.block(156.69,s*13.1,.94,14.33,.83);
  for(const c of [7,10,13,16,19]){
   label(plates.service,156.228,.406,s*(c+.68),.52,.394);
   box(156.222,.619,s*c,.119,.157,.748,'key',.021);
   box(156.16,.619,s*c,.052,.046,.57,'teal',.014);
   label(plates.service,157.205,.425,s*(c+.684),.593,.464,Math.PI/2);
   box(157.19,.6,s*c,.112,.12,.76,'key',.023);
   box(157.264,.6,s*c,.056,.057,.651,'teal',.015);
  }
  // Systems and comms desks flank the actual port-side approach.
  for(const a of [160,165,170]){
   const b=s*24;
   cast.block(a,b,2.37,1.06,1.06);
   cast.block(a,b+s*.32,1.91,.26,1.67,.92);
   cast.block(a-.31,b+s*.63,1.46,.12,2.20,1.64);
   cast.block(a,b-s*1.19,.71,.65,.61);
   cast.block(a,b-s*1.49,.71,.13,1.09,.53);
   if(a===160&&s<0){
    // A clipped overhaul bag with two webbing straps, a zip and
    // a card sleeve. The breaker lever stays exposed.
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
   }
   box(a,.46,b+s*.508,2.33,.806,.085,'porcelain',.036);
   box(a,.514,b+s*.565,2.161,.568,.052,'paper',0,true);
   box(a,1.278,b+s*.363,1.891,.682,.083,'ocean',0,true);
   label(plates.service,a-.767,.519,b+s*.597,.497,.39,s<0?Math.PI:0);
   const i=(a-160)/5,sign=plates[(s<0?['power','air','drive']:['radio','relay','data'])[i]];
   const face=s<0?Math.PI:0;
   // Back-facing repeater is legible on approach. The operator gets
   // a full trace and physical keys on the other side of the same hood.
   const n=i+(s>0?3:0);
   // End-on annunciator for someone approaching from the airlock.
   box(a-1.242,.61,b,.062,.528,.924,'key',.024);
   label([174,584,1142,317],a-1.28,.674,b,.875,.287);
   for(let j=0;j<5;j++)box(a-1.28,.435,b-.32+.16*j,.022,.053,.12,j<=i?'teal':'sky');
   const u=a-.31;
   box(u,1.95,b+s*.63,1.48,.55,.125,'ocean',.036);
   label(sign,u,1.958,b+s*.71,i===1?.64:1.42,i===1?.204:.46,face);
   if(!i&&s<0){
    // Pivoting isolator. The porcelain isolators above it share its feed.
    box(a-1.23,1.246,b,.213,.439,.349,'ink',.036);
    box(a-1.384,1.259,b,.152,.311,.153,'orange',.024);
    pipe([a-1.487,1.353,b-.19],[a-1.487,1.353,b+.19],.054,'lit');
   }
   for(const h of [-1,1]){
    box(u+h*.59,1.67,b+s*.614,.074,.298,.086,'sky');
    box(u+h*.59,1.6,b+s*.477,.074,.08,.264,'key');
    box(a+h*.78,1.018,b-s*.09,.14,.068,.39,'ink',.019);
    for(let j=0;j<3;j++)box(a+h*.78,1.064,b-s*(.22-.123*j),.08,.036,.077,j===1?'lit':'sky');
    box(a+h*.24,.906,b-s*.621,.069,.067,.186,'key');
   }
   pipe([a-.27,.916,b-s*.707],[a+.27,.916,b-s*.707],.031,'teal');
   pipe([a-.074,.916,b-s*.707],[a+.086,.916,b-s*.707],.032,'paper');
   label(plates['log'+n],a+.59,1.282,b+s*.26,.243,.282,face+Math.PI,.075*(i-1));
   box(a+.59,1.411,b+s*.244,.122,.05,.016,'porcelain');
   const shift=(i-1)*.26;
   box(a+shift,1.29,b+s*.419,1.23,.475,.045,'key',.018);
   if(i===1){
    label(plates.service,a+.38,1.29,b+s*.445,.389,.318,face);
    label(plates.gas,a-.195,1.31,b+s*.451,.643,.215,face);
   }else label(i===0?plates.bus:plates.load,a+shift,1.29,b+s*.445,1.17,.435,face);
   label(i===1?plates.controls:plates.nav,a,1.282,b+s*.306,1.77,.55,face+Math.PI);
   label(plates.controls,a,1.034,b-s*.08,1.78,.384,face+Math.PI,0,-Math.PI/2-.17);
   for(let j=0;j<4;j++){
    box(a+.77-shift*.28,.66-j*.084,b+s*.599,.42,.039,.021,'ocean');
   }
   box(a-.04,.629,b+s*.61,.62,.132,.057,'key',.022);
   box(a-.04,.63,b+s*.658,.49,.062,.056,'teal',.012);
   if(i===0){
    // Paired ceramic breaker towers and their insulated conductors.
    for(const u of [-.97,.97]){
     box(a+u,1.497,b,.31,1.115,.54,'ocean',.06,true);
     for(let j=0;j<3;j++)box(a+u,1.649+j*.114,b,.34,.051,.56,'sky');
     pipe([a+u,2.02,b],[a+u*.69,2.21,b],.044,'teal');
    }
    pipe([a-.69,2.21,b],[a+.69,2.21,b],.044,'teal');
   }else if(i===1){
    box(a+.66,1.512,b,.54,1.06,.65,'sky',.055,true);
    for(const [r,z,c] of [[.345,.385,'key'],[.28,.437,'porcelain']])
     pipe([a+.66,1.971,b],[a+.66,1.971,b+s*z],r,c);
    pipe([a+.66,1.971,b+s*.45],[a+.51,2.115,b+s*.45],.026,'ink');
   }else{
    box(a,1.78,b+.22*s,2.25,.322,.554,'key',.073,true);
    for(let j=0;j<6;j++)box(a-.87+.35*j,1.773,b+s*.502,.259,.092,.022,j<4?'teal':'sky');
   }
   // Clipped shift cards, a bound ledger and a capped drink bottle.
   if(i===2){
    for(let j=0;j<3;j++)box(a+.596,1.085+j*.065,b-s*.218,.53-j*.034,.057,.31,j===1?'paper':'violet');
   }else if(i===1){
    const h=a-.83;
    pipe([h,.965,b],[h,1.4,b],.104,'ochre');
    pipe([h,1.398,b],[h,1.456,b],.082,'key');
   }else{
    box(a+.57,1.294,b+s*.455,.27,.324,.017,'ochre',0,true);
    for(let j=0;j<3;j++)box(a+.56,1.342-j*.047,b+s*.47,.19-j*.032,.014,.009,'ink');
    box(a+.57,1.451,b+s*.471,.146,.068,.012,'paper');
   }
   for(const h of [-1,1]){
    box(a+h*1.16,.52,b,.123,.944,1.09,'paper',.04,true);
    box(a+h*.911,1.297,b+s*.32,.085,.704,.169,'sky',0,true);
   }
   box(a,1.619,b+s*.29,1.928,.089,.292,'porcelain',.027);
  }
  for(const [cx,cz] of [[186,s*7],[179,s*14]]){
   // The hood shadows the kickboard and the aisle side of the chair.
   cast.block(cx-.18,cz,1.52,2.46,.91);
   cast.block(cx+.21,cz,.21,1.95,1.62,.85);
   for(const h of [-1,1])cast.block(cx-.45,cz+h*.99,.94,.066,.923,.83);
   box(cx-.178,.075,cz,1.52,.13,2.46,'key',.032);
   if(cx!==186||s<0){
    const card=cx===186?8:s<0?6:7;
    label(plates['log'+card],cx+.15,1.305,cz-.74,.206,.24,-Math.PI/2,-.084);
    box(cx+.135,1.424,cz-.74,.013,.041,.125,'paper');
   }
   cast.block(cx-1.22,cz,.78,.79,.63);
   cast.block(cx-1.65,cz,.18,.74,1.15,.41);
   for(const h of [-1,1]){
    box(cx,.63,cz+h*1.173,1.09,1.13,.163,'paper',.056);
    box(cx+.294,1.328,cz+h*.946,.246,.798,.127,'porcelain',.04);
    box(cx+.2,1.346,cz+h*.954,.092,.62,.143,'ocean',0,true);
   }
   box(cx+.28,1.64,cz,.39,.122,2.021,'paper',.042);
   box(cx+.076,1.61,cz,.035,.078,1.946,'key');
   box(cx+.276,1.297,cz,.172,.65,1.855,'key',0,true);
   label(cx===186?plates.helm:plates.nav,cx+.179,1.304,cz,1.742,.533);
   label(plates.controls,cx-.082,1.031,cz,1.63,.431,-Math.PI/2,0,-Math.PI/2-.17);
   if(cx===186){
    // A folded visor. Its shadow turns down at the two cheek pieces.
    box(cx+.044,1.596,cz,.03,.039,1.929,'lavender');
    for(const h of [-1,1]){
     const at=cz+h*.99;
     box(cx+.137,1.552,cz+h*.906,.035,.136,.078,'lavender');
     // Separate grip pedestals on worn enamel. The two throws have
     // the same bearing as the hood above and stop at the panel edge.
     box(cx-.142,1.009,at,.528,.034,.327,'paper',.014,true);
     add(new T.CylinderGeometry(.134,.134,.004,32),cx-.168,1.029,at,'sky');
     box(cx-.044,1.032,at-.039,.253,.005,.071,'lavender',0,false,
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.332));
     box(cx+.05,1.032,at-.075,.105,.005,.113,'lavender');
     add(new T.CylinderGeometry(.071,.085,.017,20),cx-.113,1.04,at,'key');
    }
    // Two inset service lids on the palm rest. Slot heads are clocked
    // differently so a loosened captive screw can be spotted at a glance.
    box(cx-.403,.909,cz,.316,.101,2.214,'ocean',.024);
    box(cx-.433,.941,cz,.233,.041,2.214,'paper',.013,true);
    for(const h of [-1,1])box(cx-.142,.961,cz+.99*h,.528,.079,.327,'porcelain',.017);
    for(const h of [-1,1]){
     box(cx-.437,.963,cz+h*.604,.194,.003,.753,'porcelain',0,true);
     for(const t of [-1,1]){
      const x=cx-.436,z=cz+h*.604+t*.304;
      add(new T.CylinderGeometry(.026,.026,.005,12),x,.967,z,'key');
      box(x,.971,z,.036,.005,.008,'paper',0,false,
       new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.35+h*t*.81));
     }
    }
   }
   box(cx-.525,.823,cz,.109,.10,2.28,'paper',0,true);
   box(cx-.567,.775,cz,.04,.041,2.22,'sky');
   box(cx-1.52,.89,cz,.14,.81,.692,'paper',.056);
   box(cx-1.497,1.296,cz,.25,.106,.78,'ocean',.039);
   box(cx-1.623,1.293,cz,.016,.025,.511,'sky');
   box(cx-1.6,1.124,cz,.042,.153,.52,'ocean',0,true);
   const id=cx===186?(s>0?plates.helmID:plates.port):(s>0?plates.plot:plates.track);
   label(id,cx-1.629,.886,cz,.612,.168);
   // A full-height kick plate covers the old stencil hidden behind the seat.
   box(cx-.566,.463,cz,.105,.612,2.154,'ocean',.038);
   label(id,cx-.627,.57,cz-.651,.744,.192);
   label(plates.service,cx-.623,.401,cz+.706,.318,.25);
   label(id,cx, .727,cz+1.264*(-s),.924,.224,s<0?0:Math.PI);
   for(const h of [-1,1]){
    label(plates.service,cx-.551,.574,cz+h*1.17,.135,.119);
    box(cx+.138,1.354,cz+h*.943,.021,.36,.095,'ocean',0,true);
    for(let i=0;i<3;i++)box(cx+.113,1.23+i*.115,cz+h*.943,.041,.053,.061,i===1?'lit':'paper',0,true);
   }
   label(plates.stamp,cx-.592,.826,cz-.404,.226,.091);
   // Recessed grab rail with a rubbed-through central strip of enamel.
   box(cx-.584,.829,cz+.42,.031,.099,.67,'ocean',0,true);
   for(const h of [-1,1])box(cx-.634,.83,cz+.42+h*.285,.107,.062,.057,'ink',.012);
   pipe([cx-.675,.83,cz+.146],[cx-.675,.83,cz+.696],.024,'lit');
   pipe([cx-.675,.83,cz+.312],[cx-.675,.83,cz+.47],.025,'porcelain');
   if(cx===186)for(const h of [-1,1]){
    const post=cz+h*.99;
    box(cx-.16,1.247,post,.159,.126,.116,'key',.022);
    box(cx-.18,1.281,post,.126,.022,.12,'lit',.004);
    box(cx-.161,1.31,post,.061,.009,.057,'sky');
   }
   // Relieved watch. One coat over the port seat, its sleeves falling
   // at different angles on either side of the padded back.
   if(cx===186&&s<0){
    const u=cx-1.718;
    box(u,1.28,cz,.321,.16,.657,'ochre',.069,true);
    box(u-.084,1.01,cz-.049,.147,.587,.562,'ochre',.056);
    for(const side of [-1,1]){
     const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),side<0?.32:-.17);
     box(u-.052,1.025,cz+side*.364,.199,.594,.165,'ochre',.064,true,q);
     box(u-.052,.786,cz+side*.424,.206,.079,.17,'key',.02,false,q);
     pipe([u-.167,.79,cz+side*.21],[u-.167,1.139,cz+side*.17],.009,'violet');
    }
    box(u-.159,1.154,cz,.03,.048,.434,'paper');
   }
   if(cx===179&&s>0){
    // Bound charts in a sloped map pocket, a flask and screw cap.
    box(cx,.81,cz-1.294,.76,.309,.12,'ocean',.036,true);
    for(let i=0;i<3;i++){
     const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),.06-.107*i);
     box(cx-.143+.119*i,.975+.038*i,cz-1.29-.015*i,.32,.238,.014,i===1?'sky':'paper',0,true,q);
    }
    for(const [y,r,h,c] of [[1.41,.098,.462,'teal'],[1.564,.101,.018,'paper'],[1.67,.084,.067,'key']]){
     add(new T.CylinderGeometry(r,r,h,16),cx-.219,y,cz+1.175,c);
    }
   }
   if(cx===179&&s<0){
    // An elevated bearing repeater and two clipped survey rolls.
    for(const d of [-.38,.38])box(cx+.3,1.771,cz+d,.116,.25,.077,'ocean');
    box(cx+.297,2.023,cz,.199,.51,1.59,'ocean',.046,true);
    label(plates.track,cx+.185,2.032,cz,1.477,.346);
    for(let i=0;i<2;i++){
     const y=1.23+i*.105;
     pipe([cx-.48,y,cz+1.161],[cx+.395,y,cz+1.161],.052,'chalk');
     pipe([cx-.182,y,cz+1.161],[cx-.091,y,cz+1.161],.056,'teal');
    }
   }

   if(cx===186&&s===1){
    label(plates.note,cx+.152,1.304,cz-.746,.239,.224,-Math.PI/2,-.117);
    box(cx+.145,1.418,cz-.746,.014,.049,.113,'paper',0,false,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.14));
    // Enamel cup in a recessed holder, handle towards the seat.
    const u=cx-.348,v=cz+1.167;
    box(u,1.186,v,.275,.051,.209,'ocean',.02);
    add(new T.CylinderGeometry(.078,.085,.017,18),u,1.219,v,'key');
    add(new T.CylinderGeometry(.069,.061,.145,18),u,1.294,v,'ocean');
    add(new T.CylinderGeometry(.07,.07,.025,18),u,1.269,v,'lit');
    add(new T.CylinderGeometry(.071,.071,.009,18),u,1.368,v,'paper');
    add(new T.CylinderGeometry(.061,.061,.005,18),u,1.374,v,'key');
    add(new T.TorusGeometry(.045,.011,6,16),u-.074,1.296,v,'ocean');
   }
  }
  box(170,.55,s*1.1,1.056,.92,.66,'paper',.086,true);
  box(169.46,.51,s*1.1,.07,.72,.51,'ocean',0,true);
  box(169.41,.806,s*1.1,.04,.056,.47,'teal');
 }
 // Work from the lining side of the real bow reveal. The cap stays
 // below the sight ray, with a handhold on each outboard section.
 // Original prepared interiors omit the profile. Only the head moves.
 const [foot,head]=room.hullFacadeContract?.reveal??[stops.Bridge_sill.foot,[195.2842801,39,-7.4]];
 const half=Math.abs(foot[2]),toe=foot[0],lip=head[0],high=head[1]-room.y;
 const slope=Math.atan2(toe-lip,head[1]-foot[1]);
 const drop=Math.hypot(toe-lip,head[1]-foot[1]);
 const midX=(toe+lip)*.5-.077,midY=(foot[1]+head[1])*.5-room.y;
 const roll=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),slope);
 const ledge=toe-1.698;
 fixtureStops(colliders,'Bridge_sill',[[ledge-.035,room.y,0]]);
 if(tall)bridgeCasings(add);
 else{
  box(lip-.058,high+.095,0,.318,.211,14.98,'ink',.045);
  box(lip-.227,high+.106,0,.034,.066,14.64,'sky');
 }
 box(ledge,.094,0,.723,.181,12.87,'key',.045);
 box(ledge,.472,0,.643,.62,12.75,'ocean',.044);
 box(ledge,.792,0,.968,.13,13.06,'ink',.038);
 box(ledge,.864,0,.959,.047,13.01,'porcelain',.018,true);
 box(ledge-.479,.811,0,.017,.038,12.88,'sky');
 for(const side of [-1,1]){
  if(!tall){
   box(midX,midY,side*(half-.03),.275,drop,.286,'ink',.031,true,roll);
   box(midX-.091,midY-.144,side*(half-.03),.082,drop-.222,.142,'sky',.01,false,roll);
  }
  for(let j=0;j<3;j++){
   const z=(j*2.14+1.064)*side;
   box(ledge-.33,.494,z,.046,.508,2.04,'paper',.019,true);
   if(j===(side<0?2:1)){
    box(ledge-.361,.41,z,.028,.207,1.766,'ink');
    for(let h=0;h<3;h++)box(ledge-.388,.344+h*.066,z,.032,.025,1.747,'sky');
   }else{
    box(ledge-.357,.488,z,.023,.423,1.931,j?'sky':'porcelain',0,true);
    box(ledge-.381,.588,z+.487*side,.044,.091,.329,'key',.016);
    box(ledge-.409,.574,z+.487*side,.029,.042,.222,'teal');
    for(const h of [-1,1])pipe([ledge-.392,.368,z+h*.84],[ledge-.369,.368,z+h*.84],.024,'ink');
    if(!j)label(side>0?plates.track:plates.plot,ledge-.374,.467,z-.216*side,.899,.193);
   }
   if(!tall)box(lip-.231,high+.093,z,.104,.199,.401,'ocean',.016,true);
  }
  const a=ledge-.497;
  for(const d of [1.39,3.1,5.77]){
   box(a,.899,d*side,.118,.313,.101,'key',.018);
   box(a,1.052,d*side,.141,.133,.132,'ocean',.017);
  }
  pipe([a,1.056,1.39*side],[a,1.056,5.78*side],.051,'ink');
  pipe([a,1.056,1.46*side],[a,1.056,2.26*side],.053,'teal');
  pipe([a,1.056,1.61*side],[a,1.056,1.91*side],.055,'porcelain');
 }
 // Rubber-cupped binoculars left beside the centre handhold.
 const base=ledge-.228;
 box(base,.945,.564,.457,.109,.437,'ocean',.029,true);
 for(const t of [.433,.69]){
  pipe([base-.118,1.032,t],[base+.223,1.032,t],.111,'key');
  pipe([base+.144,1.032,t],[base+.239,1.032,t],.123,'teal');
  pipe([base-.094,1.032,t],[base-.271,1.032,t],.078,'ocean');
  pipe([base-.228,1.032,t],[base-.273,1.032,t],.092,'ink');
  pipe([base-.277,1.032,t],[base-.288,1.032,t],.062,'sky');
 }
 // The open observation log is propped on the sill, below the sight ray.
 const tilt=-.76;
 const rot=new T.Quaternion().setFromEuler(new T.Euler(tilt,-Math.PI/2,.06,'YXZ'));
 box(ledge-.081,1.083,-.879,.817,.583,.056,'cedar',.021,true,rot);
 for(const [i,t] of [-1.072,-.686].entries()){
  label(i?plates.log7:plates.log6,ledge-.118,1.109,t,.372,.509,-Math.PI/2,.06,tilt);
 }
 // Occlusion on the ledge, in the direction of the overhead throw.
 box(base+.207,.891,.503,.597,.004,.512,'lavender',.001);
 box(ledge+.133,.891,-.955,.582,.004,.881,'lavender');
 // A clipped bearing check beside the pale ring left by a cup.
 add(new T.TorusGeometry(.096,.007,6,32,5.64).rotateX(-Math.PI/2),ledge-.16,.891,.127,'cedar');


 pipe([ledge-.354,.907,-.381],[ledge-.051,.907,-.242],.016,'ochre');
 // Flush inspection strip at the foot of the reveal, with two
 // recessed twist locks and a short, replaceable toe plate.
 box(ledge-.908,.008,0,1.164,.008,12.83,'porcelain');
 for(const d of [-1.462,-.478])box(ledge+d,.013,0,.018,.003,12.792,'key');
 for(const s of [-1,1]){
  const x=ledge-.964,z=s*1.961;
  box(x,.014,z,.729,.004,1.328,'paper',0,true);
  box(x-.044,.018,z,.108,.003,.388,'ocean',0,true);
  for(const h of [-1,1]){
   add(new T.CylinderGeometry(.053,.053,.006,12),x-.188,.021,z+h*.524,'key');
   box(x-.188,.026,z+h*.524,.011,.003,.071,'sky');
  }
 }
 // Leave the headrest clear of the sight line. Identify the dais on
 // its port arm instead of adding a second back to the command chair.
 label(plates.seat,169.414,.51,-1.1,.446,.148);
 const o=finish();
 deckTransfer(o,roomKeys.bridge,patch=>{
  // Hinge on the forward corner. The cabinet opens into the port aisle.
  patch(locker,wall-1.27,1.75,2.56,g=>{
   sweep(g,.774,-1.06,2.112,Math.PI/2,Math.PI*.93);
   g.save();g.rotate(Math.PI/2);
   stencil(g,'KEEP CLEAR',-.19,.032,.235);
   g.fillStyle=p.ink;g.fillRect(-.98,.129,1.58,.023);g.restore();
   for(let i=0;i<5;i++)g.fillRect(.61,-.85+.164*i,.131,.042);
  },184);
  patch(158.13,-24.14,1.82,1.25,g=>cover(g,1.51,1.03,'P 01',1,p.orange));
  patch(163.61,-25.22,1.26,2.45,g=>{
   cover(g,.89,1.75,'AIR',-1);stencil(g,'02',0,1.146,.239);
   g.fillStyle=p.ocean;
   for(let i=0;i<5;i++)g.fillRect(.102,-.724+.082*i,.211,.025);
  },170,Math.PI);
  patch(168.38,4.38,1.56,.99,g=>cover(g,1.26,.72,'DC',1));
  // The helm feed opens on the approach side of the control pedestal.
  patch(180.54,6.06,2.64,1.81,g=>cover(g,2.32,1.51,'H 01',-1,p.ocean,.477),192);
  patch(ledge-1.036,0,4.1,.96,g=>{
   stencil(g,'000°',0,-.082,.241);
   g.fillStyle=p.ink;g.fillRect(-.018,-.47,.036,.18);
   for(const u of [-.71,-.62,.48,.57,.66])g.fillRect(u,-.47,.02,.109);
   g.translate(-1.32,.014);g.rotate(-.15);
   g.fillStyle=p.chalk;g.fillRect(-.43,-.249,.86,.498);g.strokeRect(-.43,-.249,.86,.498);
   g.fillStyle=p.sand;g.fillRect(-.24,-.29,.43,.097);
   g.scale(.001,.001);g.font='italic 700 208px cursive';g.fillStyle=p.ink;g.fillText('S2 ✓',-257,70);
  },183,0,.006);
  // The centre sight is kept free of feet. A short baseline and
  // two witness marks let the watch set up from either side.
  patch(ledge-2.79,-.083,4.84,2.28,g=>{
   g.fillStyle=p.ocean;
   g.fillRect(-2.12,-.26,1.87,.023);g.fillRect(.581,-.26,1.458,.023);
   for(const u of [-2.12,-1.98,-.29,.562,1.987]){
    g.fillRect(u,-.34,.029,.197);sweep(g,u,-.254,.055,0,Math.PI*2);
   }
   sweep(g,.17,-.252,.263,-2.52,.96);
   sweep(g,.17,-.252,.263,1.23,3.64);
   g.fillRect(.079,-.266,.181,.027);g.fillRect(.158,-.346,.026,.18);
   stencil(g,'FIX   /   02',-1.045,.114,.232,p.ocean);
  });
 });
 o.material.name='Flight deck enamel';o.name='Bridge enamel and hardware';
 return o;
}
