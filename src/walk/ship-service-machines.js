import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';

// The service rooms are entered from the ends of their equipment rows. The
// otherwise blank short faces need as much attention as the instrument side.
export const machineParts={
 Heat_exchanger:'exchanger',Service_pipe:'riser',Recovery_machine:'reclaimer',
 Feed_hopper:'hopper',Sorting_bin:'sorting',Power_distribution_cabinet:'switchgear'
};
export const airHousing=/^P4_atmosphere_(intake|co2|humidity|hepa)$/;
export const machineRoles=new Set([...Object.values(machineParts),'airBank']);
export function machineVariant(role,c){
 if(role==='riser')return c.z<-21?0:1;
 if(role==='sorting')return Math.round(c.x-74.5)%11===0?0:1;
 return 0;
}
export function fitMachine(dst,kind,look,w,h,d,variant){
 const bottom=-h/2,x=w*.5,z=d*.5;
 const box=(px,y,pz,a,b,c,k,r=0)=>appendBox(dst,[a,b,c],[px,y+bottom,pz],look,k,null,r);
 function solid(g,k){
  g.computeBoundingBox();appendRange(dst,g,0,g.index?.count??g.attributes.position.count,look,k,g.boundingBox);g.dispose();
 }
 function face(px,y,pz,width,height,k,angle){
  solid(new T.PlaneGeometry(width,height).rotateY(angle).translate(px,y+bottom,pz),k);
 }
 if(kind==='riser'){
  // The two loose pipe ends now turn up through ceiling ferrules and
  // down through collars in the tops of the heat exchangers.
  const s=variant?-1:1;
  function tube(r,z1,z2,k){solid(new T.CylinderGeometry(r,r,z2-z1,16).rotateX(s*Math.PI/2).translate(0,0,s*(z1+z2)/2),k);}
  tube(.164,-3.15,3.15,'deepTeal');
  for(const end of [-1,1]){
   const arc=Array.from({length:9},(_,i)=>{const a=i*Math.PI/16;
    return new T.Vector3(0,end*.35*(1-Math.cos(a)),s*end*(3.15+.35*Math.sin(a)));
   });
   solid(new T.TubeGeometry(new T.CatmullRomCurve3(arc),9,.164,14,false),'deepTeal');
   tube(.209,end*3.09-.053,end*3.09+.053,'nickel');
   const len=end>0?.446:.074;
   solid(new T.CylinderGeometry(.203,.203,len,18).translate(0,end*(.327+len*.5),s*end*3.5),'nickel');
   solid(new T.CylinderGeometry(.285,.285,.086,18).translate(0,end*(end>0?.681:.238),s*end*3.5),'stainless');
  }
  return;
 }
 if(kind==='sorting'){
  const coat=variant?'petrol':'ochre';
  box(0,.094,0,w-.179,.155,d-.179,'graphite',.03);
  box(0,h*.531,0,w-.094,h-.134,d-.094,coat,.057);
  box(0,h-.061,0,w,.109,d,'graphite',.025);
  box(0,h-.007,0,w-.06,.054,d-.06,coat,.022);
  box(0,h+.026,0,w-.31,.023,d-.377,'softblack',.008);
  for(let j=-3;j<=3;j++)box(j*.191,h+.041,0,.164,.032,d-.401,'graphite',.006);
  for(const s of [-1,1]){
   box(0,h*.526,s*(z-.041),.92,.416,.018,'graphite',.008);
   face(0,h*.526,s*(z-.028),.886,.373,variant?'reclaimGreen':'reclaimGold',s>0?0:Math.PI);
   for(const u of [-1,1]){
    box(u*(x-.119),h*.529,s*(z-.037),.06,h-.281,.044,'nickel',.006);
    box(u*.33,.892,s*(z-.033),.219,.046,.043,'stainless',.008);
   }
  }
  return;
 }
 if(kind==='hopper'){
  // Inset black throat and four separate folded rims leave a visible opening.
  box(0,.237,0,w-.204,.442,d-.193,'deepTeal',.034);
  box(0,.456,0,w-.24,.033,d-.218,'blackglass');
  for(const s of [-1,1]){
   box(0,.532,s*(z-.09),w-.163,.19,.098,'graphite',.022);
   box(0,.62,s*(z-.083),w,.061,.163,'nickel',.013);
   box(s*(x-.09),.528,0,.09,.208,d-.259,'graphite',.015);
   box(s*(x-.073),.616,0,.13,.068,d-.305,'nickel',.013);
  }
  return;
 }
 const bank=kind==='switchgear',air=kind==='airBank',plant=kind==='reclaimer';
 const inset=bank?.018:.056;
 box(0,h*.514,0,w-2*inset,h*.965,d-2*inset,'enamel',bank?.025:.09);
 box(0,.106,0,w-.131,.195,d-.131,'graphite',.035);
 box(0,h-.125,0,w-.017,.089,d-.018,'nickel',.023);
 box(0,h-.202,0,w-.029,.066,d-.032,plant?'ochre':'deepTeal',.009);
 // Recessed access fronts at both ends, inset vents, latches and pilot plates.
 for(const s of [-1,1]){
  const sign=s*Math.PI/2;
  const doors=Math.max(1,Math.round((d-.36)/1.31)),dw=(d-.294)/doors;
  for(let j=0;j<doors;j++){
   const q=(j-(doors-1)*.5)*dw,pw=dw-.021,ph=h-.602;
   box(s*(x-inset),h*.482,q,.034,ph,pw,'graphite',.008);
   box(s*(x-inset+.009),h*.482,q,.046,ph-.035,pw-.036,'stainless',.009);
   const r=x-inset+.037;
   face(s*r,.625,q,pw*.687,.367,'vents',sign);
   face(s*r,h-.804,q,pw*.692,.358,plant?'sortControl':bank?'powerControl':air?'airControl':'heatControl',sign);
   for(const u of [-1,1]){
    box(s*r,1.104,q+u*pw*.338,.042,.29,.036,'graphite',.008);
    box(s*(r+.018),1.124,q+u*pw*.338,.048,.166,.029,'nickel',.007);
   }
  }
  if(air){
   // Native animated fittings and line identifiers already occupy the full
   // central face. The narrow outer jambs alone carry trim on this side.
   box(0,1.863,s*(z-.051),w-.775,1.24,.043,'aluminium',.018);
   box(0,.731,s*(z-.049),w-.76,.981,.031,'graphite',.012);
   for(const u of [-1,1])box(u*(x-.269),1.231,s*(z-.053),.081,2.034,.065,'nickel',.015);
  }else if(bank){
   // Retain original forward status panels, door line, latches and legend.
   box(0,1.314,s*(z-.01),w-.127,2.014,.018,'stainless',.009);
   if(s<0){
    face(0,1.957,-z-.008,.964,.335,'powerControl',Math.PI);
    for(const i of [-1,1])face(i*.451,.811,-z-.008,.728,.546,'vents',Math.PI);
   }
   for(const u of [-1,1])box(u*(x-.116),1.308,s*(z-.002),.035,1.92,.031,'nickel',.007);
  }else if(plant){
   box(0,1.156,s*(z-.034),w-.44,1.251,.068,'graphite',.021);
   for(const u of [-1,1]){
    box(1.892*u,1.155,s*(z-.013),1.224,1.12,.055,'stainless',.024);
    face(1.892*u,1.137,s*(z+.019),.909,.642,'vents',s>0?0:Math.PI);
   }
   face(0,1.24,s*(z+.007),2.04,.598,'sortControl',s>0?0:Math.PI);
   for(let i=-3;i<=3;i++)box(i*.275,.759,s*(z+.016),.198,.061,.071,i===0?'amber':'aluminium',.009);
  }else{
   // Nine original vertical fins remain proud of the new grille.
   box(0,1.18,s*(z-.037),w-.764,1.864,.045,'graphite',.018);
   for(let j=-4;j<4;j++)face((j+.5)*.7,1.144,s*(z-.006),.547,1.641,'vents',s>0?0:Math.PI);
   for(const u of [-1,1])box((x-.181)*u,1.18,s*(z-.054),.097,1.786,.081,'nickel',.013);
  }
 }
}
