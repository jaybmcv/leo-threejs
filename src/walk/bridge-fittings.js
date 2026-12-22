import {wingBanks,watchBank,watchSlip,watchFloor,watchStops} from './bridge-watch.js';
import {bridgeCasings} from './bridge-casings.js';
import {bridgePlotter,chartPress,watchFiles,plotStops} from './bridge-plotter.js';
import {paint as p} from '../album.js';
import {deckTransfer,stencil,sweep,cover} from './deck-transfer.js';
import stops from './album-stops.json' with {type:'json'};
import {castSheet,crop} from './cast-sheet.js';
import {roomKeys,optic,canopy,fittings,suspensionX,bankRise} from './light-sources.js';
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {albumKit,fixtureStops,lineGlass} from './album-kit.js';
import {placeServiceCollisions} from './ship-fixture-service.js';
import {bridgePlates,plates} from './bridge-plates.js';

// On the two helm desks the original glass panel slopes ten
// degrees away from the pilot. Fold its four captions up behind the
// rockers, like the legends on an organ stop. Reuse the pilot's
// printed control sheet for both names and embossed key symbols.
function trimBank({label,box},x,z){
 const [u,v,w,h]=plates.controls,s=w/1520,t=h/414;
 const tilt=-.43,ink=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),tilt);
 const pitch=.115,cap=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),pitch);
 box(x-.094,1.005,z,.482,.093,1.644,'ocean');
 box(x-.095,1.048,z,.475,.017,1.638,'key');
 box(x+.032,1.069,z,.213,.076,1.626,'ocean');
 box(x-.078,1.101,z,.048,.103,1.63,'key',0,false,ink);
 for(let i=0;i<4;i++){
  const a=z+(i-1.5)*.398,col=18+i*376;
  const wide=i===0?158:i===2?112:136;
  const id=[u+(col+5)*s-4,v+17,wide*s+8,51];
  label(id,x-.101,1.112,a,.00142*wide,.092,-Math.PI/2,0,tilt);
  // Two side ribs protect the three positions of one rocker.
  for(const m of [-1,1])box(x-.22,1.065,a+m*.176,.178,.031,.018,'sky');
  const lit=[0,2,1,2][i];
  for(let j=0;j<3;j++){
   // The selected key lies deeper in its socket.
   const b=a+(j-1)*.105,engaged=j===lit,level=engaged?1.049:1.059;
   box(x-.226,level,b,.164,.043,.094,engaged?'teal':'porcelain',0,true,cap);
   // Only the first three columns of the shared key card have
   // a lit cell. Use the fourth column for every idle key.
   const cell=18+376*(engaged?j:3);
   const dots=[u+(cell+171)*s-4,v+(116+j*85)*t-4,144*s+8,69*t+8];
   label(dots,x-.219,level+.024,b,.086,.092,-Math.PI/2,0,-Math.PI/2+pitch);
  }
  box(x+.016,1.109,a,.07,.009,.319,'key');
  box(x+.016,1.116,a+(lit-1)*.104,.039,.012,.059,'frost');
 }
}

// The forward seat faces the planet at the paired index. Its pivot
// bolts to a 720 mm socket, inside the original 1.70 m floor inset.
// Keep its flush rim beneath the key light's projection. The
// stem casts the rest of the way across the raised socket.
function swivelPlate({add,box},cast){
 const x=182.4;
 function turn(n,colour,...section){
  const path=section.map(([r,y])=>new T.Vector2(.001*r,.001*y));
  add(new T.LatheGeometry(path,n),x,0,0,colour,'flat');
 }
 turn(96,'key',[851,3],[851,22],[817,24]);
 turn(96,'ocean',[817,24],[362,24]);
 turn(72,'key',[364,21],[364,72],[348,76]);
 turn(72,'sky',[348,76],[108,76]);
 turn(48,'key',[109,75],[109,81],[72,81]);
 // Project the 150 mm stem along the same ray as the seat,
 // continuing over the bevel and out to the underside of the seat.
 const [dx,dz]=roomKeys.bridge.ray,a=Math.atan2(dz,dx);
 const stem=(s,h)=>[x+h*dx-s*.075*Math.sin(a),h*dz+s*.075*Math.cos(a)];
 for(const [h,y] of [[.15,.077],[.455,undefined]])
  cast.print([stem(-1,0),stem(-1,h),stem(1,h),stem(1,0)],undefined,y);
 cast.oval(x,0,.17,.17,.455);
 // Countersunk screws and a split index across the fixed and rotating parts.
 for(const s of [-1,1])for(const d of [-1,1]){
  const u=x+.191*s,z=.191*d;
  add(new T.CylinderGeometry(.03,.03,.004,10),u,.077,z,'key','flat');
  box(u,.080,z,.034,.002,.009,'returnFace');
 }
 box(x+.322,.077,0,.038,.004,.031,'key');
 box(x+.415,.025,0,.071,.003,.032,'teal');
}

// On the window ledge the eyecups fill the bottom of the view. Turn
// each section around the sight axis, from the objective to the eye.
// Section points are radius and distance forward in millimetres.
function fieldGlasses({box,add},base){
 box(base,.945,.564,.457,.109,.437,'ocean',.029,true);
 box(base-.078,1.028,.5615,.148,.065,.216,'ink',.016);
 const forward=-Math.PI/2;
 for(const t of [.433,.69]){
  function turn(colour,...section){
   const profile=section.map(([r,x])=>new T.Vector2(r*.001,-x*.001));
   add(new T.LatheGeometry(profile,48).rotateZ(-forward),base,1.032,t,colour,'flat');
  }
  add(new T.CircleGeometry(.115,48).rotateY(-forward),base+.229,1.032,t,'ink','flat');
  turn('teal',[115,229],[115,239],[123,239],[123,157],[110,157]);
  turn('key',[111,158],[111,-92],[77,-120]);
  // The zero on the right dioptre ring lines up with the fixed index.
  if(t>.6){
   box(base-.168,1.109,t,.022,.007,.01,'porcelain');
   box(base-.239,1.124,t,.024,.005,.01,'porcelain');
  }
  turn('ocean',[77,-120],[78,-159],[69,-169],[69,-218],[78,-218],[78,-224]);
  turn('sky',[69,-182],[70,-183],[70,-192],[69,-193]);
  turn('ink',[69,-223],[87,-223],[92,-237],[92,-274],[84,-282],[66,-282]);
  turn('sky',[66,-282],[62,-269]);
  add(new T.CircleGeometry(.062,48).rotateY(forward),base-.269,1.032,t,'ocean','flat');
  // Two sharp reflections of the transom, inside the rubber lip.
  for(const [lo,hi,col] of [[1.04,3.13,'sky'],[1.62,2.76,'frost']]){
   const arc=new T.Shape();
   arc.absarc(0,0,.061,lo,hi);
   arc.closePath();
   const lens=new T.ShapeGeometry(arc,10).rotateY(forward);
   add(lens,base-(col==='sky'?.2695:.270),1.032,t,col,'flat');
  }
 }
 // A ribbed thumb wheel sits on the hinge, clear of both cups.
 add(new T.CylinderGeometry(.041,.041,.092,24).rotateZ(forward),base-.074,1.094,.5615,'weft','flat');
 for(let i=-2;i<=2;i++)box(base-.074,1.094+.041*Math.cos(i*.46),.5615+.041*Math.sin(i*.46),.077,.005,.005,'sky');
}

// The hoist feet sit astride the change in depth at the two long
// edges of the race. A key slides in the short square barrel. The two
// stepped cheeks hold the glass carrier clear of the depth joint.
function hoists(box,x,heel){
 for(const s of [-1,1]){
  const z=5.4*s,post=(y,w,h,d,paint,ink=false)=>box(x,y,z,w,h,d,paint,0,ink);
  post(8.823,.754,.195,.672,'ocean',true);
  post(8.694,.526,.067,.553,'sky');
  post(8.135,.318,1.076,.361,'flight',true);
  post(7.575,.434,.171,.494,'ocean',true);
  post(7.51,.438,.042,.499,'mint');
  post((7.53+heel)*.5,.176,7.53-heel,.188,'ocean');
  box(x-.092,(7.53+heel)*.5,z,.013,7.53-heel,.067,'returnFace');
  post(heel+.269,.437,.534,.471,'sky',true);
  post(heel+.153,.592,.319,.57,'key');
  for(const hand of [-1,1])box(x+hand*.241,heel+.42,z,.069,.115,.115,'ink');
 }
}

// The fore-and-aft rails fold over the 100 mm step into the central
// chase. Their lower edges butt up to the four hoist shoes. Each
// electrical trunk out on a wing bears on the forward hoop by way
// of a short cantilever at 22.25 m.
function runningGear(box){
 const a=156,b=185.53,m=(a+b)*.5,span=b-a;
 for(const s of [-1,1]){
  const track=5.522*s;
  box(m,8.882,track,span,.232,.592,'watchBlue',0,true);
  box(m,8.766,track,span,.052,.421,'returnFace');
  box(184.62,8.805,track,.707,.304,.724,'watchBlue');
  box(184.62,8.637,track,.147,.047,.462,'flight');
  // Each trunk lands 3.2 metres beyond the suspension hoop.
  const start=suspensionX(canopy[1]),end=171.75;
  const x=(start+end)*.5,z=22.25*s;
  box(x,8.892,z,end-start,.212,.557,'watchBlue',0,true);
  box(x,8.788,z,end-start,.043,.354,'flight');
  box(start,8.856,z,.861,.286,.833,'ocean');
  box(start,8.694,z,.568,.088,.616,'sky');
  for(const dx of [-.213,.213])box(start+dx,8.647,z,.092,.038,.096,'flight');
 }
}

const returnWidth=s=>s<0?.238:.17;
// Drop the closed side below the far vane tips. A .44 m drop casts
// .343 m in z, inside the glass margin plus .064 m of packing.
const returnDepth=s=>s<0?.511:.201;

function pitchLamp(ramp,drift){
 const [dx,dz]=roomKeys.bridge.ray,[pivot]=optic.ends;
 return new T.Matrix4().set(
  1-dx*ramp,0,0,pivot*dx*ramp,
  ramp,1,0,-pivot*ramp,
  -drift*dz*ramp,0,1,pivot*drift*dz*ramp,
  0,0,0,1
 );
}

// The lights clear a standing head. A running jump reaches the low
// end of the glass and its folded edge. Bake the tray in lamp space,
// including the pitch and lateral drift. A rigid box round the whole
// canopy would stop a jump several metres short of the bright end.
export function bridgeTray(){
 const {height:y,half:w,ends}=optic;
 const slope=bankRise/(ends[2]-ends[0]);
 const rake=pitchLamp(slope,1),rig=pitchLamp(slope,0);
 const out=[],z=-y*roomKeys.bridge.ray[1];
 function panel(transform,a,b,l,r,low,top){
  const points=[];
  for(const t of [low,top])for(const v of [l,r])for(const x of [a,b])
   points.push(new T.Vector3(x,y+t,v).applyMatrix4(transform).toArray());
  for(const [i,j,k,m] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
   for(const id of [i,j,k,i,k,m])out.push(...points[id]);
 }
 // The two boxes meet behind a 120 mm collar. Keep the lower web
 // and its vane edges inside the same contact as the main case.
 panel(rake,ends[0]+.01,ends[2]-.01,z-w-.16,z+w+.16,-.134,.328);
 for(const s of [-1,1]){
  const a=z+s*(w+.064),b=a+s*returnWidth(s);
  panel(rake,ends[0]+.06,ends[2]-.06,Math.min(a,b),Math.max(a,b),.071-returnDepth(s),.071);
  // The hoist tracks follow the pitch without the optical offset.
  panel(rig,156,186,5.4*s-.28,5.4*s+.28,3.4365-y,3.654-y);
 }
 for(const a of canopy)panel(rig,a-.195,a+.195,-5.56,5.56,3.4635-y,3.6365-y);
 return new Float32Array(out);
}

function trayStops(colliders,y){
 if(!colliders)return;
 const poses=[new T.Matrix4().makeTranslation(0,y,0)];
 const group=placeServiceCollisions(colliders,'Bridge_lens',bridgeTray(),poses,stops,'album-');
 if(colliders.v2Ground&&colliders.v2Ground.groups!==colliders.groups)colliders.v2Ground.groups.push(group);
}

function cutOff(add,l,r,z){
 const {height:y,spine,web,half}=optic;
 const [dx,dz]=roomKeys.bridge.ray;
 // Extrude the side channels along the same throw as the fins.
 // Keeping their cheeks outside the aperture leaves one clear stripe
 // along the centre mullion, even in the short lens nearest the dais.
 const rail=(a,b,u,width,d,h,name,ink=false)=>{
  const g=new T.BoxGeometry(b-a,h,width);
  g.applyMatrix4(new T.Matrix4().set(1,-dx,0,0,0,1,0,0,0,-dz,1,0,0,0,0,1));
  add(g,(a+b)*.5+dx*d,y-d,z+u+dz*d,name,ink);
 };
 // The clamps wrap the side channels in a single piece. Separate
 // strips set just past the web broke up when seen from the door.
 const core=.151,toe=core+.014;
 for(const side of [-1,1]){
  const u=side*(half+.07);
  rail(l+1.07,r-1.07,u,.111,.025,.143,'ocean');
 }

 for(let i=0;i<3;i++){
  const x=l+(r-l)*(.206+i*.293);
  for(const side of [-1,1]){
   const u=side*(half+.076);
   rail(x-.204,x+.204,u,.218,.042,.147,'ink');
  }
  for(const [lo,hi] of [[-half,spine-web],[spine+web,half]]){
   const face=(a,b,name,back=false,ink=false)=>{
    const g=new T.PlaneGeometry(),p=g.attributes.position;
    for(let j=0;j<4;j++){
     const depth=j<2?a:b,u=!!(j&1)!==back?hi:lo;
     p.setXYZ(j,x+depth*dx,y-depth,z+u+depth*dz);
    }
    g.computeVertexNormals();
    add(g,0,0,0,name,ink);
   };
   face(.006,core,'ash');
   face(.006,core,'warmPool',true);
   face(core,toe,'ocean');
   face(core,toe,'sky',true);
  }
 }
}

// Two survey charts in the open cheek of the plotting desk. The edge
// of the paper winds in from the outside of each roll. A single web
// goes round both rolls with a straight length between the turns.
function surveyRolls({add,box},x,z){
 const half=Math.PI,axis=-half/2;
 function shell(a,b,r,y,start,sweep,tone,n){
  const skin=new T.CylinderGeometry(r,r,b-a,n,1,true,start,sweep);
  add(skin.rotateZ(axis),x+(a+b)/2,y,z,tone,'flat');
 }
 for(const i of [0,1]){
  const y=1.23+.105*i,first=i?-.435:-.225;
  shell(-.48,.395,.052,y,first,half,'flight',24);
  shell(-.48,.395,.052,y,first+half,half,'chalk',24);
  for(const side of [-1,1]){
   const end=x+(side===1?.395:-.48),turn=-axis*side;
   add(new T.RingGeometry(.021,.052,48).rotateY(turn),end,y,z,'paper','flat');
   add(new T.CircleGeometry(.021,48).rotateY(turn),end,y,z,'ocean','flat');
   const curl=new T.Shape();
   for(let k=0;k<=96;k++){
    const t=Math.min(k,96-k)/48;
    const a=(i?2:-.8)+7.1*t,r=.049-.021*t+(k<48?.0016:-.0016);
    const u=r*Math.cos(a)*side,v=r*Math.sin(a);
    if(k)curl.lineTo(u,v);
    else curl.moveTo(u,v);
   }
   add(new T.ShapeGeometry(curl).rotateY(turn),end+side*.0007,y,z,'cedar','flat');
  }
  const start=half*i;
  shell(-.182,-.091,.054,y,start,half,'teal',24);
  for(const side of [-1,1]){
   const edge=new T.RingGeometry(.051,.054,24,1,start+half,half);
   add(edge.rotateY(-axis*side),x-.1365+side*.0455,y,z,'ocean','flat');
  }
 }
 for(const side of [-1,1]){
  box(x-.1365,1.2825,z+.0525*side,.091,.105,.003,'teal',0,'flat');
 }
 box(x-.1365,1.288,z+.053,.078,.057,.005,'ink');
 box(x-.14,1.29,z+.055,.048,.021,.002,'sand');
}

// The opaque liner follows the drum. A single louvre in the liner
// projects the five-sided mark on the first deck plate.
// Use metres in the plane of the door, measured from the rubber seal.
const pull={y:1.08,rim:.556,split:.026};
function stepLight({add},pane,x,z,side){
 const {y,rim,split}=pull;
 const at=.137,toe=.628,seam=.21;
 const liner=[[.57,toe],[.829,.881],[1.373,.881],[1.373,1.768],[seam,1.782]];
 const top=Math.acos((seam-split)/rim),foot=Math.asin((toe-y)/rim);
 for(let i=0;i<=24;i++){
  const t=top+(foot-top)*i/24;
  liner.push([split+rim*Math.cos(t),y+rim*Math.sin(t)]);
 }
 // Paper infill behind the drum. Only the opal over the louvre
 // is open, so light clears the vent but stops at the first joint.
 pane(.13,liner,'paper');
 pane(.134,[[.62,.836],[1.32,.836],[1.399,.915],[1.399,1.045],[.62,1.045]],'ocean');
 const edge=[[.667,.872],[1.299,.872],[1.357,.93],[1.357,1.008],[.667,1.008]];
 pane(at,edge,'sunleaf');
 // This throw is wholly inside a single plate and under both the
 // cabinet transfer and the room's cast sheet. No extra material.
 const [dx,dz]=roomKeys.bridge.ray;
 const pool=new T.Shape(edge.map(([u,h])=>new T.Vector2(at+dx*h,-side*u-dz*h)));
 add(new T.ShapeGeometry(pool).rotateX(-Math.PI/2),x,.016,z,'sunleaf','flat');
 if(side<0)exitStrip(add,x,z,pool);
}

// Flush emergency strip on the last two plates at the pressure frame.
// Follow the port edge of the walking line. Step round the vernier at
// the press, then return the guide into the jamb with the hand grip.
// All enamel is below the cast sheet and the isolated deck transfers.
function exitStrip(add,x,z,light){
 const out=2.179,run=1.527,turn=1.774,tip=8.4;
 const panel=(tone,points,level=.018)=>{
  const face=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)));
  add(new T.ShapeGeometry(face).rotateX(-Math.PI/2),x,level,z,tone,'flat');
 };
 const channel=(q,t)=>[[.988,out-q],[t-q*.4142,out-q],[t+out-run-q*.4142,run-q],
  [tip,run-q],[tip,run+q],[t+out-run+q*.4142,run+q],[t+q*.4142,out+q],[.988,out+q]];
 panel('ocean',channel(.124,turn));
 panel('teal',channel(.087,turn),.021);
 // The lamp crosses the mitre. Split each triangle of its projected
 // opening at the mitre bisector. Warm the enamel within that cut
 // so the edge of the inlay survives the turn under the threshold.
 const pts=light.getPoints(),q=.087;
 const divide=([a,b])=>a-(turn+out-run)-(b-run)*(Math.SQRT2-1);
 const sections=[([a,b])=>(a+b-turn-out)*Math.SQRT1_2,([a,b])=>b-run];
 for(const ids of T.ShapeUtils.triangulateShape(pts,[])){
  const tri=ids.map(id=>pts[id].toArray());
  for(const [i,travel] of sections.entries()){
   const side=crop(tri,p=>i?divide(p):-divide(p));
   const lit=crop(crop(side,p=>q-travel(p)),p=>q+travel(p));
   if(lit.length>=3)panel('mint',lit,.024);
  }
 }
 // End flush at the deck seam (170 − 2 × 5.8). Give the strip a
 // single open flight so the arrow reads back towards the grip.
 const wing=(a,w,l)=>[[a,run],[a+.33,run+w],[a+l+.33,run+w],
  [a+l,run],[a+l+.33,run-w],[a+.33,run-w]];
 panel('ocean',wing(7.49,.35,.268),.024);
 panel('teal',wing(7.555,.303,.14),.026);
}

// Each leaf carries half of a pressed latch housing. Its rolled lip is
// a blue enamel return inside the safety frame. Neither half crosses the door seal
// or projects beyond the original pull. Only the inner return changes.
function pressureCatch({add,box},x,z,side){
 const up=Math.PI/2,{y,rim,split}=pull;
 const start=side>0?-up:up;
 const profile=(tone,points)=>{
  const section=points.reverse().map(([r,h])=>new T.Vector2(r,h));
  const g=new T.LatheGeometry(section,48,start,Math.PI).rotateZ(-up);
  add(g,x,y,z+side*split,tone,'flat');
 };
 profile('key',[[.513,.146],[rim,.141],[.565,.085]]);
 profile('sky',[[.237,.156],[.478,.16],[.513,.146]]);
 profile('lit',[[.2,.152],[.237,.156]]);
 add(new T.CircleGeometry(.2,48,start+Math.PI,Math.PI).rotateY(up),x+.152,y,z+side*split,'ink','flat');
 // The two chevrons are a pair only when the doors are home. Behind
 // them, a rubber strip closes the narrow gap between the two returns.
 box(x+.123,1.055,z+side*.013,.025,1.906,.026,'key');
 const arrow=new T.Shape([[.057,.102],[.113,.102],[.196,0],[.113,-.102],[.057,-.102],[.137,0]]
  .map(([a,b])=>new T.Vector2(-side*a,b)));
 add(new T.ShapeGeometry(arrow).rotateY(up),x+.154,y,z,'chalk','flat');
 // Coin slots in the two fasteners sit at different angles.
 for(const h of [-1,1]){
  const at=z+side*.195,v=y+h*.387;
  add(new T.CircleGeometry(.036,16).rotateY(up),x+.162,v,at,'ocean','flat');
  box(x+.164,v,at,.003,.013,.049,'sand',0,'flat',
   new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),h*.58+side*.65));
 }
 const u=z+side*.34;
 box(x+.158,y,u,.018,.612,.149,'key',.008);
 // A lit grip in a recessed channel, with a single rub along its crown.
 const grip=(r,tone,arc=2*Math.PI,a=0)=>{
  const g=new T.CylinderGeometry(r,r,.426,a?4:20,1,true,a,arc);
  add(g,x+.2,y,u,tone,'flat');
 };
 grip(.038,'orange');
 grip(.0388,'sand',.412,1.04);
 for(const h of [-1,1]){
  box(x+.191,y+h*.239,u,.082,.068,.124,'ink',.011);
  box(x+.233,y+h*.239,u,.01,.033,.037,'sky');
 }
}

// Fitted shells sit on the existing command furniture. Keep native
// colliders, rest spots, plaques and the crew barrier exactly in place.
export function bridgeFittings(layout,colliders,overhead=Infinity,framing){
 const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
 const {box,pipe,finish,label,add,beginSection}=albumKit(room.y,bridgePlates(globalThis.LEO_WALK_PHONE));
 lineGlass(add,room,36);
 const [x,,z]=room.door.center;
 // Incline both opals along the inverse of the lamp ray. Each
 // point of its lens still casts at the same place on the floor.
 const tall=!!room.hullFacadeContract?.reveal;
 const lift=tall&&overhead-room.y>6.7?bankRise:0;
 const [dx,dz]=roomKeys.bridge.ray,[pivot,,tip]=optic.ends;
 // In the low bay, recess the lens into the lining, leaving its
 // lower face below the ceiling and clear of the scale in front of it.
 const lampRise=lift||(tall?Math.max(0,Math.min(.36,overhead-room.y-3.28)):0);
 const ramp=lampRise/(tip-pivot);
 const incline=drift=>pitchLamp(ramp,drift);
 if(lift)trayStops(colliders,room.y);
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
 if(lift&&upper.rise>=8.5)runningGear(box);
 for(const side of [-1,1]){
  // Fold over the stepped tops of the clear returns. The opaque head
  // occupies depth as well as colour, unlike a stripe on the glazing.
  box(rear,3.445,side*25.45,.235,.41,32.5,'ocean',.02,true);
  box(rear,3.252,side*25.45,.25,.06,32.54,'key');
  const beam=(a,b)=>{
   box((a+b)/2,3.582,side*5.4,b-a,.144,.56,'ocean',.022,true);
   // The underside alone turns edge-on from the wings. Return
   // the light around the long edge, with its foot still inside
   // the mounting shoes at each of the two hoists.
   box((a+b)/2,3.4765,side*5.4,b-a-.16,.08,.31,'opal');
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
 // The inner leaf is a shallow optical box. The lipped sides of the
 // frame remain in shadow. A glass panel continues to the rubber seal
 // at the pull. The service side on the gallery remains unchanged.
 function insert(side){
  const pane=(layer,edge,col)=>{
   const shape=new T.Shape(edge.map(([u,v])=>new T.Vector2(-side*u,v)));
   add(new T.ShapeGeometry(shape).rotateY(Math.PI/2),x+layer,0,z,col,'flat');
  };
  pane(.116,[[.21,.536],[.601,.536],[.855,.79],[1.477,.79],[1.756,1.04],[1.756,1.643],[1.508,1.865],[.21,1.865]],'ink');
  pane(.123,[[.21,.604],[.582,.604],[.841,.857],[1.446,.857],[1.676,1.071],[1.676,1.602],[1.487,1.786],[.212,1.786]],'teal');
  stepLight({add},pane,x,z,side);
  pressureCatch({add,box},x,z,side);
  for(let j=0;j<2;j++)box(x+.137,1.128+j*.256,z+side*1.532,.017,.159,.075,'frost',0,'flat');
 }
 // Pocket doors, including their returns on the glass partition.
 for(const s of [-1,1]){
  insert(s);
  box(x,1.26,z+s*2.06,.4,2.52,.24,'ocean',.05);
  box(x,1.27,z+s*1.917,.32,2.5,.066,'sky');
  for(const face of [-1,1]){
   const faceX=d=>x+face*d;
   box(faceX(.083),1.035,z+s*.954,.051,1.91,1.886,'paper',0,true);
   box(faceX(.117),.28,z+s*.954,.02,.39,1.88,'sky',0,true);
   box(faceX(.123),1.055,z+s*.124,.032,1.91,.19,'key');
   if(face>0)continue;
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
 // The native 1.10 m shell runs inside the 1.115 m wire circles.
 // A geodesic mesh shares the chord error across all bearings.
 // Its longest chord and its vertices stay within 0.57 mm of 1.105 m.
 const globe=new T.IcosahedronGeometry(1.10556,16);
 globe.deleteAttribute('uv');
 add(mergeVertices(globe),162,1.9,12,'teal','flat');
 globe.dispose();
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
  // A bevelled, frosted margin carries the light right up to the joint
  // between the aisle plates. Only the clear centre shows the lamp.
  const margin=.291,glass=w-margin,cut=clip-margin;
  add(new T.ShapeGeometry(shape).rotateX(Math.PI/2),0,y,z,'porcelain','flat');
  const lens=new T.Shape();
  lens.moveTo(l+cut,-glass);lens.lineTo(r-cut,-glass);lens.lineTo(r,-glass+cut);
  lens.lineTo(r,glass-cut);lens.lineTo(r-cut,glass);lens.lineTo(l+cut,glass);
  lens.lineTo(l,glass-cut);lens.lineTo(l,-glass+cut);lens.closePath();
  add(new T.ShapeGeometry(lens).rotateX(Math.PI/2),0,y-.006,z,'sunleaf');
  box((l+r)/2,y-.025,z+optic.spine,r-l+.31,.054,optic.web*2,'ocean');
  box((l+r)/2,y-.055,z+optic.spine,r-l+.28,.013,.052,'sky');
  for(const s of [-1,1]){
   // Close the lamp on the pressure-door side, where the vanes
   // used to flash through the lower lip. The deeper return stays
   // within the projected border of the frosted lens. Keep
   // the opposite side open under the louvres.
   const depth=lift?returnDepth(s):.142;
   if(lift){
    // A milky return on the lens makes the lamp readable end-on.
    // Fold a dark binder over its top and tuck all three mounting
    // shoes inside the lip, clear of the projected light.
    const wide=returnWidth(s);
    const across=z+s*(w+.064+wide*.5);
    const span=r-l+.22;
    const turn=s<0?.285:.132,lip=s<0?.096:.033;
    box((l+r)/2,y+.071-(depth-turn)/2,across,span,depth-turn,wide,'ocean');
    box((l+r)/2,y+.071-depth+(turn+lip)/2,across,span,turn-lip,wide,'opal');
    box((l+r)/2,y+.071-depth+lip/2,across,span,lip,wide,'key');
    if(i>0)box(ends[i],y+.071-depth*.5,across,.194,depth+.017,wide+.017,'key');
   }else{
    box((l+r)/2,y,z+s*(w+.115),r-l+.22,depth,.102,'ocean');
   }
   box(l-.166,y+.141,z+s*w/2,.026,.157,w-.108,'chalk');
  }
  if(lift)cutOff(add,l,r,z);
  if(lampRise)fit(incline(1));
  const seat=beginSection();
  for(const s of [-1,1])box(a,3.484,s*5.4,.673,.274,.47,'ocean',.039);
  // Cap the cross bearer at the rail shoes. Keep its lower face flat
  // and let the shallow porcelain carrier close the mitres below.
  box(a,3.55,0,.39,.173,11.12,'ink');
  if(lift){
   seat(incline(0));
   if(upper.rise>=8.5)hoists(box,suspensionX(a),3.588+ramp*(a-pivot));
  }
 }
 // Pilot station shoulders and the protective hood that connects them.
 for(const [x,z] of fittings.task.centres){
  const side=Math.sign(z),aft=Math.abs(z)>20;
  const h=aft?2.433:1.8,dx=aft?0:.35,dz=aft?-side*.39:0;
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
 plotStops(colliders,room.y);
 fixtureStops(colliders,'Bridge_rockers',[-7,7].map(z=>[185.906,room.y+.958,z]));
 watchStops(colliders,room.y);
 bridgePlotter({add,box,label,pipe},cast);
 chartPress({box,pipe,add,label,beginSection},cast,colliders,room.y);
 watchFiles({box,pipe,label},cast,colliders,room.y);
 // Inside the airlock, the long edge of a breaker cabinet faces the
 // open channel. Its sill is the returned side of the pressure door.
 fixtureStops(colliders,'Bridge_jamb',[-1,1].map(s=>[x+.516,room.y,z+s*2.179]));
 const locker=x+2.77,wall=z+2.41;
 fixtureStops(colliders,'Bridge_watch',[ [locker,room.y,wall] ]);
 box(locker,.125,wall,2.16,.239,.73,'key',.027);
 box(locker-.065,.713,wall,2.26,1.021,.853,'ocean',.058,true);
 box(locker-.052,1.252,wall,2.308,.093,.884,'ink',.029);
 box(locker,1.299,wall,2.18,.026,.732,'sky');
 box(locker-.044,1.332,wall,.64,.047,.331,'paper',.009);
 label(plates.stamp,locker-.044,1.36,wall,.503,.253,0,.042,-Math.PI/2);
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
 box(locker+1.051,.703,wall,.143,1.099,.809,'flight',.032,true);
 watchSlip({box,pipe,label,beginSection},cast,colliders,framing,locker,wall,room.y);
 for(const h of [-1,1]){
  box(locker+.96,1.361,wall+h*.183,.112,.307,.11,'ink',.014);
 }
 pipe([locker+.96,1.53,wall-.197],[locker+.96,1.53,wall+.197],.05,'teal');
 box(x+.48,2.719,z,.95,.618,5.26,'ink',.037,true);
 box(x+.48,2.376,z,.825,.053,3.62,'chalk');
 for(const sign of [-1,1]){
  const t=z+sign*2.179;
  box(x+.516,1.237,t,.966,2.473,.31,'ink',.026);
  for(let j=0;j<3;j++)box(x+.598,.426+j*.677,t-sign*.153,.647,.47,.069,'sky',.023,true);
  cast.block(x+.516,t,.966,.31,2.473);
 }
 // Cast both the lintel and its hanging EXIT board. The opening
 // between the two full-height jambs leads into the bridge.
 cast.block(x+.48,z,.95,5.26,3.028,2.41);
 cast.block(x+1.008,z,.163,5.64,3.175,2.295);
 box(x+1.008,2.735,z,.163,.88,5.64,'teal',.061);
 // The walking lintel stops below the EXIT board. A low rear
 // sight can touch the board before it reaches the solid door.
 // Use the three finished faces as camera clearance only.
 if(framing){
  const cover=(u,h,w,v,d)=>new T.Box3().setFromCenterAndSize(
   new T.Vector3(x+u,room.y+h,z),new T.Vector3(w,v,d));
  framing.row([
   cover(1.012,2.735,.17,.88,5.64),
   cover(.48,2.69,.95,.68,5.26),
   cover(0,2.899,.215,.797,3.57),
  ]);
 }
 label(plates.exit,x+1.093,2.735,z,5.51,.773,Math.PI/2);
 // Enamel jambs frame the way back even when the watch desk covers
 // the lower hinge. The strip wraps just inside the pocket. Keep
 // the grip on the inner face and the whole threshold free.
 for(const s of [-1,1]){
  const u=z+s*2.179;
  box(x+1.009,1.22,u,.028,2.354,.34,'key',.012);
  box(x+1.044,1.241,u,.06,2.076,.302,'ocean',.012,'flat');
  box(x+.958,1.241,u-s*.126,.172,2.058,.052,'orange',0,'flat');
  box(x+1.077,1.245,u-s*.039,.009,2.04,.184,'orange',0,'flat');
  for(const h of [.314,2.144]){
   box(x+1.078,h,u-s*.033,.012,.049,.158,'key');
   box(x+1.087,h,u-s*.068,.008,.026,.054,'chalk');
  }
 }
 box(x+1.064,1.118,z-2.143,.086,.451,.231,'key',.024);
 for(const h of [.972,1.277]){
  box(x+1.138,h,z-2.143,.146,.069,.139,'key',.022);
  box(x+1.207,h,z-2.143,.012,.027,.048,'sky');
 }
 add(new T.CylinderGeometry(.058,.058,.269,24),x+1.155,1.125,z-2.143,'teal','flat');
 wingBanks({box,pipe,add},z,cast);
 for(const side of [-1,1])watchBank({box,pipe,label,add},cast,side,room.envelope[0].polygon);
 cast.block(182.42,0,.58,.6,.60,.48);
 cast.block(182.1,0,.151,.56,1.41,.5);
 for(const side of [-1,1])cast.block(182.43,side*.316,.489,.082,.84,.55);
 // The forward swivel is seen on the way back to the airlock.
 // Keep the padded back low, with the two exposed pivot heads below
 // the sightline. The lever sets the lock marked on its quadrant.
 box(182.019,.955,0,.04,.625,.522,'ocean',.017,true);
 box(181.995,1.074,0,.039,.272,.411,'key',.018,true);
 box(181.972,1.08,0,.023,.073,.265,'teal',.011);
 for(const d of [-1,1]){
  box(182.033,.762,d*.241,.101,.367,.081,'sky',.017);
  pipe([182.034,.738,d*.228],[182.034,.738,d*.334],.094,'ocean');
  pipe([182.034,.738,d*.329],[182.034,.738,d*.348],.048,'sand');
 }
 pipe([182.369,.406,.07],[182.168,.439,.231],.033,'key');
 pipe([182.168,.439,.231],[182.04,.445,.278],.043,'teal');
 swivelPlate({add,box},cast);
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
  for(const [cx,cz] of [[186,s*7],[179,s*14]]){
   // A flush aluminium wear plate over the native 20 mm inset. Only
   // its narrow gasket stays navy. Every cast clears the new plate.
   const seatX=cx-.7;
   box(seatX,.022,cz,4.241,.003,3.745,'flight',0,true);
   for(const side of [-1,1]){
    const stripe=cz+side*1.761;
    box(seatX,.024,stripe,3.864,.002,.055,'sky');
    for(const end of [-1,1]){
     const at=seatX+end*1.942;
     box(at,.024,stripe,.19,.002,.103,'key');
     box(at,.026,stripe,.062,.002,.054,'teal');
    }
   }
   // The control pedestal's removable access cover is held by two
   // quarter-turn catches. A loop runs to the lower input of the chart arm.
   box(cx+.496,.539,cz,.052,.716,1.94,'ocean',.021,true);
   box(cx+.534,.539,cz,.033,.621,1.856,'sky',.02,true);
   box(cx+.564,.534,cz,.037,.51,1.686,'flight',.021,true);
   for(const h of [-1,1]){
    const v=cz+h*.69;
    box(cx+.583,.563,v,.023,.161,.076,'ocean',.016);
    pipe([cx+.596,.59,v],[cx+.619,.59,v],.024,'teal');
   }
   box(cx+.582,.637,cz,.016,.119,.576,'ink',.02);
   box(cx+.596,.625,cz,.019,.059,.475,'teal');
   for(let j=0;j<4;j++)box(cx+.67,.396+j*.038,cz,.013,.017,.891,'sky');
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
    box(cx,.63,cz+h*1.173,1.09,1.13,.163,h>0&&cx===186?'flight':'paper',.056);
    box(cx+.294,1.328,cz+h*.946,.246,.798,.127,'porcelain',.04);
    box(cx+.2,1.346,cz+h*.954,.092,.62,.143,'ocean',0,true);
   }
   box(cx+.28,1.64,cz,.39,.122,2.021,'paper',.042);
   box(cx+.076,1.61,cz,.035,.078,1.946,'key');
   box(cx+.276,1.297,cz,.172,.65,1.855,'key',0,true);
   // Air can circulate behind the raised display. Two actual service
   // leaves, not a live screen on the back of the monitor. The vent is
   // next to the power lead. On the chart desks the survey card stays up.
   const rear=cx+.376;
   box(rear,1.332,cz,.018,.58,1.793,'key',0,true);
   box(rear+.011,1.336,cz+.287*s,.018,.535,1.112,'flight',0,'cover');
   box(rear+.013,1.336,cz-.579*s,.019,.535,.57,'sky',0,'cover');
   for(const q of [-1,1]){
    for(const h of [1.126,1.543])pipe([rear+.016,h,cz+.793*q],[rear+.031,h,cz+.793*q],.018,'ink');
   }
   for(let j=0;j<4;j++)box(rear+.026,1.208+j*.074,cz-.57*s,.017,.035,.342,'ink');
   box(rear+.024,1.327,cz+.338*s,.022,.217,.66,'ocean',.009);
   box(rear+.037,1.321,cz+.338*s,.018,.054,.41,'teal');
   box(rear+.045,1.321,cz+.297*s,.006,.055,.17,'porcelain');
   if(cx===179){
    label(s>0?plates.trimCard:plates.correction,rear+.053,1.373,cz-.011,.431,.257,Math.PI/2,-s*.071);
    box(rear+.06,1.507,cz+.022,.01,.04,.16,'sand');
   }else label(plates.stamp,rear+.026,1.109,cz,.214,.081,Math.PI/2);
   label(cx===186?plates.helm:plates.nav,cx+.179,1.304,cz,1.742,.533);
   if(cx===186)trimBank({label,box},cx,cz);
   else label(plates.controls,cx-.082,1.031,cz,1.63,.431,-Math.PI/2,0,-Math.PI/2-.17);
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
   // Keep the pilot ID on the kick plate. A reader standing close to
   // the flight desk is already beyond the back of the chair.
   if(s>0&&cx===179)label(id,cx-1.629,.886,cz,.612,.168);
   if(cx===186&&s<0)label(id,cx,.727,cz+1.27,.924,.224,0);
   box(cx-.566,.463,cz,.105,.612,2.154,'ocean',.038);
   if(s>0&&cx===186)label(id,cx-.627,.57,cz-.651,.744,.192);
   if(cx===179&&s<0){
    // The folded transfer sheet goes back into the chair pocket,
    // tied closed at one eyelet. The corners stand proud of the rim.
    box(cx-1.62,.821,cz,.06,.321,.559,'ocean',.024,true);
    for(const d of [-1,1]){
     const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),d*.16);
     box(cx-1.65,.982,cz+.094*d,.015,.239,.237,d<0?'sand':'porcelain',0,true,q);
     box(cx-1.663,.812,cz+.216*d,.021,.285,.041,'sky');
    }
    box(cx-1.678,.808,cz,.038,.201,.528,'key',.023);
    box(cx-1.696,.916,cz,.021,.036,.496,'teal');
    pipe([cx-1.688,.814,cz+.162],[cx-1.713,.814,cz+.162],.024,'paper');
    box(cx-.623,.57,cz-.658,.026,.264,.704,'ink',.018,true);
    for(let i=0;i<5;i++)box(cx-.639,.562,cz-.868+i*.09,.017,.138,.037,i===3?'teal':'sky');
   }
   // Tension adjuster between two straps, one tab released.
   const chair=s<0&&cx===186;
   const attach=cx-(chair?.629:1.613),level=chair?.518:.884,place=chair?cz-.661:cz;
   if(cx===186){
    box(attach,level,place,.026,.263,.547,'key',.011,true);
    for(const i of [-1,1]){
     box(attach-.02,level,place+i*.183,.015,.211,.041,'sky');
     box(attach-.03,level+.047*i,place+i*.183,.013,.064,.038,'paper');
    }
    pipe([attach-.013,level,place],[attach-.038,level,place],.066,'teal');
    box(attach-.041,level,place,.009,.02,.071,'ink');
   }
   label(plates.service,cx-.623,.401,cz+.706,.318,.25);
   for(const h of [-1,1]){
    if(cx===186&&s<0&&h>0)continue;
    // A brass lift tab in the cheek of the terminal.
    box(cx,.738,cz+h*1.266,.611,.243,.03,h>0?'enamel':'flight',.014,true);
    box(cx,.742,cz+h*1.286,.321,.084,.023,'ink',.01);
    box(cx,.747,cz+h*1.301,.255,.044,.019,'sand');
   }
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
    for(const d of [-.38,.38])box(cx+.3,1.813,cz+d,.116,.331,.077,'ocean');
    box(cx+.297,2.105,cz,.199,.51,1.59,'ocean',.046,true);
    label(plates.track,cx+.185,2.117,cz,1.477,.346);
    surveyRolls({add,box},cx,cz+1.161);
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
 fixtureStops(colliders,'Bridge_rest',[[ledge-.035,room.y+.493,0]]);
 fixtureStops(colliders,'Bridge_note',[[ledge-.09,room.y+.763,-.879]]);
 fixtureStops(colliders,'Bridge_optics',[[ledge-.22,room.y+.763,.564]]);
 fixtureStops(colliders,'Bridge_loops',[-1,1].map(s=>[ledge-.292,room.y+.763,s*1.407]));
 fixtureStops(colliders,'Bridge_ends',[-1,1].map(s=>[ledge-.47,room.y+.493,s*5.796]));
 if(tall)bridgeCasings(add);
 else{
  box(lip-.058,high+.095,0,.318,.211,14.98,'ink',.045);
  box(lip-.227,high+.106,0,.034,.066,14.64,'sky');
 }
 // A short reading rest in the middle of a recessed window step.
 // The two outboard rails finish outside the bearing. Between them
 // the top face runs level with the foot of the actual opening.
 const toeHeight=.493,span=1.488;
 box(ledge,.089,0,.723,.176,12.87,'key',.034);
 box(ledge,.286,0,.663,.302,12.75,'ocean',.026);
 box(ledge,toeHeight-.047,0,.968,.092,13.06,'ink',.02);
 box(ledge,toeHeight-.015,0,.949,.028,13.018,'ocean',.012);
 box(ledge-.487,.451,0,.012,.024,13.002,'sky');
 box(ledge,.579,0,.698,.198,span*2,'key',.036);
 box(ledge,.693,0,.968,.098,span*2+.024,'ocean',.022,true);
 box(ledge,.744,0,.947,.038,span*2,'porcelain',.014);
 for(const side of [-1,1]){
  if(!tall){
   box(midX,midY,side*(half-.03),.275,drop,.286,'ink',.031,true,roll);
   box(midX-.091,midY-.144,side*(half-.03),.082,drop-.222,.142,'sky',.01,false,roll);
  }
  // Flush work light and an inspection flap under each outer grip.
  // Recess the latch under the edge rather than across the glazing.
  const end=side*5.796;
  box(ledge-.361,.302,end,.08,.259,1.312,'sky',.023,true);
  box(ledge-.405,.308,end,.039,.184,1.137,'key',.017,true);
  for(const t of [-1,0,1])box(ledge-.429,.307+t*.048,end,.022,.016,.929,'ocean');
  for(const h of [-1,1]){
   const w=side*(5.796+h*.539);
   box(ledge-.463,.598,w,.171,.387,.153,'key',.021);
   pipe([ledge-.47,.765,w-.086],[ledge-.47,.765,w+.078],.09,'ocean');
  }
  pipe([ledge-.47,.765,end-.539],[ledge-.47,.765,end+.539],.058,'ink');
  pipe([ledge-.47,.765,end-.44],[ledge-.47,.765,end+.44],.062,'teal');
  pipe([ledge-.47,.765,end-.246],[ledge-.47,.765,end-.106],.064,'porcelain');
  // Port and starboard log trays open beneath the short rest.
  // Keep the whole name plate below the rolled worktop.
  const tab=side*1.407,at=ledge-.492;
  box(ledge-.361,.28,.712*side,.089,.311,1.318,'porcelain',.017,true);
  box(ledge-.41,.288,.712*side,.021,.269,1.228,'paper',.012);
  label(side>0?plates.track:plates.plot,ledge-.425,.278,.712*side,.965,.208);
  for(const h of [-1,1]){
   const bolt=.712*side+h*.558;
   pipe([ledge-.417,.278,bolt],[ledge-.436,.278,bolt],.028,'key');
  }
  // A single bent tube. Continue it down the arris of the rest,
  // seat its other end in a ferrule and bind only the straight part.
  const bend=.084,top=.972,low=top-bend,heel=ledge-.092;
  for(const h of [-1,1]){
   const centre=h<0?at+bend:heel-bend;
   const elbow=new T.TorusGeometry(bend,.052,10,7,Math.PI/2);
   if(h<0)elbow.rotateZ(Math.PI/2);
   add(elbow,centre,low,tab,'ocean');
  }
  pipe([at+bend-.003,top,tab],[heel-bend+.003,top,tab],.052,'ink');
  pipe([at+bend+.015,top,tab],[heel-bend-.016,top,tab],.056,'teal');
  pipe([at+bend+.068,top,tab],[at+bend+.108,top,tab],.058,'porcelain');
  pipe([heel,.774,tab],[heel,low+.004,tab],.052,'ocean');
  pipe([heel,.761,tab],[heel,.815,tab],.078,'key');
  pipe([at,.417,tab],[at,low+.004,tab],.052,'ocean');
  pipe([at,.49,tab],[at,.699,tab],.056,'teal');
  pipe([at,.69,tab],[at,.716,tab],.059,'key');
  box(at+.04,.414,tab,.181,.093,.132,'ocean',.019);
  const tray=side*2.984;
  box(ledge-.362,.291,tray,.072,.209,2.893,'porcelain',.013,true);
  for(const i of [-1,1]){
   box(ledge-.402,.304,tray+1.235*i,.022,.081,.147,'key');
   box(ledge-.416,.306,tray+1.235*i,.009,.024,.093,'sky');
   box(ledge,toeHeight+.003,tray+1.308*i,.925,.008,.025,'key');
  }
  box(ledge-.408,.289,tray,.029,.038,1.619,'key');
  box(ledge-.405,.292,tray,.03,.022,1.492,'teal');
  if(!tall)for(let j=0;j<3;j++)box(lip-.231,high+.093,(j*2.14+1.064)*side,.104,.199,.401,'ocean',.016,true);
 }
 const lowerRest=beginSection();
 // Rubber-cupped binoculars left beside the centre handhold.
 const base=ledge-.228;
 fieldGlasses({box,add},base);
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
 lowerRest(new T.Matrix4().makeTranslation(0,-.125,0));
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
  watchFloor(patch);
 });
 o.material.name='Flight deck enamel';o.name='Bridge enamel and hardware';
 return o;
}
