import {Material} from 'three';
// These are the complete vertex programs of the lift art, waterfall, portals
// and gaming room lights. A shader edit invalidates the match immediately.
// Fragment discard is fine for a receiver. It can never certify a blocker.
const prefix='#include<common>#include<logdepthbuf_pars_vertex>';
const body='voidmain(){vUv=uv;',end='#include<logdepthbuf_vertex>}';
const vg='vec4w=modelMatrix*vec4(position,1.);vWorld=w.xyz;',project='gl_Position=projectionMatrix*viewMatrix*w;';
const accepted=new Set([prefix+'varyingvec2vUv;'+body+'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'+end,
 prefix+'varyingvec3vWorld;varyingvec2vUv;'+body+vg+project+end,
 prefix+'varyingvec2vUv;varyingvec3vWorld,vNormal;'+body+vg+'vNormal=normalize(mat3(modelMatrix)*normal);'+project+end]);
const saved=new WeakMap(),includes=new Set(['common','logdepthbuf_pars_fragment','logdepthbuf_fragment','colorspace_fragment','tonemapping_fragment','fog_pars_fragment','fog_fragment']);
export function rigidReceiver(m){
 if(!m?.isShaderMaterial||m.isRawShaderMaterial||m.onBeforeCompile!==Material.prototype.onBeforeCompile||m.glslVersion||m.depthFunc===undefined||Object.keys(m.defines||{}).length)return false;
 const v=m.vertexShader,f=m.fragmentShader;const prev=saved.get(m);if(prev?.v===v&&prev.f===f)return prev.ok;
 const frag=f.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,'');
 const ok=accepted.has(v.replace(/\s/g,''))&&frag.includes('#include <logdepthbuf_fragment>')&&
 !/gl_FragDepth|\bvFragDepth\s*[+*/-]?=/.test(frag)&&[...frag.matchAll(/#\s*(\w+)(?:\s*<([^>]+)>)?/g)].every(a=>a[1]==='include'&&includes.has(a[2]));
 saved.set(m,{v,f,ok});return ok;
}
