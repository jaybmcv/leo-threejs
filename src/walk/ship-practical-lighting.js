import * as T from 'three';
import {paintTerminal,lightRows} from './terminal-light.js';

// Static illumination at the actual native fittings, after the passage refit.
// Pack only occupied 16 m squares. The first 8 rows address 36 x 16 cells on
// each of 20 decks. Each page has a one-texel apron for bilinear filtering.
const N=96,S=N+2,COLS=32,W=S*COLS,HEAD=8,STEP=16/N;
export const practicalMaps=new WeakMap();
export function fixtureLightMap(objects,rooms,contacts=[]){
 const m=new T.Matrix4(),pages=new Map();
 let lamps=0,feet=0;
 function place(layer,x,z,radius,power,channel){
  const u=x+288,v=z+128;
  for(let y0=Math.max(0,Math.floor((v-radius-STEP)/16));y0<=Math.min(15,Math.floor((v+radius+STEP)/16));y0++)
  for(let x0=Math.max(0,Math.floor((u-radius-STEP)/16));x0<=Math.min(35,Math.floor((u+radius+STEP)/16));x0++){
   const key=layer*576+y0*36+x0;
   let page=pages.get(key);if(!page){page=new Uint8Array(S*S*2);pages.set(key,page);}
   const cx=(u-x0*16)/STEP+.5,cy=(v-y0*16)/STEP+.5,r=radius/STEP;
   for(let j=Math.max(0,Math.ceil(cy-r));j<=Math.min(S-1,cy+r);j++){
    for(let i=Math.max(0,Math.ceil(cx-r));i<=Math.min(S-1,cx+r);i++){
     const d=((i-cx)**2+(j-cy)**2)/(r*r);if(d>=1)continue;
     const k=(j*S+i)*2+channel;
     page[k]=Math.max(page[k],Math.round(255*power*(1-d)**3));
    }
   }
  }
 }
 for(const o of objects){
  if(!/^P4_(?:seat_pedestal|table_pedestal|desk_cabinet|low_table|pendant_shade|plant_pot|rack_post|privacy_screen|treatment_base|dental_arm)$/.test(o.name))continue;
  o.updateWorldMatrix(true,false);
  for(const r of o.userData.ownerRuns||[]){
   const room=rooms.get(r.room);
   if(!room||room.deck<1||room.deck>20||r.component?.includes('-escape-')||/lifeboats|^commons-|^feature:|^dressing:/.test(room.id))continue;
   const d=room.deck-1;
   for(let i=r.start;i<Math.min(r.start+r.count,o.count);i++){
    o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);const [x,y,z]=m.elements.slice(12,15);
    const h=y-room.y;if(!Number.isFinite(h)||h<-.03||h>3.61)continue;
    if(o.name==='P4_privacy_screen'||o.name==='P4_treatment_base'){
     const linen=o.name==='P4_privacy_screen',radius=linen?.56:1.04;
     for(let t=-3;t<=3;t++){
      const s=t*(linen?.493:.225);
      place(d,x+s*m.elements[8],z+s*m.elements[10],radius,linen?.54:.89,0);
     }
     feet++;
    }else if(o.name==='P4_pendant_shade'){
     if(h>2.1){place(d,x,z,3.15,1,1);lamps++;}
    }else{
     if(h>1.15)continue;
     const small=o.name==='P4_rack_post',table=o.name==='P4_table_pedestal'||o.name==='P4_low_table';
     const box=o.name==='P4_desk_cabinet';
     if(!small)place(d,x,z,table?1.42:box?1.1:.845,table?.38:.29,0);
     place(d,x,z,small?.27:box?.75:table?.54:.43,small?.49:.89,0);feet++;
     if(o.name==='P4_low_table'&&['waiting','reading','overlook'].includes(room.launchD?.kind))place(d,x,z,1.8,.58,1);
    }
   }
  }
 }
 for(const [deck,x,z,r,strength,channel=0] of contacts){
  place(deck-1,x,z,r,strength,channel);
  if(channel)lamps++;else feet++;
 }
 if(!pages.size)return;
 const root=HEAD+S*Math.ceil(pages.size/COLS);
 const hall=globalThis.document?.createElement&&rooms.get('d02-arrival-1');
 const terminal=hall?.center&&root+lightRows<=8192;
 const H=root+(terminal?lightRows:0),data=new Uint8Array(W*H*2);
 let i=0;
 for(const [key,page] of pages){
  const u=i%COLS,v=Math.floor(i/COLS);data[key*2]=u+1;data[key*2+1]=v;
  for(let y=0;y<S;y++)data.set(page.subarray(y*S*2,(y+1)*S*2),((HEAD+v*S+y)*W+u*S)*2);
  i++;
 }
 const map=new T.DataTexture(data,W,H,T.RGFormat);
 if(terminal){
  paintTerminal(data,W,root,hall);
  map.userData.lounge=new T.Vector4(...hall.center,1);
 }
 map.name='Desktop / pools of light and contact shade';map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
 return {map,lamps,feet,pages:pages.size};
}
export const roomLightShader=`
 uniform highp sampler2D uPractical;
 vec2 leoPractical(vec3 p,float d){
  vec2 uv=(p.xz+vec2(288.,128.))/16.;
  ivec2 cell=ivec2(floor(uv));
  if(cell.x<0||cell.y<0||cell.x>=36||cell.y>=16)return vec2(0.);
  int key=int(d)*576+cell.y*36+cell.x;
  vec2 slot=floor(texelFetch(uPractical,ivec2(key%3136,key/3136),0).rg*255.+.5);
  if(slot.x<.5)return vec2(0.);
  vec2 texel=(slot-vec2(1.,0.))*98.+vec2(1.,9.)+fract(uv)*96.;
  return textureLod(uPractical,texel/vec2(textureSize(uPractical,0)),0.).rg;
 }
`;
export const roomLightPaint=`
 if(deck>=0.&&deck<20.&&uCornerS>0.){
  vec2 field=leoPractical(vCornerW,deck);
  #ifdef LEO_INTERIOR_LIGHT
  leoFittings=field;
  #endif
  float strength=min(1.,uCornerS/.45);
  float shadow=field.x*exp(-max(0.,h-.045)*6.45);
  diffuseColor.rgb*=1.-strength*shadow*.88;
  float wash=.42+.58*smoothstep(1.7,3.18,h);
  diffuseColor.rgb*=1.+vec3(.52,.256,.036)*field.y*wash*strength;
  diffuseColor.rgb+=vec3(.092,.047,.012)*field.y*wash*strength;
 }`;
const diffusers=new WeakMap();
export function pendantMaterial(base){
 if(diffusers.has(base))return diffusers.get(base);
 const m=base.clone();m.name='Dining pendant / brushed shell and opal lens';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 shadeLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshadeLocal=position;');
  s.fragmentShader='varying vec3 shadeLocal;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float r=length(shadeLocal.xz);
   if(shadeLocal.y<-.091&&r<.272)totalEmissiveRadiance+=vec3(1.35,.82,.28)*(.95-.75*r);
   else diffuseColor.rgb*=.8+.28*sin(3.*atan(shadeLocal.z,shadeLocal.x)+2.);`);
 };
 m.onBeforeCompile.desktopRigid=true;
 m.customProgramCacheKey=()=>'Dining pendant 1';diffusers.set(base,m);return m;
}
