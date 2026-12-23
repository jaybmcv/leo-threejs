
import * as T from 'three';
import {canvasTexture,seeded} from '../polish-kit.js';
import {ARRIVAL_ROOM,fitArrivalCeiling,fitArrivalWindows} from './arrival-liner.js';
import {arrivalFacade,fitArrivalGlass} from './arrival-glazing-visuals.js';

// The selected Ocean Liner finish belongs to this room, never the shared
// V2 lining/floor materials used by the lounge, corridors or outer shell.
function finishes(){
 const walnut=canvasTexture(512,256,(c,w,h)=>{
  c.fillStyle='#76523b';c.fillRect(0,0,w,h);const r=seeded(442);
  for(let i=0;i<350;i++){const y=r()*h;c.strokeStyle=i%3?'rgba(41,24,17,.15)':'rgba(231,183,121,.20)';c.lineWidth=.4+r()*1.2;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+r()*8-4,w*.7,y+r()*10-5,w,y);c.stroke();}
 });
 const textile=canvasTexture(256,256,(c,w,h)=>{
  c.fillStyle='#c0642c';c.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=8){c.fillStyle='#ad5024';c.fillRect(x,0,2,h);c.fillStyle='#cf773c';c.fillRect(x+3,0,2,h);}
  for(let y=0;y<h;y+=3){c.fillStyle='rgba(65,27,13,.13)';c.fillRect(0,y,w,1);}
 });
 const m=(name,color,options={})=>new T.MeshStandardMaterial({name:'Arrival_Retro_'+name,color,roughness:.7,...options});
 return {
  deckPlates:m('deck_plates',0xe9decb,{roughness:.68}),
  walnut:m('walnut',0xffffff,{map:walnut,roughness:.6}),
  upholstery:m('burnt_orange_corduroy',0xffffff,{map:textile,roughness:.94}),
  porcelain:m('warm_porcelain',0xf0e7d5,{roughness:.57}),
  brass:m('brushed_brass',0xb99a5c,{metalness:.7,roughness:.37}),
  reveal:m('window_gasket',0x5a4d41,{roughness:.72}),
  ceiling:m('ivory_ceiling',0xf2ead9,{roughness:.69,emissive:0x9e8453,emissiveIntensity:.06}),
  amber:m('amber_diffuser',0xffd9a0,{emissive:0xffb75b,emissiveIntensity:1.7,roughness:.45}),
  sky:m('twilight_oculus',0xa0bac2,{emissive:0x85b7d1,emissiveIntensity:.22,roughness:.9}),
 };
}

let selectedFinishes;
const arrivalFinishes=()=>selectedFinishes??=finishes();
const sideVariants=new WeakMap();
function matchingSide(material,side){
 if(material.side===side)return material;
 let variants=sideVariants.get(material);if(!variants)sideVariants.set(material,variants=new Map());
 if(!variants.has(side)){const copy=material.clone();copy.name=material.name+'_side_'+side;copy.side=side;variants.set(side,copy);}
 return variants.get(side);
}
function planarUV(geometry,ceiling=false,matrix=null){
 const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
 const point=new T.Vector3();
 for(let i=0;i<p.count;i++){
  point.fromBufferAttribute(p,i);
  if(matrix)point.applyMatrix4(matrix);
  uv[i*2]=ceiling?(point.x+141)/8.70:(point.x+141)/3.30;
  uv[i*2+1]=ceiling?(point.z+69.5175106)/8.20:(point.z+69.5175106)/2.75;
 }
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}

// Hull extensions are batched across rooms before the late dressing pass.
// Finish only this freshly generated owner's parts, before those batches form.
// Position/index/normal/ownership data stay untouched; plate UVs align across
// the room shell and the adjoining extension.
export function arrivalEnvelopeMaterial(room,kind,geometry,original){
 if(room!==ARRIVAL_ROOM)return original;
 const key=kind==='floor'?'deckPlates':kind==='ceiling'?'ceiling':kind==='window_reveal'?'reveal':['side_walls','hull_wall','entry_returns'].includes(kind)?'porcelain':null;
 if(!key)return original;
 if(kind==='floor'||kind==='ceiling')planarUV(geometry,kind==='ceiling');
 return matchingSide(arrivalFinishes()[key],original.side);
}

// The old hall's timber climbing fixtures followed its former wall line.
// Remove the named meshes before batching and collision collection so no
// invisible footholds survive. The tree uses its own platform and bridge meshes.
const obsoleteWallFittings=new Set(['Atrium_cat_shelf','Atrium_shelf_bracket','Atrium_cat_cubby','Atrium_cubby_hole_inlay']);

// Called after v2 shell replacement and room-frame resolution, before collision
// collection and the prepared-world bake.
export function finishArrivalDesign(ship,layout){
 const hall=ship.inside.getObjectByName('Area_'+ARRIVAL_ROOM);
 const shell=ship.inside.getObjectByName('V2_shell_'+ARRIVAL_ROOM);
 if(!hall||hall.userData.oceanLiner)return null;
 const M=arrivalFinishes(),report={materials:0,scope:ARRIVAL_ROOM};
 const retired=[];
 hall.traverse(o=>{
  if(!o.isMesh)return;
  if(obsoleteWallFittings.has(o.name)){retired.push(o);return;}
  const old=o.material?.name||'';let material;
  if(o.name==='Atrium_rug_inlay'||o.name==='Ceiling_light'||old==='Atrium_light_strip'){o.visible=false;o.userData.baked=true;return;}
  if(o.name==='Atrium_ceiling_seam'||o.name==='Atrium_floor_seam'){o.visible=false;return;}
  if(o.name==='Atrium_curved_seat')material=M.upholstery;
  else if(o.name==='Atrium_curved_back'||o.name==='Atrium_planter'||o.name==='Atrium_planter_rim'||o.name==='Atrium_seat_base')material=M.porcelain;
  else if(/Atrium_(trim|rim|lamp_frame)/.test(old))material=M.brass;
  else if(/Atrium_(wood|wood_dark|ceiling_slat)$/.test(old))material=M.walnut;
  else if(old==='Atrium_ceiling'){material=M.ceiling;planarUV(o.geometry,true,o.matrixWorld);}
  else if(old==='Atrium_garden_ceiling')material=M.porcelain;
  else if(/Atrium_(wall|cap|pot)$/.test(old))material=M.porcelain;
  else if(old==='Atrium_rug_sage')material=M.brass;
  else if(old==='Atrium_rug_cream')material=M.porcelain;
  else if(/Atrium_(light_strip|cove_glow|lamp_glow)$/.test(old))material=M.amber;
  else if(old==='Atrium_skylight_glow')material=M.sky;
  else if(old==='Atrium_floor'){material=M.deckPlates;planarUV(o.geometry=o.geometry.clone(),false,o.matrixWorld);}
  if(material){o.material=matchingSide(material,o.material.side);report.materials++;}
 });
 for(const fitting of retired)fitting.removeFromParent();
 shell?.traverse(o=>{
  if(!o.isMesh)return;
  if(o.name==='V2_room_floor'){o.material=matchingSide(M.deckPlates,o.material.side);planarUV(o.geometry=o.geometry.clone());report.materials++;}
  else if(o.name==='V2_room_ceiling'){o.material=matchingSide(M.ceiling,o.material.side);planarUV(o.geometry,true,o.matrixWorld);report.materials++;}
  else if(o.material?.name==='V2_lining'){o.material=matchingSide(M.porcelain,o.material.side);report.materials++;}
 });
 const room=layout?.rooms.find(r=>r.id===ARRIVAL_ROOM);
 if(room&&shell){
  const prototypes=layout.hullPrototypes?.prototypes??[];
  const opening=layout.decks[2].slab.holes.find(h=>h.id==='arrival-garden-opening');
  const facade=arrivalFacade(layout);

  // Carry just the ground paw trail onto the new deck. Platform paw marks stay at their original elevations.
  hall.traverse(o=>{if(!o.isMesh||o.name!=='Atrium_paw_decal')return;
   const inv=o.matrixWorld.clone().invert(),v=new T.Vector3();let changed=false;
   const g=o.geometry.clone(),p=g.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
    if(Math.abs(v.y-room.y-.008)>.001)continue;v.y+=.014;v.applyMatrix4(inv);p.setXYZ(i,v.x,v.y,v.z);changed=true}
   if(changed){g.computeBoundingSphere();g.computeBoundingBox();o.geometry=g}
  });
  report.glassTriangles=fitArrivalGlass(shell);
  report.windows=fitArrivalWindows(shell,prototypes);
  report.ceiling=fitArrivalCeiling(hall,shell,opening?.polygon,room,facade);
 }
 hall.userData.oceanLiner=report;return report;
}
