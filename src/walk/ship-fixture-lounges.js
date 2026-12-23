import * as T from 'three';
import {bucket,appendBox,appendRange,boundsFor,finishBucket} from './ship-fixture-geometry.js';
const looks='Ocean Liner';
export const crownCoffeeOriginals=new Set(['Crown_finish_Coffee_machine','Crown_finish_Coffee_machine_face','Crown_finish_Coffee_drip_tray']);
export const crownSkin=new Map([['Crown_central_bar','oak'],['Crown_bar_counter','enamel'],['Crown_bar_work_island','oak'],['Crown_bar_worktop','stainless'],['Crown_bar_stool_seat','clay'],['Crown_lounge_table','oak'],['Crown_curved_banquette_seat','sage'],['Crown_curved_banquette_back','sage'],['Crown_curved_banquette_base','oak']]);
export function addLoungeDetails({bands,mat,stats}){
 const nodes=new Map(),n=(band)=>{if(!nodes.has(band))nodes.set(band,bucket());return nodes.get(band);};
 for(const b of bands.values())for(const mesh of b.children){const g=mesh.geometry,rs=g?.userData?.preparedRanges||[];
 for(const r of rs){if(!['Shared_telescope_base','Crown_bar_worktop','Crown_lounge_table'].includes(r.name))continue;
  const bounds=boundsFor(g,r.start*3,r.count*3),p=bounds.getCenter(new T.Vector3()),S=n(b),y=bounds.max.y,skin=r.name==='Shared_telescope_base'?'Observatory':looks;
  const box=(a,x,mat,r=.0)=>appendBox(S,a,x,skin,mat,null,r);
  const tube=(a,z,r0,r1,c)=>{const A=new T.Vector3(...a),Z=new T.Vector3(...z),v=Z.clone().sub(A),l=v.length(),geo=new T.CylinderGeometry(r1,r0,l,20);geo.computeBoundingBox();appendRange(S,geo,0,geo.index.count,skin,c,geo.boundingBox,null,new T.Matrix4().compose(A.lerp(Z,.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()),new T.Vector3(1,1,1)));geo.dispose();};
  if(r.name==='Shared_telescope_base'){
   const R=p.x,Z=p.z,base=bounds.min.y,C=y+.61,u=Math.sin(Math.PI/2.8),v=Math.cos(Math.PI/2.8),pt=(t,dz=0,dy=0)=>[R+u*t,C+v*t+dy,Z+dz];
   // The optical axis, turntable, native support and interaction hotspot remain.
   tube([R,base+.65,Z],[R,base+.74,Z],.36,.33,'graphite');tube([R,base+.74,Z],[R,base+.80,Z],.29,.29,'brass');
   for(const s of [-1,1]){tube([R,base+.78,Z+s*.21],[R,C+.01,Z+s*.232],.042,.047,'stainless');tube([R,C,Z+s*.115],[R,C,Z+s*.266],.11,.11,'graphite');}
   for(const t of [-.41,.22,.48])tube(pt(t-.032),pt(t+.032),.246,.244,'graphite');
   tube(pt(.51),pt(.69),.247,.266,'enamel');tube(pt(.69),pt(.735),.268,.268,'brass');tube(pt(.736),pt(.742),.236,.236,'blackglass');
   tube(pt(-.61),pt(-.71),.162,.085,'graphite');tube(pt(-.71),pt(-.82),.080,.083,'aluminium');tube(pt(-.82),pt(-.875),.106,.106,'softblack');
   for(const t of [-.22,.16])tube(pt(t,.17,.05),pt(t,.28,.12),.024,.023,'aluminium');
   tube(pt(-.32,.28,.12),pt(.32,.28,.12),.057,.067,'enamel');tube(pt(.32,.28,.12),pt(.38,.28,.12),.071,.071,'graphite');stats.telescopeOptics=(stats.telescopeOptics||0)+1;
  }else if(r.name==='Crown_bar_worktop'){
   const x=p.x+1.25,z=p.z-.22;
   // Espresso service and cup warmer occupy the front half of the worktop.
   // The native bottle rows and starboard tap gantry keep their own positions.
   box([.82,.05,.45],[x,y+.026,z],'graphite',.01);box([.78,.09,.44],[x,y+.095,z],'brass',.012);box([.76,.39,.13],[x,y+.32,z+.135],'petrol',.021);
   box([.82,.13,.45],[x,y+.56,z],'petrol',.024);box([.69,.032,.38],[x,y+.641,z],'perforated',.006);
   for(const dx of [-.19,.19]){tube([x+dx,y+.486,z-.08],[x+dx,y+.42,z-.08],.063,.056,'stainless');box([.028,.025,.112],[x+dx,y+.425,z-.155],'graphite',.004);tube([x+dx,y+.147,z-.08],[x+dx,y+.223,z-.08],.046,.057,'enamel');}
   tube([x-.61,y,z+.02],[x-.61,y+.20,z+.02],.098,.088,'graphite');tube([x-.61,y+.20,z+.02],[x-.61,y+.36,z+.02],.055,.11,'blackglass');tube([x-.61,y+.36,z+.02],[x-.61,y+.385,z+.02],.11,.11,'brass');stats.crownCoffeeService=(stats.crownCoffeeService||0)+1;
  }else{for(const s of [-1,1]){const x=p.x+s*.51,z=p.z-.19;box([.22,.012,.31],[x,y+.012,z],'creamCloth',.003);box([.019,.014,.21],[x+.043,y+.026,z],'brass',.003);}}
 }}
 for(const [b,s] of nodes){if(!s.ix.length)continue;const m=new T.Mesh(finishBucket(s),mat);m.name='Ship_fitted_lounge_instruments';m.userData.shipFixtureFinish=true;b.add(m);stats.staticDraws++;}
}
