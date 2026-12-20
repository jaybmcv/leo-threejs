// Same format as the ship station recipes. Never build collision trees
// in the prepared walk. Dimensions travel with their baked triangle order.
import fs from 'node:fs';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';

const table={};
for(const [name,size] of Object.entries({
 // Overhead bodies use rigid poses, just like the walker's other
 // stops. Size the envelope around the solid, not the pool below it.
 Transfer_chassis:[1.066,.651,2.076],
 Transfer_case:[.907,.983,1.168],
 Transfer_load:[.818,.694,.605],
 Transfer_handle:[.902,.84,.11],
 Arrival_opals:[3.64,.284,1.514],
 Reading_leaves:[1.185,.26,.628],
 Reading_pins:[.506,.62,.96],
 Dining_hood:[.67,.522,.67],
 Dining_yoke:[3.97,.217,.372],
 Dining_cornice:[.186,.204,26.92],
 Dining_return:[.354,.355,.252],
 Seed_bath:[1.051,.471,2.265],
 Seed_hub:[.921,1.604,2.043],
 Seed_crown:[.787,.411,1.463],
 Seed_takeoff:[.187,.556,.187],
 Filter_caps:[.55,.576,.534],
 Feed_crossover:[.302,.34,11.72],
 Feed_branch:[5.14,.306,.29],
 Feed_wheel:[.485,.481,.43],
 Arrival_clock:[.372,1.02,1.192],
 Bridge_watch:[2.413,1.54,.913],
 Bridge_jamb:[.99,2.46,.352],
 Bridge_chart:[1.85,2.01,2.48],
 Bridge_rails:[3.91,1.3,.178],
 Bridge_sill:[1.07,1.126,13.06],
 Library_drop_base:[1.06,.98,1.48],
 Library_drop_head:[1.014,.536,.852],
 Library_drop_hold:[.811,.289,.499],
 Library_book_trucks:[.766,1.31,1.277],
 Library_stack_ladders:[.783,2.68,.62],
 Lounge_sign_posts:[.079,2.4,.079],
 Bay_runner:[10,.448,.244],
 Bay_windlass:[1.944,1.523,2.038],
 Bay_tug:[4.84,1.269,2.49],
 Bay_pin:[.746,.628,.876],
 Bay_bonnet:[1.834,.595,1.676],
 Bay_spool:[1.284,1.387,1.31],
 Bay_counterweight:[1.592,.855,1.961],
 Bay_socket:[.525,.295,.973],
 Marine_section:[2.018,1.594,.172],
 Marine_strainers:[5.363,2.976,.19],
 Bay_hoist:[.525,1.341,.823],
 Lounge_finder:[.54,2.31,2.024],
 Lounge_chart_rails:[4.68,1.206,.136],
 Hot_well:[1.482,2.749,3.116],
 Hot_rail:[.237,.226,2.533],
 Tea_bar:[1.758,.973,.937],
 Tea_urn:[.733,.938,.623],
 Tea_tray:[.673,.267,.687],
 Second_sitting_trolley:[1.353,.973,.757],
})){
 const g=new T.BoxGeometry(...size).toNonIndexed();
 const r=MeshBVH.serialize(new MeshBVH(g,{targetLeafSize:8}));
 table[name]={size,version:r.version,vertices:g.getAttribute('position').count,
  roots:r.roots.map(b=>[...new Uint8Array(b)]),index:[...r.index]};
}
// The opening is carried by the prepared room now. Keep only the
// original deck stop registration, and check it also against the new hull.
const {windows,rooms}=JSON.parse(fs.readFileSync(new URL('../output/leo-interior-v02/layout.json',import.meta.url),'utf8'));
const pane=windows.find(w=>w.roomId==='d20-bridge-9'&&w.bowProfile&&Math.abs(w.center[2])<.01);
const [foot,,,head]=pane.roomWallOpening.corners;
const reveal=rooms.find(r=>r.id===pane.roomId).hullFacadeContract.reveal;
if((reveal||pane.height>2.2+1e-5)&&JSON.stringify(reveal)!==JSON.stringify([foot,head]))throw Error('Forward lining and window disagree');
table.Bridge_sill.foot=foot;
const dest=new URL('../src/walk/album-stops.json',import.meta.url);
const data=JSON.stringify(table)+'\n';
if(process.argv.includes('--check')){
 if(data!==fs.readFileSync(dest,'utf8').replaceAll('\r',''))throw Error('Rebake the album stops');
}else fs.writeFileSync(dest,data);
