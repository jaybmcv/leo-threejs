import * as T from 'three';
import {tintFruit,colourGeometry} from './ship-fruit-colour.js';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {orchardModel} from './ship-orchard.js';
import {packRoom,emptyStore} from './ship-pack-register.js';

export const dispatchOffice='d03-launch-d-12';
const seat={P4_seat_pedestal:'foot',P4_seat_cushion:'seat',P4_seat_back:'back'};
const office={P4_desk_top:'desk',P4_desk_cabinet:'drawers',P4_console_screen:'reader'};
export function packingRecipe(id,n){
 if(id!==dispatchOffice&&!packRoom(id))return;
 if(seat[n])return seat[n];
 if(id===dispatchOffice)return office[n];
 if(n==='P4_pallet')return 'pallet';
 if(n==='P4_supply_crate')return emptyStore(id)?'return':'produce';
}
const sides=[-1,1];
export function packingModel(part,size,look){
 if(!['pallet','produce','return'].includes(part))return orchardModel(part,size,look);
 const p=kit(look),{box}=p;
 if(part==='pallet'){
  // Two clear fork entries on each end. Use one bevelled perimeter, with
  // thin cross-slats in the middle and rubber runners under the frame.
  for(const x of [-.994,0,.994]){
   box(x,-.031,0,.216,.117,1.531,'graphite');
   box(x,-.077,0,.219,.046,1.541,'softblack');
  }
  for(let j=0;j<7;j++)box(0,.053,(j-3)*.225,2.382,.07,.207,'oak');
  for(const z of [-.758,.758]){
   box(0,.052,z,2.404,.076,.067,'juniper',.013);
   for(const x of [-1.119,1.119])box(x,.019,z,.164,.132,.076,'brass',.016);
  }
 }else{
  const empty=part==='return',rim=empty?'nickel':'juniper';
  // The upper bin is open. A horizontal slot under either end rail gives a
  // real handle opening, visible in silhouette against the light floor.
  box(0,-.235,0,1.011,.419,1.253,empty?'cargoJade':'oak',.024);
  for(const s of sides){
   box(0,-.419,s*.636,1.033,.05,.04,rim);
   box(0,-.04,s*.638,1.038,.054,.04,rim);
   for(const y of [-.346,-.278,-.21,-.142])box(.02,y,s*.631,.852,.022,.022,'walnut');
   for(const x of [-.458,.458])box(x,-.227,s*.633,.075,.445,.05,rim);
   for(let i=-2;i<=2;i++)box(s*.506,-.236,i*.211,.03,.278,.14,'vents');
  }
  box(0,.008,0,1.04,.046,1.295,rim,.018);
  box(0,.037,0,.971,.017,1.213,empty?'oak':'walnut');
  for(const s of sides){
   for(const x of [-.481,.481])box(x,.222,.59*s,.071,.42,.082,rim);
   for(const y of [.095,.194,.293,.393]){
    box(s*.481,y,0,.044,.078,1.217,empty?'petrol':'oak');
    if(y===.393||y<.26)box(0,y,s*.611,.977,.077,.043,empty?'petrol':'oak');
    else for(const x of [-.318,.318])box(x,y,s*.611,.293,.077,.043,empty?'petrol':'oak');
   }
   box(s*.494,.441,0,.075,.049,1.31,rim,.011);
   box(0,.441,s*.619,.988,.048,.071,rim,.011);
   box(0,-.242,s*.661,.651,.287,.03,rim,.011);
   box(s*.515,.174,0,.04,.243,.491,rim,.013);
  }
 }
 return finishBucket(p.d); // Frame geometry uses the existing furniture material.
}
function fruit(p,x,y,z,i,s,angle,leaf){
 const {solid,link}=p;
 const h=[.954,1.19,.935,1.068][i];
 const mesh=new T.SphereGeometry(1,11,8),a=mesh.attributes.position;
 for(let k=0;k<a.count;k++){
  const v=a.getY(k),lobes=Math.cos(5*Math.atan2(a.getZ(k),a.getX(k)));
  const t=i===1?.881-.419*v-.097*v*v:i===2?1+.134*v+.029*lobes:1;
  a.setXYZ(k,a.getX(k)*s*t,(v-(i===2?.257:.069)*Math.max(0,v)**8+.036*Math.max(0,-v)**6)*s*h,a.getZ(k)*s*t);
 }
 mesh.computeVertexNormals();tintFruit(p,mesh.rotateZ(angle).translate(x,y,z),i,x*8+z*4);

 const xx=x-.79*s*Math.sin(angle),yy=y+s*h*.69;
 link([xx,yy,z],[xx+.013,yy+.51*s,z-.012],.041*s,'walnut',4);
 if(!leaf)return;
 solid(new T.SphereGeometry(1,5,3).scale(.524*s,.077*s,.249*s).rotateZ(.25).rotateY(angle*3.17)
  .translate(xx+.32*s,yy+.433*s,z-.009),'cropOuter');
}
export function loadGeometry(i,style){
 const p=kit('White Refit'),{box}=p;
 if(style==='desk'){
  box(0,.019,0,.451,.038,.351,'brass',.016);
  box(0,.044,0,.431,.033,.327,'enamel',.014);
  // Two felt-lined wells give specimens a contact edge even under diffuse lighting.
  for(const s of sides){
   const x=s*.099;
   p.roll(x,.064,0,.088,.009,'brass','y',.086,28);
   p.roll(x,.069,0,.08,.005,'juniper','y',.08,28);
   const radius=.09,seat=.071+radius*[.87,.985,.83,.954][i];
   fruit(p,x,seat,0,i,radius,.16*s,true);
  }
 }else if(style==='covered'){
  box(0,.453,0,.945,.042,1.171,'oak');
  for(let j=-2;j<=2;j++)box(j*.184,.471,0,.174,.024,1.15,'carton');
  for(const s of sides){
   box(s*.354,.487,0,.071,.018,1.341,'petrol');
   for(const t of sides){
    box(s*.354,.031,t*.664,.061,.91,.019,'petrol');
    box(s*.354,.26,t*.673,.075,.086,.026,'aluminium');
   }
  }
  box(0,.491,-.213,.374,.014,.258,'manifest');
 }else{
  box(0,.161,0,.921,.223,1.147,'walnut');
  for(let j=0;j<4;j++)for(let u=0;u<3;u++){
   const t=1+j*3+u+7*i,s=.132+.007*Math.sin(t*2);
   fruit(p,(u-1)*.291+.007*Math.cos(t),.257+s-.007*Math.cos(t*3),.281*(j-1.5),i,s,.47*Math.cos(t*3),t%4!==2);
  }
 }
 return colourGeometry(finishBucket(p.d),p);
}
