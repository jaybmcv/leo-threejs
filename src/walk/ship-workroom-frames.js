import * as T from 'three';
import {hangings,mountedAt} from './ship-workroom-hang.js';
import {panorama} from './ship-workroom-panels.js';
import {artSheet} from './ship-workroom-prints.js';
import {workrooms} from './ship-workroom-plan.js';

// Frame rails join the existing opaque spatial batches. The art is single
// sided so a neighbouring room never sees the back of the print.
export function installPanoramas(baked,spans,sink,canvasFactory){
 const supports=new Map();
 for(const s of spans){
  if(!Object.hasOwn(hangings,s.id))continue;
  if(!supports.has(s.id))supports.set(s.id,[]);
  supports.get(s.id).push(s);
 }
 const ctx={canvasFactory,stats:{staticDraws:0}},report={ids:[],draws:0};
 if(!supports.size)return report;
 // Pack the pictures on a single 3840 x 2880 texture, with a two
 // texel inset around every plate. No network requests or per-frame painting.
 const columns=5,W=768,H=240;
 const art=artSheet(ctx,'Ship_workroom_panoramas',columns*W,Math.ceil(supports.size/columns)*H);
 if(!art)return report;
 const painter=new T.Matrix4();
 for(const [id,list] of supports){
  const fit=mountedAt(id,list);if(!fit)continue;
  const {x,z,nx,nz,y,deck,face,w}=fit,key=workrooms.get(id);
  const band=baked.bands.get(deck-1)||baked.bands.get(String(deck-1));if(!key||!band)continue;
  const {height}=fit,hw=w*.5,hh=height*.5;
  const gold=deck===2||deck===3||key==='tide'||key==='hills'||key==='meadow';
  const dark=deck===2?0x47332b:0x152e34,rim=gold?0xd2ae71:0xaab9b8,mat=gold?0xf3e5c4:0xebe7db;
  const i=report.ids.length,Y=Math.floor(i/columns)*H;
  const tile=art.print((i%columns)*W,Y,W,H,(g,tw,th)=>panorama(g,key,tw,th));
  const stamp=sink(fit,x,z);
  const point=(a,b,d)=>[x+nz*a+nx*d,y+b,z-nx*a+nz*d];
  const frame=(inset,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>point((hw-inset)*a,(hh-inset)*b,d));
  // Overlapping the backing by a few millimetres keeps thin pilot reveals
  // seated. Only the rim projects beyond the face of the picture.
  const start=face+(deck===2?.127:.078);
  let prev=frame(0,face-.009);
  for(const [offset,d,k] of [[0,-.021,dark],[.018,.004,rim],[.037,.004,dark],[.043,.001,rim],[.083,-.006,mat],[.094,-.014,dark]]){
   const next=frame(offset,start+d);
   for(let j=0;j<4;j++){const q=(j+1)%4;stamp([prev[j],prev[q],next[q],next[j]],k);}
   prev=next;
  }
  if(hangings[id][5]){
   // Return the title backing to the wall. The original lettering sits in
   // front of it with a narrow reveal between title and illustration.
   const top=hh+.532,base=hh+.056,front=(deck===2?.166:.117)-.006;
   const box=d=>[[-hw,base],[hw,base],[hw,top],[-hw,top]].map(([u,v])=>point(u,v,d));
   const a=box(front),b=box(face-.009);
   stamp(a,dark);
   for(let j=0;j<4;j++){const q=(j+1)%4;stamp([a[q],a[j],b[j],b[q]],j%2?dark:rim);}
  }
  painter.makeRotationY(Math.atan2(nx,nz));painter.setPosition(x,y,z);
  art.face({band,m:painter},[0,0,start-.014],w-.187,height-.187,tile,1);
  report.ids.push(id);
 }
 art.finish();report.draws=ctx.stats.staticDraws;return report;
}
