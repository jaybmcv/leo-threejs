import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';

// Deck 1, container hold C. Keep the original 3.60 x 2.50 x 2.20 cargo
// module and the separate keeper / stripe instance transforms.
export function fitFreight(dst,part,look){
 const box=(w,h,d,x,y,z,t,r=0)=>appendBox(dst,[w,h,d],[x,y,z],look,t,null,r);
 if(part==='stripe'){
  box(3.38,.128,.018,0,0,.052,'amber',.004);return;
 }
 if(part==='keeper'){
  const rod=new T.CylinderGeometry(.024,.024,2.07,10);
  rod.computeBoundingBox();appendRange(dst,rod,0,rod.index.count,look,'stainless',rod.boundingBox);rod.dispose();
  for(const y of [-.982,-.34,.87]){
   box(.078,.12,.036,0,y,.028,'graphite',.006);
   box(.056,.067,.075,0,y,0,'aluminium',.008);
  }
  box(.194,.038,.038,-.067,-.338,-.052,'stainless',.008);return;
 }
 box(3.496,2.36,2.048,0,0,0,'graphite',.034);
 for(const sign of [-1,1]){
  const y=sign*1.158;
  box(3.59,.163,2.19,0,y,0,'graphite',.018);
  for(const x of [-1.694,1.694]){
   box(.196,.182,2.2,x,y,0,'softblack',.022);
   for(const z of [-1.102,1.102])box(.081,.102,.01,x,y,z,'blackglass',.004);
  }
  for(const z of [-1.101,1.101])for(const x of [-1.26,1.26]){
   box(.295,.095,.018,x,y,z,'blackglass');
   if(sign>0)box(.193,.035,.024,x,y,z,'opal',.006);
  }
  const x=sign*1.736;
  box(.069,2.16,1.996,x,0,0,'petrol');
  for(let i=0;i<12;i++)box(.054,2.11,.081,x+sign*.032,0,(i-5.5)*.158,'cargoJade',.009);
  for(const z of [-1.023,1.023])box(.127,2.18,.146,x,.001,z,'graphite',.009);
  box(.012,.128,1.928,x+sign*.062,-.78,0,'amber');
  box(.02,.724,.648,x+sign*.066,.46,0,'cargoSeal');
  box(.012,.242,.36,x+sign*.069,-.19,0,'manifest');
  for(const a of [-1,1]){
   box(1.632,2.144,.036,a*.833,0,sign*1.036,'petrol');
   for(let i=0;i<10;i++)box(.085,1.964,.039,a*(.098+i*.162),0,sign*1.055,'cargoJade',.006);
   for(const b of [-1,1])box(1.639,.098,.031,a*.833,b*1.005,sign*1.068,'cargoJade',.008);
   for(const b of [-.81,-.13,.42,.85])box(.179,.078,.044,a*1.607,b,sign*1.076,'graphite',.005);
   box(.537,.611,.017,a*.965,.438,sign*1.086,a>0?'cargoSeal':'cargoCard');
   box(.344,.331,.02,a*.323,.362,sign*1.086,'manifest');
  }
  if(sign>0)box(3.333,.127,.018,0,-.78,1.081,'amber');
 }
}

// Visually carry the unsupported end of the P4 desk, and keep the lamp
// behind the right-hand working area. Monitor, cabinet and seat stay native.
export function deskFittings(dst,look){
 const box=(w,h,d,x,y,z,t,r=0,q=null)=>appendBox(dst,[w,h,d],[x,y,z],look,t,q,r);
 const arm=(a,b,size,t)=>{
  const d=b.clone().sub(a),rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
  box(size,d.length(),size,...a.clone().lerp(b,.5).toArray(),t,.003,rot);
 };
 const trim=look==='Ocean Liner'?'brass':'stainless';
 for(const z of [-.318,.318])box(.061,.686,.065,1.05,-.386,z,'graphite',.007);
 for(const y of [-.74,-.066])box(.074,.049,.755,1.05,y,0,trim,.007);
 box(1.682,.07,.054,.21,-.103,.316,'graphite',.009);
 box(.21,.026,.17,.987,.058,.212,'graphite',.009);
 const elbow=new T.Vector3(1.107,.458,.16),head=new T.Vector3(.778,.676,.056);
 arm(new T.Vector3(.996,.069,.212),elbow,.027,'graphite');
 arm(elbow,head,.028,trim);
 box(.051,.056,.06,...elbow.toArray(),trim,.007);
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.235);
 box(.302,.05,.121,.749,.668,.054,'graphite',.014,q);
 box(.257,.013,.099,.742,.637,.054,'opal',.005,q);
 for(const i of [-1,1])box(.032,.18,.031,.076*i,.126,.259,'graphite',.004);
 box(.286,.017,.153,0,.054,.252,trim,.005);
}
