import {linenClasses} from './linen-counter.js';
import {fonts,paint} from '../album.js';

// A linen chute and a dispenser for the ties on the bundles.
// Both faces sit behind the protective edge of the dado.
export function linenWalls(shop,tags){
 // Along a side wall the horizontal squeeze chooses the mip level
 // for both axes. Give each legend a tall, narrow cell. Across the
 // room it still occupies the same rectangle on the steel.
 const first=shop.inset ? labelCell(returnLabel,112,288,4) : labelCell(returnLabel,0,256,4);
 // The inset page scales its 512 units of artwork into 384 pixels.
 const second=shop.inset ? labelCell(bandLabel,64,384,2) : labelCell(bandLabel,256,256,2);
 const page=shop.sheet(g=>{
  ground(g);
  first.print(g);
  if(!shop.inset)second.print(g);
 });
 const side=shop.inset?.(g=>{ground(g);second.print(g);});
 const opening=first.crop(page),bands=second.crop(side||page);
 chute(shop.upright(-2,3.65,1,0),opening,tags,!!side);
 ties(shop.upright(2,3.65,-1,0),bands,tags);
}

function chute({rect,polygon},title,guides,compact){
 const corner=(k,y,d,e)=>polygon(k,[[-.721,y,d],[.715,y,d],[.78,y+.07,e],[-.786,y+.07,e]]);
 // The same cast leans toward the hall on opposite walls.
 rect('lavender',-.805,1.155,.775,2.131,.059);
 rect('key',-.788,1.205,.792,2.18,.078);
 rect('ocean',-.773,1.229,.777,2.165,.08);
 rect('porcelain',-.751,1.243,.749,2.141,.084);
 rect(title,-.751,1.808,.749,2.141,.09);
 rect('ink',-.656,1.327,.667,1.775,.095);
 rect('lavender',-.636,1.339,.641,1.753,.099);
 rect('sky',-.642,1.671,.649,1.756,.103);
 rect('key',-.61,1.383,.607,1.692,.11);
 // The flap tilts into the opening, above a scooped lower lip.
 polygon('ocean',[[-.581,1.467,.132],[.576,1.467,.132],[.576,1.68,.113],[-.581,1.68,.113]]);
 // Keep the gap beside the loose note. Across a phone screen the
 // three turns need more space, so open the diagram to the left.
 if(compact)rect(guides.drop,-.261,1.501,-.102,1.677,.131);
 else rect(guides.drop,-.213,1.525,-.102,1.65,.131);
 const paper=(k,l,r,b,t,offset=.144)=>{
  const corner=(x,y,u,v)=>[.053+x-.056*y,1.600+y+.056*x,offset-.034*y,u,v];
  polygon(k,[corner(l,b,0,0),corner(r,b,1,0),corner(r,t,1,1),corner(l,t,0,1)]);
 };
 // Set the diagram a thumb's width away from the swinging edge
 // of the paper. Both still fit when standing against the chute.
 paper('sand',-.108,.116,-.100,.08,.134);
 paper('paper',-.112,.107,-.091,.081,.14);
 paper(guides.pocket,-.065,.066,-.025,.077);
 paper(guides.reminder,-.107,.102,-.084,-.032);
 rect('key',-.247,1.706,.247,1.75,.114);
 for(const a of [-.733,.65]){
  rect('ink',a,1.584,a+.083,1.787,.108);
  rect('sky',a+.017,1.598,a+.069,1.718,.111);
  rect('flight',a+.031,1.612,a+.044,1.671,.113);
 }
 corner('ink',1.219,.126,.12);
 corner('sky',1.243,.128,.123);
 rect('paper',-.651,1.274,.603,1.292,.134);
 // A loose end is caught in the hinge. Ink the visible edge.
 polygon('ink',[[.282,1.336,.14],[.468,1.293,.142],[.521,1.393,.131],[.321,1.393,.131]]);
 polygon('sand',[[.299,1.345,.144],[.46,1.308,.145],[.502,1.384,.134],[.327,1.384,.134]]);
 polygon('porcelain',[[.3,1.346,.147],[.368,1.331,.147],[.324,1.375,.14]]);
}

function ties({rect,polygon},title,tags){
 rect('lavender',-.818,1.342,.851,2.137,.06);
 rect('key',-.834,1.39,.835,2.18,.068);
 rect('flight',-.819,1.409,.815,2.159,.072);
 rect(title,-.796,1.816,.792,2.149,.078);
 rect('ink',-.79,1.489,.792,1.793,.082);
 for(let k=0;k<3;k++){
  const x=(k-1)*.512;
  rect('flight',x-.238,1.503,x+.236,1.778,.09);
  rect(tags.number[k],x-.095,1.631,x+.095,1.731,.098);
  rect('key',x-.198,1.536,x+.194,1.613,.101);
  rect('sky',x+.127,1.557,x+.163,1.608,.104);
  const left=x-.094,right=x+.063,y=[1.447,1.354,1.145][k];
  // All three cast onto the face just below the knife. The two
  // longer ties cross the lower lip and pick up again on the wall.
  // The drop is three times the distance along the wall, like the case.
  const a=left-.008,b=right+.016;
  if(k===0){
   polygon('lavender',[[a+.016,y-.048,.095],[b+.016,y-.022,.095],
    [b+.016,1.53,.095],[a+.016,1.53,.095]]);
  }else{
   rect('lavender',a+.016,1.39,b+.016,1.53,.095);
   polygon('lavender',[[a+.024,y-.072,.057],[b+.024,y-.046,.057],
    [b+.024,1.36,.057],[a+.024,1.36,.057]]);
  }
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

// Give edge-on lettering the full height of a phone layer. Keep
// the desktop's two rows exactly where they are on the wide sheet.
function ground(g){
 g.fillStyle=paint.key;g.fillRect(0,0,512,128);
}
function labelCell(draw,x,width,y){
 const s=width/512;
 return {
  print(g){
   g.save();
   g.translate(x,0);g.scale(s,2);
   draw(g);
   g.restore();
  },
  crop(page){return page(x+3*s,y,505*s,120);}
 };
}
function word(g,s,x,y,w){
 g.save();
 g.fillStyle=paint.paper;g.font='900 50px '+fonts.title;g.textAlign='center';
 g.scale(1.6,1);
 g.fillText(s,x,y,w);
 g.restore();
}
function returnLabel(g){
 word(g,'RETURN',204,49,196);
 g.fillStyle=paint.mint;
 g.beginPath();g.moveTo(65,7);g.lineTo(99,7);
 g.lineTo(99,22);g.lineTo(129,22);g.lineTo(82,44);
 g.lineTo(35,22);g.lineTo(65,22);g.fill();
 g.fillRect(34,49,96,7);
}
function bandLabel(g){
 word(g,'BANDS',107,48,188);
 for(const [i,c] of linenClasses.entries()){
  g.fillStyle=paint[c.face];
  g.fillRect(357+i*50,7,36,25+i*11);
 }
}
