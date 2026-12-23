import {crop} from './cast-sheet.js';
import {tugTools} from './rotor-service.js';
import * as T from 'three';
import {fixtureStops} from './album-kit.js';
import {roomKeys} from './light-sources.js';

// Driverless shunter parked between the two port aprons. The amber
// boundary, boarding stairs, stencilled IDs, signal crew and original
// 20 m wide handling strip all keep their clear space.
export const tug={x:184.31,z:-16.68};

// Rest the cup between the two lifting handles. Turn
// the bail towards the drawbar so the reel stays clear of the flask.
const bottle=[-1.343,.049],cup=[-1.491,-.392],seat=1.8025;
function breakTime({add,part}){
 const {x,z}=tug;
 const round=(at,h,bottom,rise,top,c,start=0,length=2*Math.PI,n=22)=>{
  const g=new T.CylinderGeometry(top,bottom,rise,n,1,true,start,length);
  add(g,x+at[0],seat+h+rise/2,z+at[1],c,c==='teal'?'flat':false);
 };
 const fill=(at,h,r,c)=>add(new T.CircleGeometry(r,22).rotateX(-Math.PI/2),x+at[0],seat+h,z+at[1],c,'flat');
 // Hard contact cut off at the folded lid. The enamel is darker
 // than the deck, so use its own lower value for the shadow.
 const [dx,dz]=roomKeys.bay.ray,angle=Math.atan2(dz,dx);
 function project([u,v],r,h){
  const footprint=[];
  for(const side of [0,1])for(let i=0;i<=10;i++){
   const a=angle+Math.PI*(.5-side+i/10);
   footprint.push([u+r*Math.cos(a)+h*dx*side,v+r*Math.sin(a)+h*dz*side]);
  }
  const points=crop(footprint,([a])=>a+1.677);
  const g=new T.ShapeGeometry(new T.Shape(points.map(([a,b])=>new T.Vector2(a,-b))));
  add(g.rotateX(-Math.PI/2),x,seat+.003,z,'shade','flat');
 }
 project(bottle,.111,.434);project(cup,.095,.16);
 // Stack the collar, rolled shoulder, glazed body and rubber heel.
 const skin=(...args)=>round(bottle,...args);
 skin(0,.105,.046,.118,'key');
 skin(.046,.118,.296,.118,'chalk');
 skin(.342,.118,.012,.117,'key');
 skin(.354,.117,.069,.069,'sky');
 skin(.423,.069,.019,.069,'key');
 skin(.442,.069,.062,.071,'ochre');
 fill(bottle,.504,.071,'key');
 fill(bottle,.506,.052,'ochre');
 skin(.055,.119,.129,.119,'teal');
 skin(.189,.119,.012,.119,'ocean');
 skin(.05,.121,.272,.121,'opal',-.81,.144,2);
 skin(.355,.119,.065,.071,'paper',-.82,.259,3);
 const [u,v]=bottle;
 for(const h of [.169,.311])part(u-.137,seat+h,v,.102,.031,.04,'ocean',.007);
 part(u-.193,seat+.24,v,.043,.18,.043,'key',.011,true);
 // The cap doubles as a cup. A ring behind it fits the same base.
 round(cup,0,.081,.135,.096,'chalk');
 round(cup,.024,.087,.034,.091,'teal');
 round(cup,.135,.096,.02,.097,'key');
 fill(cup,.155,.097,'chalk');
 fill(cup,.157,.084,'walnut');
 const ring=new T.RingGeometry(.076,.087,24,1,.4,4.89).rotateX(-Math.PI/2);
 add(ring,x-1.176,seat+.004,z-.281,'shade','flat');
}

export function tractor({add,box,pipe,label},cast,colliders,deck){
 const {x,z}=tug;
 tugTools({box,pipe,label},x,z);
 const point=(u,h,v)=>[x+u,h,z+v];
 const part=(u,h,v,w,t,d,c,r=0,ink=false,q=null)=>box(...point(u,h,v),w,t,d,c,r,ink,q);
 const hand=(a,b,r,c)=>pipe(point(...a),point(...b),r,c);
 const across=(u,h,v,r,d,c,n=20)=>add(new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2),...point(u,h,v),c);
 const face=(u,h,v,r,c,s,n=20)=>add(new T.CircleGeometry(r,n).rotateY(s>0?0:Math.PI),...point(u,h,v),c);
 const toe=(angle)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle);
 const XZ=(u,v,w,d,h,b=0)=>cast.block(x+u,z+v,w,d,h,b);
 // Heavy low battery bed and the removable ribbed doors between bogies.
 part(0,.621,0,4.68,.716,1.58,'key',.101,true);
 part(0,1.092,0,4.825,.321,2.138,'ocean',.113,true);
 part(0,1.234,0,4.44,.08,2.075,'sky',.026);
 XZ(0,0,4.638,1.63,1.21,.274);
 XZ(0,0,4.79,2.11,1.214,.939);
 for(const s of [-1,1]){
  part(0,.713,s*1.009,1.434,.802,.33,'key',.064,true);
  part(0,.71,s*1.175,1.218,.599,.044,'ocean',.015);
  for(let i=0;i<4;i++)part(.132,.528+.096*i,s*1.211,.734,.056,.032,'key');
  part(-.401,.704,s*1.207,.161,.378,.082,'sky',.018);
  part(-.4,.818,s*1.227,.141,.123,.061,'teal');
  part(0,.379,s*1.116,1.296,.08,.29,'sky',.027);
  XZ(0,s*1.062,1.41,.341,1.11,.321);
  for(const axle of [-1.494,1.494]){
   // Rubber, recess, split hub, dot of witness paint, outboard guard.
   across(axle,.53,s*.973,.513,.452,'key',24);
   face(axle,.53,s*1.203,.389,'sky',s);
   face(axle,.53,s*1.208,.341,'ink',s);
   face(axle,.53,s*1.214,.294,s>0?'sky':'shade',s);
   across(axle,.53,s*1.225,.17,.054,'porcelain',8);
   face(axle,.53,s*1.256,.104,'key',s,8);
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    face(axle+.227*Math.cos(a),.53+.227*Math.sin(a),s*1.22,.035,i===1?'ochre':'key',s,6);
   }
   part(axle,1.135,s*1.103,1.54,.157,.297,'sky',.046,true);
   part(axle,1.21,s*1.103,1.421,.031,.239,'paper');
   for(const v of [-1,1])part(axle+.717*v,.99,s*1.107,.358,.135,.286,'ocean',.019,false,toe(-v*.82));
   XZ(axle,s*.985,1.05,.46,1.125);
   XZ(axle,s*1.103,1.54,.297,1.21,1.1);
  }
 }
 // The coupling faces -X. The open fork drops over the shuttle
 // pin, then the orange lever winds shut through the near slot.
 part(-2.329,.637,0,.265,.538,1.806,'key',.073,true);
 for(const s of [-1,1]){
  part(-2.621,.59,.327*s,.947,.279,.225,'sky',.058,true);
  part(-2.983,.671,.306*s,.27,.387,.275,'key',.058);
  across(-2.984,.617,.434*s,.088,.054,'ochre',10);
  part(-2.381,.802,s*.709,.18,.245,.346,'paper',.017);
  XZ(-2.713,.321*s,.781,.248,.759,.46);
 }
 across(-2.994,.714,0,.103,.796,'ink');
 const swing=(u,h,v,r)=>add(new T.CylinderGeometry(r,r,.233,10),...point(u,h,v),'orange');
 swing(-2.977,.903,.297,.079);
 hand([-2.977,.96,.297],[-2.64,.96,.297],.058,'orange');
 XZ(-2.334,0,.224,1.791,.908,.354);
 XZ(-2.977,0,.193,.734,.836,.5);
 // Faceted forward battery cover. The long chamfer carries the work lights.
 part(-1.226,1.49,0,1.68,.551,1.652,'ocean',.15,true);
 part(-2.045,1.389,0,.424,.431,1.616,'key',.065,true,toe(.46));
 part(-2.197,1.464,0,.151,.185,1.327,'sky',.027,false,toe(.46));
 part(-2.253,1.493,.154,.109,.131,.93,'chalk',.014,false,toe(.46));
 for(let i=0;i<3;i++)part(-2.276,1.49,-.432-i*.079,.073,.069,.033,'frost',0,false,toe(.46));
 for(const s of [-1,1]){
  // Amber guide on the drawbar, captive pin and two chassis anchors.
  part(-2.389,.763,.349*s,.281,.05,.252,'ochre');
  hand([-2.444,.528,.744*s],[-2.485,.528,.744*s],.084,'sky');
  hand([-2.485,.528,.744*s],[-2.498,.528,.744*s],.041,'key');
 }
 // Side lamp glass is set back from its retaining bezel.
 for(const s of [-1,1]){
  part(-2.469,.812,s*.709,.033,.249,.335,'sky',.014,true);
  part(-2.49,.812,s*.709,.019,.148,.235,'chalk');
  part(-2.506,.806,s*.709,.008,.017,.204,'ochre');
 }
 part(-1.109,1.777,0,1.191,.051,1.452,'sky',.024,true);
 for(const s of [-1,1]){
  part(-1.203,1.486,s*.829,1.332,.347,.058,'key',.019,true);
  for(let i=0;i<6;i++)part(-1.712+i*.15,1.488,s*.86,.075,.261,.045,'sky',.016,false,toe(-.256));
  part(-.741,1.485,s*.852,.215,.253,.044,s>0?'mint':'teal',.022);
  hand([-1.49,1.781,.588*s],[-1.49,1.864,.588*s],.031,'key');
  hand([-.81,1.781,.588*s],[-.81,1.864,.588*s],.031,'key');
  hand([-1.49,1.866,.588*s],[-.81,1.866,.588*s],.031,'key');
 }
 XZ(-1.312,0,1.851,1.658,1.77,1.18);
 breakTime({add,part});
 // Power reel in its saddle. Stays are set inboard so the outer rim
 // is clear from the aisle. One end is still plugged into the chase.
 part(.061,1.323,0,.894,.141,1.794,'key',.041);
 const arm=.106;
 across(arm,1.992,0,.568,.848,'ink',24);
 for(let j=-2;j<=2;j++)across(arm,1.992,j*.157,.612,.124,'ocean',24);
 for(const s of [-1,1]){
  part(arm,1.68,s*.47,.31,.85,.148,'key',.062);
  across(arm,1.992,s*.55,.668,.165,'key',32);
  face(arm,1.992,s*.638,.553,s>0?'mint':'teal',s,32);
  face(arm,1.992,s*.645,.476,s>0?'shade':'ocean',s,32);
  face(arm,1.992,s*.65,.342,'key',s,24);
  across(arm,1.992,s*.683,.163,.126,'paper',8);
  face(arm,1.992,s*.753,.065,'ink',s,8);
  for(let i=0;i<3;i++){
   const a=i*2*Math.PI/3-.247;
   face(arm+.413*Math.cos(a),1.992+.413*Math.sin(a),s*.651,.044,s>0?'sky':'key',s,10);
  }
  const [dx,dz]=roomKeys.bay.ray;
  cast.print(Array.from({length:24},(_,i)=>{
   const a=i*Math.PI/12,h=1.992+.668*Math.sin(a);
   return [x+arm+.668*Math.cos(a)+h*dx,z+s*.621+h*dz];
  }));
 }
 const lead=new T.CatmullRomCurve3([[.51,1.632,-.222],[.722,1.904,-.704],[1.386,1.789,-.804],[1.634,2.05,-.611],[1.588,2.288,-.308],[1.459,2.339,.167],[1.447,2.163,.315]].map(a=>new T.Vector3(...a)));
 add(new T.TubeGeometry(lead,22,.043,8,false),x,0,z,'key');
 // Ballast case, data plate and charging socket above the rear axle.
 part(1.443,1.626,0,1.549,.879,1.946,'key',.184,true);
 part(1.489,2.075,0,1.068,.09,1.572,'shade',.039);
 part(1.45,2.123,.305,.403,.119,.403,'sky',.036,true);
 part(1.454,2.189,.303,.214,.12,.214,'teal',.013);
 XZ(1.448,0,1.531,1.893,2.072,1.124);
 for(const s of [-1,1]){
  part(1.445,1.64,.965*s,1.324,.569,.078,'ocean',.036,true);
  const yaw=s>0?0:Math.PI;
  label([1832,1920,181,105],...point(1.445-.276*s,1.638,s*1.01),.697,.413,yaw);
  label([23,24,407,432],...point(1.445+.382*s,1.638,s*1.01),.434,.413,yaw);
  part(2.189,1.581,s*.703,.161,.399,.247,'sky',.042);
  part(2.283,1.581,s*.703,.041,.097,.193,'teal',.009);
  part(2.377,.671,s*.781,.187,.311,.421,'key',.032);
 }
 // Four cells visible through the battery hatch, the last still dark.
 part(2.247,1.596,0,.112,.514,1.037,'sky',.029,true);
 part(2.307,1.59,.142,.013,.318,.531,'opal',0,true);
 part(2.319,1.59,-.14,.029,.152,.047,'opal');
 part(2.319,1.59,.142,.022,.251,.462,'key');
 for(let i=0;i<4;i++)part(2.338,1.59,.314-i*.113,.024,.194,.081,i<3?'mint':'shade');
 hand([2.31,1.59,-.341],[2.336,1.59,-.341],.113,'key');
 hand([2.326,1.59,-.341],[2.35,1.59,-.341],.066,'ochre');
 part(2.345,.558,0,.063,.362,1.219,'sky',.024,true);
 part(2.378,.545,0,.064,.213,.889,'key',.019);
 for(const s of [-1,1]){
  part(2.443,.681,s*.787,.068,.176,.315,'ochre',.011);
  part(2.41,.538,s*.308,.076,.106,.116,'porcelain',.018);
 }
 for(const [name,u,h,v] of [
  ['Bay_tug',0,0,0],['Bay_pin',-2.755,.393,0],['Bay_bonnet',-1.347,1.24,0],
  ['Bay_flask',bottle[0]-.036,seat,bottle[1]],['Bay_cup',cup[0],seat,cup[1]],
  ['Bay_spool',arm,1.273,0],['Bay_counterweight',1.451,1.253,0],['Bay_socket',1.419,2.071,0]
 ])fixtureStops(colliders,name,[[x+u,deck+h,z+v]]);
}
