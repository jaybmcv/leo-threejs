// Fit the approved bridge-kit samples to the existing render faces. Native index ranges
// survive preparation, allowing furniture, glass, signs and preserved rooms to share a
// draw with fitted architecture. Coordinates are continuous across partitions.
import * as T from 'three';
import register from '../plan/ship-finish-register.json' with {type:'json'};
const names={white:'White Refit',liner:'Ocean Liner',flight:'Flight Test',observatory:'Observatory',preserve:'Preserve'};
export const finishForRoom=(id,d)=>names[register.rooms[id]??register.decks[d]]||'Preserve';
const codes={white:1,liner:2,flight:3,observatory:4,preserve:0};
export function guideOwner(q){return q.owner?.room||(typeof q.owner==='string'?q.owner.split('|')[0]:null)||q.patchOwner?.split?.('|')[0]||null;}
function roleOf(n){
 if(/^(?:Ceiling_light|V2_public_finish_light|V2_commons_hall_lights)$/.test(n))return 7;
 if(n==='V2_guard_cap')return 6;
 if(n==='V2_glass_wall')return 2; // the shell calls opaque partition faces by the same name; material checked upstream.
 if(!n||/Glass|glazing|infill|lamp|light|diffuser|display|control|sign|equipment|Planter|painting|mural|aquarium/i.test(n))return 0;
 if(/^(Keel_club_deck$|(?:V2_(?:hull_room|room|corridor|public|commons_hall|prototype_garden|clubhouse_connection)|Connected_transit|Lift_lobby_hex|Command_entry|Command_spine|Bridge|Aft_link|Finished|Machinery_hall|Pod_maintenance|Pressure_chamber|Reservoir_bay|Atrium_garden|Lounge_porch)_floor(?:_finish)?$)|^Arrival_Liner_(guide_deck|parquet)$|^(Deck_floor|Floor_plate|Residential_floor|V2_floor)$/i.test(n))return 1;
 if(/^(?:V2_(?:hull_room_(?:side_walls|hull_wall|entry_returns)|pressure_lining|lower_hull_wall_return|prototype_garden_side_walls|public_finish_panel|forum_upper_wall)|Refined_corridor_lining|Stair_(?:lobby_partition|outer_wall|end_wall|gallery_wall)|Briefing_wall|Crew_gallery_wall_panel|Lounge_walkway_wall|Arrival_Liner_partition_fittings|(?:Cabin|Suite|Residential)_(?:side_wall|rear_wall|partition|wall).*)$/i.test(n))return 2;
 if(/^(?:V2_(?:room|hull_room|distribution|commons_hall|prototype_garden)_ceiling|Truss_ceiling_plate|Tank_acoustic_ceiling|Ceiling|Arrival_Liner_ceiling_skin|Residential_ceiling)$/i.test(n))return 3;
 if(/^(?:V2_(?:hull_room_window_reveal|public_finish_trim)|Crew_gallery_wall_(?:header|post))$/i.test(n))return 4;
 return 0;
}
const frag=`
uniform sampler2D shipPlateAtlas,shipZoneAtlas;
varying highp vec3 kitWorld;
varying float kitPart;
float kitHash(vec2 p){return fract(sin(dot(mod(p,179.),vec2(127.1,311.7)))*4531.123);}
vec3 shipSample(vec2 p,float i){
 vec2 gradX=dFdx(p)/8.,gradY=dFdy(p)/8.;
 vec2 ij=vec2(mod(i,8.),7.-floor(i/8.)),local=clamp(fract(p),.005,.995);
 return textureGrad(shipPlateAtlas,(ij+local)/8.,gradX,gradY).rgb;
}
void shipSurface(inout vec3 face){
 float code=floor(kitPart+.5),role=mod(code,8.),overrideCode=floor(code/8.);
 if(role<.5)return;
 vec3 N=normalize(cross(dFdx(kitWorld),dFdy(kitWorld)));
 if(role==5.)role=abs(N.y)<.6?2.:(N.y>0.?1.:3.);
 float d=kitWorld.y< -39.88?0.:clamp(1.+floor((kitWorld.y+39.7+(role==3.?-.08:.08))/4.),1.,20.);
 vec2 loc=clamp((kitWorld.xz+vec2(288.,120.))/vec2(576.,240.),.0001,.9999);
 vec2 zone=(vec2(mod(d,4.),floor(d/4.))+loc)/vec2(4.,6.);
 vec4 zg=texture2D(shipZoneAtlas,vec2(zone.x,1.-zone.y));
 float look=(overrideCode>0.?overrideCode:floor(zg.r*5.1+.5))-1.;
 if(look<0.)return;
 if(role==7.)discard;
 if(role==6.){if((d==18.||d==19.)&&look==3.){float lane=abs(fract((abs(N.z)>.55?kitWorld.x:kitWorld.z)*.35)-.5);
 face=mix(vec3(.10,.14,.17),vec3(.66,.68,.49),abs(N.y)>.55&&lane<.35?.74:.09);}return;}
 if(role==4.){face=look==1.?vec3(.47,.33,.16):look==3.?vec3(.22,.31,.40):look==2.?vec3(.17,.22,.24):vec3(.42,.49,.48);return;}
 vec2 cell=(kitWorld.xz+vec2(1.56,1.325))/vec2(3.12,2.65);
 float roll=kitHash(floor(cell)),k=1.;
 if(role==1.){k=zg.g>.42?2.:(roll<.10?14.:roll<.17?3.:roll<.23?13.:1.);}
 if(role==2.){float lateral=abs(N.x)>abs(N.z)?kitWorld.z:kitWorld.x;
 float fy=(d<.5?-51.7:-39.7+(d-1.)*4.);
 cell=vec2(lateral/3.12,(kitWorld.y-fy)/3.73);k=0.;}
 if(role==3.){float bay=mod(floor(cell.x)+16.,4.),row=mod(floor(cell.y)+16.,4.);
 bool lamp=mod(floor(cell.x)+floor(cell.y)*2.+600.,d==19.?14.:6.)==0.;
 k=lamp?7.:row==2.&&roll<.58?8.:4.;if(distance(kitWorld,cameraPosition)>55.&&bay==0.)k=lamp?9.:5.;if(distance(kitWorld,cameraPosition)>55.&&bay==3.)k=lamp?10.:6.;}
  if(role==1.&&look==1.&&zg.g>.42){
  face=shipSample(cell,16.*look+12.);
  vec2 zUV=vec2(zone.x,1.-zone.y),px=1./vec2(textureSize(shipZoneAtlas,0)),inside=fract(zUV/px);
  float left=texture2D(shipZoneAtlas,zUV-vec2(px.x,0.)).g,right=texture2D(shipZoneAtlas,zUV+vec2(px.x,0.)).g;
  float bottom=texture2D(shipZoneAtlas,zUV-vec2(0.,px.y)).g,top=texture2D(shipZoneAtlas,zUV+vec2(0.,px.y)).g;
  float edge=min(min(left<.42?inside.x:2.,right<.42?1.-inside.x:2.),min(bottom<.42?inside.y:2.,top<.42?1.-inside.y:2.))*.75;
  float aa=max(.001,fwidth(edge));face=mix(vec3(.52,.351,.15),face,smoothstep(.042-aa,.042+aa,edge));
 }else face=shipSample(cell,16.*look+k);
}
`;
function coat(m,plate,zones){
 const n=m.clone(),before=m.onBeforeCompile.bind(m);n.name=m.name+'_guide';n.onBeforeCompile=(s,r)=>{before(s,r);
 s.uniforms.shipPlateAtlas={value:plate};s.uniforms.shipZoneAtlas={value:zones};
 s.vertexShader='attribute float shipPart; varying highp vec3 kitWorld; varying float kitPart;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
 vec4 kw=vec4(transformed,1.);
 #ifdef USE_BATCHING
 kw=batchingMatrix*kw;
 #endif
 #ifdef USE_INSTANCING
 kw=instanceMatrix*kw;
 #endif
 kitWorld=(modelMatrix*kw).xyz;kitPart=shipPart;`);
 s.fragmentShader=frag+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nshipSurface(diffuseColor.rgb);');};
 n.customProgramCacheKey=()=>m.customProgramCacheKey()+'shipGuide6';return n;
}
export async function installShipInteriorFinish(scene,layout,renderer){
 const loader=new T.TextureLoader(),[plate,zones]=await Promise.all([loader.loadAsync(__SHIP_PLATES__),loader.loadAsync(__SHIP_ZONES__)]);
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
 ctx.translate(x,z);ctx.rotate(-2*Math.atan2(quat.y,quat.w));const A=Math.max(1.7,Math.abs(scale.x)+.82),B=Math.max(1.4,Math.abs(scale.z)+.82);ctx.fillStyle='rgb(100,160,0)';ctx.fillRect(-A/2,-B/2,A,B);ctx.restore();}
 }});zones.image=cvs;zones.needsUpdate=true;
 zones.magFilter=zones.minFilter=T.NearestFilter;zones.generateMipmaps=false;
 const rooms=new Map([...layout.rooms,...layout.fixedRooms].map(r=>[r.id,r.deck])),mats=new Map(),memo=new Map(),result={stationFields:fields.size,meshes:0,faces:0,roles:{},owners:{},sources:{}};
 scene.traverse(o=>{
 let g=o.geometry,m=o.material;if(!o.isMesh||!g?.attributes.position||!m||Array.isArray(m)||m.transparent||m.isShaderMaterial||o.userData.collisionOnly||o.userData.fixtureFinish)return;
 if(!memo.has(g)){
 const rs=g.userData.preparedRanges||[],parts=g.userData.finishParts||[],cabin=/^Cabin_v2_shell_|^V2_batched_envelope_/.test(o.name);
 let data=null;const count=g.attributes.position.count,ix=g.index?.array,indices=ix?.length||count;
 function stamp(from,end,name,owner,role){
 if(!role)return;owner=owner?.split?.('|')[0]||owner;const deck=rooms.get(owner),look=register.rooms[owner];
 if(look==='preserve'||(deck===2&&look==='liner'))return;
 let c=look?codes[look]:0;if(cabin)c=1;
 if(!data)data=new Uint8Array(count);const tag=role+8*c;
 end=Math.min(indices,end);if(ix){for(let j=from;j<end;j++)data[ix[j]]=tag;}else data.fill(tag,from,end);
 const f=(end-from)/3;result.faces+=f;result.roles[role]=(result.roles[role]||0)+f;result.sources[name]=(result.sources[name]||0)+f;if(owner)result.owners[owner]=(result.owners[owner]||0)+f;}
  for(const q of rs){const name=roleOf(q.finish)?q.finish:q.name;stamp(q.start*3,(q.start+q.count)*3,name,guideOwner(q),roleOf(name));}
 if(o.name==='Keel_club_finish'&&g.attributes.color){
 const colors=g.attributes.color,swatches=[0xebdfcb,0xe8dccb,0xdcc4a2,0xecdfc8,0xe4d8c4,0xe4dccb,0xdfe3e1,0xf7ecd6].map(c=>new T.Color(c));
 const norm=g.attributes.normal;for(let i=0;i<count;i++){const j=swatches.findIndex(c=>Math.abs(c.r-colors.getX(i))+Math.abs(c.g-colors.getY(i))+Math.abs(c.b-colors.getZ(i))<.012);
 if(j<0)continue;if(!data)data=new Uint8Array(count);data[i]=16+(Math.abs(norm.getY(i))<.58?2:1);} }
 if(cabin){if(parts.length){for(const q of parts){const n=q.name,role=/floor|deck/i.test(n)?1:/ceiling|overhead/i.test(n)?3:/wall|partition|jamb|bulkhead|return|liner|divider/i.test(n)?2:/glass|light|mirror/i.test(n)?0:5;stamp(q.start,q.start+q.count,n,q.room,role);}}else stamp(0,indices,o.name,null,5);}
 if(!rs.length&&!cabin)stamp(0,indices,o.name,null,roleOf(o.name)||roleOf(m.name));
 if(data){const ng=new T.BufferGeometry();ng.index=g.index;for(const [key,attr] of Object.entries(g.attributes))ng.setAttribute(key,attr);
 ng.setAttribute('shipPart',new T.BufferAttribute(data,1));ng.groups=g.groups.slice();ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;ng.userData={...g.userData};ng.drawRange={...g.drawRange};memo.set(g,ng);}else memo.set(g,null);
 }
 const ng=memo.get(g);if(!ng)return;o.geometry=ng;if(!mats.has(m))mats.set(m,coat(m,plate,zones));o.material=mats.get(m);result.meshes++;
 });scene.userData.shipInteriorFinish=result;return result;
}
