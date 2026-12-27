// Deck 5 · the teaching bay. The compact ship retains the seats, plain
// desks and solid outside wall. Its print goes into the existing phone
// wayfinding draw after boarding, without the desktop fixture batches.
import {roomEnamel} from './room-enamel.js';
import {EAR_CLASSROOM,workrooms} from './ship-workroom-plan.js';
import {mountedAt} from './ship-workroom-hang.js';
import {panorama} from './ship-workroom-panels.js';
import {consultationCaption,consultationPanel} from './ship-consultation-prints.js';

function* windowMount(shop,room){
 // Use the original hanging plan, including its clearance checks.
 const fit=mountedAt(room.id,[{
  name:'V2_glass_wall',a:room.polygon[0],b:room.polygon[1],
  lo:room.y,hi:room.y+room.height,depth:.1,deck:room.deck
 }]);
 if(!fit)return;
 const {x,y,z,face,w,height,nx,nz}=fit;
 const wall=shop.face((u,v,d)=>[x+nz*u+nx*d,y+v,z-nx*u+nz*d]);
 // A flush mount leaves the phone's near plane in front of the glass
 // even with the walker against the wall. Keep the desktop mat width.
 const corners=(i,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[(w/2-i)*a,(height/2-i)*b,face+d]);
 let back=corners(0,-.002);
 for(const [inset,d,colour] of [[0,.01,'ink'],[.023,.013,'ink'],[.035,.013,'enamel'],[.044,.011,'ink'],[.084,.008,'paper'],[.094,.007,'ink']]){
  const front=corners(inset,d);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   wall.polygon(colour,[back[i],back[j],front[j],front[i]]);
  }
  back=front;
 }
 yield;

 // Print the same ungraded forest, seed, crop and orientation as the
 // desktop workroom. Use six small, overlapping samples of that one
 // canvas. The overlap feeds the mip filter on both sides of every join.
 const paper=document.createElement('canvas');
 paper.width=768;paper.height=240;
 panorama(paper.getContext('2d',{willReadFrequently:true}),workrooms.get(room.id),768,240);
 yield;
 const dx=(w-.187)/2,dy=(height-.187)/3;
 const sx=(768-4)/2/480,sy=(240-4)/3/112;
 for(let row=0;row<3;row++){
  for(let col=0;col<2;col++){
   const u=col*32,v=row*8;
   const block=shop.sheet(g=>{
    g.drawImage(paper,2+(480*col-u)*sx,2+(112*row-v)*sy,512*sx,128*sy,0,0,512,128);
   });
   wall.rect(block(u,v,480,112),dx*(col-1),dy*(.5-row),dx*col,dy*(1.5-row),face+.007);
  }
  yield;
 }
}

// On the seated side the stock panel is a metre wide and faces -X.
// Match the diagram and reverse placard used on the desktop desks. A
// shallow tilt clamp and foot span the actual gap below each screen.
function* displays(shop,room){
 const key=workrooms.get(room.id),glass=[];
 for(let row=0;row<2;row++){
  const crop=shop.sheet(g=>{
   g.scale(512/768,240/408);g.translate(0,-row*112*408/240);
   consultationPanel(g,key);
  });
  glass.push(crop(1,8*row,510,120));
  yield;
 }
 const title=shop.sheet(g=>{
  g.scale(512/768,128/208);consultationCaption(g,key);
 })(1,1,510,126);
 // Same centres as the two solid P4 desks, measured in the room
 // frame. Keep the screen face just outside the native blue insert.
 for(const offset of [2.1,-3.7]){
  const front=shop.face((u,v,d)=>shop.point(u-3,v+1.18,offset-.26+d));
  const back=shop.face((u,v,d)=>shop.point(-u-3,v+1.18,offset-.26-d));
  function casework(face,tone){
   face.pressing(tone,[[-.50,-.28,.041],[.50,-.28,.041],[.53,-.25,.041],[.53,.25,.041],
    [.50,.28,.041],[-.50,.28,.041],[-.53,.25,.041],[-.53,-.25,.041]],0);
   face.rect('flight',-.485,.263,.485,.269,.042);
   face.rect('ink',-.478,-.269,.478,-.255,.042);
   face.rect('teal',-.415,-.266,-.36,-.257,.043);
   for(const x of [-.512,.512]){
    for(const y of [-.223,.223])face.rect('enamel',x-.006,y-.006,x+.006,y+.006,.042);
   }
  }
  casework(front,'ink');
  for(let j=0;j<2;j++)front.rect(glass[j],-.496,-.248*j,.496,.248*(1-j),.043);
  casework(back,'ocean');
  back.rect('ink',-.47,-.175,.47,.112,.044);
  back.rect(title,-.458,-.157,.458,.094,.046);
  for(let i=0;i<12;i++)back.rect('ink',-.354+.06*i,.154,-.307+.06*i,.207,.043);
  // Close both sides of the clamp even when seen level from a seat.
  for(const side of [front,back]){
   side.pressing('sky',[[-.126,-.33,.033],[.126,-.33,.033],[.08,-.266,.033],[-.08,-.266,.033]],0);
   side.pressing('ink',[[-.204,-.356,.105],[.204,-.356,.105],[.187,-.322,.076],[-.187,-.322,.076]],0);
   side.rect('enamel',-.163,-.343,.163,-.337,.097);
  }
  yield;
 }
}

export function* phoneClassroomSteps(rooms,bands){
 const room=rooms.find(r=>r.id===EAR_CLASSROOM);
 if(!room)return [];
 const shop=roomEnamel(room,bands,true,['ink','enamel','paper','sky','flight','teal','ocean']);
 if(!shop)return [];
 yield* windowMount(shop,room);
 yield* displays(shop,room);
 return shop.finish().map(page=>({...page,printed:true}));
}
