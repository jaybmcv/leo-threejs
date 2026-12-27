import {linenClasses} from './linen-counter.js';
import {fonts,paint} from '../album.js';

// A linen chute and a dispenser for the ties on the bundles.
// Both faces sit behind the protective edge of the dado.
export function linenWalls(shop,tags){
 const lettering=shop.sheet(titles);
 chute(shop.upright(-2,3.65,1,0),lettering,tags);
 ties(shop.upright(2,3.65,-1,0),lettering,tags);
}

function chute({rect,polygon},titles,guides){
 const corner=(k,y,d,e)=>polygon(k,[[-.721,y,d],[.715,y,d],[.78,y+.07,e],[-.786,y+.07,e]]);
 rect('lavender',-.841,1.155,.791,1.997,.059);
 rect('key',-.788,1.205,.792,2.046,.078);
 rect('ocean',-.773,1.229,.777,2.031,.08);
 rect('porcelain',-.751,1.243,.749,1.981,.084);
 rect(titles(3,2,505,60),-.645,1.818,.64,2.012,.09);
 rect('ink',-.656,1.327,.667,1.775,.095);
 rect('lavender',-.636,1.339,.641,1.753,.099);
 rect('sky',-.642,1.671,.649,1.756,.103);
 rect('key',-.61,1.383,.607,1.692,.11);
 // The flap tilts into the opening, above a scooped lower lip.
 polygon('ocean',[[-.581,1.467,.132],[.576,1.467,.132],[.576,1.68,.113],[-.581,1.68,.113]]);
 // Keep both ink layers on the same tilted plane as the note. The lower
 // edge lifts away from the chute.
 rect(guides.drop,-.207,1.513,-.074,1.659,.131);
 const paper=(k,l,r,b,t,offset=.144)=>{
  const corner=(x,y,u,v)=>[.044+x-.056*y,1.600+y+.056*x,offset-.034*y,u,v];
  polygon(k,[corner(l,b,0,0),corner(r,b,1,0),corner(r,t,1,1),corner(l,t,0,1)]);
 };
 polygon('sand',[[-.054,1.489,.137],[.169,1.502,.137],[.158,1.686,.131],[-.065,1.673,.131]]);
 paper('paper',-.11,.11,-.097,.081,.14);
 paper(guides.pocket,-.065,.066,-.025,.077);
 paper(guides.reminder,-.104,.104,-.087,-.036);
 rect('key',-.247,1.706,.247,1.75,.114);
 for(const a of [-.733,.65]){
  rect('ink',a,1.584,a+.083,1.787,.108);
  rect('sky',a+.017,1.598,a+.069,1.718,.111);
  rect('flight',a+.031,1.612,a+.044,1.671,.113);
 }
 corner('ink',1.219,.126,.12);
 corner('sky',1.243,.128,.123);
 rect('paper',-.651,1.274,.603,1.292,.134);
 // The end of a ticket is still caught in the hinge.
 polygon('ink',[[.307,1.343,.139],[.477,1.305,.142],[.52,1.493,.118],[.353,1.505,.117]]);
 polygon('sand',[[.317,1.351,.144],[.471,1.319,.145],[.509,1.49,.122],[.355,1.497,.123]]);
 polygon('porcelain',[[.32,1.351,.145],[.394,1.409,.147],[.34,1.433,.145]]);
}

function ties({rect,polygon},titles,tags){
 rect('lavender',-.872,1.342,.799,1.993,.06);
 rect('key',-.834,1.39,.835,2.036,.068);
 rect('flight',-.819,1.409,.815,2.015,.072);
 rect(titles(3,65,505,60),-.796,1.822,.792,1.991,.078);
 rect('ink',-.79,1.489,.792,1.793,.082);
 for(let k=0;k<3;k++){
  const x=(k-1)*.512;
  rect('flight',x-.238,1.503,x+.236,1.778,.09);
  rect(tags.wide[k],x-.214,1.632,x+.17,1.715,.098);
  rect('key',x-.198,1.536,x+.194,1.613,.101);
  rect('sky',x+.127,1.557,x+.163,1.608,.104);
  const left=x-.094,right=x+.063,y=[1.447,1.354,1.145][k];
  polygon('key',[[left-.008,y,.115],[right+.016,y+.026,.115],[right+.011,1.59,.118],[left-.007,1.59,.118]]);
  polygon(linenClasses[k].strap,[[left,y+.012,.119],[right+.008,y+.036,.119],[right,1.588,.121],[left+.002,1.588,.121]]);
  // A roller keeps the loose ends against the knives. Only the
  // middle strip has reached the line at the cutter.
  rect('ink',left-.006,1.569,right+.009,1.6,.124);
  rect('sky',left-.004,1.577,right+.006,1.596,.128);
  rect('flight',left+.001,1.592,right,1.597,.131);
  if(k===0)polygon('ocean',[[left,1.46,.127],[right+.007,1.484,.127],[left+.012,1.51,.127]]);
  if(k===1){
   rect('clay',left+.012,1.554,right-.014,1.567,.128);
   for(const i of [0,1,2])rect('clay',left+.021+i*.042,1.437,left+.042+i*.042,1.448,.128);
   polygon('paper',[[right-.053,1.383,.13],[right+.007,1.39,.13],[right+.001,1.451,.13]]);
  }
  if(k===2){
   rect('mint',left+.01,1.172,left+.042,1.568,.126);
   polygon('ocean',[[left,1.16,.122],[right,1.183,.123],[right+.002,1.207,.125]]);
  }
 }
}

function titles(g){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
 g.fillStyle=paint.paper;g.font='900 60px '+fonts.title;g.textAlign='center';
 g.fillText('USED LINEN',255,53,470);
 g.fillText('LINEN TIES',255,116,442);
}
