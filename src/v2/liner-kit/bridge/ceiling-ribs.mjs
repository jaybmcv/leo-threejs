// Each folded rib replaces a strip of ceiling. The adjoining panels terminate
// at its edges. The fold returns to the ceiling surface well before the glass.
import {K} from './surface-kit.mjs';
import {ceilingStyles as styles} from '../kit/ceiling-standard.mjs';
export {ceilingOptions,defaultCeilingTreatment,resolveCeiling} from '../kit/ceiling-standard.mjs';
export const wingFrames=[160.33,168.90,177.47];
export const helmFrames=look=>look==='observatory'?[164.19,180.49]:[168.55,181.20];
const mix=(a,b,t)=>a+(b-a)*t;
function color(a,b,t){let v=0;for(const n of [16,8,0])v|=Math.round(mix(a>>n&255,b>>n&255,t))<<n;return v}
export function ribSize(look,central=false){const f=styles[look];return central?{width:f.cw,drop:f.cd}:{width:f.w,drop:f.d}}
export function foldedRib(g,look,station,central,sign,minZ,maxZ,yAt,receipt){
 const F=styles[look],{width,drop}=ribSize(look,central),edge=central?.16:.27,rise=central?.50:.61;
 const qs=[-1,-.88,-.78,-.57,.57,.78,.88,1],ds=[.011,.001,-drop*.27,-drop,-drop,-drop*.27,.001,.011],tones=[0xafb5af,F.bead,F.flank,F.face,F.flank,F.bead,0xafb5af];
 function rows(x){const l=minZ(x),r=maxZ(x);return[l,l+edge,l+edge+rise,r-(central?edge+rise:1.35),r-(central?edge:.82),r]}
 const fade=[0,0,1,1,0,0],point=(i,j)=>{const x=station+qs[i]*width/2,z=rows(x)[j],seam=i===0||i===7?.011:0;return[x,yAt(x)+mix(seam,ds[i],fade[j]),sign*z]};
 for(let i=0;i<qs.length-1;i++)for(let j=0;j<5;j++){const A=point(i,j),B=point(i+1,j),C=point(i+1,j+1),D=point(i,j+1),c=color(0xf5f6ef,tones[i],(fade[j]+fade[j+1])/2);
  if(fade[j]===fade[j+1])g.poly([A,B,C,D],K.plain,c,[0,-1,0]);else{g.poly([A,B,C],K.plain,c,[0,-1,0]);g.poly([A,C,D],K.plain,c,[0,-1,0])}}
 const z=rows(station);receipt.push({kind:central?'helm':'wing',x:station,side:sign,z0:sign*z[0],z1:sign*z[5],working0:sign*z[2],working1:sign*z[3],width,drop,hullSetback:central?null:.82});
}
