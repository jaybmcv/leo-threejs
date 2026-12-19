import * as T from 'three';
import {albumKit} from './album-kit.js';
import {portal} from './light-sources.js';

// At the lip of the opening into garden A. The board hangs immediately
// below the middle leaf. The long end shoes meet the intact liner.
export function welcomeRail(layout){
 const room=layout.rooms.find(r=>r.id==='d02-arrival-1');
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 white.needsUpdate=true;
 const {box,finish}=albumKit(room.y,white);
 const {x,y,z,halfX:w,halfZ:d,split}=portal;
 box(x,y+.085,z,2*w+.29,.134,2*d+.46,'key',.04);
 box(x,y+.019,z,2*w,.049,2*d,'opal');
 for(const s of [-1,1]){
  box(x,y,z+s*split,2*w+.14,.039,.112,'ink');
  box(x,y+.019,z+s*(d+.16),2*w+.43,.151,.32,'ocean',.031,true);
  box(x,y-.06,z+s*(d+.16),1.29,.031,.123,'teal');
 }
 const mesh=finish();mesh.name='Welcome / triple opal';
 return mesh;
}
