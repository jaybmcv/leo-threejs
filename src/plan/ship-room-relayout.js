/** Registered native-room transforms, in metres. Desktop only. The board and
 * both spectator banks turn together. Its sightline now faces the +Z doorway.
 * The legacy room's -X entrance and pack display become the actual entrance.
 */
export const ARENA='d16-arena-1',GALLEY='d03-kitchen-5',OLD_X=8,NEW_X=4,DOOR_Z=17;
// The resident in createShipArea stands on the floor. A quarter-turn
// brings the upper landing under its mark, at the same plan coordinates.
export const ARENA_RESIDENT=Object.freeze({x:-12,z:-2.6,rise:.7});
export function changePoint(a,op){
 const [x,y,z]=a;if(op==='turn')return [NEW_X+z,y,OLD_X-x];
 if(op==='upperStep')return [x,y+ARENA_RESIDENT.rise,z];
 if(op==='row')return [x,y,z+Math.sign(z)*1.45];
 if(op==='gallery')return [x-4.4,y,z];
 if(op==='cabinet')return [x+4.0,y,z+3.2];
 if(op==='partition')return [-25.99,.005,9.08];
 if(op==='entrance')return [z,y,-x-9.02];
 if(op==='jamb')return [z,y*.87,-x-9.02];
 if(op==='header')return [2.13,.005,17.05];
 if(op==='standee')return [4.8+(z+1.2),y,15.5-(x+32.55)];
 return a;
}
export function invertArena(p){return [OLD_X-p[2],p[1],p[0]-NEW_X];}
const deckNames=/^(?:Mudwater_stage|Stage_step|Stage_fascia_trim|Stage_kick_light|Board_frame|Board_ray_inlay|Mudwater_podium|Mudwater_podium_screen|Podium_trim|Seat|Back|Stool_frame|Hologram_emitter|Hologram_beam_glow|Stage_spot_light(?:_glow)?|Lighting_truss|Truss_.*|Bleacher_tier|Tier_edge_stripe|Bench_frame|Bench_cushion|Bench_back|Arena_floor_inlay)$/;
const matches=/^(?:Mudwater_grid|Table_rug|Match_table|Match_table_pedestal|Crew_seat(?:_back)?|Chair_leg|Table_edge_trim|Pendant_lamp_.*|Polish_tailored_seam|Refined_games)$/;
export function changeFor(id,name,local,lo,hi,collision=false){
 const [x,y,z]=local;
 if(id===GALLEY){
  const centers=[-18,-9,0,9,18];if(!centers.some(cx=>lo[0]>=cx-1.21&&hi[0]<=cx+1.21)||lo[2]<-15.66||hi[2]>-14.35||lo[1]<-.055||hi[1]>2.78)return;
  if(!collision&&!/^(?:Equipment_cabinet|Cabinet_door|Refined_cabinet_hardware|Refined_display_graphics|Polish_instrument_bezel|Status_display)$/.test(name))return;return 'cabinet';
 }
 // The last two columns of the legacy card gallery hang across the registered opening.
 // Slide this full ten-column gallery bay left, preserving the spacing between frames.
 if(z>16.64&&z<16.91&&lo[0]>=-11.42&&hi[0]<=-.65&&(collision||/^Card_(?:frame|art|caption_label|picture_light)$/.test(name)))return 'gallery';
 if(!collision&&/^Pack_standee(?:_base|_trim)?$/.test(name)||collision&&lo[0]>=-23.72&&hi[0]<=-22.25&&Math.abs(Math.abs(z)-4)<1&&hi[1]<=2.15)return 'entrance';
 if(name==='Stair_lobby_partition'||name==='Stair_lobby_return_wall'||collision&&(
  lo[0]>=-26.02&&hi[0]<=-11.97&&lo[2]>=8.96&&hi[2]<=9.20||
  lo[0]>=-12.19&&hi[0]<=-11.97&&lo[2]>=8.96&&hi[2]<=17.05))return 'partition';
 if(!collision&&deckNames.test(name))return 'turn';
 // All four figure ranges, including the separate sole, share this support.
 // Never select an avatar, another room's half of a batch or a collider.
 if(!collision&&id===ARENA&&/^Cosmo_(?:body|clothes|shoes(?:\.001)?)$/.test(name)
    &&Math.abs(x-ARENA_RESIDENT.x)<.9&&Math.abs(z-ARENA_RESIDENT.z)<.9)return 'upperStep';
 const tableNear=[-9,-3.5].some(xx=>x>=xx-1.76&&x<=xx+1.76)&&Math.abs(Math.abs(z)-8)<1.22;
 if(tableNear&&(collision||matches.test(name)))return 'row';
 if(!collision&&!matches.test(name))return;
 // Collision triangles have an owner and no part name. Use the same separated
 // stage, stair and bleacher bounds as the source model; never select a shell.
 if(lo[1]<-.08||hi[1]>3.38)return;
 const stage=lo[0]>=-1.025&&hi[0]<=17.025&&lo[2]>=-7.06&&hi[2]<=7.06;
 const bank=lo[0]>=.96&&hi[0]<=15.04&&lo[2]>=-16.94&&hi[2]<=16.94&&Math.abs(z)>10.40;
 if(stage||bank)return 'turn';
}
export function sourceSeatChange(x,z){
 if((x>=.94&&x<=15.10&&Math.abs(z)>=10.40&&Math.abs(z)<16.95)||(x>=-.97&&x<=16.98&&Math.abs(z)<=7.01))return 'turn';
 if([-9,-3.5].some(cx=>Math.abs(x-cx)<1.76)&&Math.abs(Math.abs(z)-8)<1.22)return 'row';
}

export function entranceCollision(lo,hi){
 // Bounds of the legacy entrance's standalone collision proxies. They are
 // assigned to feature:mudwater in the prepared payload; the room shell is separate.
 if(lo[0]>=-26.14&&hi[0]<=-26.0&&lo[1]>=-.015&&hi[1]<=2.96&&lo[2]>=-2.28&&hi[2]<=2.28)return lo[1]>=2.799&&(hi[1]>2.90||hi[2]-lo[2]>4)?'header':'jamb';
 if(lo[0]>=-32.82&&hi[0]<=-32.28&&lo[1]>=-.015&&hi[1]<=2.14&&lo[2]>=-1.90&&hi[2]<=-.50)return 'standee';
}