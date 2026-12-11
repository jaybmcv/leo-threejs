import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {pack} from './ship-stock-packs.js';
import {component} from './ship-stock-components.js';

// Socket positions and pick order come from the real rack runs. Each bank
// holds three paired shelves, not a grid of freestanding display props.
export const stock={
 couplings:['Mechanical stores','bronze','Pipe joints','Flanges','Drive belts','flange reel joint belt flange joint'],
 airlock:['Airlock stores','blue','Visors','Gloves','Pressure kits','suit helmet helmet suit seals helmet'],
 baggage:['Left luggage','bronze','Totes','Cases','Holdalls','trunk carry tote weekender carry trunk'],
 emergency:['Emergency stores','red','First aid','Beacons','Flotation','pouch buoy beacon pouch buoy pack'],
 spares:['Shuttle spares','blue','Pumps','Filters','Turbines','impeller joint filter reel impeller flange'],
 water:['Water stores','green','Water tests','Filter cores','Irrigation','filter amberJar waterJar filter joint waterJar'],
 grid:['Power distribution','blue','Meters','Cable','Switches','meter reel grid meter reel grid'],
 systems:['Systems stores','bronze','Boards','Modules','Spools','board grid reel board meter reel'],
 air:['Reserve air','blue','Regulators','Air supply','Manifolds','airBottle meter airBottle joint flange airBottle'],
 medical:['Medical stores','red','First aid','Dressings','Pharmacy','pouch kit bottle bandage kit bottle'],
 sterile:['Sterile services','green','Linen','Trays','Dressings','bandage tray kit bandage tray bottle']
};
export const stockParts=new Set(['rack_post','rack_shelf','rack_back','supply_crate']);
const colours={blue:['flightBlue','aluminium'],green:['petrol','sage'],bronze:['graphite','oak'],red:['deepTeal','clay']};
const picks=Object.fromEntries(Object.entries(stock).map(([k,v])=>[k,v[5].split(' ')]));
export function pick(key,n){
 const order=picks[key],set=Math.floor(n/6);
 return order[((set%3)*2+(set%2?5-n%6:n%6))%6];
}
export function stockModel(key,part,look){
 const p=kit(look),{box,roll}=p;
 if(key==='pick'){
  if(!pack(p,part))component(p,part);
 }else{
  const [body,trim]=colours[stock[key][1]];
  if(part==='rack_post'){
   for(const s of [-1,1]){
    box(0,0,s*.315,.077,2.146,.067,body,.008);
    box(0,0,s*.35,.039,2.105,.009,trim);
    box(0,-1.023,s*.315,.098,.103,.092,'graphite',.009);
   }
   for(const y of [-.974,.982,-.31,.303])box(0,y,0,.073,.047,.608,body);
  }
  if(part==='rack_shelf'){
   box(0,0,-.045,2.443,.056,.686,body,.008);
   box(0,.025,-.043,2.239,.01,.644,'aluminium');
   box(0,.002,-.39,2.392,.029,.008,trim);
   box(0,-.03,-.325,2.187,.007,.035,'opal');
   // Bins between pairs use the free middle 68 cm of shelf.
   if(['airlock','emergency','baggage'].includes(key)){
    box(0,.107,.014,.626,.152,.466,trim,.017);
    box(0,.184,.014,.637,.026,.48,'graphite',.006);
    box(0,.119,-.223,.276,.066,.016,'manifest');
   }else{
    for(let i=0;i<2;i++){
     const h=.102+i*.145;
     box(0,h,.011,.601,.139,.471,trim,.012);
     box(0,h,-.227,.552,.106,.022,body,.006);
     box(0,h,-.245,.182,.025,.024,'stainless',.004);
    }
   }
  }
  if(part==='rack_back'){
   box(0,0,0,2.363,2.131,.047,body,.011);
   box(0,.111,-.026,2.22,1.703,.01,'perforated');
   box(0,1.197,-.325,2.365,.256,.708,body,.01);
   box(0,1.068,-.511,2.066,.008,.063,'opal');
   box(0,-.843,-.347,2.264,.401,.665,body,.018);
   for(let j=-1;j<=1;j++){
    box(j*.749,-.847,-.684,.701,.336,.031,trim,.01);
    box(j*.749,-.79,-.706,.401,.028,.022,'aluminium',.006);
    box(j*.749,-.912,-.704,.23,.075,.014,'manifest');
   }
   box(0,-.025,.029,2.202,1.925,.011,trim);
   for(const x of [-1.129,1.129])for(const y of [-.952,.935])roll(x,y,.029,.022,.021,'stainless','z',.022,7);
  }
 }
 return finishBucket(p.d);
}
