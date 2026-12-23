import {supperCount} from '../plan/dining-places.js';
import {deckInk} from './ship-print.js';
import {bridgePaint,guidePen} from './bridge-paint.js';
import {sizeGuides,COMMAND,FULL} from './guide-coverage.js';
import {inkScale} from '../album.js';
import {sharedGardenSurface} from './ship-public-surfaces.js';
import {practicalLight,forumTextile} from './ship-interior-light.js';
import {measureWallPanels} from './ship-panel-fit.js';
import {cabinLining} from './ship-cabin-lining.js';
import {freightTransoms} from './ship-freight-transoms.js';
import {buildOverlookCorner} from './ship-overlook-corner.js';
// Fit the approved bridge-kit samples to the existing render faces. Native index ranges
// survive preparation, allowing furniture, glass, signs and preserved rooms to share a
// draw with fitted architecture. Coordinates are continuous across partitions.
import * as T from 'three';
import register from '../plan/ship-finish-register.json' with {type:'json'};
const names={white:'White Refit',liner:'Ocean Liner',flight:'Flight Test',observatory:'Observatory',preserve:'Preserve'};
export const finishForRoom=(id,d)=>names[register.rooms[id]??register.decks[d]]||'Preserve';
const codes={white:1,liner:2,flight:3,observatory:4,preserve:0};
export function guideOwner(q){return q.owner?.room||(typeof q.owner==='string'?q.owner.split('|')[0]:null)||q.patchOwner?.split?.('|')[0]||null;}
export function roleOf(n){
 if(n==='Forum_terrace_floor'||n==='Forum_oval_inlay')return 1;
 if(/^(?:Ceiling_light|V2_public_finish_light|V2_commons_hall_lights|Gallery_warm_light|Gallery_end_light)$/.test(n))return 7;
 if(n==='V2_outer_room_wall'||n==='Smooth_pressure_envelope_v2_V32_Ceramic_satin')return 2;
 if(n==='V2_outer_room_ceiling'||n==='P6_atrium_soffits'||n==='Stair_top_ceiling')return 3;
 if(n==='V2_lounge_shoulder_soffit')return 5; // one mesh has both the vertical fascia and its horizontal return
 if(n==='V2_lounge_shoulder_reveal'||n==='V2_lounge_shoulder_mullion')return 4;
 if(n==='P6_atrium_floor_actual'||n==='P6_atrium_paving'||n==='V2_observatory_gallery_tread'||n==='V2_observatory_ramp_tread')return 1;
 if(n==='Deck_slab'||n==='Crown_observation_floor')return 1;
 if(n==='Crown_roof')return 3;
 if(n==='V2_guard_cap')return 6;
 if(n==='V2_glass_wall')return 2; // the shell calls opaque partition faces by the same name; material checked upstream.
 if(/^(?:(?:Room_end|Outboard|Side|Entry|Closed_end|End)_wall|Wall_(?:sill|header|pier)|(?:Consultation|Procedure|Privacy)_partition|(?:Machinery|Tank|Pod)_(?:side|aft)_enclosure|Pod_side_panel|(?:Pod_forward|Machinery_forward|Machinery_aft|Reservoir)_bulkhead(?:_header)?|Pressure_chamber_side|Repeated_(?:Cabin_(?:side|back)_wall|Ensuite_partition)|Launch_B_freight_shaft_wall_(?:side|back)|Stair_gallery_door_header)$/.test(n))return 2;
 if(n==='Wall_mullion'||/^V2_prototype_garden_(window_reveal|hull_frame)$/.test(n))return 4;
 if(n==='V2_facade_terraces_and_atrium_roof'||n==='P6_atrium_room_returns'||n==='P6_atrium_room_sides')return 5;
 if(n==='V2_facade_piers'||n==='P6_atrium_room_ends')return 2;
 if(!n||/Glass|glazing|infill|lamp|light|diffuser|display|control|sign|equipment|Planter|painting|mural|aquarium/i.test(n))return 0;
 if(/^(Keel_club_deck$|(?:V2_(?:hull_room|room|corridor|public|commons_hall|prototype_garden|clubhouse_connection)|Connected_transit|Lift_lobby_hex|Command_entry|Command_spine|Bridge|Aft_link|Finished|Machinery_hall|Pod_maintenance|Pressure_chamber|Reservoir_bay|Atrium_garden|Lounge_porch)_floor(?:_finish)?$)|^Arrival_Liner_(guide_deck|parquet)$|^(Deck_floor|Floor_plate|Residential_floor|V2_floor)$/i.test(n))return 1;
 if(/^(?:V2_(?:hull_room_(?:side_walls|hull_wall|entry_returns)|pressure_lining|lower_hull_wall_return|prototype_garden_side_walls|public_finish_panel|forum_upper_wall)|Refined_corridor_lining|Stair_(?:lobby_partition|outer_wall|end_wall|gallery_wall)|Briefing_wall|Crew_gallery_wall_panel|Lounge_walkway_wall|Arrival_Liner_partition_fittings|(?:Cabin|Suite|Residential)_(?:side_wall|rear_wall|partition|wall).*)$/i.test(n))return 2;
 if(/^(?:V2_(?:room|hull_room|distribution|commons_hall|prototype_garden)_ceiling|Truss_ceiling_plate|Tank_acoustic_ceiling|Ceiling|Arrival_Liner_ceiling_skin|Residential_ceiling)$/i.test(n))return 3;
 if(/^(?:V2_(?:hull_room_window_reveal|public_finish_trim)|Crew_gallery_wall_(?:header|post))$/i.test(n))return 4;
 return 0;
}
// The first four overrides are finishes. Use the next available code for
// an unowned public ceiling. Its low three bits still select the roof pass.
// Keep reading the colour from the deck, including at an atrium cutout.
export const PUBLIC_ROOF=3+8*5;
const frag=`
uniform sampler2D shipPlateAtlas,shipZoneAtlas;
uniform vec2 shipForumCenter;
varying highp vec3 kitWorld;
varying highp vec3 kitFaceNormal;
varying highp vec2 fittedPanel;
varying float kitPart;
vec3 stock=vec3(0.);
float railLip=1.;
float galleryWidth(ivec2 cell){
 vec3 c=texelFetch(shipZoneAtlas,cell,0).rgb*255.;
 return dot(c,vec3(1.,1./256.,1./65536.));
}
float kitHash(vec2 p){return fract(sin(dot(mod(p,179.),vec2(127.1,311.7)))*4531.123);}
vec3 shipSample(vec2 p,float i){
 vec2 gradX=dFdx(p)/8.,gradY=dFdy(p)/8.;
 vec2 ij=vec2(mod(i,8.),7.-floor(i/8.)),local=clamp(fract(p),.005,.995);
 return textureGrad(shipPlateAtlas,(ij+local)/8.,gradX,gradY).rgb;
}
${practicalLight}
${forumTextile}
void shipSurface(inout vec3 face){
 float tag=floor(kitPart+.5);bool pressure=tag==234.;bool atriumPaving=tag==244.;bool passage=tag==${PUBLIC_ROOF}.;
 float code=atriumPaving?1.:passage?3.:pressure||tag==242.?2.:mod(tag,64.),role=mod(code,8.),overrideCode=floor(code/8.);
 bool forumWall=tag==235.,forumCeiling=tag==236.;
 if(tag==237.||tag==238.){
  vec2 a=kitWorld.xz;
  bool tier=tag==237.;
  if(tier||(a.x>=161.&&a.x<203.5&&abs(a.y)<3.47)){
   face=abs(kitFaceNormal.y)>.6?forumRug(a,(a+vec2(1.56,1.325))/vec2(3.12,2.65)):vec3(.30,.178,.069);
   return;
  }
  role=1.;overrideCode=2.;
 }
 if(forumWall||forumCeiling){role=forumWall?2.:3.;overrideCode=2.;}
 if(tag==251.||tag==252.||tag==253.){role=tag==253.?1.:4.;overrideCode=0.;}
 // The ceramic pressure skin stays original from the outside. At the command
 // decks only its cockpit-facing back is exposed between native inner linings.
 // A lower room's vertical entry return projects through the tall bridge
 // roof at x=186.38, 14–48 cm in front of the intact pressure lining.
 // Above the public soffit this face has no door or window to surround.
 if(tag==242.&&kitWorld.y>39.88&&kitWorld.y<46.&&kitWorld.x>170.&&kitWorld.x<200.&&abs(kitWorld.z)<38.)discard;
 if(pressure&&(gl_FrontFacing||kitWorld.y<28.28||kitWorld.x<92.||kitWorld.x>205.||abs(kitWorld.z)>61.||cameraPosition.x<92.||cameraPosition.x>207.||cameraPosition.y<27.8||cameraPosition.y>45.8||abs(cameraPosition.z)>60.))return;
 if(role<.5||kitWorld.y< -39.88)return; // preserve the original Keel Club finish
 vec3 N=normalize(cross(dFdx(kitWorld),dFdy(kitWorld)));
 if(role==1.&&N.y<-.55)role=3.;
 if(role==5.)role=abs(N.y)<.6?2.:(N.y>0.?1.:3.);
 float d=kitWorld.y< -39.88?0.:clamp(1.+floor((kitWorld.y+39.7+(role==3.?-.08:.08))/4.),1.,20.);
 vec2 loc=clamp((kitWorld.xz+vec2(288.,120.))/vec2(576.,240.),.0001,.9999);
 vec2 zone=(vec2(mod(d,4.),floor(d/4.))+loc)/vec2(4.,6.);
 vec4 zg=texture2D(shipZoneAtlas,vec2(zone.x,1.-zone.y));
 if(tag==250.){if(d>=17.&&d<=19.&&zg.b>.50)discard;return;}
 float look=(overrideCode>0.?overrideCode:floor(zg.r*5.1+.5))-1.;
 // The atrium paving spans the ship. Its public halls use the same white plates as cabin thresholds, while the park and its prom continue in travertine.
 bool residentialHall=d==6.&&role==1.&&zg.b>.50;
 if(atriumPaving&&(d!=6.||zg.b<.15||abs(kitFaceNormal.y)<.55))return;
 if(residentialHall||atriumPaving)look=0.;
 // Several two-storey atrium room faces reach the garden promenade from
 // below. Only their shared passage side inherits this deck's wall panels.
 // The raised stage enclosure belongs to Deck 16. Its inward wall faces
 // and overhead stay ivory, including the part above the Deck 17 datum.
 // The reverse of the same wall faces the public Observatory passage.
 bool forumInside=(forumCeiling&&N.y<-.55)||(forumWall&&dot(N.xz,shipForumCenter-kitWorld.xz)>0.);
 if(d>=17.&&d<=19.&&!forumInside&&overrideCode!=1.&&role<=4.){
  vec2 normalXZ=length(N.xz)>.2?normalize(N.xz):vec2(0.);
  vec2 ahead=zone+normalXZ*vec2(1.1/(576.*4.),1.1/(240.*6.));
  float publicSide=role==2.?texture2D(shipZoneAtlas,vec2(ahead.x,1.-ahead.y)).b:zg.b;
  if(publicSide>.5)look=3.;
 }
 bool upperShell=(pressure||(tag>=192.&&tag<234.))&&kitWorld.y>28.28&&kitWorld.x>92.&&kitWorld.x<205.&&abs(kitWorld.z)<61.;
 if(upperShell)look=kitWorld.y>36.30?2.:3.;
 if(look<0.)return;
 // These lines belonged to the old ornamental kit, with no collision.
 // Actual frames, casings, and the continuous deck supply their replacements.
 // Deck 1 keeps the native world-aligned hex finish across slab and lanes.
 if(d==1.&&tag==252.)return;
 if(tag==251.||tag==252.)discard;
 if(tag==253.&&normalize(kitFaceNormal).y<.75)return;
 // The legacy public rectangle was drawn at 52 mm from the room centreline
 // over the native 50 mm room face. It ends before the ends of the real wall.
 // The native shell now supplies the complete guide finish and door cut-out.
 if(tag>=128.&&tag<192.&&d!=2.)discard;
 if(role==7.)discard;
 // Assign only verified architectural faces. Preserve the forum, special
 // artwork, hull exterior, and front of the Deck 1 window returns.
 if(role<=6.&&kitWorld.y<115.&&!(d==1.&&role==2.&&kitWorld.z>76.)){
  // Only the horizontal guard at the promenade lip gets the handhold.
  // Interpolate the two actual half-metre stations, including on a taper.
  if(role==6.&&d>=7.&&abs(kitWorld.y-(4.*d-42.6))<.031&&abs(kitWorld.z)>11.
   &&distance(cameraPosition,kitWorld)<8.&&textureSize(shipZoneAtlas,0).x>=3072){
   float x=clamp((kitWorld.x+128.)*2.,0.,766.);
   ivec2 j=ivec2(textureSize(shipZoneAtlas,0).x/4+int(x),int(d));
   float a=galleryWidth(j),b=galleryWidth(j+ivec2(1,0));
   if(min(a,b)>0.)railLip=(abs(kitWorld.z)-mix(a,b,fract(x)))*inversesqrt(1.+4.*(a-b)*(a-b));
  }
  stock=vec3(role,look,passage?d:role==1.&&zg.g>.42?1.:0.);
  return;
 }
 if(role==6.){if((d==18.||d==19.)&&look==3.){float lane=abs(fract((abs(N.z)>.55?kitWorld.x:kitWorld.z)*.35)-.5);
 face=mix(vec3(.10,.14,.17),vec3(.66,.68,.49),abs(N.y)>.55&&lane<.35?.74:.09);}return;}
 if(role==4.){face=look==1.?vec3(.47,.33,.16):look==3.?vec3(.22,.31,.40):look==2.?vec3(.17,.22,.24):vec3(.42,.49,.48);return;}
 vec2 cell=(kitWorld.xz+vec2(1.56,1.325))/vec2(3.12,2.65);
 float roll=kitHash(floor(cell)),k=1.;
 if(kitWorld.y>120.&&role==3.&&overrideCode==2.){
  // The actual crown roof doubles as the ship's external cap. Its underside
  // alone receives ivory coffers between the existing 4 m bronze ribs.
  if(kitWorld.y>125.52||abs(N.y)<.65)return;
  vec2 soffit=vec2((kitWorld.x+268.)/4.,(kitWorld.z+1.325)/2.65);
  face=shipSample(soffit,20.);return;
 }
 // The fin crown is 84 m above Deck 20, outside the deck zoning atlas.
 // Keep its authentic slab, lift aperture and rim, and use the same liner
 // parquet sample around the eight native banquettes and the island bar.
 if(kitWorld.y>115.&&role==1.&&overrideCode==2.){
  if(kitWorld.y<120.285||abs(N.y)<.65)return;
  vec2 a=vec2(kitWorld.x,abs(kitWorld.z));float pad=min(min(length(a-vec2(-269.,9.)),length(a-vec2(-258.,9.))),min(length(a-vec2(-214.,9.)),length(a-vec2(-204.,5.4))))-2.34;
  vec2 qb=abs(kitWorld.xz-vec2(-232.,0.))-vec2(5.98,5.35);float pen=min(pad,length(max(qb,0.))+min(max(qb.x,qb.y),0.));
  float aa=max(.002,fwidth(pen));vec3 timber=shipSample(cell,28.),field=shipSample(cell,17.);
  face=mix(timber,field,smoothstep(-aa,aa,pen));face=mix(vec3(.48,.33,.17),face,smoothstep(.032-aa,.032+aa,abs(pen)));return;
 }
 if(role==1.){k=zg.g>.42?2.:(roll<.10?14.:roll<.17?3.:roll<.23?13.:1.);}
 if(role==2.){vec3 F=length(kitFaceNormal)>.5?normalize(kitFaceNormal):N;
 // Authored face normals are constant across a flat wall. Pixel derivatives
 // of far-from-origin world coordinates previously jittered the UV basis
 // on adjoining pixels, especially around straight wall panel seams.
 vec2 tangent=normalize(vec2(-F.z,F.x)+vec2(.000001));if(abs(tangent.x)>.99999)tangent=vec2(1.,0.);else if(abs(tangent.y)>.99999)tangent=vec2(0.,1.);else if((abs(tangent.x)>=abs(tangent.y)?tangent.x:tangent.y)<0.)tangent=-tangent;
 float lateral=dot(kitWorld.xz,tangent);
 // Freight Control's fifteen 3.30 m window bays cross a pressure lining
 // tessellated every half metre. Project the kit in the window run's axes.
 // Projecting each strip onto its own normal sheared adjacent pieces of art.
 if(d==1.&&kitWorld.z>76.&&kitWorld.x>=108.&&kitWorld.x<=157.50&&abs(F.z)>.65){
  float u=(kitWorld.x-108.)/3.30;
  float v=kitWorld.y>=-37.4?mix(.335,.99,clamp((kitWorld.y+37.4)/1.20,0.,1.)):
          kitWorld.y<=-38.8?mix(.01,.30,clamp((kitWorld.y+39.70)/.90,0.,1.)):.32;
  // A jamb between the windows stays plain beneath the physical reveal.
  face=shipSample(vec2(u,v),16.*look);return;
 }
 if(upperShell&&kitWorld.y>36.30){
 // The bowed bridge roof has hundreds of differently angled strips. An
 // unrolled chart along the ship axis is continuous over those native faces.
 cell=vec2((kitWorld.x+1.56)/3.12,(kitWorld.z+.34*kitWorld.y)/3.12);
 face=shipSample(cell,16.*look);return;
 }
 if(upperShell)lateral=kitWorld.x+.30*kitWorld.z;
 float fy=(d<.5?-51.7:-39.7+(d-1.)*4.);
 cell=fittedPanel.y>=1.99?fittedPanel-vec2(0.,2.):vec2(lateral/3.12,(kitWorld.y-fy)/3.73);k=0.;}
 if(role==3.){float bay=mod(floor(cell.x)+16.,4.),row=mod(floor(cell.y)+16.,4.);
 bool lamp=mod(floor(cell.x)+floor(cell.y)*2.+600.,d==19.?14.:6.)==0.;
 if(lamp&&abs(kitFaceNormal.y)>.55)shipLens(cell,look);
 k=lamp?7.:row==2.&&roll<.58?8.:4.;if(distance(kitWorld,cameraPosition)>55.&&bay==0.)k=lamp?9.:5.;if(distance(kitWorld,cameraPosition)>55.&&bay==3.)k=lamp?10.:6.;}
  if(role==1.&&look==1.&&zg.g>.42){
  face=shipSample(cell,16.*look+12.);
  vec2 zUV=vec2(zone.x,1.-zone.y),px=1./vec2(textureSize(shipZoneAtlas,0)),inside=fract(zUV/px);
  float left=texture2D(shipZoneAtlas,zUV-vec2(px.x,0.)).g,right=texture2D(shipZoneAtlas,zUV+vec2(px.x,0.)).g;
  float bottom=texture2D(shipZoneAtlas,zUV-vec2(0.,px.y)).g,top=texture2D(shipZoneAtlas,zUV+vec2(0.,px.y)).g;
  float edge=min(min(left<.42?inside.x:2.,right<.42?1.-inside.x:2.),min(bottom<.42?inside.y:2.,top<.42?1.-inside.y:2.))*.75;
  float aa=max(.001,fwidth(edge));face=mix(vec3(.52,.351,.15),face,smoothstep(.042-aa,.042+aa,edge));
 }else face=shipSample(cell,16.*look+k);
 if(role==2.&&look==3.&&abs(N.y)<.88&&(d==18.||d==19.)&&kitWorld.x>100.){
  observatoryFrieze(face,cell);
 }
 #ifdef LEO_INTERIOR_LIGHT
 if(!atriumPaving&&!pressure&&role>=1.&&role<=3.&&d>2.&&kitWorld.y<40.3&&overrideCode!=1.)
  leoSurface=vec3(role,look,d);
 #endif
}
`;
function coat(m,plate,zones){
 const n=m.clone(),parts={mask:FULL};
 const gallery=zones.userData.diningGallery;
 // Both the hook and its key describe the source at the instant of
 // the copy. A later hardware hook on the original is absent here.
 const before=m.onBeforeCompile.bind(m),base=m.customProgramCacheKey();
 n.name=m.name+'_guide';
 n.onBeforeCompile=(s,r)=>{before(s,r);
 s.uniforms.shipPlateAtlas={value:plate};s.uniforms.shipZoneAtlas={value:zones};s.uniforms.shipForumCenter={value:zones.userData.forumCenter};
 s.vertexShader='attribute float shipPart; attribute vec2 shipPanelUV; varying highp vec2 fittedPanel; varying highp vec3 kitWorld; varying highp vec3 kitFaceNormal; varying float kitPart;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 kw=vec4(transformed,1.);vec3 guideN=normal;
 #ifdef USE_BATCHING
 kw=batchingMatrix*kw;guideN=mat3(batchingMatrix)*guideN;
 #endif
 #ifdef USE_INSTANCING
 kw=instanceMatrix*kw;guideN=mat3(instanceMatrix)*guideN;
 #endif
 kitWorld=(modelMatrix*kw).xyz;kitPart=shipPart;fittedPanel=shipPanelUV/256.;kitFaceNormal=mat3(modelMatrix)*guideN;
 #ifdef USE_INSTANCING
 // The outer walls of a 3.18 m cabin are at 1.71 m, the stand-in
 // walls at 1.70 m. Flag just that outward face, never its inside
 // or the corridor end. Charts on the real panelling are unsigned.
 if(shipPart==13.&&position.x*normal.x>1.65&&abs(position.x)<1.72)
  fittedPanel=vec2(-1.,position.z*.25);
 #endif
 // Legacy public wall and floor skins sit only fractions of a millimetre
 // from the backing shell. Translate the skin by a measured physical
 // offset in view space before the renderer derives logarithmic depth.
 if(kitWorld.y>=-39.88 && shipPart>=64.&&shipPart<192.){
  if(shipPart>=128.)mvPosition.xyz+=normalize(normalMatrix*normal)*.0035;
  else mvPosition.xyz+=mat3(viewMatrix)*vec3(0.,.005,0.);
  gl_Position=projectionMatrix*mvPosition;
 }else if(shipPart==253.&&kitFaceNormal.y>.65&&kitWorld.y>=-39.88){
  // Where the two native floor systems meet, the structural slab and the
  // finished room can have identical elevations. Keep the fallback beneath
  // the finished panels; its walkable collision surface stays unchanged.
  mvPosition.xyz+=mat3(viewMatrix)*vec3(0.,-.018,0.);
  gl_Position=projectionMatrix*mvPosition;
 }`);
 s.uniforms.inkScale=inkScale;
 // The print is final linear colour. On fully covered opaque stock the
 // base lighting, practical maps and tone curve cannot reach the screen.
 // Leave cutouts, original artwork, log depth, output encoding and fog
 // on their normal paths. The corner hook follows the albedo marker.
 const solid=!n.transparent&&!n.alphaTest&&!n.alphaHash&&!n.alphaMap&&!n.transmission&&n.isMeshStandardMaterial;
 // Select the topmost print once. The command skin fully covers
 // its backing, so it never needs to evaluate the lower deck kit.
 const start=solid?'if(stock.x>.5){gl_FragColor=vec4(1.);}else{':'';
 const end=solid?'}':'';
 const command=parts.mask&COMMAND;
 const drawing=(command?bridgePaint:guidePen)+deckInk(parts.mask,s.instancing);
 const override=command?'if(!bridgePrint(gl_FragColor.rgb))':'';
 s.fragmentShader=(gallery?'#define DINING_GALLERY\n':'')+frag+drawing+s.fragmentShader.replace('#include <tonemapping_fragment>','#include <tonemapping_fragment>\n'+end+override+'printDeck(gl_FragColor.rgb);')
  .replace('#include <color_fragment>','#include <color_fragment>\nshipSurface(diffuseColor.rgb);\n'+start+'\n /* ship-albedo */')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=shipRadiance;');};
 // The guide can offset depth, but neither stage reads a draw or vertex ID.
 n.onBeforeCompile.finishAtlas=plate;n.onBeforeCompile.finishZones=zones;
 n.onBeforeCompile.shipPlateOffsets=true; n.onBeforeCompile.solidPlateWitness=m.onBeforeCompile===T.Material.prototype.onBeforeCompile;
 n.onBeforeCompile.orderedMultiDraw=m.onBeforeCompile===T.Material.prototype.onBeforeCompile||m.onBeforeCompile.orderedMultiDraw===true;
 n.defaultAttributeValues={...m.defaultAttributeValues,shipPanelUV:[0,0]};
 n.onBeforeCompile.guideParts=parts;
 n.customProgramCacheKey=()=>base+(gallery?'shipGuide15Gallery':'shipGuide15')+'|ink'+parts.mask;
 return n;
}
// The forwardmost sky gardens are three decks tall. A cap authored in Deck
// 17's band disappears in the Deck 18/19 overlook, exposing the distant glass.
// Keep only the source's upper, corridor-facing triangles in this persistent
// draw. Clip at the floor without extending the authored pressure boundary.
function upperGardenEnds(scene,plate,zones){
 const pos=[],seen=new Set(),v=new T.Vector3(),raw=[];
 scene.traverse(o=>{const g=o.geometry;if(!o.isMesh||o.isInstancedMesh||!g?.userData.preparedRanges||o.material?.transparent)return;
 for(const r of g.userData.preparedRanges){if(r.finish!=='V2_prototype_garden_side_walls')continue;const P=g.attributes.position,I=g.index;
 for(let t=r.start*3;t<(r.start+r.count)*3;t+=3){const tri=Array.from({length:3},(_,j)=>v.fromBufferAttribute(P,I?I.getX(t+j):t+j).applyMatrix4(o.matrixWorld).toArray());
 if(tri.some(q=>Math.min(Math.abs(q[0]-132),Math.abs(q[0]-129.76))>.035)||tri.every(q=>q[1]<=28.299)||Math.min(...tri.map(q=>Math.abs(q[2])))<20)continue;
 const key=tri.map(q=>q.map(x=>Math.round(x*500)).join(',')).sort().join('/');if(seen.has(key))continue;seen.add(key);
 const clip=(poly,h,up)=>{const next=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],A=up?a[1]>=h:a[1]<=h,B=up?b[1]>=h:b[1]<=h;if(A)next.push(a);if(A!==B){const u=(h-a[1])/(b[1]-a[1]);next.push(a.map((x,i)=>x+(b[i]-x)*u));}}return next;};
 let polygon=clip(clip(tri,28.30,true),35.51,false);for(let j=1;j+1<polygon.length;j++)raw.push([polygon[0],polygon[j],polygon[j+1]]);}
 }});
 for(const tri of raw)for(const q of tri)pos.push(q[0]+.016,q[1],q[2]);
 if(!pos.length)return 0;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();g.setAttribute('shipPart',new T.BufferAttribute(new Uint8Array(pos.length/3).fill(34),1));g.computeBoundingSphere();const m=new T.MeshStandardMaterial({name:'Observatory garden end returns',color:0xffffff,roughness:.7,side:T.DoubleSide});
 const o=new T.Mesh(g,coat(m,plate,zones));o.name='Upper garden end returns';o.userData.noCollide=true;scene.add(o);return pos.length/9;
}
// The desktop tread is opaque. One-metre apron cells leave light slivers
// between the last whole cell and a wall inset by the passage refit.
// Lay the same shader on the finished outline, keeping the room floors,
// lift wells and stair openings clear. The walking colliders stay untouched.
export function fitCargoTread(group,layout){
 const mesh=group?.children.find(o=>o.name==='Walk_hex_floor'&&o.isMesh);
 const slab=layout.decks[0].slab;
 const rooms=layout.rooms.filter(r=>r.deck===1&&!r.aggregate);
 if(!mesh||!slab?.outline?.length||rooms.some(r=>!r.polygon?.length))return;
 const points=poly=>poly.map(([x,z])=>new T.Vector2(x,-z));
 const field=new T.Shape(points(slab.outline));
 for(const r of [...slab.holes,...rooms])field.holes.push(new T.Path(points(r.polygon)));
 const geometry=new T.ShapeGeometry(field).rotateX(-Math.PI/2);
 mesh.geometry.dispose();
 mesh.geometry=geometry;
}

// Desktop bands share positions across material and spatial cuts. The
// same indexed corner may be on a room finish AND the structural slab.
// A face id is categorical. Interpolating 17 to 253 makes one triangle
// visit intermediate ids including discarded trim and ceilings.
//
// Keep every original pool where a common id fits. Only on the few
// conflicting pieces, split the render vertices by (source, id).
// The order and bounds of the triangles, the original physics buffer
// and the material used to merge this run all stay the same.
export function separatePrintFaces(g,roles,stats,scratch){
 const {index,attributes,userData}=g,ix=index.array,ranges=userData.preparedRanges;
 const part=attributes.shipPart.array;
 let split=false;
 for(let j=0;j<roles.length&&!split;j++){
  const {start,count}=ranges[j],end=Math.min(ix.length,(start+count)*3),wanted=roles[j];
  for(let i=start*3;i<end;i++)if(part[ix[i]]!==wanted){split=true;break;}
 }
 if(!split)return;
 const corners=new Uint8Array(ix.length);
 for(let j=0;j<roles.length;j++){
  const {start,count}=ranges[j];
  corners.fill(roles[j],start*3,(start+count)*3);
 }
 // One scratch table for the pool. Re-use adjacent runs with the
 // same finish and make a new vertex at a change of material.
 const n=attributes.position.count;
 if(!scratch.ids||scratch.ids.length<n)scratch.ids=new Uint32Array(n);
 const {ids}=scratch;
 const source=new Uint32Array(ix.length),tags=new Uint8Array(ix.length);
 const order=new Uint32Array(ix.length);
 let count=0;
 for(let i=0;i<ix.length;i++){
  const v=ix[i],tag=corners[i];
  if(!ids[v]||tags[ids[v]-1]!==tag){
   source[count]=v;tags[count]=tag;ids[v]=++count;
  }
  order[i]=ids[v]-1;
 }
 for(let i=0;i<count;i++)ids[source[i]]=0;
 for(const [name,a] of Object.entries(attributes)){
  if(name==='shipPart')continue;
  const {array,itemSize:n}=a,b=new array.constructor(n*count);
  for(let i=0,j=0;i<count;i++){
   const u=n*source[i];
   for(let k=0;k<n;k++)b[j++]=array[u+k];
  }
  const local=new T.BufferAttribute(b,n,a.normalized);
  local.gpuType=a.gpuType;local.name=a.name;
  g.setAttribute(name,local);
 }
 g.setAttribute('shipPart',new T.BufferAttribute(tags.slice(0,count),1));
 g.setIndex(new T.BufferAttribute(count<65535?new Uint16Array(order):order,1));
 stats.splitRuns++;
 stats.localVertices+=count;
 stats.localBytes+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index.array.byteLength);
}

// The finish map is four by six tiles, numbered 0 to 20. Store the
// half-breadth survey in the unused tail, without another sampler or
// attribute on the ship. A misplaced guard or a stair keeps its own finish.
function galleryWidths(ctx,layout){
 const width=768,height=21,strip=ctx.createImageData(width,height);
 for(const deck of layout.decks){
  if(!deck.atrium?.outline||deck.number<7||deck.number>20)continue;
  const row=height-1-deck.number;
  for(const [x,z] of deck.atrium.outline){
   if(z<=0)continue;
   const column=Math.round(2*(x+128));
   if(column<0||column>=width)continue;
   const i=(row*width+column)*4,fixed=Math.round(z*65536);
   strip.data[i]=fixed>>16;strip.data[i+1]=(fixed>>8)&255;
   strip.data[i+2]=fixed&255;strip.data[i+3]=255;
  }
 }
 ctx.putImageData(strip,ctx.canvas.width/4,ctx.canvas.height-height);
}

import {yieldEvery} from '../v2/yield-to-page.js';
export async function installShipInteriorFinish(scene,layout,renderer,turn=null){
 const pause=turn&&yieldEvery(10,turn);
 fitCargoTread(scene.getObjectByName('Walk_hex_floor'),layout);
 const loader=new T.TextureLoader(),[plate,zones]=await Promise.all([loader.loadAsync(__SHIP_PLATES__),loader.loadAsync(__SHIP_ZONES__)]);
 const opening=layout.rooms.find(r=>r.id==='d16-voyage-forum-bow')?.ceilingExtension?.polygon||[];
 zones.userData.diningGallery=scene.userData.shipFixtureFinish?.grandDining?.tables===supperCount;
 zones.userData.forumCenter=opening.reduce((p,[x,z])=>p.add(new T.Vector2(x,z)),new T.Vector2()).multiplyScalar(1/Math.max(1,opening.length));
 plate.colorSpace=T.SRGBColorSpace;plate.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy());
  // Place accent fields beneath existing stations using their native matrices and
 // room owners. Work in the same deck mask as the main route to union their borders.
 const cvs=document.createElement('canvas');cvs.width=zones.image.width;cvs.height=zones.image.height;const ctx=cvs.getContext('2d');ctx.drawImage(zones.image,0,0);
 const w=cvs.width/4,h=cvs.height/6,mat=new T.Matrix4(),center=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion(),roomsById=new Map(layout.rooms.map(r=>[r.id,r]));
 const fields=new Set();scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isInstancedMesh||!/^P4_(table_top|desk_top|workbench_top|counter_top|community_table|low_table)(?:$|_)/.test(o.name))return;
 const runs=o.userData.ownerRuns;if(!runs?.length)return;for(const run of runs){const r=roomsById.get(run.room),look=r&&(register.rooms[r.id]||register.decks[r.deck]);if(look!=='liner'||r.deck===2)continue;
 for(let i=run.start;i<Math.min(o.count,run.start+run.count);i++){o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);mat.decompose(center,quat,scale);
 const x=center.x,z=center.z,key=[r.deck,x.toFixed(2),z.toFixed(2)].join('/');if(fields.has(key))continue;fields.add(key);
 ctx.save();ctx.translate((r.deck%4)*w,Math.floor(r.deck/4)*h);ctx.scale(w/576,h/240);ctx.translate(288,120);
 if(r.polygon?.length){ctx.beginPath();r.polygon.forEach(([a,b],j)=>j?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.closePath();ctx.clip();}
 ctx.translate(x,z);ctx.rotate(-2*Math.atan2(quat.y,quat.w));const A=Math.max(1.7,Math.abs(scale.x)+.82),B=Math.max(1.4,Math.abs(scale.z)+.82);
 // A desk adds parquet coverage only. Preserve the baked room ID and the public-passage channel.
 ctx.globalCompositeOperation='lighter';ctx.fillStyle='rgb(0,160,0)';ctx.fillRect(-A/2,-B/2,A,B);ctx.restore();}
 }});
 galleryWidths(ctx,layout);
 zones.image=cvs;zones.needsUpdate=true;
 zones.magFilter=zones.minFilter=T.NearestFilter;zones.generateMipmaps=false;
 if(pause)await pause();
 const classified=[],scratch={},sleeper=cabinLining(layout);
 const rooms=new Map([...layout.rooms,...layout.fixedRooms].map(r=>[r.id,r.deck])),mats=new Map(),memo=new Map(),rolePools=new WeakMap(),charts=measureWallPanels(scene),result={splitRuns:0,localVertices:0,localBytes:0,wallPanelRuns:charts.runs,fittedWallFaces:charts.faces,panelCoordinateBytes:charts.bytes,roleBytes:0,stationFields:fields.size,meshes:0,faces:0,roles:{},owners:{},sources:{}};
 const classify=o=>{
 let g=o.geometry,m=o.material;if(/^Keel_club(?:_|$)/i.test(o.name))return;if(!o.isMesh||!g?.attributes.position||!m||Array.isArray(m)||m.transparent||m.isShaderMaterial||o.userData.collisionOnly||o.userData.fixtureFinish)return;
 const original=g;
 if(!memo.has(original)){
 const rs=g.userData.preparedRanges||[],parts=g.userData.finishParts||[],cabin=/^Cabin_v2_shell_|^V2_batched_envelope_/.test(o.name);
 if(cabin)g=sleeper(g,o.userData.template,charts);
 let data=null,roleAttribute=null,renderIndex=null;const P=g.attributes.position,count=P.count,ix=g.index?.array,indices=ix?.length||count;
 const roles=ix&&rs.length&&!cabin?new Uint8Array(rs.length):null;let range=0;
 function stamp(from,end,name,owner,role){
 owner=owner?.split?.('|')[0]||owner;const shared=sharedGardenSurface(owner,name);role=shared||role;if(!role)return;
 const deck=rooms.get(owner),look=shared?'observatory':register.rooms[owner];
 if(look==='preserve'||(deck===2&&look==='liner'))return;
 let c=name==='V2_observatory_gallery_tread'||name==='V2_observatory_ramp_tread'?codes.observatory:name==='Crown_observation_floor'||name==='Crown_roof'?codes.liner:look?codes[look]:0;if(cabin)c=1;
 // Prepared bands partition an indexed vertex pool. Preserve that partition for
 // the face-role attribute as well, so the full ship pool is uploaded just once.
 if(!data){roleAttribute=rs.length&&ix?rolePools.get(P.array):null;if(!roleAttribute){roleAttribute=new T.BufferAttribute(new Uint8Array(count),1);result.roleBytes+=count;if(rs.length&&ix)rolePools.set(P.array,roleAttribute);}data=roleAttribute.array;}
 const tag=name==='P6_atrium_floor_actual'||name==='P6_atrium_paving'?244:name==='Smooth_pressure_envelope_v2_V32_Ceramic_satin'?234:name==='V2_hull_room_entry_returns'&&(!g.boundingBox||g.boundingBox.max.y>39.88)?242:role+8*c+(name==='V2_public_finish_panel'?128:name==='V2_public_floor_finish'?64:name==='V2_outer_room_wall'||name==='V2_hull_room_hull_wall'?192:0);
 const forum=owner==='d16-voyage-forum-bow';
 const assigned=!owner&&name==='V2_distribution_ceiling'?PUBLIC_ROOF:
  forum&&name==='V2_forum_upper_wall'?235:forum&&role===3?236:
  forum&&(name==='Forum_terrace_floor'||name==='Forum_oval_inlay')?237:forum&&name==='V2_room_floor'?238:
  name==='Gallery_warm_light'||name==='Gallery_end_light'?250:name==='V2_public_finish_trim'?251:name==='V2_public_floor_finish'?252:name==='Deck_slab'?253:tag;
 if(roles)roles[range]=assigned;
 end=Math.min(indices,end);if(ix){for(let j=from;j<end;j++)data[ix[j]]=assigned;}else data.fill(assigned,from,end);
 // Exclude the old header/base rail in this room from depth and auxiliary
 // passes too. Do not mutate the native geometry or any physics indices.
 if(ix&&assigned===251){for(let j=from;j<end;j+=3){const a=ix[j],b=ix[j+1],c=ix[j+2],cx=(P.getX(a)+P.getX(b)+P.getX(c))/3,cy=P.getY(a),cz=(P.getZ(a)+P.getZ(b)+P.getZ(c))/3;
 if(cx<107.9||cx>160.1||cy< -39.88||cy> -36.1||cz<39.3||cz>82)continue;
 if(!renderIndex)renderIndex=new T.BufferAttribute(ix.slice(),1);renderIndex.array[j+1]=renderIndex.array[j+2]=a;}}
 const f=(end-from)/3;result.faces+=f;result.roles[role]=(result.roles[role]||0)+f;result.sources[name]=(result.sources[name]||0)+f;if(owner)result.owners[owner]=(result.owners[owner]||0)+f;}
  for(range=0;range<rs.length;range++){const q=rs[range];if(q.name==='Smooth_pressure_envelope_v2_V32_Ceramic_satin'&&g.boundingBox&&(g.boundingBox.max.y<28.28||g.boundingBox.max.x<92))continue;const name=sharedGardenSurface(guideOwner(q)?.split?.('|')[0],q.finish)?q.finish:q.name==='Smooth_pressure_envelope_v2_V32_Ceramic_satin'?q.name:q.name==='V2_outer_room_wall'&&(q.finish==='V2_hull_room_hull_wall'||q.finish==='V2_prototype_garden_side_walls'||!q.finish)?q.name:roleOf(q.finish)?q.finish:q.name;stamp(q.start*3,(q.start+q.count)*3,name,guideOwner(q),roleOf(name));}
 if(cabin){if(parts.length){for(const q of parts){const n=q.name,role=/floor|deck/i.test(n)?1:/ceiling|overhead/i.test(n)?3:/wall|partition|jamb|bulkhead|return|liner|divider/i.test(n)?2:/glass|light|mirror|diffuser|control|handle|skirting|header|architrave|rail_cap|cove|inlay/i.test(n)?0:5;stamp(q.start,q.start+q.count,n,q.room,role);}}else stamp(0,indices,o.name,null,5);}
 if(!rs.length&&!cabin)stamp(0,indices,o.name,null,roleOf(o.name)||roleOf(m.name));
 if(data){const ng=new T.BufferGeometry();ng.index=renderIndex||g.index;for(const [key,attr] of Object.entries(g.attributes))ng.setAttribute(key,attr);
 ng.setAttribute('shipPart',roleAttribute);if(charts.uv.has(g))ng.setAttribute('shipPanelUV',charts.uv.get(g));ng.groups=g.groups.slice();ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.userData={...g.userData};ng.drawRange={...g.drawRange};if(roles)classified.push([ng,roles]);memo.set(original,ng);}else memo.set(original,null);
 }
 const ng=memo.get(original);if(!ng)return;o.geometry=ng;if(!mats.has(m))mats.set(m,coat(m,plate,zones));o.material=mats.get(m);result.meshes++;
 };
 if(turn){
  const meshes=[];
  scene.traverse(o=>{if(o.isMesh)meshes.push(o);});
  for(const mesh of meshes){if(pause)await pause();classify(mesh);}
 }else scene.traverse(classify);
 // Resolve shared corners after every band has made its claims.
 for(const [g,roles] of classified){
  if(pause)await pause();
  separatePrintFaces(g,roles,result,scratch);
 }
 if(pause)await pause();
 result.upperGardenEndTriangles=upperGardenEnds(scene,plate,zones);
 const corner=buildOverlookCorner();if(corner){
  const m=new T.MeshStandardMaterial({name:'Forward overlook inner lining',color:0xffffff,roughness:.7,side:T.FrontSide}),o=new T.Mesh(corner,coat(m,plate,zones));o.name='Forward overlook corner lining';o.userData={noCollide:true,fogBackdrop:true,independentOfBands:true};scene.add(o);result.overlookCornerTriangles=corner.attributes.position.count/3;
 }
 // The native structural slab ends at the footprint of the old Freight
 // Control baseboard. A flush, continuous threshold caps the two native floor
 // edges. Its 12 mm facing clears the 6 mm room plate at the shared joint.
 const freight=layout.rooms.find(r=>r.id==='d01-logistics-6');
 if(freight){const rim=freight.polygon.filter(q=>q[1]>71).sort((a,b)=>a[0]-b[0]),pts=[],index=[];
  for(const [x,z] of rim){if(pts.length&&Math.abs(x-pts[pts.length-6])<.006)continue;pts.push(x,freight.y+.012,z-1.9,x,freight.y+.012,z+1.35);}
  for(let i=2;i<pts.length/3;i+=2)index.push(i-2,i-1,i,i,i-1,i+1);
  if(index.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(index);g.computeVertexNormals();g.setAttribute('shipPart',new T.Uint8BufferAttribute(new Uint8Array(pts.length/3).fill(25),1));g.computeBoundingSphere();
   const mat=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:.74}),strip=new T.Mesh(g,coat(mat,plate,zones));strip.name='Freight Control outer floor joint';strip.userData={noCollide:true,renderOnly:true};(scene.getObjectByName('Walk_band_0')||scene).add(strip);result.freightJointTriangles=index.length/3;}}
 // These hull extensions start at the old skirting slot. Bridge that
 // slot with the same world-space White Refit UVs as the adjoining floor.
 for(const [id,seam] of [['d03-new-2',-44.894],['d05-new-4',-79.546],['d05-new-2',-79.546],['d05-new-7',79.546]]){
  const r=layout.rooms.find(room=>room.id===id);if(!r?.polygon?.length)continue;
  const xs=r.polygon.map(p=>p[0]),west=Math.min(...xs)+.06,east=Math.max(...xs)-.06;
  // Each return has 2.42 m of parallel floor before the hull curves.
  const g=new T.PlaneGeometry(east-west,2.83).rotateX(-Math.PI/2).translate((west+east)/2,r.y+.012,seam+Math.sign(seam)*.995);
  g.setAttribute('shipPart',new T.Uint8BufferAttribute([9,9,9,9],1));
  const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.74});
  const strip=new T.Mesh(g,coat(material,plate,zones));strip.name=id+' outer floor joint';
  strip.userData={noCollide:true,renderOnly:true};
  (scene.getObjectByName('Walk_band_'+(r.deck-1))||scene).add(strip);
 }
 result.freightTransoms=await freightTransoms(scene,layout,plate);sizeGuides(scene);
 result.panelCoordinateBytes=charts.bytes;
 scene.userData.shipInteriorFinish=result;return result;
}
