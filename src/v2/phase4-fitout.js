import {reflectionGeometry,reflectionMaterial} from './reflection-terraces.js';
import {stageGeometry} from './atrium-stage.js';
import{communityDisplayParts}from'./community-displays.js';
import {fitoutGeometry,material,atriumGlass} from './phase4-mesh-kit.js';
import {walkCanvas} from '../walk/canvas.js';
import {arrivalArtWall} from './phase4-community.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {phase4Programme} from './phase4-programme.js';
import {meshTriangles} from '../walk/collision.js';
import {groundMesh} from './ground.js';
import {WINTER_PLAZA_SUFFIX} from './winter-rink-layout.js';
export function buildPhase4Fitout(ship,layout,{rooms=null}={}){
 if(ship.v2Phase4)return ship.v2Phase4;
 const root=new T.Group();root.name='V2_phase4_fitouts';root.userData={stage:2};
 const data=phase4Programme(layout);data.parts.push(...communityDisplayParts(layout));const batches=new Map(),mount=arrivalArtWall();data.parts.push({part:'arrival_display_wall',size:[.10,3.28,2.6],at:[mount[0]-.10,layout.decks[1].y+1.64,mount[2]],yaw:0,mat:'navy',room:'circulation-2',deck:2});
 // Fast authoring uses the same producer with only the changed owners. The
 // full build retains its original order and batching, including sign atlases.
 if(rooms){const selected=new Set(rooms);data.parts=data.parts.filter(p=>selected.has(p.room)&&!p.text);data.rests=data.rests.filter(p=>selected.has(p.room));data.rooms=data.rooms.filter(r=>selected.has(r.id));}
 const signs=new Map();for(const p of data.parts.filter(p=>p.text&&!p.boatSign)){let a=signs.get(p.deck);if(!a)signs.set(p.deck,a=[]);a.push(p);}const signMaterials=new Map(),winterSigns=new Map();for(const[deck,all]of signs)for(let first=0;first<all.length;first+=32){const list=all.slice(first,first+32),atlas=deck+':'+first,c=walkCanvas();c.width=1024;c.height=128*list.length;const ctx=c.getContext('2d');ctx.fillStyle='#142d39';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#f6dfb7';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 40px sans-serif';list.forEach((p,i)=>{const lines=p.text.split('\n');ctx.font='bold '+(lines.length>1?26:40)+'px sans-serif';lines.forEach((line,j)=>ctx.fillText(line,512,i*128+64+(j-(lines.length-1)/2)*32,990));p.signRow=i;p.signRows=list.length;p.signAtlas=atlas;});if(typeof c.data==='function')Object.defineProperty(c,'data',{value:undefined});const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;signMaterials.set(atlas,new T.MeshStandardMaterial({name:'P4_menu_deck_'+deck+'_'+first,map:tx,roughness:.7}));}
 for(const p of data.parts){
  if(p.boatSign)continue;
  if(p.text){const g=new T.BoxGeometry(...p.size),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-(p.signRow+1)/p.signRows+uv.getY(i)/p.signRows);let mat=signMaterials.get(p.signAtlas);if(p.winterPlaza){if(!winterSigns.has(mat)){const copy=mat.clone();copy.name+=WINTER_PLAZA_SUFFIX;winterSigns.set(mat,copy);}mat=winterSigns.get(mat);}const o=new T.Mesh(g,mat);o.name='P4_menu_sign';o.position.set(...p.at);o.rotation.y=p.yaw;o.userData={noCollide:true,room:p.room,v2Deck:p.deck,phase4:true};root.add(o);continue;}
  const key=[p.deck,p.part,p.mat,p.size.join(','),!!p.round,!!p.noCollide,!!p.winterPlaza,JSON.stringify(p.reflectionShape||null)].join('|');let b=batches.get(key);if(!b)batches.set(key,b={...p,list:[]});b.list.push(p);
 }
 // Each boat label is drawn once per deck and shared by its hull markings.
 const boatSigns=new Map();for(const p of data.parts.filter(p=>p.boatSign)){let a=boatSigns.get(p.deck);if(!a)boatSigns.set(p.deck,a=[]);a.push(p);}
 for(const[deck,list]of boatSigns){const texts=[...new Set(list.map(p=>p.text))],cards=texts.filter(t=>t.includes('\n')),labels=texts.filter(t=>!t.includes('\n'));
  const cardHeight=256*Math.ceil(cards.length/2),tiles=new Map(),c=walkCanvas();c.width=1024;c.height=cardHeight+128*labels.length;
  const ctx=c.getContext('2d');ctx.fillStyle='#142d39';ctx.fillRect(0,0,c.width,c.height);ctx.textAlign='center';ctx.textBaseline='middle';
  // Wide strips retain the pixel proportions of the small cabin and hatch labels.
  ctx.fillStyle='#f6dfb7';ctx.font='bold 92px sans-serif';
  labels.forEach((t,i)=>{const y=cardHeight+i*128;tiles.set(t,[0,y,1024,128]);ctx.fillText(t,512,y+68,990);});
  cards.forEach((t,i)=>{const x=i%2*512,y=Math.floor(i/2)*256;tiles.set(t,[x,y,512,256]);
   for(const [j,line] of t.split('\n').entries()){ctx.fillStyle=j===1?'#f3f5ef':'#ffcc49';ctx.font='bold '+(j===1?108:52)+'px sans-serif';
    ctx.save();ctx.translate(x+256,y+[46,124,208][j]);ctx.scale([400,395,210][j]/ctx.measureText(line).width,1);ctx.fillText(line,0,0);ctx.restore();}
  });
  if(typeof c.data==='function')Object.defineProperty(c,'data',{value:undefined});const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  const boatMaterial=new T.MeshStandardMaterial({name:'P4_menu_deck_'+deck+'_boats',map:tx,roughness:.7}),
   litMaterial=new T.MeshStandardMaterial({name:'P4_menu_deck_'+deck+'_hatches',map:tx,emissiveMap:tx,emissive:0xffe4a5,emissiveIntensity:.85,roughness:.7}),byRoom=new Map();
  for(const p of list){let r=byRoom.get(p.room);if(!r)byRoom.set(p.room,r=[[],[]]);r[p.boatLit?1:0].push(p);}
  for(const[room,sets]of byRoom)for(const [i,own] of sets.entries()){if(!own.length)continue;
   const geos=own.map(p=>{const g=p.boatMark?new T.PlaneGeometry(p.size[0],p.size[1]):new T.BoxGeometry(...p.size),uv=g.attributes.uv,[x,y,w,h]=tiles.get(p.text);for(let j=0;j<uv.count;j++)uv.setXY(j,(x+w*uv.getX(j))/c.width,1-(y+h*(1-uv.getY(j)))/c.height);return g.applyMatrix4(new T.Matrix4().makeRotationY(p.yaw).setPosition(...p.at));});
   const o=new T.Mesh(mergeGeometries(geos),i?litMaterial:boatMaterial);geos.forEach(g=>g.dispose());o.name='P4_menu_sign';o.userData={noCollide:true,room,v2Deck:deck,phase4:true,boatSigns:own.length};root.add(o);}
 }
 for(const b of batches.values()){
  const geo=reflectionGeometry(b)||stageGeometry(b)||fitoutGeometry(b),o=new T.InstancedMesh(geo,(reflectionMaterial(b.mat)||(b.mat==='glass'?atriumGlass:material(b.mat))),b.list.length);o.name='P4_'+b.part+(b.winterPlaza?WINTER_PLAZA_SUFFIX:'');
  b.list.forEach((p,i)=>o.setMatrixAt(i,new T.Matrix4().compose(new T.Vector3(...p.at),new T.Quaternion().setFromEuler(new T.Euler(0,p.yaw,p.roll||0)),new T.Vector3(1,1,1))));o.computeBoundingBox();o.computeBoundingSphere();
  const ownerRuns=[];b.list.forEach((p,i)=>{const last=ownerRuns.at(-1),component=p.component||p.room;if(last&&last.room===p.room&&last.component===component)last.count++;else ownerRuns.push({start:i,count:1,room:p.room,component});});o.userData={phase4:true,v2Deck:b.deck,noCollide:!!b.noCollide,roomOwners:[...new Set(b.list.map(p=>p.room))],ownerRuns};root.add(o);
 }
 // Full-height internal glazing at the terrace's atrium end; exterior skin is untouched.
 for(const r of layout.rooms.filter(r=>/^neighborhood-\d+-(dining|cafe)$/.test(r.id))){const g=ship.inside.getObjectByName('V2_shell_'+r.id),edge=r.id.endsWith('dining')?-18:18;for(const o of g?.children||[]){if(!o.isMesh||!o.name.includes('wall'))continue;const b=new T.Box3().setFromObject(o,true);if(Math.abs(b.getCenter(new T.Vector3()).z-edge)<.1){o.material=atriumGlass;o.userData.corridorGlass=true;}}}
 const parent=ship.inside.getObjectByName('V2_structure')||ship.inside,byDeck=new Map(),meshes=[...root.children];for(const o of meshes){const n=o.userData.v2Deck;let d=byDeck.get(n);if(!d){d=new T.Group();d.name='V2_phase4_deck_'+n;d.userData={v2Deck:n,phase4:true};byDeck.set(n,d);parent.add(d);}d.add(o);}ship.v2Phase4={roots:[...byDeck.values()],meshes,...data};return ship.v2Phase4;
}
export function addPhase4Colliders(ship,col,ground){
 const p=ship.v2Phase4;if(!p)return;const furnitureShapes=new Map();for(const r of p.roots)r.updateWorldMatrix(true,true);
 // Merge the accepted craft's exact prior solid proxies once. Reuse its rigid BVH at all 100 frames.
 const ships=p.rooms.filter(r=>r.id.includes('-escape-')),byId=new Map(p.parts.filter(r=>r.component).map(r=>[r.component,true])),first=ships[0],craft=first&&p.parts.find(r=>r.component===first.id),solidCraft=[],groundCraft=[];
 const worldToCraft=craft?new T.Matrix4().makeRotationY(-craft.yaw).multiply(new T.Matrix4().makeTranslation(-layoutPoint(first.id)[0],-layoutPoint(first.id)[1],-layoutPoint(first.id)[2])):null;
 function layoutPoint(id){const floor=p.parts.find(q=>q.component===id&&q.part==='shuttle_floor');return[floor.at[0],floor.at[1]-.066,floor.at[2]];}
 for(const o of p.meshes){if(!o.isInstancedMesh||o.userData.noCollide)continue;
  // Portholes change the view through the lining. The original wall box still guards it.
  const liningSize=o.geometry.userData.shuttleLiningSize,geometry=liningSize?new T.BoxGeometry(...liningSize):o.geometry;
  const proxy=new T.Mesh(geometry,o.material),triangles=[];proxy.updateMatrixWorld(true);meshTriangles(proxy,triangles);
  const matrices=[],owners=[];for(const run of o.userData.ownerRuns)for(let i=run.start;i<run.start+run.count;i++){
   const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
   if(byId.has(run.component)){
    if(run.component===first.id){const verts=[];meshTriangles(proxy,verts,worldToCraft.clone().multiply(m));solidCraft.push(...verts);if(groundMesh(o))groundCraft.push(...verts);}continue;
   }
   matrices.push(m);owners.push(run.component);
  }
  if(liningSize)geometry.dispose();
  if(!matrices.length)continue;
  const walkable=groundMesh(o),winterPlaza=o.name.endsWith(WINTER_PLAZA_SUFFIX),key=(walkable?'ground|':'barrier|')+(winterPlaza?'winter|':'')+triangles.join(',');let shape=furnitureShapes.get(key);if(!shape)furnitureShapes.set(key,shape={triangles,matrices:[],owners:[],walkable,winterPlaza});shape.matrices.push(...matrices);shape.owners.push(...owners);
 }
 let shapeIndex=0;for(const shape of furnitureShapes.values()){const name='P4_furniture_shape_'+shapeIndex+++(shape.winterPlaza?WINTER_PLAZA_SUFFIX:''),group=col.addInstances(name,shape.triangles,shape.matrices);group.items.forEach((it,i)=>it.owner=shape.owners[i]);if(shape.walkable){const g=ground.addInstances(name,shape.triangles,shape.matrices);g.items.forEach((it,i)=>it.owner=shape.owners[i]);}}
 if(first){const matrices=ships.map(s=>{const floor=p.parts.find(q=>q.component===s.id&&q.part==='shuttle_floor');return new T.Matrix4().compose(new T.Vector3(...layoutPoint(s.id)),new T.Quaternion().setFromEuler(new T.Euler(0,floor.yaw,0)),new T.Vector3(1,1,1));}),body=col.addInstances('P4_escape_craft',solidCraft,matrices),floor=ground.addInstances('P4_escape_craft_ground',groundCraft,matrices);body.items.forEach((it,i)=>it.owner=ships[i].id);floor.items.forEach((it,i)=>it.owner=ships[i].id);p.collision={crafts:ships.length,bodyClasses:1,groundClasses:1,bodyInstances:body.items.length,groundInstances:floor.items.length,bodyTriangles:solidCraft.length/9,groundTriangles:groundCraft.length/9};}
}
