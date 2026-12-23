import assert from 'node:assert/strict';
import * as T from 'three';
import {measureWallPanels} from '../src/walk/ship-panel-fit.js';
import {compactRenderGeometry} from '../src/v2/facade.js';
import {installWallFrames} from '../src/walk/ship-wall-frames.js';
const scene=new T.Scene(),mat=new T.MeshStandardMaterial(),parts=[];
function plate(x,w,flip=false){
 const g=new T.PlaneGeometry(w,3.5);if(flip)g.rotateY(Math.PI);g.translate(x,1.75,0);
 g.userData.preparedRanges=[{name:'V2_glass_wall',patchOwner:'test|shell',start:0,count:2}];const mesh=new T.Mesh(g,mat);scene.add(mesh);parts.push(g);return g;
}
const a=plate(-2,2),b=plate(.5,3),c=plate(5.5,3);
// First two rectangles form a continuous 5 m span, last one starts after the door.
const test=measureWallPanels(scene);assert.equal(test.faces,6);assert.equal(test.runs,2);
for(const g of parts)g.setAttribute('shipPanelUV',test.uv.get(g));
const uv=(g,x,y)=>{g=compactRenderGeometry(g);const p=g.attributes.position;for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x)<.001&&Math.abs(p.getY(i)-y)<.001)return g.attributes.shipPanelUV.getX(i)/256;};
assert.equal(uv(a,-1,0),uv(b,-1,0));assert.equal(Math.abs(uv(a,-3,0)-uv(b,2,0)),2);
assert.equal(Math.abs(uv(c,4,0)-uv(c,7,0)),1);
const d={id:'d02-launch-d-18',deck:2,y:-35.7,height:3.5,publicFront:true,polygon:[[1,0],[9,0],[9,8],[1,8]],door:{center:[4,-35.7,0],width:2,outward:[0,-1]}};
const bands=new Map([[1,new T.Group()]]);const frame=installWallFrames({bands},{rooms:[d],fixedRooms:[]});
assert.equal(frame.pilotCorners,4);assert.equal(bands.get(1).children.length,1);
const g=bands.get(1).children[0].geometry,p=g.attributes.position;
for(let i=0;i<p.count;i++)assert(!(Math.abs(p.getX(i)-4)<1&&Math.abs(p.getZ(i))<.2),'Pilot doorway remains clear');
console.log('Panel coordinates continuous across two batches, doorway restarts correctly, four fitted corner posts clear the opening.');
