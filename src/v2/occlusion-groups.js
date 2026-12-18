import {Box3, Matrix4, Vector3} from 'three';
import {clusterGroups} from './clustered-bounds.js';
import {tightMemberBounds} from './indexed-draw-box.js';
import {geometryKept} from './shader-hooks.js';

// The groups group-occlusion.js asks about on the walk page, beyond the room features themselves (featureRoots: a room's
// dressing or a vehicle, under the deck bands). Seen from the bow cafés looking down the ship, about five in six draws
// changed no pixel, and most of those belonged to nothing it asked about:
// - The baked room dressing left beside the merged deck bands (render-bake.js: one mesh per material, deck band and 40 m
//   slab along the ship; the bands copied the rest): one group per band, slab and side (port, middle, starboard), so
//   meshes that share a place share one question. One question each hid 18 more draws at a café for 79 more queries.
// - Named feature groups the walk adds to the scene on their own (below): Keel Club, a lounge's aquarium, the tube lift
//   and its riders, the atrium's park and cat tree, the stage frog. Named one by one: other visitors' cats, balls,
//   carried things and the crowd are never asked about (nor the yarn ball or a hatch, two draws each: not worth a
//   question every moving frame).
// - The furniture of the repeated cabins nearest the walker (the instanced fittings the walk re-ranks as he moves): one
//   group per cabin template. The cabins' walls are not: their instances span the whole deck.
// - The lift shafts.
// - The garden cells (`gardens`, ship-garden-finish.js): the trees and planting the gardens show by distance alone. From
//   the arrival hall the atrium's 16 tree cells and 9 planting cells (45 draws) changed no pixel, behind the hall's walls.
//   The walk gives them only with ?gardenocclusion=1 (main.public.js): their 145 groups cost about what their draws save.
export const NAMED_GROUPS = /^(Keel_club|Walk_lounge_aquarium|Clubhouse_tube_lift|Toybox_park|Common_stage_frog|Great_cat_tree)$/;
const SLAB = 40, SIDE = 8;

// The lounge aquarium (lounge-aquarium.js) never culls its parts, and its fish, plants and bubbles move in their vertex
// shaders, so the occlusion could not leave it out. They swim, sway and rise inside the tank: each moving part declares
// the tank (the steel frame and glass, which hold still) and a metre round it as where it can draw, and each still part
// its own bounds (userData.occlusionBox, group-occlusion.js).
const TANK_MARGIN = 1;
function declareAquarium(group) {
 if (group.userData.occlusionDeclared) return;
 group.userData.occlusionDeclared = true;
 group.updateMatrixWorld(true);
 const back = new Matrix4().copy(group.matrixWorld).invert(), local = new Matrix4(), still = [], moving = [], tank = new Box3();
 group.traverse(o => { if (o.isMesh && o.geometry?.attributes.position) (geometryKept(o.material) ? still : moving).push(o); });
 for (const o of still) {
  const g = o.geometry;if (!g.boundingBox) g.computeBoundingBox();
  o.userData.occlusionBox = g.boundingBox.clone();
  tank.union(g.boundingBox.clone().applyMatrix4(local.multiplyMatrices(back, o.matrixWorld)));
 }
 if (tank.isEmpty()) return;
 tank.expandByScalar(TANK_MARGIN);
 for (const o of moving) o.userData.occlusionBox = tank.clone().applyMatrix4(local.multiplyMatrices(back, o.matrixWorld).invert());
}

/** A function giving the groups (group-occlusion.js asks it again whenever it refreshes its members). `instanced`: the
 * walk's live instanced meshes, with userData.near on those it re-ranks by distance (cabin and lifeboat furniture).
 * `gardens`: a function giving the garden cells' roots (asked again each refresh), or null. */
export function occlusionGroups(scene, {featureRoots, instanced = [], gardens = null, slab = SLAB, more = true, spatial = false, roomCells = false}) {
 const box = new Box3(), centre = new Vector3();
 const slabs = new Map(), fittings = new Map();
 const clusters=new WeakMap();
 function split(root){
  if(!spatial||!root.isGroup||!roomCells&&root.children.length<5||root.userData.keepLive)return [root];
  const kids=root.children;
  if(roomCells){
   // A moving sign or a nested furnishing must not make an entire room share
   // one occlusion box. Only register individual drawable leaves. New children
   // unknown to this inventory never inherit a sibling's query.
   const leaves=[];root.traverse(o=>{if(o.isMesh&&!o.children.length&&!o.isBatchedMesh&&!o.isSkinnedMesh&&!o.morphTexture&&!o.userData.bandMerged&&!o.userData.renderOnly&&o.geometry?.attributes.position)leaves.push(o);});
   if(leaves.length>=4){
    const old=clusters.get(root);if(old?.leaves&&leaves.length===old.leaves.length&&leaves.every((o,i)=>old.leaves[i]===o))return old.parts;
    const cells=new Map();for(const o of leaves){
     if(!tightMemberBounds(o,box)){const g=o.isInstancedMesh?o:o.geometry;if(!g.boundingBox&&!g.geometry?.attributes?.position?.array&&!o.geometry.attributes.position?.array)continue;
      if(!g.boundingBox)g.computeBoundingBox();if(!g.boundingBox)continue;box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);}
     if(box.isEmpty()||!Number.isFinite(box.min.x+box.min.y+box.min.z+box.max.x+box.max.y+box.max.z))continue;
     box.getCenter(centre);const k=Math.floor(centre.x/6)+'/'+Math.floor(centre.y/3.5)+'/'+Math.floor(centre.z/6);
     let part=cells.get(k);if(!part)cells.set(k,part={name:root.name+' / '+k,parts:[]});part.parts.push(o);
    }
    if(cells.size>1){const parts=[...cells.values()];clusters.set(root,{leaves,parts});return parts;}
   }
  }
  if(kids.some(o=>!o.isMesh||o.children.length||o.isSkinnedMesh||o.isBatchedMesh||o.isInstancedMesh))return [root];
  let record=clusters.get(root);if(record&&kids.length===record.kids.length&&kids.every((o,i)=>o===record.kids[i]))return record.parts;
  const cells=new Map();for(const o of kids){
   if(!tightMemberBounds(o,box)){if(!o.geometry.boundingBox)return [root];box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);}
   box.getCenter(centre);const k=[Math.floor(centre.x/8),Math.floor(centre.y/4),Math.floor(centre.z/8)].join('|');let cell=cells.get(k);if(!cell)cells.set(k,cell={name:root.name+' fixtures '+k,parts:[]});cell.parts.push(o);
  }
  const pieces=[...cells.values()];const parts=pieces.length>1&&pieces.length<=20&&pieces.some(p=>p.parts.length>1)?pieces:[root];
  clusters.set(root,{kids:kids.slice(),parts});return parts;
 }
 const known = new Set();let extra=null;
 function collect() {
  for (const band of scene.children) {
   if (!/^Walk_band_/.test(band.name)) continue;
   for (const o of band.children) {
    if (!o.isMesh || !o.name.startsWith('Walk_merged_') || known.has(o)) continue;
    known.add(o);
    const geo = o.geometry;if (!geo.boundingBox) geo.computeBoundingBox();
    o.updateWorldMatrix(true, false);if(!spatial||!tightMemberBounds(o,box))box.copy(geo.boundingBox).applyMatrix4(o.matrixWorld);box.getCenter(centre);
    const side = centre.z < -SIDE ? 'port' : centre.z > SIDE ? 'starboard' : 'middle';
    const key = spatial ? band.uuid+'|'+Math.floor(centre.x/12)+'|'+Math.floor(centre.y/4)+'|'+Math.floor(centre.z/12) : slab > 0 ? band.uuid + '|' + Math.floor(centre.x / slab) + '|' + side : o.uuid;
    let group = slabs.get(key);if (!group) slabs.set(key, group = {name: band.name + ' slab ' + key, parts: []});
    group.parts.push(o);
   }
  }
  // Cabin furniture (not the lifeboats' seats, which the walk shows only near him), by the group holding it: one
  // template's parts share their cabins.
  for (const o of instanced) {
   if (!o.userData.near || o.userData.boat || known.has(o)) continue;
   known.add(o);
   const p = o.parent, whole = p && !p.isScene && p.children.every(c => c.isInstancedMesh && c.userData.near && !c.userData.boat);
   const key = whole ? p : o;if (!fittings.has(key)) fittings.set(key, key);
  }
 }
 const lifts = o => o.isGroup && o.userData.keepLive && /^Walk_lift_/.test(o.name);
 // `more` false: the room features and lifts alone, as before these groups (?occlusionmore=0, to compare).
 if (!more) return () => [...featureRoots, ...scene.children.filter(lifts)];
 collect();
 return () => {
  collect();
  const named = scene.children.filter(o => NAMED_GROUPS.test(o.name));
  for (const o of named) if (o.name === 'Walk_lounge_aquarium') declareAquarium(o);
  // (the gardens last: a part already in another group stays there)
  const existing=[...(spatial?[...featureRoots].flatMap(split):featureRoots), ...slabs.values(), ...fittings.values(), ...scene.children.filter(lifts), ...(roomCells?named.flatMap(split):named), ...(gardens?.()??[])];
  if(!spatial)return existing;extra??=clusterGroups(scene,known,existing,roomCells);return existing.concat(extra);
 };
}
