// Intersect an axis-aligned receiver with the six camera half-spaces. Each
// update uses the maximum of the other two coordinates over the current box.
// Thus it may leave extra volume, but cannot cut away a visible fragment.
const axes=['x','y','z'];
export function clipReceiver(b,planes){
 const l=b.min,h=b.max;
 for(let pass=0;pass<2;pass++){let changed=false;
  for(const p of planes){const n=p.normal;
   const max=(n.x<0?l.x:h.x)*n.x+(n.y<0?l.y:h.y)*n.y+(n.z<0?l.z:h.z)*n.z+p.constant+.012;
   if(max<0)return false;
   const min=(n.x>0?l.x:h.x)*n.x+(n.y>0?l.y:h.y)*n.y+(n.z>0?l.z:h.z)*n.z+p.constant;
   if(min>=0)continue;
   for(const a of axes){const v=n[a];if(Math.abs(v)<1.e-5)continue;
    if(v>0){const cut=h[a]-max/v-.001;if(cut>l[a]){l[a]=cut;changed=true;}}
    else{const cut=l[a]-max/v+.001;if(cut<h[a]){h[a]=cut;changed=true;}}}
  }if(!changed)break;
 }return true;
}
// If one large box crosses an opening, each half can still be completely
// behind a different real wall. All leaves need a proof in the current pass.
export function splitCoverage(b,covered,budget,levels){
 if(--budget.left<0)return false;if(covered(b))return true;
 if(levels<=0)return false;const l=b.min,h=b.max,dx=h.x-l.x,dy=h.y-l.y,dz=h.z-l.z;
 const a=dx>=dy&&dx>=dz?'x':dy>=dz?'y':'z',lo=l[a],hi=h[a];if(hi-lo<1.1)return false;
 const mid=lo+(hi-lo)*.5;h[a]=mid+.0001;let left;
 try{left=splitCoverage(b,covered,budget,levels-1);}finally{h[a]=hi;}if(!left)return false;
 l[a]=mid-.0001;try{return splitCoverage(b,covered,budget,levels-1);}finally{l[a]=lo;}
}
