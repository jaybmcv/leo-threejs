import assert from 'node:assert/strict';
import * as T from 'three';
import {glassMaterial,collectGlass,glassRecordOK} from '../src/v2/glass-packets.js';
import {orderGlass,projectBounds} from '../src/v2/glass-order.js';
const scene=new T.Scene(),g=new T.BoxGeometry(),m=new T.MeshStandardMaterial({transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
const a=new T.Mesh(g,m),b=new T.Mesh(g,m.clone());scene.add(a,b);const {records,carriers,bytes}=collectGlass(scene);assert.equal(carriers.length,1);assert(bytes>0);const rec=records.get(a);assert(rec&&glassRecordOK(g,rec));assert.equal(rec.off,records.get(b).off);
const pool=carriers[0].geometry;for(let i=0;i<g.index.count;i++)for(const k of ['position','normal'])for(let j=0;j<3;j++)assert.equal(pool.attributes[k].getComponent(pool.index.getX(rec.off+i),j),g.attributes[k].getComponent(g.index.getX(i),j));
g.attributes.normal.needsUpdate=true;assert(!glassRecordOK(g,rec));m.forceSinglePass=false;assert(!glassMaterial(m));m.forceSinglePass=true;m.map=new T.Texture();assert(!glassMaterial(m));
const camera=new T.PerspectiveCamera(60,1,.1,200),project=b=>projectBounds(b,camera.projectionMatrix,.001,.001);assert.equal(project(new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1))),null);
const pp=project(new T.Box3(new T.Vector3(-1,-1,-5),new T.Vector3(1,1,-4)));assert(pp[0]<-.43&&pp[1]>.43);
for(let seed=0;seed<200;seed++){let v=seed+1;const rand=()=>((v=Math.imul(1664525,v)+1013904223|0)>>>0)/4294967296,rows=Array.from({length:30},(_,i)=>{const x=rand(),y=rand();return {ref:i,key:i%4,rect:[x,x+.15,y,y+.15]};});const take=orderGlass(rows);assert.equal(new Set(take).size,30);for(let i=0;i<30;i++)for(let j=i+1;j<30;j++){const [a,b,c,d]=rows[i].rect,[e,f,g,h]=rows[j].rect;if(a<=f&&e<=b&&c<=h&&g<=d)assert(take.indexOf(i)<take.indexOf(j));}}
console.log('PASS original glazing geometry and translucent blend-order constraints, 200 randomized lists');
