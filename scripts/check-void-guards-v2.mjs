import assert from 'node:assert/strict';import * as T from 'three';import{planVoidGuards,replaceRasterVoidGuards}from '../src/v2/void-guards.js';import{contains}from '../src/plan/geometry-v2.js';import{clipHullRails}from '../src/v2/hull-guards.js';const polygon=[[-2,-2],[0,-2],[2,0],[0,2],[-2,2]],layout={decks:[{number:13,y:8.3,slab:{holes:[{id:'atrium',polygon}]}}]},col={raycastGround(ray){const p=ray.origin;if(contains(polygon,[p.x,p.z]))return null;return{point:new T.Vector3(p.x,8.3,p.z),normal:new T.Vector3(0,1,0)};},raycast(){return null;}};const rows=planVoidGuards(layout,col);assert(rows.some(r=>r[1]===2&&Math.abs(r[3]-r[2])>1&&Math.abs(r[6]-r[4])>1),'A pointed void receives oblique continuous guards');for(const r of rows){const p=[(r[2]+r[3])/2,(r[4]+r[6])/2];assert(!contains(polygon,p),'Guard is on the floor side of the void');}const kept=clipHullRails(rows,{skin:(x,y,side)=>side*100});assert.equal(kept.length,rows.length);const continuous=[[13,0,-2,0,-2.025,8.3]],missing=planVoidGuards(layout,col,{existing:continuous});assert(!missing.some(r=>Math.abs(r[4]+2.025)<.01&&Math.abs(r[6]-r[4])<1e-8),'An existing parallel guard is not duplicated');const bridge=planVoidGuards(layout,{...col,raycastGround(ray){return{point:new T.Vector3(ray.origin.x,8.3,ray.origin.z),normal:new T.Vector3(0,1,0)};}});assert.equal(bridge.length,0,'Supported crossings stay open');const wall=planVoidGuards(layout,{...col,raycast(){return{distance:.3};}});assert.equal(wall.length,0,'Full-height walls do not gain redundant guards');assert.equal(replaceRasterVoidGuards([[13,1,-.4,0,1.8,8.3]],[[13,2,0,2,-2,8.3,0]]).length,1,'Oblique guard replaces the old nearby raster step');console.log('PASS: exact pointed-void balustrades, inside-floor placement, existing guard ownership, supported crossings and solid walls');

{const polygon=[[-2,-3],[2,-3],[2,3],[-2,3]],ground={raycastGround(ray){const p=ray.origin;if(!contains(polygon,[p.x,p.z])&&p.z>-2.8)return null;return{point:new T.Vector3(p.x,0,p.z),normal:new T.Vector3(0,1,0)};},raycast:()=>null},rows=planVoidGuards({decks:[{number:4,y:0,slab:{holes:[{id:'bay-envelope-edge-fixture',polygon}]}}]},ground);assert(rows.length>=3,'An actual bay floor island gets continuous guards on its unsupported sides');for(const r of rows){const mid=[(r[2]+r[3])/2,(r[4]+r[6])/2];assert(contains(polygon,mid),'The bay rail stays on its room floor');assert(mid[1]>-2.8,'The supported level bank approach remains open');}console.log('PASS: owned bay floor edges guarded inside the room; supported bank access stays open');}

import {wingFlight} from '../src/plan/structure-v2.js';
for(const side of [-1,1]){
 const flight=wingFlight({x:39,z:side*64,side}),polygon=flight.portal;
 const hole={id:'d7-wing-stair-34-'+side+'-return-headroom',polygon};
 const rows=planVoidGuards({decks:[{number:8,y:8.3,slab:{holes:[hole]}}]},{
  ...col,raycastGround(ray){
   const p=ray.origin;
   return contains(polygon,[p.x,p.z])?null:{point:new T.Vector3(p.x,8.3,p.z),normal:new T.Vector3(0,1,0)};
  }
 });
 assert.equal(rows.length,3,'both sides and far end stay guarded');
 assert(!rows.some(r=>r[2]===r[3]&&r[2]<flight.x),'no glass across the landing');
}
console.log('PASS wing stair portals stay open on the landing side only');
