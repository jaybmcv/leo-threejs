import {MARS_TURN_SECONDS} from '../exterior-mars.js';

// The walk uses the painted plate for every longitude. Its output fully
// replaces the two photographic maps, so the sky needs only a clock.
// The exterior viewer keeps its first-render loader and both maps.
// The coarse-pointer globe has a different material and keeps its haze.
export function useMarsPlate(planet,clock=performance,motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')){
 const u=planet.material?.uniforms;
 if(!u?.plate?.value||!u.illustrated||!u.phase)return;
 // Shared with the limb. Preserve the phase if the walker starts late
 // and keep a slow tab from advancing faster than the original globe.
 u.illustrated.value=1;
 let previous=null;
 planet.onBeforeRender=()=>{
  const now=clock.now();
  if(previous!==null&&!motion?.matches){
   u.phase.value=(u.phase.value-Math.min((now-previous)/1000,.1)/MARS_TURN_SECONDS+1)%1;
  }
  previous=now;
 };
}
