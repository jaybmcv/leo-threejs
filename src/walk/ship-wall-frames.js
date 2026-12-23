/* Fit sections to the actual band triangles. The prepared producer clips wall faces
 * around door leaves, hull prototypes and deck bands. Horizontal sections through
 * both ends and the middle reject trim spanning one of those holes. */
import * as T from 'three';
import {buildInTurns} from '../v2/yield-to-page.js';
import register from '../plan/ship-finish-register.json' with {type:'json'};
import {installPanoramas} from './ship-workroom-frames.js';
import {guideOwner} from './ship-interior-finish.js';
export const nativeWallName=n=>/^(?:V2_glass_wall|Stair_(?:outer_wall|end_wall|gallery_wall|lobby_partition)|Refined_corridor_lining|(?:Room_end|Outboard|Side|Entry|Closed_end|End)_wall|(?:Consultation|Procedure|Privacy)_partition|(?:Machinery|Tank|Pod)_(?:side|aft)_(?:enclosure|panel)|(?:Pod_forward|Machinery_forward|Machinery_aft|Reservoir)_bulkhead|Pressure_chamber_side|V2_forum_upper_wall|Briefing_wall|Crew_gallery_wall_panel|V2_hull_room_(?:side_walls|entry_returns))$/.test(n);
const union=a=>{const out=[];a.sort((i,j)=>i[0]-j[0]);for(const [l,r] of a){if(!out.length||l>out.at(-1)[1]+.018)out.push([l,r]);else out.at(-1)[1]=Math.max(r,out.at(-1)[1]);}return out;};
const intersect=(a,b)=>{const out=[];for(const [l,r]of a)for(const [L,R]of b)if(Math.min(r,R)-Math.max(l,L)>.001)out.push([Math.max(l,L),Math.min(r,R)]);return out;};
const key=(...x)=>x.join('|');
export function surveyWallSpans(baked,layout){return buildInTurns(spanSteps(baked,layout));}
function* spanSteps(baked,layout){
 const rooms=new Map([...layout.fixedRooms,...layout.rooms].map(r=>[r.id,r])),sources=new Map(),spans=[];
 for(const band of baked.bands.values())for(const obj of band.children){yield;
  const g=obj.geometry,rs=g?.userData.preparedRanges;if(!rs||obj.isInstancedMesh||obj.userData?.collisionOnly)continue;
  const pos=g.getAttribute('position'),ix=g.index;for(const r of rs){const name=nativeWallName(r.finish)?r.finish:r.name;
   if(!nativeWallName(name)&&name!=='Arrival_Liner_single_glazing')continue;
   const id=guideOwner(r),rm=rooms.get(id);if(register.rooms[id]==='preserve')continue;
   const isGlass=!!obj.material?.transparent;if(isGlass&&name!=='V2_glass_wall'&&name!=='Arrival_Liner_single_glazing')continue;
   for(let t=r.start*3; t<(r.start+r.count)*3;t+=3){const p=[];for(let j=0;j<3;j++){const i=ix?ix.getX(t+j):t+j;p.push([pos.getX(i),pos.getY(i),pos.getZ(i)]);}
    const [a,b,c]=p,ab=b.map((v,i)=>v-a[i]),ac=c.map((v,i)=>v-a[i]);
    let nx=ab[1]*ac[2]-ab[2]*ac[1],nz=ab[0]*ac[1]-ab[1]*ac[0],nn=Math.hypot(nx,nz),ny=ab[2]*ac[0]-ab[0]*ac[2];
    if(nn<.0005||Math.abs(ny)>.012*nn)continue;nx/=nn;nz/=nn;if(nx<-.0001||Math.abs(nx)<.0001&&nz<0){nx=-nx;nz=-nz;}
    const source=key(r.source||r.name,id||'',Math.round(Math.atan2(nz,nx)*600),isGlass);let list=sources.get(source);if(!list){list=[];sources.set(source,list);}
    const offset=nx*a[0]+nz*a[2];let plane=list.find(p=>Math.abs(p.offset-(p.nx*a[0]+p.nz*a[2]))<.118);
    if(!plane){plane={id,room:rm,glass:isGlass,name,nx,nz,offset,d0:Infinity,d1:-Infinity,lo:Infinity,hi:-Infinity,tri:[]};list.push(plane);}
    const {nx:X,nz:Z}=plane;for(const v of p){const d=X*v[0]+Z*v[2];plane.d0=Math.min(plane.d0,d);plane.d1=Math.max(plane.d1,d);plane.lo=Math.min(plane.lo,v[1]);plane.hi=Math.max(plane.hi,v[1]);}
    plane.tri.push(p.map(v=>[-Z*v[0]+X*v[2],v[1]]));
   }
  }
 }
 for(const list of sources.values())for(const p of list){yield;
  const {room,glass,id,nx,nz,lo,hi}=p;if(hi-lo<1.6||hi-lo>17||lo< -39.9)continue;
  const deck=room?.deck??Math.max(1,Math.min(20,1+Math.round((lo+39.7)/4)));
  // Deck 2 already has pilot tracks on the registered shells. Add only corner/end
  // pieces there. Its facade panels and all optical apertures stay intact.
  const look=register.rooms[id]||register.decks[deck];if(!look||look==='preserve')continue;
  const slice=y=>union(p.tri.flatMap(t=>{const q=[];for(let i=0;i<3;i++){const[a,b]=t[i],[c,d]=t[(i+1)%3];if((b<=y&&y<d)||(d<=y&&y<b))q.push(a+(c-a)*(y-b)/(d-b));}return q.length===2?[[Math.min(...q),Math.max(...q)]]:[];}));
  let segments=intersect(intersect(slice(lo+.12),slice((lo+hi)/2)),slice(hi-.12));
  for(const [l,h] of segments){if(h-l<.39)continue;const d=(p.d1+p.d0)/2,pt=t=>[nx*d-nz*t,nz*d+nx*t];
   const a=pt(l),b=pt(h);
   if(p.name==='V2_glass_wall'&&room?.polygon?.length){
    // The passage refit can retire or move room fronts. Only attach a new frame
    // if the entire sampled face still lies on the current authoritative room.
    const trace=[a,pt((l+h)*.5),b],poly=room.polygon;
    if(!trace.every(q=>poly.some((A,i)=>{const B=poly[(i+1)%poly.length],x=B[0]-A[0],z=B[1]-A[1],l2=x*x+z*z;if(l2<.001)return false;const u=Math.min(1,Math.max(0,((q[0]-A[0])*x+(q[1]-A[1])*z)/l2));return Math.hypot(q[0]-A[0]-x*u,q[1]-A[1]-z*u)<.19;})))continue;
   }
   spans.push({a,b,lo,hi,deck,glass,id,name:p.name,look,depth:p.d1-p.d0});}
 }
 return spans;
}
const PALETTE={liner:[0xfff0d7,0xeadcc5,0xc6a77a,0x61534a],flight:[0xcbd4d1,0x8b9c9e,0x779095,0x354446],white:[0xe4e9df,0xc2cfc9,0x9caca6,0x596663],observatory:[0xc7d7df,0x9cb0bc,0x7e96a8,0x3b4d57]};
// Deck 2's closed 8-sided section and actual facet widths. The casing depth on
// older double-faced panes includes the original pane thickness for both sides.
export function partitionSection(sink,point,lo,hi,w,d,palette,limit=.007){
 const e=Math.min(limit,w/3,d/3),q=[[-w+e,-d],[w-e,-d],[w,-d+e],[w,d-e],[w-e,d],[-w+e,d],[-w,d-e],[-w,-d+e]],a=q.map(([v,z])=>point(lo,v,z)),b=q.map(([v,z])=>point(hi,v,z));
 for(let i=0;i<q.length;i++){let j=(i+1)%8;sink([a[i],a[j],b[j],b[i]],palette[i%2?2:i%4===0?0:1]);}sink(a,palette[1]);sink(b,palette[1]);
}
export function installWallFrames(baked,layout,turn=null){
 return buildInTurns(frameSteps(baked,layout),turn);
}
function* frameSteps(baked,layout){
 const spans=yield* spanSteps(baked,layout);
 const stats={surveyed:spans.length,glassBays:0,cornerPosts:0,glassSolidJoints:0,solidEnds:0,wallBays:0,triangles:0,decks:{},examples:[]};
 const roomById=new Map(layout.rooms.map(r=>[r.id,r]));
 const cells=new Map(),ends=new Map(),byDeck=Object.fromEntries(Array.from({length:21},(_,i)=>[i,{spans:0,bays:0,corners:0,wallBays:0}]));
 const m=new T.MeshStandardMaterial({name:'Guide fitted wall sections',vertexColors:true,roughness:.57,metalness:.16,side:T.DoubleSide});
 const rgb=new Map(),used=new Set(),tags=new Map();
 const sink=(s,x,z)=>{const cell=key(s.deck,Math.floor(x/30),Math.floor(z/30));let t=cells.get(cell);if(!t)cells.set(cell,t={deck:s.deck,p:[],c:[],ix:[]});return (p,k)=>{const start=t.p.length/3;let col=rgb.get(k);if(!col){col=new T.Color(k).toArray();rgb.set(k,col);}for(const q of p){t.p.push(...q);t.c.push(...col);}for(let i=1;i<p.length-1;i++){t.ix.push(start,start+i,start+i+1);stats.triangles++;}};};
 for(const s of spans){yield;const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,Y=s.lo,H=s.hi-Y,pal=PALETTE[s.look],face=Math.min(.18,s.depth*.5),A=s.a;
  const point=(u,y,d)=>[A[0]+ux*u-uz*d,y,A[1]+uz*u+ux*d],cx=(A[0]+s.b[0])/2,cz=(A[1]+s.b[1])/2,div=Math.max(1,Math.ceil(L/3.25)),stamp=sink(s,cx,cz);
  const signature=[s.deck,...[s.a,s.b].map(q=>q.map(v=>Math.round(v*50)).join(',')).sort(),Math.round(Y*20),Math.round(H*20),s.glass].join('|');if(used.has(signature))continue;used.add(signature);byDeck[s.deck].spans++;
  for(const [i,q]of [A,s.b].entries()){const bx=Math.round(q[0]*4),bz=Math.round(q[1]*4),k=key(s.deck,bx,bz);let list=ends.get(k);if(!list)ends.set(k,list=[]);list.push({q,s,ux:i?-ux:ux,uz:i?-uz:uz});}
  if(s.deck===2&&(s.id==='d02-arrival-1'||s.name==='Arrival_Liner_single_glazing'))continue;
  if(s.glass){
   // Native glazing remains the optical and collision authority. Recess the
   // segment end posts into the span so the swept doorway width stays unchanged.
   for(const y of [Y+.05,s.hi-.05])partitionSection(stamp,(u,h,d)=>point(u,y+h,d),.005,L-.005,.05,Math.max(.042,face+.012),pal);
   for(let i=0;i<=div;i++){const u=.054+(L-.108)*i/div;partitionSection(stamp,(y,v,d)=>point(u+v,y,d),Y+.098,s.hi-.098,.054,Math.max(.032,face+.009),pal);}
   byDeck[s.deck].bays+=div;stats.glassBays+=div;
  }else{
   // Both accessible sides take a narrow physical panel seam. The relief
   // never crosses a window or opening, and the original plate remains visible.
   if(s.deck===2)continue;
   // The finish atlas provides the field and waist detail. One closed rubber
   // joint straddles both original faces; coplanar decals flicker at grazing angles.
   // The full calibrated panel already includes its recessed joint. A second
   // metal strip through the face used to cut the emblems on short walls.
   byDeck[s.deck].wallBays+=div;stats.wallBays+=div;
  }
 }
 for(const points of ends.values())for(const end of points){yield;
  const {q,s}=end,bx=Math.round(q[0]*4),bz=Math.round(q[1]*4),near=[];
  for(let i=bx-1;i<=bx+1;i++)for(let j=bz-1;j<=bz+1;j++)for(const v of ends.get(key(s.deck,i,j))||[])if(Math.hypot(q[0]-v.q[0],q[1]-v.q[1])<.155&&Math.min(s.hi,v.s.hi)-Math.max(s.lo,v.s.lo)>1.6)near.push(v);
  const different=near.some(n=>n.s.glass!==s.glass),angled=near.some(n=>Math.abs(n.ux*end.ux+n.uz*end.uz)<.989);
  if(!different&&!angled&&(s.glass||near.length!==1))continue;
  // Avoid a free post in a doorway. Existing door casings terminate the
  // opaque cheek at a jamb; a true wall intersection still receives its joint.
  const rm=roomById.get(s.id),doors=[rm?.door,rm?.fittingDoor,...(rm?.bayAccessDoors||[]),...(rm?.galleryDoors||[])].filter(d=>d?.center&&d?.outward);
  if(doors.some(d=>{const x=q[0]-d.center[0],z=q[1]-d.center[2],[nx,nz]=d.outward;return Math.abs(x*nx+z*nz)<.23&&Math.abs(x*nz-z*nx)<d.width/2+.15;}))continue;
  if(s.deck===2&&s.id==='d02-arrival-1'&&!different&&!angled)continue;
  if(near.some(n=>tags.has(n)))continue;for(const n of near)tags.set(n,true);
  const pal=PALETTE[s.look],stamp=sink(s,...q),y0=s.lo+.009,y1=s.hi-.012;
  const pt=(y,u,v)=>[q[0]+u*end.ux-v*end.uz,y,q[1]+u*end.uz+v*end.ux];
  const rad=different||angled?.132:.077,cap=rad+.012;
  partitionSection(stamp,pt,y0+.103,y1-.085,rad,rad,pal,.025);for(const [a,b] of [[y0,y0+.103],[y1-.085,y1]])partitionSection(stamp,pt,a,b,cap,cap,[pal[2],pal[1],pal[3]],.028);
  if(!stats.jointLocations)stats.jointLocations=new Set();stats.jointLocations.add([s.deck,Math.round(q[0]*4),Math.round(q[1]*4)].join('/'));
  stats.cornerPosts++;byDeck[s.deck].corners++;if(different)stats.glassSolidJoints++;else if(!angled)stats.solidEnds++;
  if(stats.examples.length<28||(!stats.examples.some(e=>e.deck===s.deck)))stats.examples.push({deck:s.deck,id:s.id,at:q,lo:y0,hi:y1,kind:different?'glass-solid':angled?'angled':'solid end'});
 }
 // On the pilot deck the detailed solid wall is one baked trim mesh. It has
 // no wall-face name to pair with the glass survey. Use the fitted footprint
 // for its architectural corners, leaving curved glass corners and doors clear.
 const covered=stats.jointLocations||new Set();stats.pilotCorners=0;
 for(const r of roomById.values()){yield;
  if(r.deck!==2||r.aggregate||r.openPlan||r.outer||r.kind==='craft'||!r.polygon?.length||!r.door?.outward)continue;
  const poly=r.polygon,doors=[r.door,r.fittingDoor,...r.bayAccessDoors||[],...r.galleryDoors||[]].filter(d=>d?.center&&d.outward);
  for(let i=0;i<poly.length;i++){const q=poly[i],a=poly[(i+poly.length-1)%poly.length],b=poly[(i+1)%poly.length],ux=q[0]-a[0],uz=q[1]-a[1],v=b[0]-q[0],w=b[1]-q[1],l=Math.hypot(ux,uz),L=Math.hypot(v,w);
   if(Math.min(l,L)<.65||Math.abs(ux*w-uz*v)/(l*L)<.28)continue;
   const [x,z]=q,k=[2,Math.round(x*4),Math.round(z*4)].join('/');
   if(covered.has(k)||doors.some(d=>{const dx=x-d.center[0],dz=z-d.center[2],[nx,nz]=d.outward;return Math.abs(dx*nx+dz*nz)<.35&&Math.abs(dx*nz-dz*nx)<d.width/2+.19;}))continue;
   covered.add(k);const pal=PALETTE.liner,stamp=sink({deck:2},x,z),lo=r.y+.008,hi=r.y+Math.min(r.height-.08,3.32),pt=(y,u,v)=>[x+(u*ux-v*uz)/l,y,z+(u*uz+v*ux)/l];
   partitionSection(stamp,pt,lo+.12,hi-.09,.133,.133,pal,.026);partitionSection(stamp,pt,lo,lo+.12,.148,.148,[pal[3],pal[2],pal[1]],.027);partitionSection(stamp,pt,hi-.09,hi,.145,.145,[pal[2],pal[0],pal[1]],.026);
   stats.pilotCorners++;stats.cornerPosts++;byDeck[2].corners++;
  }
 }
 stats.panorama=installPanoramas(baked,spans,sink);
 delete stats.jointLocations;
 for(const t of cells.values()){yield;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(t.p,3));g.setAttribute('color',new T.Float32BufferAttribute(t.c,3));g.setIndex(t.ix);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name='Guide_fitted_wall_frame';mesh.userData.noCollide=true;const band=baked.bands.get(t.deck-1)||baked.bands.get(String(t.deck-1));band?.add(mesh);}
 stats.decks=byDeck;return stats;
}
// The static cheek frames live outside the split door opening. The native
// privacy glass, moving leaves, control plates and swept clearances remain.
export function installCabinFrontFrames(baked,layout){
 const pos=[],colors=[],ix=[],palette=PALETTE.white,rgb=new Map(),emit=(p,c)=>{const k=pos.length/3;let v=rgb.get(c);if(!v){v=new T.Color(c).toArray();rgb.set(c,v);}for(const q of p){pos.push(...q);colors.push(...v);}for(let j=1;j<p.length-1;j++)ix.push(k,k+j,k+j+1);};
 for(const side of [-1,1]){
  partitionSection(emit,(y,u,v)=>[side*1.551+u,y,v],.009,3.386,.038,.040,palette);
  for(const y of [.061,3.345])partitionSection(emit,(u,v,d)=>[side*(.673+u),y+v,d],.001,.864,.040,.033,palette);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();
 const mat=new T.MeshStandardMaterial({name:'White Refit residential entry frames',vertexColors:true,roughness:.62,metalness:.18,side:T.DoubleSide}),rows=[],matrix=new T.Matrix4();
 const cells=new Map(),cell=(x,z)=>Math.floor(x/24)+'|'+Math.floor(z/24);
 for(const c of layout.cabins){const d=c.door?.center;if(!d)continue;const dx=d[0]-c.x,dz=d[2]-c.z,den=Math.hypot(dx,dz);if(den<.1)continue;const x=d[0]+.0175*dx/den,z=d[2]+.0175*dz/den;
 const m=matrix.makeRotationY(Math.atan2(dx,dz)).setPosition(x,c.y,z).clone(),k=cell(x,z);let a=cells.get(k);if(!a)cells.set(k,a=[]);a.push({x,y:c.y,z,m});rows.push(c.id);}
 const o=new T.InstancedMesh(g,mat,rows.length);o.count=0;o.name='Fixed frames of residential privacy glass';o.frustumCulled=false;o.userData.noCollide=true;
 // Near-only fixed pool shared between every storey, one draw; no GPU copies of the cabin furnishings.
 const parent=[...baked.bands.values()].find(b=>b.parent)?.parent;if(parent)parent.add(o);
 return {count:rows.length,mesh:o,update(p){let n=0;const R=41;
 for(let i=Math.floor((p.x-R)/24);i<=Math.floor((p.x+R)/24);i++)for(let j=Math.floor((p.z-R)/24);j<=Math.floor((p.z+R)/24);j++)for(const c of cells.get(i+'|'+j)||[])if(Math.abs(p.y-c.y)<4.4&&(p.x-c.x)**2+(p.z-c.z)**2<R*R)o.setMatrixAt(n++,c.m);
 o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true;}}
}
// Aft bridge clerestory closes the gap between the 39.92 m corridor soffit
// and the 45.30 m bridge headlining. The three notch faces are interior
// boundaries. The pitched outer hull and all bridge viewports remain clear.
export function fitBridgeClerestory(room,sink){
 if(!room?.envelope?.length)return 0;const rings=room.envelope;
 const bottom=room.y+3.62,top=room.y+room.height-.012;
 const endAt=y=>{const i=Math.min(rings.length-1,Math.max(0,Math.floor((y-room.y)/.25))),p=rings[i].polygon;return Math.max(...p.filter(v=>Math.abs(v[0]-150)<.001).map(v=>Math.abs(v[1])));};
 const outer=Math.max(endAt(bottom),endAt(top)),surfaces=[
  {s:9.2,e:outer,point:(u,y,d)=>[150+d,y,u],edge:endAt},
  {s:9.2,e:outer,point:(u,y,d)=>[150+d,y,-u],edge:endAt},
  {s:-9.2,e:9.2,point:(u,y,d)=>[156+d,y,u]},
  ...[-1,1].map(s=>({s:150,e:156,point:(u,y,d)=>[u,y,s*(9.2-d)]}))];
 const pal=[0xc6d2cf,0xb9c6c3,0x849495,0x56686a],pitch=3.12;let panels=0;
 for(const w of surfaces){const at=(u,y)=>w.edge?Math.min(u,w.edge(y)):u;
  for(let i=0;i<Math.ceil((w.e-w.s)/pitch);i++){const lo=w.s+i*pitch,hi=Math.min(w.e,lo+pitch);
   // Short courses follow the adjacent hull's real taper. One mid-height joint
   // breaks the tall transom without any filled strip across the bridge glass.
   for(let y=bottom;y<top-.001;y+=.25){const Y=Math.min(y+.25,top),l=at(lo,y),r=at(hi,y),L=at(lo,Y),R=at(hi,Y);if(Math.max(r-l,R-L)<.003)continue;
    const a=w.point(l,y,.055),b=w.point(r,y,.055),c=w.point(R,Y,.055),d=w.point(L,Y,.055);
    sink([a,b,c,d],i%3===0?pal[1]:pal[0]);if(i&&l===lo&&L===lo)sink([w.point(l,y,.058),w.point(l+.018,y,.058),w.point(L+.018,Y,.058),w.point(L,Y,.058)],pal[3]);
    if(Math.abs(y-bottom-2.50)<.001)sink([w.point(l,y,.058),w.point(r,y,.058),w.point(r,y+.033,.058),w.point(l,y+.033,.058)],pal[2]);
   }panels++;
  }
 }
 return panels;
}
