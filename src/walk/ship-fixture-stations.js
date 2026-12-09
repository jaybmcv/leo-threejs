import * as T from 'three';
import {bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';

// Local -Z is the front of each station. Every opaque support that meets the
// floor has its own collision block. Seat contact stays at the cushion top.
export function stationModel(type){
 const dst=bucket(),blocks=[],sits=[];const look=type==='lounge'?'Ocean Liner':'White Refit';
 const box=(s,p,c,r=0,solid=false,rot=null)=>{appendBox(dst,s,p,look,c,rot,Math.min(r,Math.min(...s)*.29));if(solid)blocks.push([s,p]);};
 const ob=(g,p,c,rot,scale)=>{g.computeBoundingBox();appendRange(dst,g,0,g.index.count,look,c,g.boundingBox,null,new T.Matrix4().compose(new T.Vector3(...p),rot||new T.Quaternion(),new T.Vector3(...(scale||[1,1,1]))));g.dispose();};
 const cyl=(p,r,h,c,rot)=>ob(new T.CylinderGeometry(r,r,h,16),p,c,rot);
 const rod=(a,b,r,c)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),n=v.length();ob(new T.CylinderGeometry(r,r,n,12),p.lerp(q,.5).toArray(),c,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));};
 const rotate=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 const chair=(x,z,cloth)=>{box([.70,.17,.69],[x,.13,z],'graphite',.05,true);box([.81,.17,.74],[x,.29,z],'oak',.045,true);box([.83,.16,.75],[x,.45,z],cloth,.043,true);box([.84,.53,.12],[x,.76,z+.31],cloth,.035,true);
  for(const s of [-1,1]){box([.102,.21,.62],[x+s*.408,.52,z+.015],'oak',.025,true);box([.112,.065,.63],[x+s*.408,.65,z+.015],cloth,.026);}
  sits.push([x,.53,z-.025]);};
 if(type==='lounge'||type==='consult'){
  const cloth=type==='consult'?'sage':'clay';chair(-.99,0,cloth);chair(.99,0,cloth);
  cyl([0,.04,-.08],.21,.07,'graphite');cyl([0,.26,-.08],.055,.43,'brass');cyl([0,.50,-.08],.37,.055,'oak');blocks.push([[.69,.50,.68],[0,.25,-.08]]);
  if(type==='consult'){box([.23,.09,.13],[0,.57,-.04],'enamel',.014);box([.083,.12,.02],[0,.67,-.04],'paper',.005);}
  else {cyl([0,.55,-.06],.11,.06,'brass');cyl([0,.69,-.06],.033,.23,'brass');ob(new T.SphereGeometry(.127,16,10),[0,.85,-.06],'lamp');}
 }else if(type==='cycle'){
  box([.85,.095,1.23],[0,.055,0],'graphite',.032,true);
  for(const z of [-.43,.44])rod([-.345,.13,z],[.345,.13,z],.044,'aluminium');
  rod([0,.17,-.39],[0,.76,.27],.071,'cobalt');rod([0,.73,.27],[0,.27,.38],.066,'aluminium');
  cyl([0,.41,.22],.26,.16,'blackglass',rotate(0,0,Math.PI/2));for(const x of [-.085,.085])cyl([x,.41,.22],.203,.022,'aluminium',rotate(0,0,Math.PI/2));
  rod([0,.50,.17],[0,.91,.24],.041,'stainless');box([.31,.071,.25],[0,.94,.24],'coalCloth',.026);rod([0,.37,-.14],[0,1.12,-.46],.055,'aluminium');
  for(const x of [-.25,.25]){rod([0,1.04,-.41],[x,1.03,-.41],.035,'graphite');rod([x,1.03,-.41],[x,1.19,-.53],.035,'graphite');box([.15,.038,.21],[x*.68,.31,.13],'graphite',.009);}
  box([.27,.17,.05],[0,1.23,-.46],'spectrum',.014, false,rotate(-.33));blocks.push([[.63,1.13,.99],[0,.60,0]]);
 }else if(type==='mats'){
  for(const x of [-.64,.64]){box([.76,.035,1.91],[x,.019,0],'sage',.01);for(const z of [-.52,0,.52])box([.53,.004,.009],[x,.038,z],'creamCloth');box([.21,.12,.13],[x+.21,.098,.70],'oak',.014);box([.21,.12,.13],[x-.21,.098,.70],'oak',.014);}
 }else if(type==='weights'){
  for(const z of [-.24,.24])for(const x of [-.72,.72])rod([x,.035,z],[x,.98,z*.50],.045,'aluminium');
  for(let k=0;k<2;k++){const y=.39+k*.43;for(const z of [-.17,.17])box([1.68,.07,.066],[0,y,z],'graphite',.01);
   for(let j=0;j<4;j++){const x=-.60+j*.40;rod([x,y+.09,-.18],[x,y+.09,.18],.025,'stainless');for(const z of [-.11,.11])cyl([x,y+.09,z],.091+j*.012,.108,'softblack',rotate(Math.PI/2));}}
  blocks.push([[1.70,1.00,.56],[0,.50,0]]);
 }else if(type==='mobility'||type==='instruments'){
  const w=2.1;box([w,.08,.68],[0,.08,0],'graphite',.014,true);box([.72,.78,.69],[-.66,.50,0],'enamel',.024,true);for(const x of [.30,.94])for(const z of [-.25,.25])box([.045,.81,.045],[x,.50,z],'aluminium',0,true);
  box([2.18,.073,.80],[0,.94,0],'graphite',.019,true);box([2.10,.83,.06],[0,1.48,.33],'perforated',.014,true);for(const x of [-.99,.99])box([.056,1.05,.066],[x,1.48,.33],'aluminium',0,true);
  if(type==='mobility'){for(const x of [-.56,.02]){ob(new T.TorusGeometry(.243,.028,6,24),[x,1.53,.259],'softblack');for(let i=0;i<6;i++)rod([x,1.53,.256],[x+.211*Math.cos(i*Math.PI/3),1.53+.211*Math.sin(i*Math.PI/3),.256],.006,'aluminium');}box([.41,.12,.26],[.69,1.035,0],'cobalt',.018);for(const dx of [-.11,.11])box([.071,.09,.17],[.69+dx,1.12,0],'aluminium');}
  else{for(let j=0;j<7;j++){const x=-.74+j*.24;rod([x,1.28,.26],[x,1.62,.26],.02,'aluminium');cyl([x,1.67,.26],.05,.022,j%2?'amber':'stainless',rotate(Math.PI/2));}box([.50,.32,.28],[-.45,1.15,0],'cobalt',.028);box([.40,.21,.016],[-.45,1.17,-.151],'spectrum',.006);}
 }else if(type==='clinical'){
  box([.75,.12,.61],[0,.13,0],'graphite',.028,true);box([.80,.74,.60],[0,.53,0],'enamel',.041,true);for(let k=0;k<3;k++){box([.72,.17,.023],[0,.31+k*.21,-.31],'petrol',.012);box([.29,.023,.04],[0,.34+k*.21,-.335],'aluminium',.005);}
  box([.91,.07,.71],[0,.94,0],'stainless',.018,true);rod([.23,.99,.21],[.23,1.42,.21],.04,'aluminium');box([.43,.32,.08],[.23,1.51,.19],'graphite',.014);box([.37,.26,.014],[.23,1.51,.144],'monitor',.004);box([.27,.12,.18],[-.20,1.04,-.04],'medical',.013);
 }else throw Error('Unknown station '+type);
 const collision=[];for(const [s,p] of blocks){const g=new T.BoxGeometry(...s).translate(...p).toNonIndexed();collision.push(...g.attributes.position.array);g.dispose();}
 return {geometry:finishBucket(dst),collision:new Float32Array(collision),sits};
}
export function stationsForRoom(r){
 if(r.id==='d05-rehabilitation-bow')return Array.from({length:36},(_,i)=>['cycle','weights','mats','cycle','mats','weights'][i%6]);
 if(r.id==='d16-gym-3')return ['weights','cycle','mats','weights','cycle','mats'];
 if(r.id==='d20-recovery-aft'||r.id==='observation-lounge')return Array.from({length:6},()=> 'lounge');
 if(/counseling|therapy consultation|family support waiting|care-team consultation/i.test(r.name))return ['consult'];
 if(/mobility fitting|mobility-aid workshop/i.test(r.name))return ['mobility'];
 if(/clinical skills|clinic treatment|medical equipment service|medical ward|surgical suite|isolation ward|general clinic/i.test(r.name))return ['clinical','clinical'];
 if(/tools and calibration|shuttle support workshop|mechanical repair|electrical repair|repaired equipment dispatch/i.test(r.name))return ['instruments'];
 if(r.deck===2&&/accessible transfer lounge|family travel lounge|group departure waiting/i.test(r.name))return ['lounge'];
 return [];
}
