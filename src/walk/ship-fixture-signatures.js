import * as T from 'three';
import {bucket,appendBox,appendRange,finishBucket,boundsFor} from './ship-fixture-geometry.js';
import {hydrateHullLayout} from '../plan/envelope-data-v2.js';
import {patchDepth} from '../v2/patch-sampler.js';
import {worldPoint} from '../plan/hull-skin-v2.js';
const liner='Ocean Liner',flight='Flight Test',obs='Observatory',rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const pos=new T.Vector3(),sc=new T.Vector3(1,1,1),qua=new T.Quaternion(),mat4=new T.Matrix4();
function emit(dst,g,at,look,role,Q=qua){g.computeBoundingBox();appendRange(dst,g,0,g.index?.count||g.attributes.position.count,look,role,g.boundingBox,null,mat4.compose(pos.fromArray(at),Q,sc));g.dispose();}
const cyl=(dst,at,top,base,h,look,skin='metal',Q)=>emit(dst,new T.CylinderGeometry(top,base,h,20),at,look,skin,Q);
const sphere=(dst,at,r,look,skin)=>emit(dst,new T.SphereGeometry(r,16,9),at,look,skin);
function beam(dst,a,b,cross,look,skin='metal'){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a)),len=v.length();if(len<.001)return;
 const center=a.map((x,i)=>(x+b[i])/2);appendBox(dst,[cross[0],len,cross[1]],center,look,skin,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
}
function lamp(S,L,x,y,z,type){
 const f=type==='orbit'?obs:liner,p=(a,b,c)=>[x+a,y+b,z+c];
 cyl(S,p(0,.022,0),.128,.16,.044,f,'metal');cyl(S,p(0,.060,0),.088,.115,.031,f,'dark');
 if(type==='orbit'){
  beam(S,p(0,.064,0),p(0,.232,0),[.041,.041],f);
  emit(S,new T.TorusGeometry(.275,.033,8,40),p(0,.483,0),f,'metal',rot(.13,.36,0));emit(L,new T.TorusGeometry(.263,.012,6,36),p(0,.483,-.012),f,'lamp',rot(.13,.36,0));return;
 }
 if(type==='opal'){
  cyl(S,p(0,.144,0),.044,.067,.18,f);cyl(S,p(0,.24,0),.095,.067,.055,f);sphere(L,p(0,.352,0),.127,f,'lamp');cyl(S,p(0,.48,0),.033,.049,.015,f);return;
 }
 beam(S,p(0,.07,0),p(0,.38,0),[.041,.041],f);beam(S,p(0,.37,0),p(.10,.458,0),[.038,.038],f);
 cyl(S,p(.105,.465,0),.073,.113,.04,f);cyl(S,p(.105,.41,0),.108,.203,.103,f,type==='reading'?'dark':'worktop');
 cyl(S,p(.105,.352,0),.20,.205,.014,f);cyl(L,p(.105,.343,0),.188,.187,.009,f,'lamp');
}
const targets=new Set(['counter_top','low_table','table_top','community_table','keyboard_case','seat_cushion','tool_panel','workbench','bookshelf_body','play_table']);
function findCafeSupports(objects){
 const rooms=new Map(),M=new T.Matrix4(),v=new T.Vector3();
 for(const o of objects){if(!o.name.startsWith('P4_')||!targets.has(o.name.slice(3)))continue;const kind=o.name.slice(3),g=o.geometry,box=g.boundingBox||boundsFor(g,0,g.index?.count||g.attributes.position.count);
  for(const r of o.userData.ownerRuns||[]){if(!/^nose-commons-\d+$/.test(r.room))continue;if(!rooms.has(r.room))rooms.set(r.room,{});const sets=rooms.get(r.room);sets[kind]??=[];
   for(let i=r.start;i<r.start+r.count;i++){o.getMatrixAt(i,M);const wb=box.clone().applyMatrix4(M);const c=wb.getCenter(v);sets[kind].push({x:c.x,y:c.y,z:c.z,top:wb.max.y,w:wb.max.x-wb.min.x,d:wb.max.z-wb.min.z});}
  }
 }
 return rooms;
}
function windowSill(S,layout,r){
 let p=layout.hullPrototypes?.prototypes?.find(p=>p.id===r.id);if(!p?.openings?.length)return false;
 if(!Array.isArray(p.inner)){p={...p};hydrateHullLayout({hullPrototypes:{prototypes:[p]},cabins:[],rooms:[],windows:[]});}
 const opening=p.openings.reduce((a,b)=>Math.abs(a[0]+a[1])<Math.abs(b[0]+b[1])?a:b),h=opening[2]-.035,lo=opening[0]+.12,hi=opening[1]-.12;
 const pt=u=>worldPoint(p.chart,[u,h,patchDepth(p.inner,u,h)-.07]);let last=pt(lo);
 for(let j=1;j<=15;j++){const next=pt(lo+(hi-lo)*j/15);beam(S,last,next,[.075,.105],obs,'metal');last=next;}return true;
}
export function* signatureFixtureSteps({layout,objects,bands,mat,stats}){
 const supports=findCafeSupports(objects),lights=new T.MeshBasicMaterial({name:'Ship_fixture_opal_diffusers',map:mat.map,color:0xfff9e9,toneMapped:false});
 const attach=(deck,a,b,label)=>{const key=Math.floor((layout.decks[deck-1].y+40.7)/4),parent=bands.get(key)||bands.get(String(key));if(!parent)return;
  for(const [dst,material,name] of [[a,mat,'fittings'],[b,lights,'diffusers']])if(dst.ix.length){const mesh=new T.Mesh(finishBucket(dst),material);mesh.name=label+'_'+name;mesh.userData.shipFixtureFinish=true;parent.add(mesh);stats.staticDraws++;}
 };
 for(const r of layout.rooms.filter(r=>/^nose-commons-\d+$/.test(r.id)&&r.deck>=7)){
  const a=supports.get(r.id);if(!a)continue;
  yield;
  const S=bucket(),L=bucket(),deck=r.deck,desk=a.counter_top?.[0],tables=a.table_top||[],low=a.low_table||[];
  function nearest(items,x,z){return [...items].sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2)[0];}
  const ref=a.bookshelf_body?.[0]||a.keyboard_case?.[0]||desk;const t=ref&&nearest(tables,ref.x,ref.z);
  if(deck===7&&t){lamp(S,L,t.x,t.top,t.z,'reading');}
  if(deck===8&&desk){const front=desk.z-Math.sign(desk.z)*desk.d/2;
   appendBox(S,[1.62,.085,.081],[desk.x,desk.top-.081,front],liner,'metal',null,.018);
   appendBox(L,[1.51,.027,.016],[desk.x,desk.top-.083,front-Math.sign(desk.z)*.044],liner,'lamp');}
  if(deck===9&&t){lamp(S,L,t.x,t.top,t.z,'orbit');stats.littleOrbitsSill=windowSill(S,layout,r);}
  if(deck===10&&a.keyboard_case?.length){
   const k=a.keyboard_case[0],y=k.top+.26,z=k.z-k.d/2-.033;
   appendBox(S,[k.w,.49,.045],[k.x,y,z],liner,'dark',null,.018);
   for(let j=0;j<18;j++)appendBox(S,[.089,.463,.054],[k.x-k.w/2+.085+j*(k.w-.17)/17,y,z+.04],liner,'worktop',null,.012);
   for(const zRef of [-2.6,2.6]){const v=nearest(tables,k.x+6,zRef);if(v)lamp(S,L,v.x,v.top,v.z,'shade');}
  }
  if(deck===11&&desk){const side=-Math.sign(desk.z),z=desk.z+side*(desk.d/2-.056);
   for(const dx of [-1.54,-.66,.66,1.54]){const x=desk.x+dx;appendBox(S,[.29,.125,.044],[x,desk.top-.20,z+side*.012],flight,'dark',null,.01);appendBox(S,[.185,.035,.066],[x,desk.top-.18,z+side*.044],flight,'metal');}
   appendBox(S,[.46,.16,.037],[desk.x,desk.top-.23,z+side*.02],flight,'label');
  }
  if(deck===12){for(const v of low.filter(v=>v.w<.77&&v.d<.77).slice(0,2))lamp(S,L,v.x,v.top,v.z,'opal');}
  if(deck===13&&a.workbench?.length){const v=a.workbench[0];
   for(const side of [-1,1]){const x=v.x+side*(v.w/2-.19);appendBox(S,[.255,.065,.255],[x,v.top+.032,v.z],flight,'dark',null,.018);
    for(const s of [-1,1])appendBox(S,[.192,.14,.049],[x,v.top+.12,v.z+s*.078],flight,'metal',null,.013);}
   const panel=a.tool_panel?.[0];if(panel){appendBox(S,[1.3,.22,.027],[panel.x,panel.y+.16,panel.z+.052],flight,'label');}
  }
  if(deck===14&&a.community_table?.length){
   const v=[...a.community_table].sort((a,b)=>b.w-a.w)[0];for(const side of [-1,1]){
    appendBox(S,[v.w-.12,.08,.044],[v.x,v.top-.071,v.z+side*(v.d/2-.004)],liner,'worktop',null,.013);
    appendBox(S,[v.w-.22,.014,.012],[v.x,v.top-.045,v.z+side*(v.d/2+.020)],liner,'metal');
    lamp(S,L,v.x+side*v.w*.30,v.top,v.z,'opal');
   }
  }
  if(deck===15){const door=r.door.center;const seats=[...(a.seat_cushion||[])].sort((a,b)=>(a.x-door[0])**2+(a.z-door[2])**2-(b.x-door[0])**2-(b.z-door[2])**2).slice(0,2);
   for(const v of seats){appendBox(S,[.45,.042,.40],[v.x,v.y-.095,v.z],liner,'metal',null,.015);appendBox(L,[.36,.016,.33],[v.x,v.y-.123,v.z],liner,'lamp',null,.006);}
  }
  if(S.ix.length){attach(deck,S,L,'Ship_cafe_'+deck);stats.signatureRooms.push(r.id);}
 }
 // The mode strip sits at the walker's side of each real helm console. Resolve its
 // actual baked source and bounds; nearby side consoles do not have this marker.
 yield;
 const stations=new Map(),expedition=new Map();
 for(const band of bands.values())for(const o of band.children){if(!o.geometry?.attributes.position)continue;for(const r of o.geometry.userData.preparedRanges||[]){if(r.patchOwner==='d01-expedition-bow|source'&&['Shelf','Supply_crate','Mission_equipment_case'].includes(r.name)){const bb=boundsFor(o.geometry,3*r.start,3*r.count),prev=expedition.get(r.source);if(prev)prev.bb.union(bb);else expedition.set(r.source,{bb,name:r.name});continue;}
  if(r.name!=='Helm_mode_strip'||r.patchOwner!=='d20-bridge-9|source')continue;
  const b=boundsFor(o.geometry,3*r.start,3*r.count);if(stations.has(r.source))stations.get(r.source).union(b);else stations.set(r.source,b);
 }}
 yield;
 yield* expeditionSteps(expedition,attach,bands,layout,stats);
 yield;
 const S=bucket(),L=bucket();for(const b of stations.values()){
  const c=b.getCenter(new T.Vector3()),base=c.y-.99;
  const at=(u,y,v)=>[c.x+.37-v,base+y,c.z+u];
  for(const side of [-1,1]){
   const p=at(side*1.14,.69,.0);appendBox(S,[.81,.36,.115],p,flight,'dark',null,.038);
   for(let j=0;j<7;j++)appendBox(S,[.046,.21,.045],[p[0]-.26+j*.085,p[1],p[2]+side*.067],flight,'metal',null,.012);
   appendBox(S,[.725,.035,.07],[p[0],p[1]-.136,p[2]+side*.071],flight,'metal');
   const h=at(side*.99,1.025,.10);emit(S,new T.TorusGeometry(.126,.015,6,24),h,flight,'metal',rot(Math.PI/2,0,0));emit(L,new T.TorusGeometry(.102,.009,6,24),h.map((e,i)=>i===1?e+.004:e),flight,'lamp',rot(Math.PI/2,0,0));
  }
  const q=at(.90,.41,.509);appendBox(S,[.037,.12,.31],q,flight,'dark',null,.01);appendBox(S,[.016,.072,.23],[q[0]-.025,q[1],q[2]],flight,'label');
  appendBox(L,[.013,.011,.18],[q[0]-.022,q[1]-.048,q[2]],flight,'lamp');
  stats.helmStations++;
 }if(S.ix.length)attach(20,S,L,'Ship_command_helm');
}


function* expeditionSteps(objects,attach,bands,layout,stats){
 const S=bucket(),L=bucket(),racks=new Map(),labelGeometry=bucket();
 const atlas=typeof document==='undefined'?null:document.createElement('canvas');
 if(atlas){atlas.width=768;atlas.height=384;const c=atlas.getContext('2d');c.fillStyle='#30454b';c.fillRect(0,0,768,384);c.textBaseline='middle';
  for(let i=0;i<18;i++){const x=i%3*256,y=Math.floor(i/3)*64;c.fillStyle='#ecb478';c.fillRect(x+4,y+4,12,56);c.fillStyle='#f1f1e4';c.font='bold 32px sans-serif';c.fillText('EXP '+String(i+1).padStart(2,'0'),x+24,y+32);for(let j=0;j<9;j++)c.fillRect(x+184+j*6,y+14,2+j%2,36);}
 }
 let count=0;
 for(const {bb,name} of objects.values()){
  if(++count%32===0)yield;
  const c=bb.getCenter(new T.Vector3()),w=bb.max.x-bb.min.x,d=bb.max.z-bb.min.z,h=bb.max.y-bb.min.y;
  if(name==='Shelf'&&w>5.8&&d>1.55){const key=c.x.toFixed(2)+','+c.z.toFixed(2);const prev=racks.get(key);if(!prev||prev.y<c.y)racks.set(key,c);
   for(const z of [bb.min.z,bb.max.z])appendBox(S,[w-.035,.088,.037],[c.x,c.y+.013,z],flight,'metal',null,.01);
   for(const x of [bb.min.x+.10,bb.max.x-.10])for(const z of [bb.min.z,bb.max.z])appendBox(S,[.19,.14,.078],[x,c.y+.014,z],flight,'dark',null,.017);
  }else if(name==='Mission_equipment_case'||name==='Supply_crate'){
   for(const side of [-1,1]){const x=c.x+side*(w/2-.052);
    // A metal corner wrap clips over the front and lid edge. All projections
    // stay within 15 mm of the original packed case footprint.
    appendBox(S,[.085,.092,d+.018],[x,bb.max.y-.034,c.z],flight,'metal',null,.009);
    for(const z of [bb.min.z,bb.max.z])appendBox(S,[.085,h*.6,.020],[x,c.y,z],flight,'metal',null,.006);
   }
   if(name==='Mission_equipment_case'){stats.expeditionCases++;for(const z of [bb.min.z,bb.max.z])appendBox(S,[.29,.043,.04],[c.x,c.y+.052,z],flight,'dark');}
   else stats.expeditionCrates++;
  }
 }
 yield;
 const list=[...racks.values()].sort((a,b)=>a.x-b.x||a.z-b.z);
 for(const [i,c] of list.entries()){
  const indexed=i%18,side=-Math.sign(c.z)||1,origin=[c.x-2.48,c.y+.125,c.z+side*.923];
  appendBox(S,[.52,.178,.038],origin,flight,'dark',null,.012);
  const x=origin[0],y=origin[1],z=origin[2]+side*.021,st=labelGeometry.p.length/3;
  const U=(indexed%3)/3,V=1-Math.floor(indexed/3)/6,sx=side*.239;
  labelGeometry.p.push(x-sx,y-.075,z,x+sx,y-.075,z,x+sx,y+.075,z,x-sx,y+.075,z);
  for(let j=0;j<4;j++)labelGeometry.n.push(0,0,side);
  labelGeometry.uv.push(U+.002,V-1/6+.005,U+1/3-.002,V-1/6+.005,U+1/3-.002,V-.005,U+.002,V-.005);labelGeometry.ix.push(st,st+1,st+2,st,st+2,st+3);
 }
 stats.expeditionRacks=list.length;if(!S.ix.length)return;attach(1,S,L,'Ship_expedition_rack');
 if(atlas&&labelGeometry.ix.length){const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({name:'Ship_expedition_rack_identifiers',map:tex,roughness:.65});const mesh=new T.Mesh(finishBucket(labelGeometry),m);mesh.name='Ship_Expedition_rack_ID_plates';const k=Math.floor((layout.decks[0].y+40.7)/4);(bands.get(k)||bands.get(String(k)))?.add(mesh);stats.staticDraws++;}
}
