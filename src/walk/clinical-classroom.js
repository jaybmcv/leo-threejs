// Deck 5 · the teaching bay. The compact ship retains the seats, plain
// desks and solid outside wall. Its print goes into the existing phone
// wayfinding draw after boarding, without the desktop fixture batches.
import {roomEnamel} from './room-enamel.js';
import {EAR_CLASSROOM,workrooms} from './ship-workroom-plan.js';
import {mountedAt} from './ship-workroom-hang.js';
import {panorama} from './ship-workroom-panels.js';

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

export function* phoneClassroomSteps(rooms,bands){
 const room=rooms.find(r=>r.id===EAR_CLASSROOM);
 if(!room)return [];
 const shop=roomEnamel(room,bands,true,['ink','enamel','paper']);
 if(!shop)return [];
 yield* windowMount(shop,room);
 return shop.finish().map(page=>({...page,printed:true}));
}
