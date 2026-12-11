import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {pathLights} from './atrium-meadow.js';
import {WELCOME_COURT} from '../v2/atrium-lobby-park.js';

const tau=2*Math.PI;
function canvas(w,h=w){
 const c=walkCanvas();c.width=w;c.height=h;return c.getContext('2d');
}
function map(g,name,repeat=false){
 const t=new T.CanvasTexture(g.canvas);t.name='Atrium / '+name;
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t;
}
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}

// End matched, bookmatched veneers. The mitre, bevel, fibre and grain are all
// in board coordinates so the joins remain sharp even next to the brasswork.
export function marquetry(){
 const g=canvas(1024),rand=seeded(29021),H=128;
 for(let s=0;s<2;s++){
  const slope=s?-.56:.56;
  for(let i=-3;i<10;i++){
   g.save();g.translate(s*512,(s?512*.56:0)+H*i);
   g.transform(1,slope,0,1,0,0);
   g.beginPath();g.rect(0,0,512,H);g.clip();
   const value=28+rand()*10,wood=g.createLinearGradient(0,0,0,H);
   for(const [t,l] of [[0,16],[.013,value+7],[.025,value],[.4,value+2],[.84,value],[.984,value-2],[1,16]])wood.addColorStop(t,'hsl('+(23+rand()*3)+', 39%, '+l+'%)');
   g.fillStyle=wood;g.fillRect(-1,-2,514,H+4);
   const bend=(rand()-.5)*26;
   for(let j=0;j<155;j++){
    const y=rand()*H,k=rand()-.5,r=rand()*23;
    g.beginPath();g.moveTo(-2,y);
    g.bezierCurveTo(103+r,y+3*k,238+r,y+bend+11*k,514,y+12*k);
    g.strokeStyle=k>0?'rgba(255,216,154,.095)':'rgba(38,11,3,.13)';g.lineWidth=.25+rand()*1.45;g.stroke();
   }
   g.fillStyle='rgba(44,22,9,.6)';g.fillRect(0,0,1.25,H);g.fillRect(510.75,0,1.25,H);g.restore();
  }
 }
 return map(g,'matched walnut chevrons',true);
}

// An enamel cartouche. All the fine radial strokes are mip-filtered together.
export function compass(){
 const g=canvas(1024),rand=seeded(8902);g.translate(512,512);
 const ring=(r,w,c)=>{g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=w;g.strokeStyle=c;g.stroke();};
 const path=(pts,c)=>{g.beginPath();for(const p of pts)g.lineTo(...p);g.closePath();g.fillStyle=c;g.fill();};
 const blue=g.createRadialGradient(-145,-200,10,0,0,415);
 blue.addColorStop(0,'#335468');blue.addColorStop(1,'#122736');
 g.fillStyle=blue;g.beginPath();g.arc(0,0,395,0,tau);g.fill();
 for(let i=0;i<6000;i++){
  const x=rand()*780-390,y=rand()*780-390;if(x*x+y*y<391**2){g.fillStyle='rgba(255,242,192,.08)';g.fillRect(x,y,1+rand()*2,1);}
 }
 const gold='#ecbf70',high='#ffdf9a',low='#a87437';
 for(const [r,w,c] of [[493,5,low],[488,4,high],[449,4,gold],[391,10,low],[392,5,high],[370,2,gold],[266,2,low],[180,2,gold],[87,5,low]])ring(r,w,c);
 for(let i=0;i<96;i++){
  g.save();g.rotate(tau*i/96);
  const major=i%12===0,mid=i%3===0;
  g.fillStyle=major?high:gold;g.fillRect(mid?-2:-1,mid?328:348,mid?4:2,mid?35:16);
  if(major){
   path([[0,413],[10,448],[0,487],[-10,448]],gold);
   path([[0,413],[10,448],[0,487]],low);
   g.fillStyle=high;g.beginPath();g.arc(0,448,4,0,tau);g.fill();
  }
  g.restore();
 }
 for(const [n,l,w] of [[8,196,25],[4,268,41],[4,380,63]])for(let i=0;i<n;i++){
  g.save();g.rotate(tau*(i+(l===380?0:.5))/n);
  path([[0,l+6],[-w-5,52],[0,0],[w+5,52]],'#4c321a');
  path([[0,l],[-w,52],[0,0]],high);path([[0,l],[w,52],[0,0]],low);
  path([[0,l],[0,l-35],[w-6,54],[w,52]],gold);g.restore();
 }
 ring(37,9,gold);ring(25,16,'#152d37');ring(9,18,high);
 return map(g,'eight point compass');
}

// One small light field for the real plan. R is remaining light, G is the
// pool at a lamp or plinth, B is foliage density. Black voids opt out of the
// treatment, including the rest of Deck 6 which shares the same paving mesh.
export function plazaLightField(d,parts){
 const g=canvas(2048,1024),rand=seeded(835);
 g.fillStyle='#000';g.fillRect(0,0,2048,1024);g.scale(8,8);g.translate(128,64);
 g.beginPath();for(const p of d.atrium.outline)g.lineTo(...p);g.closePath();
 g.fillStyle='#f90000';g.fill();g.clip();
 function pool(x,z,rx,rz,alpha,channel='0,0,0',yaw=0){
  g.save();g.translate(x,z);g.rotate(-yaw);g.scale(rx,rz);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  for(const [r,q] of [[0,1],[.32,.9],[.65,.37],[1,0]])grad.addColorStop(r,'rgba('+channel+','+q*alpha+')');
  if(channel!=='0,0,0')g.globalCompositeOperation='lighter';
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
 const canopy=(x,z,r)=>{
  pool(x,z,r*1.4,r,.26,'0,0,255');
  for(let k=0;k<90;k++){
   const a=rand()*tau,s=Math.sqrt(rand()),w=(.09+rand()*.24)*r;
   pool(x+r*s*Math.cos(a),z+r*s*Math.sin(a)*.81,w,w*.8,.46,'0,0,255');
  }
 };
 for(const p of parts){
  const [x,,z]=p.at,[w,,h]=p.size;
  if(p.room==='atrium6-lobby'&&/^(directory_base|counter_body|sofa_plinth)$/.test(p.part)){
   // A band of close contact under long bases, with a trace of the toe light.
   for(let j=-2;j<=2;j++){
    pool(x+w*.205*j,z,w*.23,h*.84,.49);
    if(p.part!=='sofa_plinth')pool(x+w*.19*j,z,w*.31,h*1.5,.26,'0,255,0');
   }
  }
  if(p.part==='p6_tree_trunk'){canopy(x+.6,z+.88,Math.abs(z)<6?2.45:3.05);pool(x,z,1.7,1.65,.76);continue;}
  if(p.part==='p6_stall_canopy'){
   pool(x+.45,z+.72,w*.97,h*1.11,.38);pool(x,z-1.35,w*.58,1.25,.56,'0,255,0');continue;
  }
  if(p.part==='p6_reflection_lamp_stem'){pool(x,z,2.4,2.4,.6,'0,255,0');continue;}
  if(!/^(garden_planter|counter_body|kitchen_base|p6_stall_post|seat_pedestal|sofa_plinth|table_pedestal|p6_exhibition_plinth|directory_base|plant_pot|p6_sign_post)$/.test(p.part))continue;
  pool(x,z,.52+w*.99,.55+h*.99,.58,'0,0,0',p.yaw);
  pool(x,z,.22+w*.74,.22+h*.75,.68,'0,0,0',p.yaw);
  if(p.part==='garden_planter')pool(x,z,w*1.15,h*1.35,.83,'0,255,0');
 }
 for(const [x,z] of pathLights()){
  pool(x,z,.27,.27,.84);pool(x,z,1.69,1.69,.97,'0,255,0');
 }
 const {x,z}=WELCOME_COURT;pool(x,z,3,3,.86);pool(x,z,3.45,3.45,.9,'0,255,0');
 for(let i=0;i<4;i++){
  const a=tau*(i+.5)/4,lx=x+5.3*Math.cos(a),lz=z+5.3*Math.sin(a);
  pool(lx,lz,.49,.49,.78);pool(lx,lz,2.7,2.7,.95,'0,255,0');
 }
 const t=map(g,'promenade illumination');t.colorSpace=T.NoColorSpace;t.anisotropy=2;t.flipY=false;
 return t;
}
