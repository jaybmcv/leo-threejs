import * as T from 'three';
import {appendBox,boundsFor,bucket,finishBucket} from './ship-fixture-geometry.js';
import {guideOwner} from './ship-interior-finish.js';

// Use the actual prepared wall run. A number of rooms have been shortened
// relative to the plan and some partitions have been glazed since authoring.
export function loungePrints({bands,layout,finishForRoom,mat,stats}){
 const url=typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-panorama.webp'];
 if(!url)return;
 const rooms=new Map(layout.rooms.filter(r=>['reading','waiting'].includes(r.launchD?.kind)&&!r.openPlan).map(r=>[r.id,r]));
 const atlas=new T.TextureLoader().load(url);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
 const print=new T.MeshBasicMaterial({name:'Voyage / panoramic prints',map:atlas,toneMapped:false});
 const hung=stats.panoramas=[];
 for(const band of bands.values()){
  const frames=bucket(),pictures=bucket(),seen=new Set();
  for(const o of band.children){
   if(!o.isMesh||o.isInstancedMesh||!o.material||o.material.transparent||Array.isArray(o.material))continue;
   for(const run of o.geometry.userData.preparedRanges||[]){
    if(run.name!=='V2_glass_wall')continue;
    const room=rooms.get(guideOwner(run));if(!room)continue;
    const b=boundsFor(o.geometry,3*run.start,3*run.count),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
    const along=s.x>s.z,span=Math.max(s.x,s.z);
    if(s.y<3.1||span<5.8||Math.min(s.x,s.z)>.18)continue;
    const [dx,,dz]=room.door.center,[u,v]=room.door.outward;
    const depth=(dx-c.x)*u+(dz-c.z)*v;
    if(depth<2)continue;
    const end=along?Math.abs(v)>.9:Math.abs(u)>.9;
    const nx=along?0:Math.sign(dx-c.x),nz=along?Math.sign(dz-c.z):0;
    if((!nx&&!nz)||(!end&&span<11))continue;
    const key=[room.id,along,Math.round((along?c.z:c.x)*5)].join('/');
    if(seen.has(key))continue;seen.add(key);
    const look=finishForRoom(room.id,room.deck),base=room.deck===5?2:room.deck===2?0:1;
    const yaw=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(nx,nz));
    const offsets=end||span<18?[0]:[-.236,.236];
    for(const [j,x0] of offsets.entries()){
     const w=end?Math.min(9.55,span-1.38):3.96,h=end?Math.min(w/5.9,1.56):1.47;
     const row=end?base:(base+1+(j+(nx+nz>0?1:0))%2)%3;
     const cy=room.y+(end?1.382:1.837),offset=(room.deck===2?.146:.058);
     const at=(x,y,z)=>[c.x+nz*(x0*span+x)+nx*(offset+z),cy+y,c.z-nx*(x0*span+x)+nz*(offset+z)];
     const box=(w,h,d,x,y,z,skin,r=.005)=>appendBox(frames,[w,h,d],at(x,y,z),look,skin,yaw,r);
     box(w+.168,h+.168,offset+.024,0,0,-offset/2+.012,'walnut',.014);
     box(w+.114,h+.114,.028,0,0,.032,'brass');
     box(w+.047,h+.047,.014,0,0,.051,'graphite');
     box(w+.024,h+.024,.012,0,0,.059,'brass',.003);
     const i=pictures.p.length/3,scale=Math.min(.495,w/h/12.6);
     const focus=end?.5:[.332,.726,.49][row];
     for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pictures.p.push(...at(x*w/2,y*h/2,.066));pictures.n.push(nx,0,nz);
      pictures.uv.push(T.MathUtils.clamp(focus,scale+.002,.998-scale)+scale*x,1-(row+.5-y*.47)/3);
     }
     pictures.ix.push(i,i+1,i+2,i,i+2,i+3);
     if(!end){
      box(.16,.172,.105,0,h/2+.225,-.018,'walnut');
      box(.05,.05,.236,0,h/2+.217,.108,'brass');
      box(1.345,.083,.109,0,h/2+.21,.228,'brass',.016);
      box(1.305,.022,.088,0,h/2+.168,.227,'opal');
     }
     hung.push({room:room.id,at:at(0,0,0),nx,nz,w,h,row,end});
    }
   }
  }
  for(const [dst,material,name] of [[frames,mat,'Gallery joinery'],[pictures,print,'Voyage panoramas']]){
   if(!dst.ix.length)continue;
   const mesh=new T.Mesh(finishBucket(dst),material);mesh.name=name;mesh.userData={noCollide:true,fixtureFinish:true};band.add(mesh);
  }
 }
}
