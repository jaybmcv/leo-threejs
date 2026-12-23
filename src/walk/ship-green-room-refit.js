import * as T from 'three';
import {passageAxis} from '../plan/desktop-passage-plan.js';
import plan from '../plan/desktop-passage-data.json' with {type:'json'};
// The stage loop, curtain fabric and dressing-room artwork are live actors.
// Prepared walls and backing pieces already follow the passage change.
export function fitGreenRoomArt(scene){
 const room=scene.getObjectByName('Green_Room'),spec=plan.rooms.find(r=>r.id==='d05-shelter-8');if(!room||!spec||room.userData.desktopPassageArt)return 0;
 room.userData.desktopPassageArt=true;room.updateWorldMatrix(true,true);const {b,cut}=spec,P=new T.Vector3(),inv=new T.Matrix4();let count=0;
 room.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,stage=o.name==='Green_room_stage_loop';inv.copy(o.matrixWorld).invert();
  for(let i=0;i<p.count;i++){P.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const x=P.x,z=P.z;
   P.x=passageAxis(x,b[0],b[1],cut[0],cut[1]);P.z=passageAxis(z,b[2],b[3],cut[2],cut[3]);
   // Allow for the bezel thickness. Prepared solid instances move rigidly
   // at their centres, while the authored face was only 5 mm in front.
   if(x<69.5)P.x+=stage?.115:.095;
   if(x>120.56)P.x-=.12;if(z>37.72)P.z-=.10;
   P.applyMatrix4(inv);p.setXYZ(i,P.x,P.y,P.z);
  }p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();count++;});
 return count;
}
