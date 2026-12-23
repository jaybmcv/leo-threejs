// Two helpers group-occlusion.js and occlusion-groups.js use (they were tested inside checks of the deleted desktop draw
// layers): the box of the triangles a draw's index really reaches, and the per-piece boxes of a mesh with their
// "has it changed" test.
import assert from 'node:assert/strict';import * as T from 'three';
import {toWorldBounds} from '../src/v2/group-occlusion.js';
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

// No tolerance in the matrix comparison. A shifted extremum can change
// eligibility at the edge of a gate or reset a group's box revision.
{
 const out=new T.Box3(),local=new T.Box3(),matrix=new T.Matrix4();
 let seed=382;
 const sample=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296-.5)*20;
 const point=()=>new T.Vector3(sample(),sample(),sample());
 for(let i=0;i<2048;i++){
  local.setFromPoints([point(),point(),point()]);
  matrix.compose(point(),new T.Quaternion().setFromEuler(new T.Euler(sample(),sample(),sample())),point());
  if(i%5===0)matrix.multiply(new T.Matrix4().makeShear(sample(),sample(),sample(),sample(),sample(),sample()));
  if(i%13===0)matrix.elements[0]=matrix.elements[4]=matrix.elements[8]=0;
  if(i%29===0)matrix.elements[7]=.001;
  if(i%31===0)local.makeEmpty();
  const expected=local.clone().applyMatrix4(matrix);
  assert(toWorldBounds(out,local,matrix).equals(expected));
  assert(toWorldBounds(local,local,matrix).equals(expected));
 }
 console.log('PASS exact member bounds for 2048 reflected, sheared, flat, empty and projective inputs');
}
