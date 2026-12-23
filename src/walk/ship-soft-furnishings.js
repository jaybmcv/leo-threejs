import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';

// A shallow crowned cushion drawn through sewn edge sections. The two skins
// meet on the narrow rolled edge, with a soft dip in the centre of the top.
export function cushion(dst,look,[cx,cy,cz],[w,h,d],cloth='linen',tilt=0,steps=16){
 const p=[],ix=[],round=v=>Math.sign(v)*Math.pow(Math.abs(v),.48);
 for(const [r,y] of [[.04,-.5],[.77,-.44],[.96,-.28],[1,-.04],[.99,.065],[.93,.33],[.64,.48],[.02,.40]]){
  for(let i=0;i<steps;i++){const a=2*Math.PI*i/steps;
   const x=round(Math.cos(a)),z=round(Math.sin(a));
   const dy=(y+.055*r*Math.cos(4*a)+.045*r*z)*h,dz=z*d*.5*r;
   p.push(cx+x*w*.5*r,cy+dy*Math.cos(tilt)-dz*Math.sin(tilt),cz+dz*Math.cos(tilt)+dy*Math.sin(tilt));
   if(p.length>steps*3){const j=p.length/3-1,k=j+(i===steps-1?1-steps:1);ix.push(j-steps,j,k,k,k-steps,j-steps);}
  }
 }
 for(let i=1;i<steps-1;i++)ix.push(0,i,i+1,7*steps,7*steps+i+1,7*steps+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();appendRange(dst,g,0,ix.length,look,cloth,g.boundingBox);g.dispose();
}

// Horizontal channels lap over the bed edges. Keep the trim and fold in
// the same instance as the fabric so they vanish with the source bed.
export function coverlet(dst,look,[cx,cy,cz],[w,h,d],cloth,accent,reverse=false){
 const dir=reverse?-1:1;
 const box=(a,b,c,x,y,z,skin,r=0)=>appendBox(dst,[a,b,c],[cx+x,cy+y,cz+z*dir],look,skin,null,r);
 box(w,h+.017,d,0,0,0,cloth,.015);
 for(const s of [-1,1]){
  box(.026,.11,d-.022,s*(w*.5-.006),-.04,0,cloth,.008);
  box(.029,.009,d-.045,s*(w*.5-.006),-.075,0,accent);
 }
 const y=h*.5+.009;
 box(w+.024,.032,.155,0,y,d*.437,'linen',.012);
 box(w+.026,.004,.012,0,y+.016,d*.413,cloth);
 box(w+.029,.027,d*.24,0,y,-d*.30,accent,.01);
 for(const s of [-1,1]){box(.025,.133,d*.24,(w*.5+.007)*s,y-.052,-d*.3,accent,.006);
  box(w+.028,.004,.01,0,y+.014,-d*.30+s*d*.094,cloth==='ticking'?'ochre':'linen');}
}
