import * as T from 'three';
import {bucket,appendRange,finishBucket} from './ship-fixture-geometry.js';
const I=new T.Quaternion(),V=(...v)=>new T.Vector3(...v),q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,12),orbGeo=new T.SphereGeometry(1,10,6),ringGeo=new T.TorusGeometry(1,.105,5,16);
for(const g of [boxGeo,cylGeo,orbGeo,ringGeo])g.computeBoundingBox();
export const purposeRoles=['loadBench','grading','coldRack','galleyPass','galleyRange','breadRack','prepBoard','plating','airFilters','careCart','reactorCrowns','pumpCutaway','conning','shopVise','inspection','maze','briefing'];
export function purposeModel(role){
 const d=bucket(),blocks=[],look='White Refit';
 const emit=(g,x,y,z,w,h,l,k,r=I)=>appendRange(d,g,0,g.index.count,look,k,g.boundingBox,null,new T.Matrix4().compose(V(x,y,z),r,V(w,h,l)));
 const box=(x,y,z,w,h,l,k,r=I)=>emit(boxGeo,x,y,z,w,h,l,k,r),cyl=(x,y,z,r,h,k,rot=I)=>emit(cylGeo,x,y,z,r,h,r,k,rot);
 const dot=(x,y,z,w,h,l,k)=>emit(orbGeo,x,y,z,w,h,l,k),ring=(x,y,z,w,h,l,k,rot=I)=>emit(ringGeo,x,y,z,w,h,l,k,rot);
 const rod=(a,b,r,k)=>{const A=V(...a),B=V(...b),n=B.clone().sub(A),L=n.length();if(!L)return;const p=A.lerp(B,.5);cyl(p.x,p.y,p.z,r,L,k,new T.Quaternion().setFromUnitVectors(V(0,1,0),n.normalize()));};
 const solid=(x,y,z,w,h,l)=>blocks.push([[w,h,l],[x,y,z]]);
 const worktop=(w,l,h,wood=false)=>{for(const x of [-1,1])for(const z of [-1,1]){box(x*(w*.5-.11),h*.5,z*(l*.5-.1),.1,h,.1,'graphite');box(x*(w*.5-.11),.055,z*(l*.5-.1),.18,.10,.17,'softblack');}box(0,h,0,w,.11,l,wood?'oak':'stainless');box(0,.24,0,w-.19,.055,l-.18,'perforated');solid(0,h/2,0,w,h+.1,l);};
 const foot=(x,y,z)=>{cyl(x,y,z,.11,.095,'softblack',q(Math.PI/2,0));box(x,y+.09,z,.11,.18,.10,'aluminium');};
 const tote=(x,y,z,w,l,k)=>{box(x,y+.105,z,w,.21,l,k);for(const sg of[-1,1])box(x,y+.22,z+sg*l*.44,w,.045,l*.12,'enamel');box(x,y+.16,z+l*.507,w*.44,.076,.014,'manifest');};
 const gauge=(x,y,z,r)=>{cyl(x,y,z,r,.075,'brass',q(Math.PI/2));cyl(x,y,z+.045,r*.84,.025,'gauge',q(Math.PI/2));rod([x,y,z+.064],[x+r*.37,y+r*.36,z+.064],.009,'graphite');};
 if(role==='loadBench'){
  worktop(2.95,.98,.81,true);for(const s of[-1,1]){box(s*1.23,1.42,-.27,.12,1.18,.13,'cobalt');rod([s*1.23,1.79,-.27],[s*.88,2.05,-.27],.038,'aluminium');}box(0,2.07,-.27,2.75,.15,.18,'cobalt');for(const x of[-.54,.45]){box(x,1.98,-.27,.24,.18,.23,'ochre');rod([x,1.92,-.27],[x,1.30,-.27],.016,'graphite');ring(x,1.25,-.27,.066,.075,.064,'brass');}box(-.32,.92,.05,.97,.09,.53,'graphite');for(const x of[-.63,-.04])cyl(x,1.04,.05,.102,.48,'aluminium',q(Math.PI/2));tote(.85,.87,0,.66,.46,'petrol');solid(0,2.04,-.27,2.72,.14,.18);solid(-1.23,1.43,-.27,.14,1.19,.14);solid(1.23,1.43,-.27,.14,1.19,.14);
 }else if(role==='grading'){
  box(-.63,.05,0,.72,.10,.56,'petrol');cyl(-.63,.125,0,.25,.06,'stainless');box(-.63,.195,0,.54,.066,.42,'aluminium');box(-.64,.30,-.19,.26,.18,.063,'blackglass',q(-.22));for(let j=0;j<3;j++){const x=.09+j*.32;tote(x,.018,0,.28,.49,['sage','clay','ochre'][j]);for(let k=0;k<3;k++)dot(x+((k%2)-.5)*.10,.27,.11-k*.097,.067,.056,.069,k===1?'red':'sage');}solid(0,.15,0,2.11,.30,.56);
 }else if(role==='coldRack'){
  for(const x of[-1.19,1.19])for(const z of[-.49,.49])box(x,1.03,z,.09,2.06,.09,'aluminium');for(const h of[.19,.79,1.40,2.02])box(0,h,0,2.51,.08,1.08,'stainless');box(0,1.08,-.495,2.32,1.77,.055,'cold');
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const x=-.80+i*.79,h=.235+j*.605;tote(x,h,0,.66,.75,j===1?'cold':j===0?'ocean':'enamel');box(x,h+.125,.395,.35,.082,.018,'cold');}
  for(const x of[-.81,.81]){box(x,2.12,0,.64,.13,.5,'graphite');ring(x,2.20,0,.20,.20,.255,'aluminium',q(Math.PI/2));}solid(0,1.08,0,2.51,2.16,1.08);
 }else if(role==='galleyPass'){
  worktop(3.15,1.13,.96);for(const s of[-1,1]){box(s*1.39,1.40,-.43,.092,.80,.085,'stainless');box(s*1.38,1.75,-.19,.08,.08,.53,'stainless');}box(0,1.78,-.18,2.96,.065,.58,'enamel');box(0,1.738,-.04,2.82,.024,.12,'lamp');for(let j=0;j<4;j++){const x=-1.08+j*.70;box(x,1.043,.02,.58,.08,.69,'graphite');box(x,1.11,.01,.53,.08,.59,'stainless');box(x,1.16,.01,.14,.034,.06,'softblack');}for(let j=0;j<5;j++)cyl(.83,.294+j*.028,.03,.22,.02,'enamel');tote(-.63,.265,0,.81,.58,'enamel');solid(0,1.77,-.17,2.97,.10,.58);
 }else if(role==='galleyRange'){
  // A freestanding induction range with a supported recirculating hood. The
  // assembly ends below the deck ceiling and stays inside its own footprint.
  for(const x of [-1.53,1.53])for(const z of [-.54,.54])box(x,.14,z,.15,.28,.15,'graphite');
  box(0,.56,0,3.39,.80,1.22,'petrol');box(0,1.005,0,3.55,.12,1.36,'stainless');
  for(const x of [-.85,.85]){
   box(x,.57,.621,1.44,.57,.036,'blackglass');box(x,.66,.645,1.13,.26,.025,'perforated');
   rod([x-.58,.84,.70],[x+.58,.84,.70],.029,'aluminium');box(x,.33,.66,.12,.034,.012,'amber');
   box(x,1.083,0,1.31,.05,.94,'blackglass');cyl(x,1.13,0,.35,.06,'graphite');
  }
  cyl(-.85,1.33,0,.38,.35,'aluminium');cyl(-.85,1.52,0,.39,.04,'stainless');cyl(-.85,1.56,0,.073,.055,'softblack');
  for(const s of [-1,1])box(-.85+s*.411,1.40,0,.14,.053,.11,'softblack');
  cyl(.85,1.20,.04,.32,.10,'stainless');box(1.27,1.21,.04,.35,.046,.08,'graphite');
  for(const x of [-1.55,1.55])box(x,1.77,-.55,.103,1.45,.103,'stainless');
  box(0,2.49,-.04,3.53,.115,1.32,'stainless');box(0,2.66,-.04,3.17,.24,1.10,'enamel');
  for(const x of [-1.05,0,1.05]){box(x,2.423,-.17,.89,.02,.55,'perforated');box(x,2.424,.395,.72,.017,.056,'lamp');}
  box(0,2.79,-.24,1.74,.08,.53,'perforated');solid(0,.53,0,3.55,1.06,1.36);solid(0,2.60,-.04,3.53,.35,1.32);
 }else if(role==='breadRack'){
  // Mobile bakery rack: real shelves, wheeled frame, cooling loaves and cloth.
  for(const x of [-.81,.81])for(const z of [-.42,.42]){foot(x,.11,z);box(x,1.14,z,.064,1.97,.064,'stainless');}
  for(const h of [.30,.74,1.18,1.62,2.05]){box(0,h,0,1.72,.048,.93,'stainless');box(0,h+.035,-.448,1.67,.065,.028,'aluminium');}
  for(let j=0;j<3;j++){const h=.77+j*.44;box(0,h,0,1.5,.034,.73,'graphite');for(let k=0;k<3;k++){
   const x=(k-1)*.45;dot(x,h+.102,0,.143,.099,.27,(k+j)%2?'ochre':'amber');
   for(const z of [-.105,.085])box(x,h+.194,z,.096,.012,.019,'enamel',q(0,-.42,0));}}
  box(0,.35,0,1.38,.065,.66,'oak');box(.52,.41,.02,.34,.07,.60,'creamCloth');
  solid(0,1.08,0,1.74,2.12,.93);
 }else if(role==='prepBoard'){
  box(0,.023,0,1.16,.046,.68,'oak');
  // Chopped produce and a chef's knife share a real work surface.
  for(let j=0;j<5;j++){const x=-.30+(j%3)*.112,z=-.12+Math.floor(j/3)*.18;dot(x,.097,z,.067,.059,.07,'red');box(x,.151,z,.037,.011,.038,'petrol');}
  box(.17,.056,.09,.30,.018,.062,'stainless',q(0,-.34,0));box(.36,.059,.157,.16,.027,.042,'oak',q(0,-.34,0));
  for(const x of [.17,.37]){cyl(x,.15,-.16,.077,.20,'enamel');cyl(x,.26,-.16,.081,.032,'ochre');}
  solid(0,.025,0,1.16,.05,.68);
 }else if(role==='plating'){
  for(let s=0;s<2;s++){const x=-.32+s*.53;for(let i=0;i<3+s;i++){cyl(x,.029+i*.032,.045,.178,.025,'enamel');}}
  box(.46,.14,-.16,.17,.28,.18,'petrol');for(let i=0;i<3;i++)rod([.41+i*.042,.20,-.16],[.398+i*.053,.43+(i%2)*.05,-.16],.012,'aluminium');
  solid(0,.055,0,1.12,.11,.50);
 }else if(role==='airFilters'){
  box(0,.105,0,3.24,.21,1.66,'graphite');for(const x of[-.8,.8]){cyl(x,.25,0,.65,.12,'aluminium');cyl(x,.325,0,.57,.045,'softblack');for(let j=0;j<7;j++){const a=j*2*Math.PI/7;box(x+.295*Math.cos(a),.376,.295*Math.sin(a),.48,.045,.13,'petrol',q(0,-a-.32));}cyl(x,.405,0,.123,.07,'stainless');for(const r of[.30,.51])ring(x,.444,0,r,r,.17,'aluminium',q(Math.PI/2));}solid(0,.21,0,3.24,.42,1.66);
 }else if(role==='careCart'){
  for(const x of[-.45,.45])for(const z of[-.25,.25])foot(x,.115,z);box(0,.54,0,1.05,.64,.63,'enamel');for(let j=0;j<3;j++){box(0,.35+j*.173,.332,.90,.139,.038,j===2?'sage':'medical');box(0,.389+j*.173,.362,.24,.035,.042,'aluminium');}box(0,.886,0,1.11,.061,.68,'stainless');box(-.22,.959,0,.47,.096,.28,'petrol');box(-.22,1.083,-.075,.35,.20,.051,'monitor');for(let j=0;j<3;j++)cyl(.17+j*.115,1.008,.06,.043,.18,'enamel');for(const s of[-1,1]){rod([s*.42,.91,-.24],[s*.42,1.05,-.24],.022,'aluminium');}rod([-.42,1.05,-.24],[.42,1.05,-.24],.024,'aluminium');solid(0,.54,0,1.06,1.06,.65);
 }else if(role==='reactorCrowns'){
  for(const x of[-.94,.94]){cyl(x,.095,0,.56,.19,'aluminium');cyl(x,.27,0,.42,.23,'petrol');cyl(x,.41,0,.48,.10,'stainless');for(let j=0;j<6;j++){const a=j*Math.PI/3;cyl(x+.41*Math.cos(a),.485,.41*Math.sin(a),.048,.05,'graphite');}rod([x,.45,0],[x,.63,0],.12,'stainless');}rod([-.94,.63,0],[.94,.63,0],.12,'stainless');for(const x of[-.53,.53])cyl(x,.63,0,.18,.12,'ochre',q(0,0,Math.PI/2));gauge(0,.41,.13,.14);solid(0,.35,0,2.98,.68,1.15);
 }else if(role==='pumpCutaway'){
  box(0,.055,0,2.23,.11,.70,'petrol');for(let j=0;j<9;j++){const x=-.92+j*.155;box(x,.245,0,.060,.36,.57,'aluminium');}cyl(.73,.305,0,.29,.60,'ochre',q(0,0,Math.PI/2));for(const x of[.47,.97])cyl(x,.305,0,.32,.052,'aluminium',q(0,0,Math.PI/2));gauge(-.60,.50,.23,.15);solid(0,.24,0,2.24,.49,.71);
 }else if(role==='conning'){
  box(0,.048,0,.70,.096,.42,'graphite');box(-.12,.118,0,.36,.054,.31,'enamel');dot(-.12,.191,.01,.115,.109,.115,'cobalt');for(const z of[-.09,.09])cyl(.17,.125,z,.055,.049,'ochre');box(.28,.14,0,.035,.075,.30,'aluminium');solid(0,.113,0,.72,.225,.43);
 }else if(role==='shopVise'){
  box(-.20,.045,0,.66,.09,.59,'graphite');cyl(-.20,.13,0,.24,.10,'aluminium');box(-.33,.29,0,.37,.34,.40,'cobalt');box(.10,.34,0,.23,.26,.42,'cobalt');for(const x of[-.13,-.025])box(x,.45,0,.064,.12,.49,'stainless');rod([.14,.29,0],[.54,.29,0],.049,'aluminium');rod([.49,.12,0],[.49,.47,0],.025,'aluminium');for(const x of[-.50,.50])cyl(x,.059,.27,.038,.07,'brass');solid(0,.22,0,1.10,.44,.54);
 }else if(role==='inspection'){
  box(0,.15,0,1.83,.15,.96,'cobalt');for(const x of[-.68,.68])for(const z of[-.34,.34])foot(x,.115,z);
  for(const x of[-.62,.62]){box(x,.42,0,.18,.42,.68,'graphite');cyl(x,.66,0,.42,.17,'aluminium',q(0,0,Math.PI/2));ring(x,.66,0,.35,.35,.21,'brass',q(0,Math.PI/2));}cyl(0,.66,0,.22,1.35,'petrol',q(0,0,Math.PI/2));rod([-.66,.22,-.37],[-.67,1.21,-.37],.04,'aluminium');rod([-.67,1.21,-.37],[-.27,1.36,-.18],.038,'aluminium');box(-.21,1.32,-.14,.31,.095,.23,'ochre');solid(0,.53,0,1.84,1.06,.96);
 }else if(role==='maze'){
  worktop(2.23,1.16,.62,true);for(const [s,z,k]of[[-1,-.23,'ocean'],[1,.23,'ochre'],[1,-.01,'sage']]){for(let i=1;i<=8;i++){const u=(i-1)/8,v=i/8,point=t=>[-.76+t*1.52,.70+Math.sin(t*Math.PI)*(.39+.15*s),z+Math.sin(t*Math.PI*2)*.14];rod(point(u),point(v),.031,k);if(i%2===0){const p=point(v-.10);dot(...p,.085,.085,.085,['clay','petrol','ochre'][i%3]);}}}solid(0,.84,0,1.73,.47,.74);
 }else if(role==='briefing'){
  worktop(2.68,1.15,.91,true);box(0,.997,0,2.39,.064,1.01,'graphite');box(0,1.044,0,2.25,.039,.89,'nav');const route=[[-.94,1.09,-.19],[-.47,1.09,.15],[-.12,1.09,.22],[.27,1.09,-.12],[.83,1.09,.10]];for(let j=0;j<route.length;j++){let [x,y,z]=route[j];cyl(x,y,z,.052,.045,'brass');if(j)rod(route[j-1],route[j],.012,'ochre');}for(const [x,z,s]of[[-.64,-.05,1],[.55,.23,.75]]){dot(x,1.15,z,.205*s,.073*s,.135*s,'enamel');dot(x-.04,1.204,z,.08*s,.043*s,.070*s,'blackglass');}solid(0,1.10,0,2.36,.20,1.03);
 }else throw Error('Unknown purpose fixture '+role);
 if(['grading','reactorCrowns','conning'].includes(role)){
  const h=role==='grading'?.92:role==='reactorCrowns'?.89:1.02;
  for(let i=1;i<d.p.length;i+=3)d.p[i]+=h;for(const [,p]of blocks)p[1]+=h;
  if(role==='grading')worktop(2.43,.96,h-.057);
  else if(role==='reactorCrowns'){
   box(0,.09,0,3.05,.16,1.17,'graphite');box(0,.48,0,2.85,.71,1.03,'petrol');box(0,.846,0,3.05,.093,1.17,'stainless');
   for(const x of[-.95,-.45,.05]){box(x,.46,.525,.32,.43,.045,'perforated');}gauge(.90,.58,.55,.14);solid(0,.44,0,3.05,.88,1.17);
  }else{
   box(0,.065,0,.88,.13,.72,'graphite');box(0,.53,0,.52,.85,.46,'petrol');box(0,.98,0,.90,.10,.75,'stainless');for(const x of[-.19,.19]){box(x,.68,.264,.24,.21,.08,'gauge');}
   rod([-.34,1.08,-.16],[-.34,1.37,-.33],.025,'brass');rod([-.34,1.37,-.33],[-.19,1.37,-.33],.043,'graphite');solid(0,.52,0,.90,1.05,.76);
  }
 }
 const geometry=finishBucket(d),positions=[];
 for(const [size,p]of blocks){const g=new T.BoxGeometry(...size).translate(...p).toNonIndexed();positions.push(...g.attributes.position.array);g.dispose();}
 return {geometry,collision:new Float32Array(positions)};
}
