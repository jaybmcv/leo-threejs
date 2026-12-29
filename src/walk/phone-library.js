import {drawEquipmentTile} from './ship-fixture-swatches.js';
import {readingFields} from './library-blotter.js';
import {Box3,Vector3} from 'three';
import {readingRail} from './ship-salon-joinery.js';
import {stackClearance,stackHeading,stackTickets} from './ship-library-fittings.js';
import {bandOf} from './collision.js';
import {readingLampStops} from './library-watch.js';
import {roomEnamel} from './room-enamel.js';
import {fittings} from './light-sources.js';

const library='d16-library-2';
const swatches=['ink','cedar','walnut','brass','key','opal','warmPool','oak','pine','ocean','weft','lavender','mint','custard'];

// The phone keeps the original shelf and desk shells. Register this
// small set of returns in the existing deck print, only after boarding.
export function* phoneLibrarySteps(rooms,bands,colliders,framing,merged){
 const room=rooms.find(r=>r.id===library);
 if(!room)return [];
 const press=roomEnamel(room,bands,true,swatches,{},true);
 if(!press)return [];
 const {reader}=fittings;
 const leaves=pagePrint(press);
 const felt=readingFields('pine','custard','lavender','weft',true);
 // The first table is at local (-16, 8) in the two banks of four.
 // Keep every offset in the room frame, even after a deck rotation.
 const [[firstX,firstZ]]=reader.centres,lights=[],chairs=[];
 const seat=librarySeatMaterial(bands.get(bandOf(room.y+.25)),merged);
 for(const [x,z] of reader.centres){
  const u=x-firstX-16,v=z-firstZ+8;
  const [a,,b]=press.point(v,0,-u);
  lights.push([a,b]);
  const page=local(press,u,v);
  writingTable(page,felt);
  openBook(page,leaves);
  for(const lamp of reader.lamps)banker(page,lamp);
  yield;
  readingOpal(page,reader.bar);
  yield;
  if(seat)for(const dx of [-1,1])for(const side of [-1,1]){
   const xx=u+dx,zz=v+side*1.25;
   bentChair(press,xx,zz,side);
   const box=new Box3();
   for(const p of [-.39,.39])for(const q of [-.36,.47]){
    box.expandByPoint(new Vector3(...press.point(zz+q*side,0,-xx-p)));
   }
   box.max.y+=1.105;
   chairs.push(box);
   yield;
  }
 }

 // One subject on both faces of each case, in the order of the
 // desktop letters. The arches and stops already use these centres.
 const stacks=[],headings=[];
 for(let i=0;i<10;i+=2){
  const panel=press.sheet(g=>{
   for(const j of [0,1]){
    g.save();g.translate(0,4+j*64);g.scale(1/3,1/3);
    stackHeading(g,i+j);
    g.restore();
   }
  });
  for(const j of [0,1])headings.push(panel(1,4+j*64,510,56));
  yield;
 }
 const cards={slips:[],cloth:[]};
 for(let row=0;row<4;row++){
  const page=press.sheet(g=>stackTickets(g,row));
  for(let k=0;k<3;k++){
   cards.slips.push(page(k*168+7,3,158,106));
   cards.cloth.push(page(k*168+86,120,0,0));
  }
  yield;
 }
 for(let row=0;row<2;row++){
  for(let col=0;col<5;col++){
   const x=(col-2)*9,z=-7-row*5;
   stacks.push(press.point(z,0,-x));
   const at=local(press,x,z),i=row*5+col;
   bookcase(at,headings[i]);
   cardRack(at,cards,i);
   yield;
  }
 }
 const pages=press.finish().map(page=>({...page,printed:true}));
 // If a small device cannot fit the prints, there is no lamp to hit.
 pages[0].onPrint=()=>{
  readingLampStops(colliders,lights,room.y,room.frame.yaw);
  if(framing)stackClearance(framing,stacks,room.frame.yaw);
  if(seat){
   turnChairs(seat,room.frame);
   framing?.row(chairs);
  }
 };
 return pages;
}

// X follows the long edge of a table. The room faces along -Z.
function local(press,x,z){
 const at=(u,v,w)=>press.point(z+w,v,-x-u);
 const front=press.face(at);
 const top=press.face((u,v,d)=>at(u,d,-v));
 function box(key,x,y,z,w,h,l){
  const a=x-w*.5,b=x+w*.5,c=y-h*.5,d=y+h*.5;
  front.pressing(key,[[a,c,z+l*.5],[b,c,z+l*.5],[b,d,z+l*.5],[a,d,z+l*.5]],z-l*.5);
  front.rect(key,a,c,b,d,z-l*.5);
 }
 const end=press.face((u,v,d)=>at(d,v,-u));
 return {front,top,box,end};
}

// Slide the end aprons around the prepared legs. Return the wood and
// the brass lip to the plane occupied by the book covers and flask.
function writingTable({front,top,box},felt){
 const {top:h}=fittings.reader;
 for(const s of [-1,1]){
  const x=s*1.35;
  box('walnut',x,.405,0,.226,.746,1.06);
  box('cedar',x,.061,0,.272,.091,1.108);
  for(const side of [-1,1]){
   front.rect('brass',x-.014,.109,x+.014,.719,.532*side);
   front.rect('key',x-.062,.036,x+.062,.064,.556*side);
  }
 }
 const X=1.708,Z=.758;
 // Keep a single face under the reading lights. The prepared worktop
 // is as little as 6 mm below the top. Do not layer decals over it.
 top.rect('walnut',-X,-Z,X,Z,.71);
 for(const s of [-1,1]){
  for(const [l,u,r,t,k] of [
   [-X,s*.656,X,s*Z,'walnut'],[s*1.584,-.656,s*X,.656,'walnut'],
   [-1.584,s*.6495,1.584,s*.656,'brass'],[s*1.5755,-.6495,s*1.584,.6495,'brass']])
   top.rect(k,l,u,r,t,h);
  for(const [a,b,k] of [[.71,.724,'walnut'],[.724,.743,'cedar'],[.743,h,'walnut']]){
   front.rect(k,-X,a,X,b,s*Z);
   front.polygon(k,[[s*X,a,-Z],[s*X,b,-Z],[s*X,b,Z],[s*X,a,Z]]);
  }
 }
 for(const [poly,ink] of felt)top.polygon(ink,poly.map(([x,z])=>[x,-z,h]));
}
// The same two illustrations as the desktop reading desk. Keep the
// coloured tabs, the closed books and the pencil at their own angles.
// Borrow the unused part of the swatch row, leaving the case labels
// and the number of phone layers unchanged.
function pagePrint(press){
 const crop=press.inset(g=>{
  for(const [i,k] of ['folio','skyPage','nocturne'].entries()){
   g.save();
   g.translate(16+i*168,4);
   g.scale(144/192,120/192);
   drawEquipmentTile(g,192,k);
   g.restore();
  }
 });
 return [0,1,2].map(i=>crop(17+i*168,5,142,118));
}
function openBook({front},leaves){
 const border=[[0,0],[1,0],[1,1],[0,1]];
 // Open_book_page in areas.tableBooks inclines fifty milliradians
 // away from the gutter. The paper rises at its spine on both sides.
 for(const s of [-1,1]){
  const c=Math.cos(-s*.05),r=Math.sin(-s*.05);
  front.polygon(leaves[s<0?0:1],border.map(([u,v])=>{
   const a=.242*(u-.5);
   return [.55+s*.128+c*a-r*.014,.868+r*a+c*.014,-.15+(.5-v)*.323,u,v];
  }));
 }
 const c=Math.cos(.22),r=Math.sin(.22);
 front.polygon(leaves[2],border.map(([u,v])=>{
  const a=.20*(u-.5),b=.144*(.5-v);
  return [-.95+c*a+r*b,.992,.15-r*a+c*b,u,v];
 }));
}
// The rolled shade gives a dark back and a single mint glint, even
// when it is only a few pixels above the row of books in the aisle.
function banker({front,box,end},x){
 const hood=[[1.138,-.111]];
 for(let i=-5;i<=5;i++){
  const a=i*Math.PI/10;
  hood.push([1.162+.111*Math.cos(a),.111*Math.sin(a)]);
 }
 hood.push([1.138,.111]);
 for(let i=1;i<hood.length;i++){
  const p=hood[i-1],q=hood[i];
  front.polygon(i<=3?'weft':i===9?'mint':'pine',
   [[x-.218,...p],[x+.218,...p],[x+.218,...q],[x-.218,...q]]);
 }
 const oval=(y,r)=>Array.from({length:12},(_,i)=>{
  const a=Math.PI*i/6;
  return [x+Math.cos(a)*r,y,r*Math.sin(a)];
 });
 const base=oval(fittings.reader.top,.118),lip=oval(.863,.13),rim=oval(.875,.113),neck=oval(.921,.025);
 for(const [a,b,stock] of [[base,lip,'cedar'],[lip,rim,'oak'],[rim,neck,'cedar']]){
  for(let i=0;i<12;i++){
   const j=(i+1)%12;
   front.polygon(stock,[a[i],a[j],b[j],b[i]]);
  }
 }
 box('oak',x,1.005,0,.033,.192,.033);
 box('cedar',x,1.127,0,.444,.022,.228);
 const h=fittings.reader.height;
 box('opal',x,(1.116+h)*.5,0,.428,1.116-h,.219);
 for(const side of [-1,1]){
  front.polygon('pine',hood.map(p=>[x+side*.218,...p]));
  for(const [r,d,k] of [[.034,.229,'weft'],[.018,.241,'oak']]){
   end.pressing(k,Array.from({length:8},(_,i)=>{
    const angle=Math.PI*i/4;
    return [r*Math.cos(angle),1.206+r*Math.sin(angle),x+side*d];
   }),x+side*.217);
  }
  // Join the base to both pivots with a bent brass strap.
  const arm=[[0,1.043],[.166,1.063],[.236,1.111],[.236,1.211],
             [.222,1.211],[.218,1.12],[.164,1.078],[0,1.058]];
  for(let j=0;j<3;j++)front.polygon('cedar',[arm[j],arm[j+1],arm[6-j],arm[7-j]]
   .map(([a,b])=>[x+side*a,b,.008]));
 }
}

// Eight pendants, centred on the same stems and brass caps as study()
// in ship-library-fittings. The lens is the register for readingRug().
function readingOpal({front,top,box},h){
 const glass=[[-1.195,h+.034],[-1.137,h-.087],[1.137,h-.087],[1.195,h+.034],
              [1.195,h+.053],[-1.195,h+.053]];
 front.pressing('opal',glass.map(([x,y])=>[x,y,.128]),-.128);
 front.polygon('opal',glass.map(([x,y])=>[x,y,-.128]));
 box('cedar',0,h+.082,0,2.464,.092,.295);
 top.rect('warmPool',-1.134,-.062,1.134,.062,h-.09);
 for(const u of [-.77,.77]){
  box('walnut',u,3.037,0,.037,.528,.037);
  box('brass',u,3.253,0,.123,.092,.116);
 }
 // Each band folds under the opal. Its upper ends disappear into
 // the copper cap. Omit the narrow back of each fold inside the glass.
 for(let i=-3;i<=3;i++){
  const x=.27*i;
  front.rect('walnut',x-.011,h-.091,x+.011,h+.046,.131);
  front.rect('walnut',x-.011,h-.091,x+.011,h+.046,-.131);
  top.rect('walnut',x-.011,-.131,x+.011,.131,h-.092);
 }
 // The small fan is open between two bows. The wall brackets
 // pass behind the cap with the same gap on either side.
 for(const r of [.149,.255]){
  const bow=(j,d)=>[Math.cos(Math.PI*j/10)*d,h+.116+Math.sin(Math.PI*j/10)*d,0];
  for(let j=0;j<10;j++)front.polygon('cedar',[
   bow(j,r-.013),bow(j,r+.013),bow(j+1,r+.013),bow(j+1,r-.013)]);
 }
}

// These two G6 bands still contain the original backs, pads and seams.
// The source triangles and baked collision stay intact. A blank stock,
// changed case count or different payload keeps the original model.
export function librarySeatMaterial(band,merged){
 const name='Walk_finish_10|0|0|0';
 if(!band?.traverse||!merged)return null;
 const seatCount=fittings.reader.centres.length*4;
 let pads=0,backs=0;
 const sources=new Set();
 band.traverse(o=>{
  if(!o.userData?.bandMerged||o.material?.name!==name)return;
  for(const r of o.geometry?.userData?.preparedRanges||[]){
   if(r.patchOwner!==library+'|source')continue;
   if(r.name==='Seat')pads++;
   else if(r.name==='Back')backs++;
   else if(r.name!=='Polish_tailored_seam')continue;
   sources.add(o.uuid);
  }
 });
 if(pads!==seatCount||backs!==seatCount)return null;
 for(const o of merged.children){
  const m=o.material?.[0];
  if(!o.isMesh||o.name!=='V2_low_deck_merged_'+name||m?.name!==name||
     !m.isMeshStandardMaterial||!m.vertexColors||m.map)continue;
  if([...sources].every(id=>o.userData?.sources?.includes(id)))return m;
 }
 return null;
}

// Copying a complete merged deck index would retain every other room's
// data after first upload. Cut only the two plain upholstery dyes, in
// the 32 seat envelopes, in the original draw. There is no discard in
// the fragment path and the near and far plates remain the same mesh.
function turnChairs(m,{origin,yaw}){
 const before=m.onBeforeCompile,key=m.customProgramCacheKey(),f=a=>a.toFixed(6);
 const c=f(Math.cos(yaw)),s=f(Math.sin(yaw));
 const cut=`
 #ifdef USE_COLOR
  vec3 deskSeat=position-vec3(${origin.map(f).join(',')});
  if(deskSeat.y>.37&&deskSeat.y<1.18){
   vec2 q=mat2(${c},${s},${f(-Math.sin(yaw))},${c})*deskSeat.xz;
   if(q.x> -17.35&&q.x<21.35&&q.y>6.385&&q.y<14.615){
    vec2 seat=abs(mod(q+vec2(22.,-5.5),vec2(12.,5.))-vec2(6.,2.5));
    vec3 dye=color.rgb*255.;
    if(all(lessThan(abs(seat-vec2(1.,1.25)),vec2(.35,.365)))&&
       (all(lessThan(abs(dye-vec3(34,59,47)),vec3(.51)))||
        all(lessThan(abs(dye-vec3(91,116,99)),vec3(.51)))))gl_Position=vec4(2.,2.,2.,1.);
   }
  }
 #endif`;
 m.customProgramCacheKey=()=>key+'-reader-'+origin.join(',')+':'+yaw;
 m.onBeforeCompile=function(shader,r){
  before.call(this,shader,r);
  const point='#include <project_vertex>';
  shader.vertexShader=shader.vertexShader.replace(point,point+cut);
 };
 m.needsUpdate=true;
}

// A common rail curve keeps the open arch the same height as on the
// desktop. Keep the four original beech legs and roll the lower welt
// over their square shoulders. The pad bears at the seat's old height.
function bentChair(press,x,z,s){
 const {polygon}=press.face((u,v,d)=>press.point(z+s*d,v,-x-s*u));
 const band=(fill,a,b)=>{
  for(let i=1;i<a.length;i++)polygon(fill,[a[i-1],a[i],b[i],b[i-1]]);
 };
 const ring=(y,r,shape=1)=>{
  const p=v=>Math.sign(v)*Math.pow(Math.abs(v),shape)*r;
  return Array.from({length:17},(_,i)=>[p(Math.sin(Math.PI*i/8)),y,p(Math.cos(Math.PI*i/8))]);
 };
 const heel=ring(.384,.351,.58),welt=ring(.447,.351,.58),roll=ring(.458,.351,.58);
 const cushion=ring(.54,.312,.86);
 polygon('walnut',heel.slice(0,-1));
 band('key',heel,welt);band('cedar',welt,roll);band('pine',roll,cushion);
 polygon('ocean',cushion.slice(0,-1));
 const rail=(t,u)=>Array.from({length:11},(_,i)=>readingRail((i-5)*.212,t,u).toArray());
 const rim=[rail(0,.041),rail(.135,.049),rail(.761,.049),rail(.823,.049),
            rail(1,.026),rail(1,-.042),rail(.68,-.066),rail(0,-.036)];
 for(const [i,k] of ['walnut','pine','cedar','walnut','walnut','key','ocean','walnut'].entries())
  band(k,rim[i],rim[(i+1)%rim.length]);
 for(const sign of [-1,1]){
  polygon('walnut',rim.map(row=>row[sign===-1?0:10]));
  const u=sign*.25;
  // A tapered upright bites into the lower edge of the rail.
  const legs=[[u-.032,.429,.25],[u+.032,.429,.25],[u+.031*sign+.032,.902,.308],[u+.031*sign-.032,.902,.308]];
  const far=legs.map(([a,b,c])=>[a,b,c-.054]);
  band('walnut',legs.concat([legs[0]]),far.concat([far[0]]));
  polygon('walnut',legs);polygon('walnut',far);
  for(const [r,d,k] of [[.033,.052,'key'],[.017,.058,'brass']]){
   const a=sign*.808;
   polygon(k,Array.from({length:6},(_,i)=>{
    const w=r*Math.cos(i*Math.PI/3);
    return [Math.sin(a)*(.381+d)+Math.cos(a)*w,.922+r*Math.sin(i*Math.PI/3),
            .033+Math.cos(a)*(.381+d)-Math.sin(a)*w];
   }));
  }
 }
}

// The two banks in areas.shelfBooks end at or inside ±2.32 m.
// A pair of bent bookends flanks the original subject plaque on
// each end of a case. The middle rail always carries the subject.
// Reference and return slips move between shelves as on desktop.
function cardRack({end},cards,index){
 for(const side of [-1,1]){
  for(const bank of [-1,1]){
   const subject=side===bank;
   const row=subject?1:(index+(bank<0?1:0))%3;
   const ticket=subject?index:bank<0?10:11;
   // Cloth numbers of the end boards in the desktop stack.
   const dye=side>0?(subject?8:[10,5,4][row]):(subject?0:[3,3,11][row]);
   const cx=-bank*.379,y=.3+row*.88+.052;
   const w=subject?.235:.197,h=subject?.397:.339;
   const x=side*2.35;
   end.pressing('brass',[[cx-w,y,x],[cx+w,y,x],[cx+w,y+h,x],[cx-w,y+h,x]],side*2.329);
   const page=(cell,a,b,step)=>end.rect(cell,cx-side*a,y+h*.5-b,cx+side*a,y+h*.5+b,x+side*step);
   page(cards.cloth[dye],w-.006,h*.5-.006,.003);
   const width=subject?.202:.148;
   page(cards.slips[ticket],width,width*(106/158),.006);
  }
 }
}

// Sleeve the four posts and the three shelves. The original books,
// inventory tickets and end plaques keep their faces. Return the dark
// backing through the gap between the two rows of bindings.
function bookcase({front,top,box},title){
 box('walnut',0,.155,0,4.889,.219,1.546);
 box('brass',0,.055,0,4.921,.077,1.574);
 box('key',0,1.437,0,4.68,2.259,.076);
 box('walnut',0,2.782,0,5.052,.444,1.732);
 box('brass',0,3.018,0,5.066,.049,1.761);
 for(const s of [-1,1]){
  // The short central stile also carries the old subject plaque.
  box('walnut',s*2.422,1.446,0,.165,2.239,.207);
  for(const u of [-1,1]){
   const x=u*2.405;
   box('walnut',x,1.496,s*.75,.184,2.925,.176);
   front.rect('brass',x-.029,.141,x+.029,2.77,s*.842);
   box('cedar',x,2.883,s*.757,.234,.223,.238);
  }
  front.rect('brass',-2.267,2.585,2.267,2.993,s*.871);
  front.rect(title,-2.22*s,2.604,2.22*s,2.974,s*.877);
 }
 for(let row=0;row<3;row++){
  const y=.3+.88*row;
  box('walnut',0,y,0,5.012,.106,1.654);
  for(const s of [-1,1]){
   front.rect('brass',-2.317,y-.051,2.317,y-.033,s*.831);
   const lip=row===2?2.567:y+.832;
   front.rect('warmPool',-2.31,lip-.032,2.31,lip,s*.753);
   top.rect('opal',-2.31,s*.672,2.31,s*.753,lip-.032);
  }
 }
}
