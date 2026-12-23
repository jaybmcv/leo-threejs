// Panoramic screenprints. The silhouettes are generated once on the desktop
// art atlas. Deliberately keep these independent of camera position and time.
import {artwork} from './ship-workroom-prints.js';

const palettes=[
 ['#234352','#d38862','#ffd99b','#ffedc0','#dc8966','#ab5746','#753c37','#392e37','#221e2b'],
 ['#2b405b','#7295a4','#ebd8b4','#fff4d7','#8eb0b8','#567b8a','#34546c','#22384c','#182838'],
 ['#12374c','#487688','#e8ab72','#ffe5aa','#cf8656','#a35235','#633637','#3c2937','#142636'],
 ['#0b3541','#257172','#f6bd78','#ffeda0','#bcb263','#629172','#32695c','#204746','#182f39'],
 ['#4e3f68','#bc747b','#ffce8d','#fff0b0','#ce7366','#955568','#61445a','#45354d','#27243b'],
 ['#122943','#2e5673','#75b4b2','#fff0d2','#5b8f9a','#346d80','#25516a','#193951','#0d2334']
];
const ice=new Set(['polar','freezer','hills','air','sterile']);
const dunes=new Set(['basecamp','instruments','fieldpacks','survey','priority','optics','turbine','shuttleWheel','airlock','emergency','baggage','consolidate','mailbags','trunks','spares']);
const trees=new Set(['tide','hills','meadow','medical','rounds','handover','heart','eye','ear','water']);
function shuttle(g,x,y,s,cream,shadow){
 const {path,rect}=artwork(g);g.save();g.translate(x,y);g.scale(s,s);g.rotate(-.143);
 path([[-210,10],[-76,-1],[-97,-30],[-76,-29],[-11,-5],[44,-6],[97,-7,116,4,137,13],[61,20],[-109,18]],cream,0,true);
 path([[-142,10],[-27,12],[66,10],[28,23],[-130,25]],shadow,0,true);
 path([[22,3],[-11,9],[-121,42],[-39,41],[89,8]],cream,0,true);
 path([[71,-1],[90,0],[108,8],[74,7]],shadow,0,true);
 for(let j=0;j<10;j++)rect(-57+j*11,-1,6,4,shadow);
 path([[-120,15],[-686,76],[-120,21]],'#ffebb8',0,true);
 path([[-123,25],[-492,74]],'#ffdd92',1.8);
 g.restore();
}
function ridge(x,i,k){
 const u=x*.00791+i*6.23+k*.171;
 return Math.cos(u)*18+Math.sin(u*2.77)*9+Math.sin(u*5.92)*3.6+
  Math.cos(u*11.82)*1.96+Math.sin(u*25+.83)*1.52+Math.cos(u*78.97)*.88;
}
export function landscape(g,key,seed,rand){
 const {path,rect,oval}=artwork(g),air=dunes.has(key),forest=trees.has(key);
 const k=ice.has(key)?1:key==='tide'?5:key==='meadow'?4:forest?3:air?[0,2,4][seed%3]:[1,2,3,5][seed%4];
 const ink=palettes[k],sky=g.createLinearGradient(0,0,0,185);
 sky.addColorStop(0,ink[0]);sky.addColorStop(.63,ink[1]);sky.addColorStop(1,ink[2]);
 rect(0,0,1024,320,sky);
 for(let i=0;i<217;i++)oval(rand()*1024,rand()*111,.26+rand(),.31+rand(),'#ffffff77');
 const x=rand()>.5?726+rand()*137:166+rand()*174,y=104+33*rand(),radius=34+34*rand();
 for(let j=8;j>0;j--)oval(x,y,radius+5*j,radius+5*j,'#ffde8e08');
 oval(x,y,radius,radius,ink[3]);oval(x,y,radius+14,radius+14,'#ffe8b765',1);
 if(air){
  oval(519,391,717,357,'#f5dba37d',.85,-.095);
  oval(519,403,731,357,'#f5dba380',.65,-.095);
  oval(x>500?196:830,61,15,15,'#ffe5b0c0');
 }else for(let j=0;j<13;j++){
  const tx=rand()*1024,ty=28+rand()*102;
  path([[tx,ty],[tx+43,ty-4],[tx+62,ty-2],[tx+78,ty-4],[tx+154,ty+1]],'#ffedce54',0,true);
 }
 const shore=key==='tide'||key==='water'||key==='hills'||key==='sterile'||key==='rounds';
 for(let j=0;j<5;j++){
  const height=t=>151+28*j+ridge(t,j,seed)*(j===0?1.5:1)+15*Math.sin(t*.008+j);
  const line=Array.from({length:344},(_,i)=>[3*i,height(3*i)]);
  path([...line,[1028,324],[-4,324]],ink[4+j],0,true);
  if(j<2)for(let i=0;i<22;i++){
   const tx=rand()*1024,h=height(tx);
   path([[tx,h+.6],[tx-12,h+16],[tx+3,h+8],[tx+4,h+26],[tx+17,h+25]],'#fff7da20',0,true);
  }
  if(j===1&&air)shuttle(g,x<500?704:437,72+rand()*28,.46+rand()*.23,ink[3],ink[0]);
  if((forest||ice.has(key))&&j>=2){
   for(let i=0;i<148;i++){
    const u=rand()*1024,v=height(u)+5,h=7+Math.pow(rand(),4)*(j===4?71:22);
    for(let n=0;n<3;n++){
     const w=h*(.12+n*.038);
     path([[u-w,v-.39*h+n*.195*h],[u,v-h+n*.186*h],[u+w,v-.39*h+n*.195*h]],ink[4+j],0,true);
    }
   }
  }
  if(shore&&j===2){
   const sea=g.createLinearGradient(0,217,0,287);sea.addColorStop(0,ink[1]);sea.addColorStop(1,ink[6]);rect(0,217,1024,90,sea);
   for(let i=0;i<124;i++)rect(x+(rand()-.5)*168,218+rand()*72,rand()*24+6,1.6,ink[3]+'82');
   for(let i=0;i<106;i++)rect(rand()*1024,217+rand()*65,rand()*85+6,.72,'#fff9d54e');
  }
 }
 if(!air)for(let j=0;j<6;j++){
  const a=(x>500?254:652)+rand()*85,b=57+rand()*45;
  path([[a,b],[a+6,b-2,a+10,b+4],[a+13,b-2,a+21,b-4]],ink[7],1.69);
 }
}
