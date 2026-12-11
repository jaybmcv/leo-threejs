import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {readPreparedWorld,installPreparedColliders} from '../src/v2/prepared-codec.public.js';
import {Colliders} from '../src/walk/collision.js';
import {Controller} from '../src/walk/controller.js';
import {installPublicOverlookRails,OVERLOOK_CROSSING} from '../src/walk/ship-public-overlook.js';
import {sharedGardenSurface,CROWN_LOG} from '../src/walk/ship-public-surfaces.js';
import {installShipInteriorFinish,guideOwner} from '../src/walk/ship-interior-finish.js';
import table from '../src/plan/public-overlook-collision.json' with {type:'json'};
const native=process.argv[2],output=process.argv[3];assert(native&&output,'Specify a native desktop bundle folder and output JSON');
const {ship}=await readPreparedWorld(pathToFileURL(path.resolve(native)+path.sep),{skipImages:true,metadataName:'world.bin',fetchBytes:n=>readFile(path.join(native,n))});
const col=installPreparedColliders(new Colliders(),ship.v2PreparedColliders),scene=new T.Scene();scene.add(ship.root,ship.v2PreparedFacade,...ship.v2PreparedBake.bands.values());scene.updateMatrixWorld(true);
const rnd=n=>Math.round(n*1000)/1000,down=new T.Vector3(0,-1,0),vec=(x,y,z)=>new T.Vector3(x,y,z);
function ground(x,y,z){const h=col.raycastGround(new T.Ray(vec(x,y,z),down),12);return h?rnd(y-h.distance):null;}
function cross(sign,x=159){const ctrl=new Controller(col);ctrl.place(vec(x,28.342,sign*3.6));let maxYOffset=0,offGround=0;
 for(let i=0;i<460;i++){ctrl.step(1/120,vec(0,0,-sign*2.34));maxYOffset=Math.max(maxYOffset,Math.abs(ctrl.position.y-28.302));if(!ctrl.grounded)offGround++;if(ctrl.position.z*sign<=-3.6)break;}
 return {from:sign*3.6,to:rnd(ctrl.position.z),x:rnd(ctrl.position.x),y:rnd(ctrl.position.y),maxYOffset:rnd(maxYOffset),offGround};}
const report={native:path.basename(native),before:{walk:cross(1),ground:ground(159,28.85,0)}};
function roomWindows(){return [2.8,6.1,-6.1,14,-14].map(z=>{const ray=y=>{const h=col.raycast(new T.Ray(vec(169.55,y,z),vec(1,0,0)),.90);return h?rnd(h.distance):null;};return {z,rail:ray(26.99),eye:ray(27.89),upper:ray(29.03)};});}
report.before.roomWindows=roomWindows();
function probes(){return table.flights.flatMap(([room,x,y,z,d])=>[11,17,22].map(i=>{
 const ray=new T.Ray(vec(x-1.62,y+.51,z+d*i*.3),vec(1,0,0)),hit=col.raycast(ray,3.24);
 return {room,flightBase:y,tread:i+1,hit:hit?rnd(hit.distance):null};
}));}
report.before.underStairs=probes();
report.rails=installPublicOverlookRails(scene,ship,col);
report.roomWindows=roomWindows();
report.underStairs=probes();
report.gardenFlights=table.flights.map(([room,x,y,z,d])=>{let topError=0;
 for(let i=0;i<24;i++){const top=y+(i+1)/6;topError=Math.max(topError,Math.abs((ground(x,top+.04,z+d*i*.3)??-999)-top));}
 const ctrl=new Controller(col);ctrl.place(vec(x,y+1/6+.035,z));let off=0,peak=0;
 for(let i=0;i<465;i++){ctrl.step(1/120,vec(0,0,d*2.4));peak=Math.max(peak,ctrl.position.y-y);if(!ctrl.grounded)off++;if(d*(ctrl.position.z-z)>=6.83)break;}
 return {room,flightBase:y,topError:rnd(topError),progress:rnd((ctrl.position.z-z)*d),rise:rnd(peak),offGround:off};});
report.crossings=[cross(1),cross(-1)];report.guarded=cross(1,154);
report.deckHeights=[-3.6,-2.10,-1,0,1,2.10,3.6].map(z=>({z,floor:ground(159,28.85,z)}));
report.lowerRamp=[152,157.4,159,160.6,164].map(x=>({x,floor:ground(x,27.95,0)}));
report.minimumUnderBridge=rnd(OVERLOOK_CROSSING.y-.12-Math.max(...report.lowerRamp.filter(p=>p.x>=157.4&&p.x<=160.6).map(p=>p.floor)));
report.crown={...CROWN_LOG,base:120.3+CROWN_LOG.floorGap,top:120.3+CROWN_LOG.height,substrate:'Crown lift side'};
const tex=await loadImage('src/brand/ship-guide-zones.png'),cw=tex.width/4,ch=tex.height/6,canvas=createCanvas(tex.width,tex.height),ctx=canvas.getContext('2d');ctx.drawImage(tex,0,0);
const sample=(d,x,z)=>[...ctx.getImageData(Math.floor((d%4+(x+288)/576)*cw),Math.floor((Math.floor(d/4)+(z+120)/240)*ch),1,1).data].slice(0,3);
const testZones=[[6,-137,0],[6,-145,0],[6,0,18],[17,50.5,43],[17,-114.5,-43],[18,-114.5,-43],[19,-114.5,-43]];
report.zones=testZones.map(([deck,x,z])=>({deck,x,z,rgb:sample(deck,x,z)}));report.specials=['commons-1','d16-arena-1','d16-theater-5','hidden-clubhouse'].map(owner=>[owner,sharedGardenSurface(owner,'V2_prototype_garden_floor')]);
if(!process.argv.includes('--quick')){
 globalThis.__SHIP_PLATES__='plate';globalThis.__SHIP_ZONES__='zones';globalThis.document={createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1);}};
 globalThis.__SHIP_APERTURES__='data:application/json;base64,'+(await readFile('src/brand/ship-guide-apertures.json')).toString('base64');
 T.TextureLoader.prototype.loadAsync=async function(id){return new T.Texture(id==='zones'?tex:createCanvas(8,8));};
 const layout=JSON.parse(await readFile('output/leo-interior-v02/layout.json'));const stats=await installShipInteriorFinish(scene,layout,{capabilities:{getMaxAnisotropy:()=>8}});
 const ramp=scene.getObjectByName('V2_observatory_ramp_tread');report.rampFinish={triangles:ramp.geometry.attributes.position.count/3,tag:ramp.geometry.attributes.shipPart.getX(0),heightOverRamp:rnd(ramp.geometry.boundingBox.min.y-24.30)};
 report.gardenFaces={};report.atriumSources=Object.fromEntries(Object.entries(stats.sources).filter(([k])=>/atrium_floor_actual|atrium_paving/.test(k)));
 scene.traverse(o=>{const g=o.geometry,p=g?.attributes?.shipPart;if(!p||!g.userData.preparedRanges?.length)return;
  for(const r of g.userData.preparedRanges){const owner=guideOwner(r)?.split('|')[0],name=r.finish||r.name,role=sharedGardenSurface(owner,name);if(!role)continue;
   let hits=0;for(let i=r.start*3;i<(r.start+r.count)*3;i+=3)if(p.getX(g.index?g.index.getX(i):i)%64===role+32)hits++;
   const s=(report.gardenFaces[owner]??={});s[role]=(s[role]||0)+hits;
  }});
}
await writeFile(output,JSON.stringify(report,null,2));
console.log(JSON.stringify(report));assert(report.rails.drawTriangles>0&&report.rails.collisionTriangles>0);assert(report.rails.rampTriangles&&report.rails.landingTriangles&&report.rails.upperTriangles);
assert(report.crossings.every(r=>Math.sign(r.to)===-Math.sign(r.from)&&Math.abs(r.to)>=3.59&&r.maxYOffset<.07&&r.offGround===0),'both directions on glass');
assert(report.guarded.to>1.9,'uncrossable outside span');assert(report.deckHeights.every(p=>Math.abs(p.floor-28.302)<.08));assert(report.minimumUnderBridge>2.55);
assert(report.zones[0].rgb[2]>240&&report.zones[1].rgb[2]>80&&report.zones[1].rgb[2]<128&&report.zones[2].rgb[2]<20);assert(report.specials.every(p=>p[1]===0));
assert(report.before.underStairs.every(r=>r.hit!=null)&&report.underStairs.every(r=>r.hit===null),'under-stair passage');assert(report.gardenFlights.every(r=>r.topError<.008&&r.progress>=6.8&&r.rise>=3.95),'climb and original elevations in all 18 flights');
assert(report.rails.loungeEntry.draws>0&&report.rails.loungeEntry.physical>0);
assert(report.roomWindows.every(p=>p.rail!==null&&p.upper!==null&&(Math.abs(p.z)<9?p.eye===null:p.eye!==null)),'native upper glazing and outside bays preserved, low inner balustrades open at eye height');
if(report.gardenFaces){assert(Object.keys(report.gardenFaces).length===9);assert(Object.values(report.gardenFaces).every(v=>v[1]>0&&v[2]>0));assert(Object.values(report.atriumSources).some(n=>n>0));assert.equal(report.rampFinish.tag,33);assert.equal(report.rampFinish.triangles,2);}
