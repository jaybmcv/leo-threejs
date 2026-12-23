import * as T from 'three';
import {fixtureUV} from './ship-fixture-atlas.js';
import {bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';

// Local -Z is the front of each station. Every opaque support that meets the
// floor has its own collision block. Seat contact stays at the cushion top.
export function stationModel(type,ring=false){
 const dst=bucket(),blocks=[],sits=[];const look=type==='lounge'?'Ocean Liner':'White Refit';
 const box=(s,p,c,r=0,solid=false,rot=null)=>{appendBox(dst,s,p,look,c,rot,Math.min(r,Math.min(...s)*.29));if(solid)blocks.push([s,p]);};
 const ob=(g,p,c,rot,scale)=>{g.computeBoundingBox();appendRange(dst,g,0,g.index.count,look,c,g.boundingBox,null,new T.Matrix4().compose(new T.Vector3(...p),rot||new T.Quaternion(),new T.Vector3(...(scale||[1,1,1]))));g.dispose();};
 const cyl=(p,r,h,c,rot)=>ob(new T.CylinderGeometry(r,r,h,16),p,c,rot);
 const rod=(a,b,r,c)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),n=v.length();ob(new T.CylinderGeometry(r,r,n,12),p.lerp(q,.5).toArray(),c,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));};
 const rotate=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
 // Use one atlas point on narrow returns. At a grazing angle the
 // complete tile otherwise borrows its neighbours from coarse mips.
 const chip=k=>ring?fixtureUV(look,k,.5,.5):k;
 const chair=(x,z,cloth)=>{
  const fabric=chip(cloth),back=[x,.76,z+.31];
  box([.70,.17,.69],[x,.13,z],chip('graphite'),.05,true);
  box([.81,.17,.74],[x,.29,z],chip(ring?'ocean':'oak'),.045,true);
  box([.83,.16,.75],[x,.45,z],fabric,.043,true);
  if(ring){
   // The removable head roll and the back share one original stop.
   blocks.push([[.84,.53,.12],back]);
   box([.84,.368,.12],[x,.679,z+.31],fabric,.035);
   box([.785,.162,.145],[x,.944,z+.297],chip('creamCloth'),.038);
   for(const s of [-1,1])
    box([.083,.18,.078],[x+s*.355,.858,z+.333],chip('midnight'),.011);
  }else box([.84,.53,.12],back,fabric,.035,true);
  for(const s of [-1,1]){
   box([.102,.21,.62],[x+s*.408,.52,z+.015],chip(ring?'midnight':'oak'),.025,true);
   box([.112,.065,.63],[x+s*.408,.65,z+.015],fabric,.026);
  }
  sits.push([x,.53,z-.025]);
 };
 if(type==='lounge'||type==='consult'){
  const cloth=type==='consult'?'sage':'clay';chair(-.99,0,cloth);chair(.99,0,cloth);
  cyl([0,.04,-.08],.21,.07,chip('graphite'));
  cyl([0,.26,-.08],.055,.43,chip('brass'));
  cyl([0,.50,-.08],.37,.055,chip('oak'));blocks.push([[.69,.50,.68],[0,.25,-.08]]);
  if(type==='consult'){box([.23,.09,.13],[0,.57,-.04],'enamel',.014);box([.083,.12,.02],[0,.67,-.04],'paper',.005);}
  else {cyl([0,.55,-.06],.11,.06,'brass');cyl([0,.69,-.06],.033,.23,'brass');ob(new T.SphereGeometry(.127,16,10),[0,.85,-.06],'lamp');}
 }else if(type==='hydroRow'){
  for(const x of[-2.19,2.19])for(const z of[-.48,.48])box([.055,2.22,.055],[x,1.11,z],'aluminium',0);
  for(const [level,y]of[.38,1.31].entries()){
   box([4.43,.10,1.02],[0,y,0],'stainless');box([4.29,.025,.91],[0,y+.063,0],'graphite');for(const z of[-.49,.49])box([4.42,.10,.027],[0,y+.071,z],'aluminium');
   for(let j=0;j<7;j++)for(const side of[-1,1]){const cx=-1.88+j*.625,cz=side*.225;
    for(let k=0;k<7;k++){const inner=k>=4,a=k*2.399+j*.81+level*.94+side*.43,size=.88+.18*Math.sin(j*3.2+k*1.7),pts=[],idx=[];
     // The blade grows outwards before it folds up. A second face along its
     // rib keeps a curled leaf visible from either side of the service aisle.
     for(const [n,[radius,h,w]] of [[.006,.00,.005],[.060,.072,.048],[.14,.131,.066],[.187,.149,.049],[.212,.157,.006]].entries()){
      const r=radius*(inner?.49:1),yy=h*(inner?1.25:1),wave=.009*Math.sin(n*2.53+k),lean=.14*r*Math.sin(j+k);
      pts.push(lean-w,yy+wave,r,lean,yy+.012,r-.012,lean+w,yy-wave,r+.005);
      if(n)for(let q=0;q<3;q++){const s=(n-1)*3+q,t=(n-1)*3+(q+1)%3;idx.push(s,t+3,t,s,s+3,t+3);}
     }
     const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)).setIndex(idx);geo.computeVertexNormals();
     ob(geo,[cx,y+.084,cz],inner?'cropHeart':'cropOuter',rotate(0,a,0),[size,size,size]);}}
  }
  box([4.45,.095,.31],[0,2.15,0],'enamel');box([4.27,.026,.21],[0,2.089,0],'lamp');blocks.push([[4.46,2.21,1.04],[0,1.105,0]]);
 }else if(type==='forumChair'){
  box([.34,.08,.32],[0,.045,0],'graphite');box([.105,.36,.12],[0,.25,0],'metal');box([.64,.13,.59],[0,.482,0],'clay',.028);box([.64,.42,.09],[0,.751,.256],'clay',.023);
  blocks.push([[.64,.54,.59],[0,.27,0]],[[.64,.42,.09],[0,.751,.256]]);sits.push([0,.547,-.017]);
 }else if(type==='dispatch'){  for(const x of[-.84,.84])for(const z of[-.42,.42])cyl([x,.12,z],.094,.12,'softblack',rotate(Math.PI/2));box([2.05,.13,1.10],[0,.24,0],'aluminium',.024,true);
  for(const [x,y,z,w,h,d]of[[-.50,.54,0,.81,.47,.77],[.42,.50,.06,.88,.39,.70],[-.38,.89,.02,.55,.22,.48]]){box([w,h,d],[x,y,z],'oak',.017,true);box([.065,.01,d],[x,y+h/2+.003,z],'ochre');box([.065,h,.009],[x,y,z-d/2],'ochre');box([w*.30,h*.30,.012],[x+w*.23,y+h*.15,z-d/2-.008],'paper');}
  for(const x of[-.90,.90])rod([x,.29,.37],[x,.98,.37],.032,'aluminium');rod([-.90,.98,.37],[.90,.98,.37],.032,'graphite');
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
 if(r.id==='d03-farm-1')return Array(10).fill('hydroRow');
 if(r.id==='d16-voyage-forum-bow')return ['lounge','consult','lounge','consult','lounge','lounge'];
 if(r.id==='d01-expedition-bow')return ['consult','dispatch','consult','dispatch','dispatch','dispatch'];
 if(r.id==='d03-inspection-aft')return ['instruments','instruments','consult','instruments','mobility','instruments','instruments','consult'];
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
