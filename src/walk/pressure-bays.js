import {roomEnamel} from './room-enamel.js';
import {lockLabels} from './pressure-lettering.js';

// The six housings in areas.js. Local x runs across the aisle. On the
// length axis the nearest pair is 12 m towards the main entrance.
// Do not infer chamber ownership from the word "airlock" in a mesh name:
// the emergency and freight locks have different passages and signals.
export function pressureBays(rooms,bands,compact=false){
 const room=rooms.find(r=>r.id==='d02-airlock-3');
 if(!room)return [];
 const shop=roomEnamel(room,bands,compact,['ink','ocean','sky','paper','lavender','teal','frost','opal','key','flight','orange','lit']);
 if(!shop)return [];
 const {action,id}=lockLabels(shop.sheet);
 for(let row=0;row<3;row++)for(const bank of [-1,1]){
  const z=12-row*14,x=bank*10,index=row*2+(bank+1)/2;
  // One reading order from either approach. Only the number moves to
  // the leading edge. Lettering and the drawing always face out.
  const side=shop.upright(x-bank*4,z,-bank,0);
  const a=3.34*bank,b=.42*bank;
  side.rect('lavender',-4.46,1.025,4.46,1.21,.027);
  side.rect('ink',-4.46,1.16,4.46,1.235,.034);
  side.rect('ink',a-1.09,1.15,a+1.09,2.87,.045);
  side.rect('sky',a-1.04,2.785,a+1.04,2.831,.047);
  side.rect(id[index],a-.928,1.312,a+.928,2.71,.055);
  side.rect('teal',a-.84,1.164,a+.84,1.237,.058);
  side.rect('lavender',b-1.96,1.305,b+1.96,2.18,.024);
  side.polygon('ink',[[b-1.98,1.396,.041],[b+1.82,1.396,.041],
   [b+1.98,1.557,.041],[b+1.98,2.487,.041],[b-1.83,2.487,.041],[b-1.98,2.337,.041]]);
  side.rect(action[row],b-1.79,1.494,b+1.79,2.386,.048);
  for(const hand of [-1,1]){
   const end=shop.upright(x,z+hand*4.51,0,hand);
   // The original pressure header is 500 mm high, clear below at
   // 2.40 m. Its inside face is the back of the return, not the far wall.
   end.rect('ink',-1.74,2.404,1.74,2.891,.014);
   end.rect(id[index],-1.22,2.431,-.651,2.856,.019);
   end.rect('teal',-.565,2.46,-.535,2.83,.019);
   end.rect(action[row],-.431,2.431,1.272,2.856,.019);
   for(const s of [-1,1]){
    const m=s*1.488;
    end.rect('ocean',m-.15,2.443,m+.15,2.848,.021);
    end.rect('teal',m-.115,2.541,m+.115,2.776,.023);
    end.rect('frost',m-.098,2.622,m+.098,2.763,.025);
   }
  }
 }
 return shop.finish();
}
