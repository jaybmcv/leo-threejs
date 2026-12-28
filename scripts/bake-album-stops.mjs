// Same format as the ship station recipes. Never build collision trees
// in the prepared walk. Dimensions travel with their baked triangle order.
import {cradle} from '../src/walk/dining-gallery.js';
import {breadBlade,passCrown,lateOrder} from '../src/walk/dining-light.js';
import {bridgeTray} from '../src/walk/bridge-fittings.js';
import {wingLaminate} from '../src/walk/observation-sight.js';
import fs from 'node:fs';
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';

const table={};
for(const [name,size] of Object.entries({
 // Overhead bodies use rigid poses, just like the walker's other
 // stops. Size the envelope around the solid, not the pool below it.
 // Cargo sits only on the existing handling stop. The highest lid is
 // a 34 cm step from the slats. The canopy clears the standing body.
 Handling_slats:[2.21,.035,4.7],
 Handling_trunk:[.62,.34,.47],
 Handling_tote:[.607,.312,.39],
 Handling_eye:[.158,.327,.659],
 Handling_column:[.154,1.224,.21],
 Handling_scan:[2.458,.193,.24],
 Transfer_chassis:[1.066,.651,2.076],
 Transfer_case:[.907,.983,1.168],
 Transfer_load:[.818,.694,.605],
 Transfer_handle:[.902,.84,.11],
 Arrival_transom:[2.89,.228,9.48],
 Arrival_slot:[2.128,.232,.496],
 Arrival_lip:[.842,.315,.595],
 Arrival_opals:[3.64,.284,1.514],
 Library_lintel:[.161,.598,4.58],
 Library_light:[1.979,.293,1.168],
 Library_new:[1.939,1.219,1.35],
 Atlas_file:[2.31,.52,2.728],
 Atlas_rest:[1.948,2.251,2.439],
 Atlas_brake:[.458,.664,.674],
 Stack_rib:[.941,.192,.272],
 Reading_opal:[2.464,.22,.295],
 Reading_leaves:[1.185,.26,.628],
 Reading_pins:[.506,.62,.96],
 Dining_hood:[.67,.522,.67],
 Dining_yoke:[3.97,.217,.372],
 Dining_cornice:[.186,.204,22.54],
 Dining_return:[.354,.355,.252],
 Dining_lip:[4.08,.072,1.11],
 Dining_menu:breadBlade.size,
 Dining_order:lateOrder.size,
 ...Object.fromEntries(cradle.map(([id,,,,...size])=>[id,size])),
 Dining_crown:passCrown.size,
 Dining_guard:[.09,1.133,.098],
 Dining_bracket:[.094,.7105,.101],
 Dining_transom:[.161,.598,4.642],
 Return_loop:[2.901,.247,.235],
 Return_bend:[.513,.221,.884],
 Return_neck:[.678,.47,1.03],
 Return_screen:[.581,.422,.613],
 Return_pin:[.281,.162,.284],
 Mist_arch:[2.124,.225,.553],
 Mist_seat:[.718,.499,.245],
 Mist_brace:[2.509,.298,.155],
 Orchard_pan:[.485,.362,.462],
 Orchard_meter:[.358,.865,.352],
 Arbor_tray:[5.018,.359,1.74],
 Arbor_post:[.146,2.038,.343],
 Arbor_foot:[.171,.286,1.425],
 Seed_bath:[1.051,.471,2.265],
 Seed_hub:[.921,1.604,2.043],
 Seed_crown:[.787,.411,1.463],
 Seed_takeoff:[.187,.556,.187],
 Filter_caps:[.55,.576,.534],
 Feed_crossover:[.302,.34,11.72],
 Feed_branch:[5.14,.306,.29],
 Feed_wheel:[.485,.481,.43],
 Arrival_clock:[.372,1.02,1.192],
 Bridge_receiver:[.546,1.94,7.994],
 Bridge_chart_lamp:[.546,1.94,4.456],
 Bridge_rockers:[.482,.198,1.644],
 Bridge_docket:[.62,.842,.9],
 Bridge_watch:[2.413,1.54,.913],
 Bridge_jamb:[.99,2.46,.352],
 Bridge_press_case:[3.18,1.05,1.497],
 Bridge_press_roll:[3.113,1.103,.401],
 Bridge_press_glass:[1.417,.099,3.095],
 Bridge_supply:[15.08,.198,1.036],
 Bridge_channel:[13,.198,.766],
 Bridge_opal:[2.5,.34,1.13],
 Bridge_casing:[2.384,1.57,.354],
 Bridge_upright:[.111,.946,.174],
 Bridge_strut:[3.22,.526,.581],
 Bridge_title_0:[1.48,.54,.149],
 Bridge_title_1:[1,.54,.149],
 Bridge_title_2:[1.29,.54,.149],
 Bridge_title_3:[1.56,.54,.149],
 Bridge_title_4:[1.48,.54,.149],
 Bridge_title_5:[1.11,.54,.149],
 Bridge_pouch:[.339,.65,.786],
 Bridge_handle:[.229,.341,.47],
 Bridge_gauges:[.965,.715,.457],
 Bridge_air_wheel:[.436,.444,.17],
 Bridge_rams:[.824,.781,.342],
 Bridge_relay:[2.039,.562,.733],
 Bridge_spool:[.874,.971,.535],
 Bridge_clip:[.718,.47,.138],
 Bridge_spindle:[1.467,.362,.841],
 Bridge_fork:[.15,1.046,.246],
 Bridge_radio:[.437,.304,.182],
 Bridge_quadrant:[.602,.288,.218],
 Bridge_plot_title:[2.096,.462,.21],
 Bridge_pivot:[.74,1.332,.348],
 Bridge_sight:[1.24,.326,.326],
 Bridge_index:[.424,.404,.522],
 Bridge_files:[.864,.694,1.618],
 Bridge_intake:[.88,.775,.134],
 Bridge_chart:[1.85,2.01,2.48],
 Bridge_rails:[3.91,1.3,.178],
 Bridge_sill:[1.07,.493,13.06],
 Bridge_rest:[1.07,.27,3.016],
 Bridge_note:[.427,.444,.812],
 Bridge_optics:[.538,.274,.491],
 Bridge_ends:[.179,.365,1.246],
 Bridge_loops:[.56,.283,.161],
 Library_drop_base:[1.06,.98,1.48],
 Library_drop_head:[1.014,.536,.852],
 Library_drop_hold:[.811,.289,.499],
 Library_hold_card:[.395,.272,.19],
 Library_book_trucks:[.766,1.31,1.277],
 Library_stack_ladders:[.783,2.68,.62],
 Lounge_sign_posts:[.079,2.4,.079],
 Bay_runner:[10,.448,.244],
 Bay_rig:[.629,6.454,.563],
 Bay_pivot:[2.521,.724,.705],
 Bay_gauge:[1.017,1.079,.573],
 Bay_probe:[.434,.455,1.813],
 Bay_board:[3.987,.654,.367],
 Bay_tools:[2.378,1.24,1.023],
 Bay_rotor:[1.044,2.155,2.148],
 Bay_crab:[.854,.642,2.859],
 Bay_windlass:[1.944,1.523,2.038],
 Bay_lift_ticket:[.865,1.216,.182],
 Bay_lift_clip:[.872,.339,.618],
 Bay_sign:[.649,2.785,5.55],
 Bay_stay:[.29,1.59,.256],
 Bay_tug:[4.84,1.269,2.49],
 Bay_pin:[.746,.628,.876],
 Bay_flask:[.301,.506,.231],
 Bay_cup:[.187,.157,.187],
 Bay_bonnet:[1.834,.595,1.676],
 Bay_spool:[1.284,1.387,1.31],
 Bay_counterweight:[1.592,.855,1.961],
 Bay_socket:[.525,.295,.973],
 Marine_feed:[.446,1.081,1.182],
 Marine_section:[2.018,1.594,.172],
 Marine_strainers:[5.363,2.976,.19],
 Bay_hoist:[.525,1.341,.823],
 Lounge_star_lamp:[.928,1.17,.593],
 Lounge_transit:[1.732,2.008,.607],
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
for(const [name,positions] of [['Lounge_laminate',wingLaminate()],['Bridge_lens',bridgeTray()]]){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(positions,3));
 const b=MeshBVH.serialize(new MeshBVH(g,{targetLeafSize:8}));
 table[name]={version:b.version,vertices:g.attributes.position.count,
  roots:b.roots.map(b=>[...new Uint8Array(b)]),index:[...b.index]};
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
