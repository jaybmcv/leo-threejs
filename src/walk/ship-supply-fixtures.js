import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {alcoveModel} from './ship-alcove-chairs.js';
import {stores} from './ship-supply-plan.js';

const parts={
 P4_seat_pedestal:'foot',P4_seat_cushion:'seat',P4_seat_back:'back',
 P4_pallet:'skid',P4_supply_crate:'case',P4_cold_cabinet:'rack',P4_folded_towel:'folds',P4_cabinet_screen:'bin'
};
export function storeRecipe(id,n){
 const spec=stores[id];if(spec&&parts[n])return spec.kind+'/'+parts[n];
}
const sides=[-1,1];
const foil={mail:'aluminium',cargo:'aluminium',liner:'brass'};
const shell={mail:'red',cargo:'flightBlue',liner:'deepTeal'};
const paint={mail:'creamCloth',cargo:'amber',liner:'walnut'};
const cloth={mail:'post',cargo:'freight',liner:'packing',linen:'shore'};

// A detachable deck on two runners. Tubular rails clear the drawer pulls.
// The carrier, lower case and contents keep their native pivot points.
function skid({box},kind){
 const rim=foil[kind];
 for(const x of [-1.043,0,1.043]){
  box(x,-.05,0,.203,.093,1.508,'graphite');
  box(x,-.085,0,.213,.027,1.52,'softblack');
 }
 for(let i=-3;i<=3;i++)box(0,.04,.218*i,2.362,.1,.207,kind==='liner'?'walnut':'nickel');
 for(const s of sides){
  box(0,.012,.763*s,2.398,.145,.074,shell[kind],.016);
  for(const x of [-1.115,0,1.115]){
   box(x,.007,.793*s,.151,.145,.046,rim,.012);
   box(x,.009,.819*s,.104,.043,.009,paint[kind]);
  }
  box(s*1.166,.031,0,.074,.11,1.458,rim);
 }
}
function chest({box,link},kind){
 const k=shell[kind],m=foil[kind],band=paint[kind];
 box(0,-.251,0,1.018,.397,1.25,k,.042);
 box(0,-.038,0,1.045,.04,1.292,m,.016);
 box(0,-.007,0,1.022,.023,1.265,kind==='liner'?'walnut':'graphite');
 for(const s of sides){
  box(0,-.248,s*.626,.906,.289,.038,'graphite',.018);
  box(0,-.244,s*.649,.836,.257,.019,k);
  box(0,-.241,s*.664,.628,.221,.014,m);
  box(s*.508,-.253,0,.035,.241,.647,kind==='liner'?'juniper':'perforated');
  box(s*.535,-.224,0,.036,.074,.319,'softblack',.018);
  for(const t of sides){
   box(t*.461,-.262,s*.626,.07,.338,.058,m,.021);
   box(t*.397,-.202,s*.656,.088,.156,.042,m,.012);
   box(t*.397,-.202,s*.683,.053,.085,.019,'graphite');
   box(t*.397,-.187,s*.697,.038,.054,.018,band);
   box(s*.512,-.239,t*.448,.026,.364,.084,band);
   if(kind==='mail')link([s*.462,-.025,t*.573],[s*.462,.338,t*.573],.019,m);
  }
  if(kind==='mail'){
   // Two different profiles, with a dipped rail at the picking face.
   box(.467*s,.345,0,.058,.046,1.2,'red',.016);
   box(.467*s,.151,0,.024,.035,1.163,'aluminium');
   box(0,.133,s*.59,.952,.063,.034,'red',.012);
   for(const t of sides)box(.463*s,.169,.193*t,.02,.345,.023,'aluminium');
  }
 }
}

// Deep drawers and two open pigeonholes per side. The former screen mounts
// now carry the removable bins. The warm strip doubles as a shelf edge.
// End the weave on a single spiral instead of stacking concentric discs.
function selvedge(solid,x,y,phase,cloth){
 const v=[],ix=[];
 for(let i=0;i<=34;i++){
  const a=phase+i*.33,r=.012+i*.00368;
  for(const t of [r,r+.011])v.push(x+t*Math.cos(a),y+t*Math.sin(a),-.4-.00036*i);
  const j=2*i;if(i)ix.push(j-2,j,j-1,j-1,j,j+1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
 solid(g,cloth);
}
function linenRack({box,roll,solid},fabric){
 box(0,-.606,0,2.241,.137,.738,'graphite',.036);
 box(0,-.528,0,2.324,.041,.788,'oak');
 box(0,-.346,0,2.352,.334,.823,'enamel',.033);
 box(0,.204,.341,2.319,.823,.132,'sage');
 for(const x of [-1.151,0,1.151])box(x,.22,0,.067,.86,.826,'enamel',.018);
 for(const y of [-.178,.231,.626]){
  box(0,y,0,2.38,.069,.843,'oak',.019);
  box(0,y+.034,0,2.36,.018,.839,'enamel');
 }
 for(const s of sides){
  const x=s*.576;
  box(x,-.352,-.417,1.107,.278,.039,fabric,.016);
  box(x,-.327,-.45,.435,.047,.051,'stainless',.016);
  box(x,.208,.42,1.106,.774,.047,'enamel',.019);
  box(x,.273,.45,.91,.093,.023,fabric);
  box(x,.075,.449,.522,.204,.02,'medical');
  for(let j=0;j<3;j++){
   const u=x+(j-1)*.32;
   const cloth=j===1?'creamCloth':j===0?'sage':'ocean';
   roll(u,.427,-.088,.152,.613,cloth,'z',.152,16);
   roll(u,.427,-.219,.155,.033,'paper','z',.155,16);
   selvedge(solid,u,.427,s*j+.6,cloth==='creamCloth'?'tape':'creamCloth');
  }
  box(s*1.191,.076,0,.035,.582,.573,'oak',.014);
  box(s*1.216,.13,0,.031,.052,.504,'aluminium',.012);
 }
}
function bin({box},fabric){
 box(0,.028,.339,1.032,.301,.652,fabric,.036);
 box(0,.152,.329,1.056,.041,.688,'aluminium',.015);
 box(0,.038,.005,.93,.184,.039,'juniper',.018);
 box(0,.043,-.022,.566,.16,.024,'oak',.009);
 for(const s of sides)box(s*.39,.034,-.019,.124,.046,.02,'aluminium',.008);
}
// The border threads share the same contours as the cloth, including the
// rounded return at each folded edge. Gently compress only the two short ends.
function blankets({solid},fabric){
 for(let i=0;i<3;i++){
  const x=.017*Math.sin(i*4),y=-.065+.092*i,z=.019*Math.cos(i*3),r=.456-i*.014;
  const cloth=i===1?'creamCloth':fabric,thread=i===1?fabric:'paper';
  const profile=[[-.259,.049],[-.293,.035],[-.306,.003],[-.297,-.031],[-.266,-.045],
   [0,-.048],[.264,-.045],[.297,-.031],[.306,.003],[.293,.035],[.259,.048],[0,.049]];
  const n=profile.length;
  function section(start,stop,k){
   const p=[],ix=[];
   for(const t of [start,stop])for(const [d,h] of profile){
    const u=Math.abs(t)/r;
    p.push(x+t,y+h*(u===1?.71:1.01)+.005*Math.sin(9*t+i+d*4),z+d*(u===1?.96:1)+.007*Math.cos(5*t+i));
   }
   for(let j=0;j<n;j++){
    const a=(j+1)%n;
    ix.push(j,j+n,a,j+n,a+n,a);
   }
   for(let j=1;j<n-1;j++){
    if(start===-r)ix.push(0,j,j+1);
    if(stop===r)ix.push(n,j+n+1,j+n);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
   g.setIndex(ix);g.computeVertexNormals();solid(g,k);
  }
  const cuts=[-r,-r+.029,-r+.101,-r+.117,-r+.138,-r+.165,r-.165,r-.138,r-.117,r-.101,r-.029,r];
  for(let j=1;j<cuts.length;j++)section(cuts[j-1],cuts[j],[3,5,7,9].includes(j)?thread:cloth);
 }
}
export function storeModel(recipe,size,look){
 const [kind,part]=recipe.split('/');
 if(['foot','seat','back'].includes(part))return alcoveModel(cloth[kind]+'/'+part,size,look,0);
 const p=kit(look);
 if(part==='skid')skid(p,kind);
 if(part==='case')chest(p,kind);
 if(part==='rack')linenRack(p,'clinicTeal');
 if(part==='bin')bin(p,'sage');
 if(part==='folds')blankets(p,'ocean');
 return finishBucket(p.d);
}
