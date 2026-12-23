// The shared fixture shape feature-batches.js can ask for (src/v2/common-fixture-geometry.js): it keeps the positions,
// the normalized vertex alpha and the index order, drops what the material does not read, and refuses a textured one.
import assert from 'node:assert/strict';import * as T from 'three';import {fixtureLayout,commonFixtureGeometry} from '../src/v2/common-fixture-geometry.js';
const g=new T.BoxGeometry().toNonIndexed(),m=new T.MeshStandardMaterial();g.setAttribute('color',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count*4).fill(125),4,true));m.vertexColors=true;
const shape=commonFixtureGeometry(g,m);assert(shape.index&&shape.attributes.position===g.attributes.position);assert.equal(shape.attributes.color.itemSize,4);assert(Math.abs(shape.attributes.color.getW(0)-125/255)<1e-6);assert(!shape.attributes.uv);assert.equal(shape.index.getX(3),3);m.map=new T.Texture();assert.equal(fixtureLayout(g,m),null);
console.log('The shared fixture shape keeps normalized vertex alpha and index order, and refuses a textured material.');
