import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {linenShelves} from './service-jars.js';
import {headerFeet,headerLegs} from './light-sources.js';
import {fixtureStops} from './album-kit.js';
import {line,enamel} from './liner-type.js';
const categories=['Linen service','Wash room','Parcel collection','Cultivation','Orbital studies','Quiet Social'];
function plaques(){
 const c=document.createElement('canvas');c.width=1024;c.height=2048;const ctx=c.getContext('2d');
 for(let i=0;i<6;i++){const y=i*200;ctx.save();ctx.translate(0,y);enamel(ctx,1024,200);line(ctx,['HOUSEKEEPING   /   LINEN','RESIDENT SERVICES','RESIDENT SERVICES','CONTROLLED ENVIRONMENT','VOYAGE EXHIBITIONS','FORWARD OBSERVATION LOUNGE'][i],512,54,880,29,{track:.10});line(ctx,categories[i],512,119,870,63,{display:true});ctx.restore();}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function printArt(variation){
 const c=document.createElement('canvas');c.width=768;c.height=560;const g=c.getContext('2d');
 const base=['#142f38','#37363b','#19383b'][variation];g.fillStyle=base;g.fillRect(0,0,768,560);
 g.strokeStyle='#779792';g.lineWidth=1;for(let x=40;x<740;x+=32){g.beginPath();g.moveTo(x,45);g.lineTo(x,429);g.stroke()}for(let y=45;y<430;y+=32){g.beginPath();g.moveTo(40,y);g.lineTo(728,y);g.stroke()}
 let seed=317+variation*64;const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
 for(let i=0;i<135;i++){const a=random()*675+45,b=random()*365+55;g.fillStyle=i%5?'#a9c1b9':'#e4c795';g.beginPath();g.arc(a,b,random()*1.5+.5,0,7);g.fill()}
 g.save();g.translate(350,240);g.rotate([-.25,.21,-.38][variation]);for(let i=0;i<6;i++){g.strokeStyle=i%2?'#8baba4':'#c69e65';g.lineWidth=i%2?2:3;g.beginPath();g.ellipse(0,0,68+i*42,42+i*17,variation*.18-.3,0,7);g.stroke();let a=i*1.66+variation*.74;g.beginPath();g.arc(Math.cos(a)*(68+i*42),Math.sin(a)*(42+i*17),5+i*.45,0,7);g.fillStyle='#f0d9ac';g.fill()}g.restore();
 g.fillStyle='#e9ddc6';g.fillRect(0,437,768,123);line(g,['Orbital Resonance','Transfer Windows','Transit of Mars'][variation],34,482,690,41,{display:true,ink:'#1d373b',align:'left'});line(g,'DECK 16    /    STUDENT EXHIBITION    /    PLATE 0'+(variation+1),36,531,690,16,{track:.05,ink:'#495a55',align:'left'});const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
export function dressServiceRooms(baked,layout,colliders){
 const texture=plaques(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.12}),print=new T.MeshStandardMaterial({map:texture,roughness:.7}),artMats=[0,1,2].map(i=>new T.MeshStandardMaterial({map:printArt(i),roughness:.82})),cells=new Map(),stats={serviceRooms:0,exhibitionRooms:0,plates:0};
 const unit=new T.BoxGeometry(1,1,1).toNonIndexed(),cyl=new T.CylinderGeometry(.5,.5,1,10).toNonIndexed(),Q=new T.Quaternion(),V=new T.Vector3(),M=new T.Matrix4(),C=new T.Color(),S=new T.Vector3();
 function place(r){const d=r.door;if(!d?.outward||!r.center||!r.polygon?.length)return;const n=d.outward,u=[n[1],-n[0]],cx=r.center[0],cz=r.center[2],base=r.center[1];const bounds=r.polygon.map(([x,z])=>[(x-cx)*u[0]+(z-cz)*u[1],(x-cx)*n[0]+(z-cz)*n[1]]);const back=Math.min(...bounds.map(p=>p[1])),lo=Math.min(...bounds.map(p=>p[0])),hi=Math.max(...bounds.map(p=>p[0])),yaw=Math.atan2(n[0],n[1]);const k=[r.deck,Math.floor(cx/32),Math.floor(cz/32)].join('/');let g=cells.get(k);if(!g){g={d:r.deck,bins:[[],[],[],[],[]]};cells.set(k,g)}
 function part(source,x,y,z,w,h,depth,col,bin=0){const f=source.clone();V.set(cx+x*u[0]+(back+z)*n[0],base+y,cz+x*u[1]+(back+z)*n[1]);Q.setFromAxisAngle(T.Object3D.DEFAULT_UP,yaw);M.compose(V,Q,S.set(w,h,depth));f.applyMatrix4(M);if(!bin){const v=f.attributes.position.count,a=new Float32Array(v*3);C.set(col);for(let i=0;i<a.length;i+=3)C.toArray(a,i);f.setAttribute('color',new T.BufferAttribute(a,3))}g.bins[bin].push(f)}
 const box=(...a)=>part(unit,...a),jar=(...a)=>part(cyl,...a);
 const tile=(x,y,z,w,h,idx)=>{box(x,y,z-.025,w+.075,h+.065,.05,0x887952);const pl=new T.PlaneGeometry(1,1).toNonIndexed(),uv=pl.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-(200*idx+200*(1-uv.getY(i)))/2048);part(pl,x,y,z+.005,w,h,1,0,1);pl.dispose();stats.plates++};
 if(r.id==='observation-lounge'){
  const doorDepth=(d.center[0]-cx)*n[0]+(d.center[2]-cz)*n[1]-back;
  tile(d.width/2+2.50,2.50,doorDepth+.13,3.72,.74,5);
  // The face is centred at 2.70 m and is 600 mm tall. Seat each
  // bracket under its lower edge, clear of the type on both sides.
  const feet=[];
  for(const [xw,wz] of headerFeet){
   const t=(xw-cx)*u[0]+(wz-cz)*u[1],z=(xw-cx)*n[0]+(wz-cz)*n[1]-back;
   for(const [w,depth,lo,hi,tint] of headerLegs)box(t,(lo+hi)/2,z,w,hi-lo,depth,tint);
   feet.push([xw,base,wz]);
  }
  fixtureStops(colliders,'Lounge_sign_posts',feet);
  return;
 }
 if(/exhibition gallery/i.test(r.name)){const spread=Math.min(5,(hi-lo)*.23);for(let j=0;j<3;j++){let x=(j-1)*spread;box(x,1.67,.13,2.65,1.99,.16,0x584631);box(x,1.67,.223,2.52,1.86,.034,0xe3d3ad);const pl=new T.PlaneGeometry(1,1).toNonIndexed();part(pl,x,1.67,.247,2.41,1.76,1,0,2+j);pl.dispose();box(x,.55,.10,2.45,.042,.16,0x8d764e);}stats.exhibitionRooms++;return}
 const kind=/parcel/i.test(r.name)?2:/laundry/i.test(r.name)?1:0;
 // A shallow, wall-mounted supply rack fits above/alongside the original lower cabinet.
 const w=Math.min(1.15,(hi-lo)*.36),x=(lo+hi)/2;
 const levels=r.name==='Linen'?linenShelves:[1.25,1.65,2.05];
 const bottom=levels[0]-.115,top=levels[2]+.215,mid=(top+bottom)/2;
 tile(x,levels[2]+.26,.18,Math.max(.18,w-.10),.24,kind);
 box(x,mid,.108,w,top-bottom-.05,.09,0x455650);
 for(const a of [-1,1])box(x+a*w*.47,mid,.18,.03,top-bottom,.12,0xb5b8a6);
 for(const y of levels)box(x,y,.27,w,.043,.32,0x879590);
 for(let j=0;j<2;j++){const y=levels[j]+.035;
 if(kind===2){for(let i=0;i<3;i++){let dx=x+(i-1)*w*.29;box(dx,y+.11,.25,w*.25,.21,.24,i%2?0x936c47:0xbf976d);box(dx,y+.112,.373,w*.075,.18,.008,0xdfceab);}}
 else{for(let i=0;i<3;i++){const dx=x-w*.23;box(dx,y+.042+i*.064,.25,w*.40,.062,.25,i%2?0xd9dbcf:0xaebfb4);box(dx,y+.042+i*.064,.382,w*.30,.013,.012,0x8fa49e)}for(let i=0;i<2;i++){let dx=x+w*(.08+i*.20);jar(dx,y+.11,.26,.13,.2,.13,i===0?0x708b80:0xe2dbb5);jar(dx,y+.23,.26,.08,.05,.08,0x384f51);box(dx,y+.11,.328,.067,.075,.005,0xece2c9);}}}
 stats.serviceRooms++;
 }
 for(const r of layout.rooms){if(r.deck>=6&&r.deck<=15&&/^(Wing housekeeping|Laundry|Linen|Parcels)$/i.test(r.name)||/student exhibition gallery/i.test(r.name)||r.id==='observation-lounge')place(r)}
 for(const g of cells.values()){const band=baked.bands.get(g.d-1)||baked.bands.get(String(g.d-1));if(!band)continue;for(let i=0;i<g.bins.length;i++){const geo=g.bins[i];if(!geo.length)continue;const merged=mergeGeometries(geo);for(const a of geo)a.dispose();const o=new T.Mesh(merged,[mat,print,...artMats][i]);o.name='Desktop_service_displays';o.userData.fixtureFinish=true;band.add(o)}}unit.dispose();cyl.dispose();return stats;
}
