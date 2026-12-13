// One desktop merge too big for the merge's byte budget: two sources of two million vertices, one material, one deck
// band (128 MB by the budget's count; it allows one merge 48 MB, or 112 MB with guide kinds). From 2026-12-08 to
// 2026-12-13 every desktop had the budget: merges like this were left out, their sources drew one by one, and hiding
// those draws every frame cost far more than merging them once at startup (scripts/check-walk-frame-time.mjs). Now
// only a desktop short of memory asks for it (`budget`). Used by check-desktop-shared-bands.mjs and
// check-walk-draw-defaults.mjs.
import * as T from 'three';
import {mergePhoneBands} from '../src/v2/phone-bands.js';
export const LARGE_MERGE_VERTICES=2000000;
export async function largeMerge({guideKinds=false,budget=false}={}){
 const scene=new T.Scene(),bands=new Map(),band=new T.Group(),material=new T.MeshStandardMaterial();band.name='Walk_band_1';band.userData.band=1;material.name='Walk_finish_fixture_large';scene.add(band);bands.set(1,band);
 const sources=[0,1].map(k=>{const n=LARGE_MERGE_VERTICES,p=new Float32Array(n*3),ix=new Uint32Array(n);for(let i=0;i<n;i++){p[i*3]=k*4+(i%3===1?.2:0);p[i*3+1]=i%3===2?.12:0;p[i*3+2]=-3-(i/3|0)*1e-6;ix[i]=i;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(ix,1));const o=new T.Mesh(g,material);band.add(o);return o;});
 scene.updateMatrixWorld(true);
 const merge=await mergePhoneBands({bands},scene,{desktopShared:true,guideKinds,budget});
 return {meshes:merge.proof.meshes,hidden:sources.filter(o=>o.visible===false&&o.userData.bandMerged===true).length,indices:merge.root.children.reduce((n,o)=>n+(o.geometry?.index?.count??0),0)};
}
