import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket} from './ship-fixture-geometry.js';
import {fixtureUV} from './ship-fixture-atlas.js';

// Frame enamel, bright metal, mount, drawing ink and print title.
export const botany={
 chestnut:['walnut','brass','#273c33','#ebb879','Chestnut'],
 oyster:['indigo','aluminium','#1c3543','#ccd8de','Pearl oyster'],
 radish:['claret','brass','#432834','#fda897','Red radish'],
 sorrel:['petrol','brass','#203435','#d48568','Wood sorrel'],
 mint:['cobalt','stainless','#123d44','#9ce2ce','Mint'],
 basil:['deepTeal','brass','#173832','#d6dd83','Sweet basil'],
 sage:['cargoJade','brass','#2e4546','#bccda7','Garden sage'],
 butterhead:['juniper','brass','#233c30','#cae495','Butterhead']
};

function cabinet({box,roll,link},skin,rim){
 // Origin at the backing panel. Let the apron wrap the ends of the
 // shelves. The back is also a public face in the freestanding rows.
 box(0,0,.038,2.382,2.12,.136,'graphite',.025);
 box(0,.138,.112,2.245,1.675,.044,skin,.016);
 box(0,.153,.143,2.054,1.168,.031,rim,.015);
 box(0,.153,.16,2.015,1.131,.017,'graphite');
 for(const x of [-1.145,1.145]){
  box(x,.067,.124,.071,1.89,.066,'aluminium',.014);
  box(x,-.936,.109,.107,.171,.044,'softblack');
 }
 for(const x of [-.74,.74])box(x,-.856,.109,.58,.169,.019,'vents');
 for(const y of [-.31,.29,.89])box(0,y,-.033,2.15,.33,.008,'perforated');
 // A recessed plinth, two end cheeks and a light cowl with a front fascia.
 box(0,-.873,-.313,2.279,.326,.623,skin,.026);
 box(0,-.887,-.63,2.126,.193,.028,'graphite',.01);
 for(const x of [-.665,.665])box(x,-.886,-.649,.688,.131,.016,'vents');
 box(0,-.886,-.652,.45,.142,.021,'stainless');
 for(const x of [-.081,.081])roll(x,-.886,-.673,.052,.026,'gauge','z',.052,12);
 box(0,1.223,-.318,2.43,.262,.859,skin,.04);
 box(0,1.113,-.332,2.452,.042,.867,rim,.011);
 box(0,1.082,-.379,1.994,.029,.52,'opal');
 box(0,1.239,-.749,1.615,.192,.017,'graphite',.008);
 for(const s of [-1,1]){
  box(s*.996,1.239,-.748,.285,.135,.015,'vents');
  if(s<0)box(s*.996,1.24,-.761,.16,.16,.021,rim,.009);
  else for(let j=0;j<3;j++)box(s*(.899+.075*j),1.24,-.762,.036,.056,.018,j===0?'opal':rim);
  link([s*1.154,.887,-.633],[s*1.154,1.138,-.42],.031,rim,6);
 }
}
function post({box},skin,rim){
 box(0,.008,.003,.084,2.14,.695,skin,.014);
 box(0,.059,-.35,.098,2.04,.059,'graphite',.011);
 box(0,.058,-.384,.047,2.023,.014,rim);
 box(0,-1.017,-.003,.126,.126,.739,'softblack',.016);
 for(const y of [-.63,-.03,.57])box(0,y,-.378,.116,.074,.036,rim,.01);
}
function shelf({box},skin,rim){
 box(0,.007,0,2.404,.045,.758,'aluminium');
 box(0,.001,-.381,2.434,.058,.039,skin,.009);
 box(0,-.022,-.389,2.342,.009,.032,rim);
 box(0,-.026,-.047,2.126,.026,.457,'opal');
}
function trough({box},skin,rim){
 box(0,-.008,0,2.18,.104,.554,skin,.021);
 box(0,.036,0,2.193,.04,.567,'enamel',.009);
 box(0,.052,0,2.125,.012,.51,'richEarth');
 box(0,-.023,-.286,2.1,.051,.02,'graphite');
 for(const x of [-.84,-.42,0,.42,.84]){
  box(x,-.022,-.301,.231,.024,.015,'aluminium');
  box(x-.133,-.021,-.3,.016,.026,.011,rim);
 }
}

// Draw each blade about its own midrib. Mapping UVs in leaf space avoids
// a sideways vein when a leaf curls towards the aisle.
function greens(p,key,look){
 const wide=key==='butterhead',count=wide?6:1;
 const blades={radish:16,sorrel:12,mint:14,basil:15,sage:13,butterhead:17}[key];
 const palette={radish:['cropOuter','cropHeart','berryLeaf'],sorrel:['berryLeaf','cropOuter','cropHeart'],
  mint:['sprig','cropOuter','cropHeart'],basil:['cropOuter','sprig','cropHeart'],
  sage:['sprig','silverLeaf','silverLeaf'],butterhead:['cropOuter','cropHeart','cropHeart']}[key];
 for(let i=0;i<count;i++){
  const x0=wide?(i-2.5)*.332:0,z0=wide?(i%2?.048:-.048):0;
  p.roll(x0,-.101,z0,.127,.028,'richEarth','y',.088,10);
  for(let j=0;j<blades;j++){
   const r=j/blades,a=j*2.39996+.91*i,c=Math.cos(a),s=Math.sin(a);
   const rad=(.208-.138*r)*(.95+.06*Math.cos(j*4+i));
   const h=(.097+.216*r)*(.84+.18*Math.sin(j*1.7+i))+(key==='sage'?.048:.012);
   const broad=key==='sage'?.04:key==='butterhead'?.104:key==='basil'?.082:.061;
   const pts=[],tex=[],ix=[];
   const steps=wide?7:5;
   for(let k=0;k<=steps;k++){
    const t=k/steps,m=t*(1.42-.42*t);
    const w=(.028+Math.pow(Math.sin(Math.pow(t,wide?1.46:1.24)*Math.PI),wide?.39:.73))*broad*(1-r*.23);
    const reach=rad*(.05+.95*m)-(wide?.068:.025)*Math.pow(t,4)*r;
    const lift=h*(1.35*t-.35*t*t)+rad*.53*Math.sin(t*Math.PI);
    for(let d=-1;d<=1;d++){
     const y=-.108+lift+Math.abs(d)*(.25*w+.016*t*Math.sin(k*2.1+j*3+d))+.22*(d*w)*Math.sin(j*11.3);
     pts.push(x0+c*reach-s*w*d,y,z0+s*reach+c*w*d);
     tex.push(...fixtureUV(look,palette[(j+i)%3],.5+d*.48,t));
    }
    if(k){const q=k*3;for(let u=q;u<q+2;u++)ix.push(u-3,u-2,u,u-2,u+1,u);}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();
   const start=p.d.p.length/3,n=g.attributes.normal.array;
   // Front and back share a silhouette but use opposed normals.
   p.d.p.push(...pts,...pts);p.d.n.push(...n,...n.map(x=>-x));p.d.uv.push(...tex,...tex);
   p.d.ix.push(...ix.map(q=>q+start),...ix.reverse().map(q=>q+start+pts.length/3));g.dispose();
  }
 }
}
function caps(p,key){
 const pearl=key==='oyster';
 for(const [j,[x,z,s,h]] of [[-.058,.045,.099,.166],[.084,-.044,.085,.108],[-.074,-.091,.063,.081],[.072,.089,.054,.197]].entries()){
  const y=-.108;
  p.roll(x,-.102,z,.076,.024,'richEarth','y',.053,9);
  p.lathe(x,y,z,[[.028,0],[.034,h*.21],[.021,h*.78],[.028,h+.009]],'creamCloth',8);
  const hood=pearl?[[.013,-.021],[.38,-.004],[1,.22],[.92,.28],[.48,.23],[0,.16]]:
   [[.13,-.06],[.60,-.11],[.96,-.02],[1,.17],[.77,.61],[.41,.80],[0,.86]];
  const g=new T.LatheGeometry(hood.map(([r,y])=>new T.Vector2(r*s,y*s)),12);
  if(pearl)g.scale(1.32,1,.84).rotateY(j*1.3);
  p.solid(g.rotateZ(.14*Math.sin(2+j*6.83)).translate(x,y+h,z),pearl?(j%2?'alabaster':'creamCloth'):(j%2?'oak':'chestnutCap'));
  p.roll(x,y+h-.009,z,s*.39,.017,'alabaster','y',s*.67,9);
 }
}
export function botanicalModel(key,part,look){
 const p=kit(look),[skin,rim]=botany[key];
 if(part==='crop_greens'){
  if(key==='chestnut'||key==='oyster')caps(p,key);
  else greens(p,key,look);
 }else ({rack_back:cabinet,rack_post:post,rack_shelf:shelf,crop_tray:trough})[part](p,skin,rim);
 return finishBucket(p.d);
}
