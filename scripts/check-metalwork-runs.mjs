import assert from 'node:assert/strict';import * as T from 'three';
import {metalwork,gilt} from '../src/walk/atrium-metalwork.js';
import {metalworkState,likeMetalwork} from '../src/v2/metalwork-draw-layout.js';
import {createDrawRuns} from '../src/v2/draw-runs.js';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),night={value:.6},night2={value:.6};
for(let j=0;j<3;j++){const b=metalwork(j===1?night2:night);b.quad([0,0,-1],[2,0,-1],[0,2,-1],[2,2,-1],gilt,0,1,0,1);b.finish(scene,'piece '+j,j?[new T.Matrix4().makeTranslation(1,0,0)]:null);}
const parts=scene.children.slice();assert(metalworkState(parts[0].material));assert(likeMetalwork(parts[0].material,parts[1].material));const ext={multiDrawElementsWEBGL(){},multiDrawElementsInstancedWEBGL(){}},calls=[],r={extensions:{has:()=>true,get:()=>ext},info:{render:{}},shadowMap:{enabled:false},xr:{isPresenting:false},domElement:new EventTarget(),getRenderTarget:()=>null,renderBufferDirect(a,b,g,m,o){calls.push(o);}};
const api=await createDrawRuns(scene,r,[{parts}],{art:true});assert(api);scene.updateMatrixWorld(true);const go=()=>{calls.length=0;api.around(camera,()=>{for(const o of parts)r.renderBufferDirect(camera,scene,o.geometry,o.material,o,null);});};
go();assert.equal(calls.length,1);assert(calls[0].isBatchedMesh);assert(calls[0].geometry.attributes.surface);assert(calls[0].geometry.attributes.uv);night2.value=.5;go();assert.equal(calls.length,3);night2.value=.6;parts[1].position.y=1;scene.updateMatrixWorld(true);go();assert.equal(calls.length,3);console.log('Three actual metalwork sources combine once. Different lighting and nonidentity parent transforms keep the original submissions.');
