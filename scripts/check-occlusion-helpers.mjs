// Two helpers group-occlusion.js and occlusion-groups.js use (they were tested inside checks of the deleted desktop draw
// layers): the box of the triangles a draw's index really reaches, and the per-piece boxes of a mesh with their
// "has it changed" test.
import assert from 'node:assert/strict';import * as T from 'three';
import {indexedDrawBox} from '../src/v2/indexed-draw-box.js';
import {memberPieces,piecesUnchanged} from '../src/v2/member-pieces.js';
const make=(array,idx)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(array,3));g.setIndex(idx);return g;};
// Vertices the index never reaches stay out of the box; once the index reaches one, the box has it.
const gp=make([0,0,-6,2,0,-6,0,1,-6,...Array(30).fill(300)],[0,1,2]);
assert.deepEqual(indexedDrawBox(gp,null).max.toArray(),[2,1,-6]);
gp.index.setX(2,5);gp.index.needsUpdate=true;assert.deepEqual(indexedDrawBox(gp,null).max.toArray(),[300,300,300]);
// Two far-apart triangles are two pieces; an index upload or morph targets make the stored pieces stale.
const verts=[];for(const x of [-5,5])verts.push(x,0,0,x+1,0,0,x,1,0);
const geom=make(verts,[0,1,2,3,4,5]),mat=new T.MeshBasicMaterial(),mesh=new T.Mesh(geom,mat),sub=memberPieces(mesh);
assert(sub&&sub.boxes.length===2);assert(piecesUnchanged(mesh,sub));geom.index.needsUpdate=true;assert(!piecesUnchanged(mesh,sub));
const mt=new T.Mesh(geom.clone(),mat),ms=memberPieces(mt);mt.geometry.morphAttributes.position=[mt.geometry.attributes.position];assert(!piecesUnchanged(mt,ms));
console.log('The indexed draw box follows the index, and member pieces go stale on an index upload or morph targets.');
