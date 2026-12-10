import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {dispatchModel} from './ship-dispatch-desks.js';
import {portModel} from './ship-terminal-desks.js';
import {alcoveModel} from './ship-alcove-chairs.js';
import {inspectionRooms} from './ship-inspection-layout.js';

const parts={P4_desk_top:'frame',P4_console_screen:'instrument',P4_desk_cabinet:'pedestal',
 P4_seat_pedestal:'foot',P4_seat_cushion:'seat',P4_seat_back:'back'};
export function inspectionRecipe(id,n){
 const spec=inspectionRooms[id],part=parts[n];
 if(spec&&part)return spec.suite+'/'+part;
}
const sides=[-1,1];

function bench(p,wood){
 const {box,link,roll,solid}=p,timber=wood?'walnut':'petrol',metal=wood?'brass':'aluminium',edge=wood?'oak':'enamel';
 box(0,-.024,0,2.38,.082,.83,timber,.037);
 box(0,.021,0,2.43,.048,.868,edge,.023);
 box(0,.047,0,2.31,.014,.782,wood?'blotter':'cobalt',.007);
 box(0,.003,-.424,2.291,.012,.014,metal);
 // A deep return with a real plinth behind the operator's feet.
 box(1.008,-.387,.02,.138,.702,.674,timber,.043);
 box(1.008,-.719,0,.256,.104,.761,metal,.034);
 box(1.079,-.326,.025,.024,.435,.488,edge,.011);
 box(.02,-.206,.337,1.941,.331,.083,timber,.035);
 for(let j=-12;j<=12;j++)box(.011+j*.071,-.204,.379,.028,.242,.016,wood?'oak':'aluminium',.007);
 box(.011,-.062,.385,1.786,.019,.028,metal);
 // Mitred sample bed. All removable models share its centre and seat height.
 box(.626,.061,-.006,.979,.02,.738,metal,.009);
 box(.626,.069,-.006,.944,.008,.703,wood?'deepTeal':'graphite',.004);
 for(const s of sides)for(let j=0;j<=6;j++)box(.252+j*.122,.075,s*.321-.006,.022,.005,.013,metal);
 box(-.486,.066,.271,.427,.029,.188,timber,.014);
 roll(-.486,.155,.269,.054,.165,metal,'y',.044);
 box(-.486,.226,.258,.163,.096,.071,timber,.028);
 box(-.466,.068,-.179,.807,.029,.228,timber,.013);
 for(let i=0;i<4;i++)for(let j=0;j<13;j++){
  if(i===0&&j>2&&j<10)continue;
  box(-.806+.056*j,.089,-.248+.047*i,.048,.018,.039,j===12?'ochre':i===3?metal:'enamel');
 }
 box(-.47,.089,-.248,.373,.018,.039,edge);
 solid(new T.SphereGeometry(1,12,6,0,6.284,0,1.572).scale(.061,.05,.108).translate(-1.002,.057,-.172),edge);
 roll(-1.002,.104,-.154,.014,.014,timber,'x',.014,9);
 // Counterbalanced lamp with two brass pivot pins and a porcelain diffuser.
 roll(1.086,.079,.309,.067,.049,timber);
 link([1.086,.079,.309],[1.06,.565,.326],.022,metal);
 link([1.06,.565,.326],[.797,.758,.141],.023,timber);
 for(const [x,y,z] of [[1.06,.565,.326],[.797,.758,.141]])roll(x,y,z,.041,.066,metal,'z');
 box(.742,.729,.098,.449,.079,.145,timber,.038);
 box(.742,.695,.098,.421,.024,.114,metal,.011);
 box(.742,.681,.098,.387,.012,.099,'opal',.005);
}
function reader(p,wood){
 const {box}=p,trim=wood?'brass':'aluminium';
 box(-.486,.044,0,1.154,.621,.094,wood?'walnut':'enamel',.041);
 box(-.486,.044,-.047,1.116,.576,.018,trim,.008);
 box(-.486,.044,-.06,1.089,.551,.018,'blackglass',.007);
 box(-.486,.044,.051,1.078,.551,.037,wood?'deepTeal':'petrol',.018);
 for(let i=0;i<6;i++)for(const s of sides)box(-.486+s*.31,.121-i*.034,.073,.241,.016,.012,trim);
 box(-.486,.042,.073,.152,.156,.012,trim,.006);
 box(-.486,.042,.081,.117,.121,.011,wood?'blotter':'graphite',.005);
 box(-.486,-.244,-.054,.167,.011,.01,'opal');
}
export function inspectionModel(key,size,look){
 const [suite,role]=key.split('/'),wood=suite==='liner';
 if(suite==='flight')return dispatchModel(role,size,look);
 if(['seat','foot','back'].includes(role))return wood?
  portModel((role==='foot'?'swivel':role)+'/guide',size,look):alcoveModel('gears/'+role,size,look);
 if(role==='pedestal'&&wood)return portModel('drawers',size,look);
 const p=kit(look),{box}=p;
 if(role==='frame')bench(p,wood);
 else if(role==='instrument')reader(p,wood);
 else{
  box(0,.004,0,.554,.705,.694,'petrol',.031);
  box(0,-.336,0,.516,.114,.644,'graphite',.032);
  for(let j=0;j<3;j++){
   const y=.219-j*.199;
   box(0,y,-.353,.497,.186,.03,'enamel',.014);
   box(0,y+.037,-.376,.188,.04,.027,'aluminium',.012);
   box(-.162,y-.015,-.373,.093,.055,.012,j===0?'ochre':'cobalt');
  }
 }
 return finishBucket(p.d);
}
