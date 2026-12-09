import assert from 'node:assert/strict';
import * as T from 'three';
import {templateBounds} from '../src/walk/template-bounds.js';
import {kitchenGreens} from '../src/walk/kitchen-greens.js';
import {fruitingTrays} from '../src/walk/mushroom-cultivation.js';
import layout from '../output/leo-interior-v02/layout.json' with {type:'json'};
const g=new T.BoxGeometry(.26,.22,.32),p=g.attributes.position;
const shared=new Float32Array(p.array.length+6);shared.set(p.array);shared.set([-300,-50,-300,300,80,300],p.array.length);
g.setAttribute('position',new T.BufferAttribute(shared,3));g.computeBoundingBox();
assert.equal(g.boundingBox.max.x,300);
const sz=templateBounds(g).getSize(new T.Vector3());assert.ok(sz.x<.261&&sz.y<.221&&sz.z<.321);
const root=new T.Group(),synthetic=id=>{const m=new T.InstancedMesh(g,new T.MeshStandardMaterial(),1);m.setMatrixAt(0,new T.Matrix4().makeTranslation(-105,-31,-17));m.name='P4_crop_greens';m.userData.roomOwners=[id];root.add(m);return m;};
const mushrooms=synthetic('d03-launch-d-03'),lettuce=synthetic('d03-new-6');
assert.equal(fruitingTrays(root),1);const colliders={groups:[]},band=new T.Group();const q=kitchenGreens({root},{bands:new Map([[3,band]])},layout,colliders);
assert.equal(q.replacements,1);assert.equal(q.beds,colliders.groups[0].items.length);assert.ok(q.beds>0&&q.plants>50);
for(const o of [mushrooms,lettuce]){assert.equal(o.userData.desktopCrop,true);const b=templateBounds(o.geometry),s=b.getSize(new T.Vector3());assert.ok(s.x<.4&&s.z<.4&&s.y>.1&&s.y<.5,JSON.stringify(s));}
console.log('Prepared pooled vertices remain scoped to each crop. Two crop templates, '+q.beds+' physical troughs, '+q.plants+' individually placed leafy heads.');
