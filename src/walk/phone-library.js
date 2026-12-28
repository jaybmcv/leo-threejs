import {stackClearance,stackHeading} from './ship-library-fittings.js';
import {readingLampStops} from './library-watch.js';
import {roomEnamel} from './room-enamel.js';
import {fittings} from './light-sources.js';

const library='d16-library-2';
const swatches=['ink','cedar','walnut','brass','key','opal','warmPool','oak'];

// The phone keeps the original shelf and desk shells. Register this
// small set of returns in the existing deck print, only after boarding.
export function* phoneLibrarySteps(rooms,bands,colliders,framing){
 const room=rooms.find(r=>r.id===library);
 if(!room)return [];
 const press=roomEnamel(room,bands,true,swatches);
 if(!press)return [];
 const {reader}=fittings;
 // The first table is at local (-16, 8) in the two banks of four.
 // Keep every offset in the room frame, even after a deck rotation.
 const [[firstX,firstZ]]=reader.centres,lights=[];
 for(const [x,z] of reader.centres){
  const u=x-firstX-16,v=z-firstZ+8;
  const [a,,b]=press.point(v,0,-u);
  lights.push([a,b]);
  const page=local(press,u,v);
  readingOpal(page,reader.bar);
  yield;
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
 for(let row=0;row<2;row++){
  for(let col=0;col<5;col++){
   const x=(col-2)*9,z=-7-row*5;
   stacks.push(press.point(z,0,-x));
   bookcase(local(press,x,z),headings[row*5+col]);
   yield;
  }
 }
 const pages=press.finish().map(page=>({...page,printed:true}));
 // If a small device cannot fit the prints, there is no lamp to hit.
 pages[0].onPrint=()=>{
  readingLampStops(colliders,lights,room.y,room.frame.yaw);
  if(framing)stackClearance(framing,stacks,room.frame.yaw);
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
 return {front,top,box};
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
