import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';

export const dispatchRooms=new Set(['d01-launch-d-11','d01-launch-d-23','d01-launch-d-33','d01-new-3']);
const parts={P4_desk_top:'frame',P4_desk_cabinet:'pedestal',P4_console_screen:'instrument',P4_seat_cushion:'seat',P4_seat_pedestal:'foot',P4_seat_back:'back'};
const stores={P4_rack_post:'end',P4_rack_shelf:'shelf',P4_rack_back:'rack',P4_supply_crate:'case'};
export const dispatchPart=n=>n in parts||n in stores;
export function dispatchRecipe(id,name){
 if(dispatchRooms.has(id))return parts[name]||(id==='d01-new-3'&&stores[name]);
}

const V=T.Vector3,sides=[-1,1];
function frame(p){
 const {box,roll,link,solid}=p;
 box(0,-.012,0,2.4,.075,.85,'flightBlue',.033);
 box(0,.028,0,2.36,.038,.829,'aluminium',.018);
 box(0,.046,0,2.316,.011,.79,'petrol',.005);
 box(0,.012,-.42,2.21,.012,.014,'amber');
 // Folded frame on the right, filing cabinet on the left.
 box(.997,-.388,.011,.124,.684,.655,'graphite',.041);
 box(.997,-.723,0,.245,.105,.771,'flightBlue',.034);
 box(1.063,-.39,.011,.037,.561,.534,'cobalt',.018);
 box(1.085,-.372,.031,.018,.386,.317,'vents',.009);
 box(.017,-.23,.318,1.932,.357,.092,'flightBlue',.034);
 box(.037,-.287,.369,1.766,.181,.04,'perforated',.018);
 box(.037,-.125,.374,1.804,.061,.022,'nickel',.011);
 for(const s of sides)box(s*.721,-.124,.39,.142,.023,.017,'amber');
 box(.626,.061,-.006,.978,.019,.744,'graphite',.009);
 box(-.486,.065,.246,.449,.03,.215,'graphite',.015);
 roll(-.486,.151,.28,.059,.151,'nickel','y',.047);
 box(-.486,.216,.269,.197,.117,.065,'graphite',.026);
 box(-.433,.068,-.181,.821,.032,.235,'softblack',.015);
 for(let i=0;i<4;i++)for(let j=0;j<13;j++){
  if(!i&&Math.abs(6-j)<3)continue;
  box(-.78+.058*j,.095,-.254+.049*i,.049,.023,.04,j===12?'amber':i===3?'nickel':'stainless');
 }
 box(-.432,.095,-.254,.281,.022,.04,'aluminium');
 box(-.952,.069,-.209,.119,.029,.201,'graphite',.014);
 solid(new T.SphereGeometry(1,12,5,0,6.283,0,1.571).scale(.064,.05,.101).translate(-.952,.077,-.209),'aluminium');
 roll(-.952,.125,-.181,.016,.013,'graphite','x',.016,10);
 // An articulated task light over the briefing model.
 roll(1.078,.076,.296,.073,.049,'flightBlue');
 link([1.077,.091,.298],[1.086,.542,.315],.022,'aluminium');
 link([1.086,.542,.315],[1.004,.792,.065],.019,'stainless');
 for(const [x,y,z] of [[1.086,.542,.315],[1.004,.792,.065]]){
  roll(x,y,z,.044,.071,'graphite','x');
  roll(x+.035,y,z,.027,.016,'amber','x');
 }
 box(.789,.792,.062,.46,.065,.111,'flightBlue',.029);
 box(.781,.759,.062,.411,.014,.089,'opal',.006);
}
function instrument(p){
 const {box}=p;
 // This mount compensates the native centred monitor position. The model
 // on the other half of the desk is attached to the worktop itself.
 box(-.486,.044,0,1.151,.612,.091,'graphite',.044);
 box(-.486,.044,-.047,1.105,.569,.017,'aluminium',.008);
 box(-.486,.044,-.06,1.078,.547,.018,'blackglass',.008);
 box(-.486,-.246,-.055,.166,.012,.015,'opal');
 box(-.486,.031,.055,.895,.411,.058,'flightBlue',.029);
 box(-.486,.034,.093,.643,.218,.029,'vents',.014);
 for(const x of [-.961,-.011])box(x,.061,.061,.021,.274,.032,'amber');
}
function rack(p,key){
 const {box,roll}=p;
 if(key==='rack'){
  box(0,0,.01,2.359,2.139,.051,'perforated',.024);
  box(0,1.018,-.337,2.405,.124,.719,'flightBlue',.033);
  box(0,.949,-.529,2.13,.027,.136,'opal',.011);
  box(0,-.909,-.301,2.34,.302,.678,'flightBlue',.032);
  for(const s of sides){
   box(s*.549,-.888,-.652,1.067,.214,.041,'cargoJade',.018);
   box(s*.549,-.868,-.679,.24,.044,.039,'stainless',.011);
   box(s*1.113,1.016,-.7,.073,.083,.018,'amber');
  }
 }else if(key==='end'){
  box(0,0,0,.082,2.141,.718,'graphite',.021);
  box(0,.033,-.357,.079,1.934,.046,'aluminium',.018);
  box(0,-1.011,0,.139,.129,.758,'softblack',.041);
  for(const s of sides){
   box(s*.04,.077,0,.024,1.59,.531,'cobalt',.011);
   for(let i=-1;i<=1;i++)box(s*.052,.081+.517*i,0,.019,.342,.298,'vents',.009);
  }
 }else if(key==='shelf'){
  box(0,0,0,2.436,.061,.779,'aluminium',.026);
  box(0,-.009,-.387,2.299,.051,.032,'flightBlue',.015);
  for(const s of sides){
   box(s*.725,-.008,-.402,.176,.037,.009,'paper');
   box(s*.724,.251,.262,.557,.442,.027,'graphite');
  }
  // Empty centre slots hold small labelled packets, below the locker cases.
  for(let j=0;j<3;j++){
   const x=(j-1)*.218;
   box(x,.149,0,.206,.24,.471,j===1?'cargoJade':'carton',.009);
   box(x,.153,-.239,.121,.092,.011,'manifest');
   box(x,.241,-.24,.134,.018,.008,'tape');
   box(x,.275,-.017,.203,.019,.471,'flightBlue',.009);
  }
 }else if(key==='case'){
  box(0,-.013,0,.553,.307,.5,'cargoJade',.033);
  box(0,.124,0,.574,.095,.528,'flightBlue',.032);
  box(0,.071,0,.559,.019,.508,'nickel');
  box(0,-.042,-.255,.271,.139,.023,'cargoCard',.009);
  for(const s of sides){
   box(.204*s,.054,-.274,.056,.111,.035,'aluminium',.012);
   box(.204*s,.049,-.296,.039,.063,.016,'amber',.007);
   box(.219*s,-.163,0,.091,.027,.456,'softblack');
   box(.219*s,.181,0,.089,.021,.465,'nickel');
   for(const t of sides)box(s*.265,-.048,t*.217,.047,.189,.066,'graphite',.021);
  }
  roll(0,.112,-.284,.016,.221,'stainless','x');
  for(const s of sides)box(.115*s,.121,-.27,.035,.048,.062,'nickel');
 }
}
export function dispatchModel(key,dimensions,look){
 const p=kit(look),{box,roll,pad,edge,lathe}=p;
 if(key==='frame')frame(p);
 else if(key==='instrument')instrument(p);
 else if(key==='pedestal'){
  box(0,.002,0,.555,.72,.72,'flightBlue',.035);
  box(0,-.345,.007,.519,.093,.665,'softblack',.026);
  for(let i=0;i<3;i++){
   const y=.213-i*.208;
   box(0,y,-.364,.478,.193,.042,'cobalt',.021);
   box(0,y+.018,-.389,.184,.049,.017,'graphite',.008);
   box(0,y+.031,-.403,.134,.022,.033,'stainless',.011);
   box(.162,y+.024,-.389,.061,.019,.014,i===0?'amber':'aluminium');
  }
 }else if(key==='foot'){
  lathe(0,0,0,[[0,-.198],[.286,-.198],[.297,-.17],[.218,-.136],[.096,-.104],[.071,-.06],[.063,.112],[.143,.157],[.218,.171],[.228,.204],[0,.204]],'graphite',16);
  roll(0,.026,0,.081,.146,'aluminium');
  roll(0,.078,0,.083,.04,'amber');
 }else if(key==='seat'){
  box(0,-.058,0,.644,.091,.576,'flightBlue',.038);
  pad(0,.026,.008,.653,.16,.593,'midnight');
  for(const s of sides){
   const x=s*.35;
   edge([new V(s*.27,-.084,.09),new V(x,-.011,.149),new V(x,.199,.114),new V(x,.233,.038),new V(x,.217,-.183)],.019,'nickel');
   box(x,.253,-.035,.097,.067,.396,'graphite',.033);
   pad(x,.292,-.035,.09,.029,.374,'midnight');
  }
 }else if(key==='back'){
  box(0,.073,-.011,.687,.621,.106,'flightBlue',.048);
  pad(0,.091,.049,.65,.148,.582,'ocean',1.48);
  pad(0,-.014,.124,.521,.062,.156,'midnight',1.49);
  box(0,.127,-.072,.571,.389,.028,'cobalt',.013);
  box(0,.179,-.091,.372,.146,.019,'vents',.009);
  for(const s of sides)box(.249*s,.108,-.089,.019,.32,.014,'amber');
 }else rack(p,key);
 return finishBucket(p.d);
}
