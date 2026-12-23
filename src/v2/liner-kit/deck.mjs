import {K} from './bridge/surface-kit.mjs';
export const C={white:0xfffdf2,ivory:0xfff2d4,brass:0xe0b777,brown:0x98744e,darkwood:0x86674d,shadow:0x706859,teal:0x627d7c,coal:0x4e6066,steel:0xbac6c5,orange:0xf99851,ink:0x34434a,cold:0xecf4f4,pale:0xcdd6d4};
export function flat(g,u,v,w,d,y,t,c){y+=y>0&&y<.05?.042:0;g.poly([[u-w/2,y,v-d/2],[u+w/2,y,v-d/2],[u+w/2,y,v+d/2],[u-w/2,y,v+d/2]],t,c,[0,1,0])}

export function runner(g,u,a,b,w,tech=false,y=.022){for(let v=a;v<b-.08;v+=2.35){const d=Math.min(2.35,b-v);flat(g,u,v+d/2,w,d,y,tech?K.walk:K.walk,tech?0xe3e9e6:C.white)}
 for(const s of[-1,1]){flat(g,u+s*(w/2+.035),(a+b)/2,.052,b-a,y+.002,K.plain,tech?C.steel:C.brass);flat(g,u+s*(w/2+.114),(a+b)/2,.029,b-a,y+.003,K.plain,tech?C.ink:C.brown)}}

function stripe(g,p,q,w,h,t,c,down=false){const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);if(!l)return;const x=-dz*w/(2*l),z=dx*w/(2*l);g.poly([[p[0]+x,h,p[1]+z],[q[0]+x,h,q[1]+z],[q[0]-x,h,q[1]-z],[p[0]-x,h,p[1]-z]],t,c,[0,down?-1:1,0])}

export function bridgeChevron(g,x,z,s){const brass=0xdfb879;{for(const k of[0,.16,.32]){stripe(g,[x-.75+k,z],[x,z+s*(.52-k*.42)],.031,.053,K.metal,brass);stripe(g,[x,z+s*(.52-k*.42)],[x+.75-k,z],.031,.053,K.metal,brass)}}}
