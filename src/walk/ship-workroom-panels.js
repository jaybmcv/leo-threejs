import {artwork} from './ship-workroom-prints.js';
import {landscape} from './ship-workroom-landscapes.js';

const workshop=new Set(['parts','couplings','rollers','pumps','fans','pulleys','systems','spools','stock','frames','ledger','weigh']);
const orchard=new Set(['chestnut','oyster','mint','radish','sage','butterhead','basil','sorrel']);
const fibre=new Set(['folding','press','laundry','baskets','textiles','sleeves','nets','pool']);
const pi=Math.PI;
function mechanical(g,key,seed){
 const {path,rect,oval}=artwork(g);
 const base=['#17354b','#193e3f','#31304b','#492f30','#243843'][seed%5];
 const ochre=['#deb374','#ed997b','#90c8c7','#edd793'][seed%4],line='#e7e4c8';
 rect(0,0,1024,320,base);
 for(let x=0;x<1024;x+=12)rect(x,0,1,320,x%72?'#aac4c311':'#aac4c328');
 for(let z=0;z<320;z+=12)rect(0,z,1024,1,z%72?'#aac4c311':'#aac4c328');
 function wheel(x,y,r,n,kind){
  g.save();g.translate(x,y);
  for(const s of [1,.921,.838,.36,.279,.13])oval(0,0,s*r,s*r,s===1||s===.36?ochre:line,s===.36?4:1.5);
  for(let i=0;i<n;i++){
   g.rotate(pi*2/n);
   if(kind===0)oval(r*.595,0,r*.133,r*.133,ochre,2);
   else if(kind===1)path([[r*.36,0],[r*.59,-r*.12,r*.716,-r*.15,r*.79,-r*.24],[r*.66,-r*.01,r*.5,.086*r,r*.35,.076*r]],ochre,1.7);
   else path([[r*.36,-r*.062],[r*.816,-r*.105],[r*.816,r*.105],[r*.36,r*.062]],line,1.8);
   oval(.879*r,0,2.38,2.38,line);
  }
  for(let i=0;i<60;i++){g.rotate(pi/30);rect(r+5,0,i%5?5:12,1.4,line);}
  g.restore();
 }
 const mode=key==='fans'||key==='pumps'?1:key==='pulleys'||key==='rollers'?2:seed%3;
 if(key==='weigh'||key==='frames'||key==='rollers'||key==='systems'){
  // A raised side elevation of a paired belt drive.
  for(let i=0;i<2;i++){
   const x=215+574*i,y=158-12*i;
   wheel(x,y,114+9*i,8+2*i,mode);wheel(487+46*i,204,39,6,0);
   const s=i?-1:1;path([[x,32],[x+s*98,45],[x+s*277,158]],ochre,3);
   path([[x,283],[x+s*282,253]],line,2);
  }
  for(let i=0;i<13;i++)rect(447+10*i,76+12*Math.cos(i*1.7),6,31,ochre);
  return;
 }
 wheel(235,160,121,mode===1?12:mode===0?9:7,mode);
 wheel(816,160,99+seed%19,7+seed%6,(mode+1)%3);
 for(const s of [-1,1]){
  path([[37,160+112*s],[102,160+112*s],[138,160+78*s]],ochre,2);
  path([[340,160+s*66],[395,160+s*113],[607,160+s*113],[718,160+s*64]],line,1.6);
  for(let k=0;k<7;k++){
   const x=438+k*27,r=38+28*Math.sin(k*.91+seed%7)+1.3*k;
   rect(x,160+Math.min(0,s*r),17,r,k%3===0?ochre:'#60908d');
   path([[x-3,160+s*(r+6)],[x+19,160+s*(r+6)]],line,2);
  }
  for(let k=0;k<10;k++)rect(488+k*6,160+s*94,4,4,line);
 }
 for(const z of [140,151,169,180])path([[397,z],[642,z]],line,1.7);
 for(let j=0;j<32;j++)rect(964,43+j*7,j%4?11:20,1.7,ochre);
}
function fronds(g,key,seed,rand){
 const {oval,path,rect}=artwork(g),pink=key==='radish'||key==='sorrel',mushroom=key==='oyster'||key==='chestnut';
 const fill=mushroom?'#392e2b':pink?'#482637':key==='mint'?'#133846':'#143731';
 rect(0,0,1024,320,fill);
 for(let j=0;j<19;j++)oval(513,457,175+j*34,221+j*30,'#f9dfa128',1);
 const gold='#eed097',vein='#d4d487';
 function leaf(x,y,h,t,col){
  g.save();g.translate(x,y);g.rotate(t);g.scale(h/100,h/100);
  path([[0,0],[-41,-12,-30,-71,0,-100],[23,-73,51,-25,0,0]],col,0,true);
  path([[0,-2],[-2,-41,1,-63,0,-97]],gold,1.4);
  for(const sign of [-1,1])for(let i=0;i<7;i++){
   const w=(i===6?10:i===5?16:21)*sign;
   path([[0,-9-i*10],[.69*w,-16-i*10],[w,-28-i*10]],vein,.8);
  }
  g.restore();
 }
 for(let i=0;i<10;i++){
  const x=16+i*112,y=268+rand()*49;
  for(let n=0;n<4;n++)leaf(x,y,121+rand()*116,(n-1.5)*.53+rand()*.3,['#305345','#4b6b51','#396959'][n%3]);
 }
 const px=301+rand()*451;
 oval(px,140,119,119,fill);oval(px,140,118,118,gold,2);oval(px,140,105,105,gold,1.5);
 if(mushroom){
  for(const [x,y,r] of [[-40,107,48],[35,154,48],[-41,174,27]]){
   g.save();g.translate(px+x,y);
   path([[-5,0],[-1,31,-23,59,-5,62],[17,66,19,58,14,49],[8,34,7,7],[9,0]],'#e8c598',0,true);
   path([[-r,0],[-r*.94,-r*.985,r*.78,-r*.95,r,0],[r*.27,11,-.26*r,10,-r,0]],key==='oyster'?'#dfcda8':'#c27748',0,true);
   oval(0,0,r,6,'#f7d6a5');
   for(let j=-6;j<=6;j++)path([[0,-4],[j*r/6,3]],'#93503d',1);
   g.restore();
  }
 }else{
  for(let i=-1;i<=1;i++)leaf(px,203,134+i*13,.572*i,pink?'#bd6970':['#6eaa75','#87af6b','#a1b872'][i+1]);
  for(let i=-2;i<=2;i++)path([[px,201],[px+i*6,222,px+i*18,222]],gold,1.8);
 }
 for(let i=0;i<19;i++)leaf(i*58,338,62+rand()*62,rand()-.55,i%3?'#518862':'#6e9a6d');
 for(let i=0;i<63;i++)oval(rand()*1024,rand()*306,1.4,1.4,'#ffe4af99');
}
function weave(g,seed){
 const {path,rect,oval}=artwork(g),j=(seed>>>4)%3;
 const col=[['#1d3547','#97b9c8','#e3cc9f','#509a9e'],['#213936','#c9d8b8','#dda657','#64a497'],['#452e3d','#de9b8b','#f2ca93','#91657c']][j];
 rect(0,0,1024,320,col[0]);
 const sun=213+seed%572;
 oval(sun,116,85,85,col[2]);oval(sun,116,98,98,col[2],1.3);
 for(let i=0;i<64;i++)oval((seed+i*53)%1000+12,17+42*Math.sin(i*5)+i%82,1.45,1.45,'#fcebbb90');
 for(let f=0;f<4;f++){
  const dy=f*51;
  const y=x=>103+dy+63*Math.cos((x+seed*41)*.007+f*.87)+21*Math.sin(x*.014-f*.42);
  const cord=Array.from({length:131},(_,i)=>[i*8,y(i*8)]);
  path([...cord,[1040,355],[0,355]],col[0],0,true);
  for(let s=0;s<11;s++)path(cord.map(([x,z])=>[x,z+s*5]),col[1+f%3],s===1?3.6:1.2);
 }
}
export function panorama(g,key,w,h){
 let seed=17;
 for(const c of key)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 let state=seed||1234;const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 g.save();g.scale(w/1024,h/320);
 if(workshop.has(key))mechanical(g,key,seed);
 else if(orchard.has(key))fronds(g,key,seed,rand);
 else if(fibre.has(key))weave(g,seed);
 else landscape(g,key,seed,rand);
 // Pool the light a little inside the moulding and leave the outer gutter.
 const {rect}=artwork(g),shadow=g.createLinearGradient(0,0,0,320);
 for(const [at,value] of [[0,'#09121c65'],[.1,'#09121c00'],[.85,'#09121c00'],[1,'#09121c52']])shadow.addColorStop(at,value);
 rect(0,0,1024,320,shadow);
 for(let i=0;i<2417;i++)rect(1024*rand(),320*rand(),.45+rand(),.6+rand(),i%2?'#1917231c':'#fff7cf28');
 g.restore();
}
