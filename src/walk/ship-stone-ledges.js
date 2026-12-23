import * as T from 'three';
import {limestoneTexture} from './ship-cascade-outcrop.js';
// Sloping rock beds feed the three original lips. The wet front recedes
// beneath each lip, joining the beds at the back, beside the existing koi pond.
export function lineZenWaterfall(parent){
 const P=[],C=[],UV=[],I=[],color=new T.Color(),N=32,profiles=[[-.13,.00],[-.06,-.09],[.14,-.21],[.03,-.33],[.20,-.55],[.58,-.91],[1.02,-1.13],[1.21,-.30],[1.10,-.06],[.50,.015]];
 for(const [k,[cx,top,width]]of[[128.5,3.05,4.8],[127.5,2.05,5.4],[126.5,1.10,6.0]].entries()){
  const base=P.length/3,loop=profiles.length;
  for(let t=0;t<=N;t++){
   const f=t/N,za=(f-.5)*width,joint=.50*Math.sin(za*2.06+k*1.8)+.27*Math.sin(za*5.2+k*.6)+.17*Math.sin(za*8.4+1.3*k),end=Math.pow(Math.abs(2*f-1),4);
   for(let j=0;j<loop;j++){
    const [dx,dy]=profiles[j],shelf=j===0||j===9,split=.19*Math.pow(.5+.5*Math.cos(za*3.13+k*.73),7);
    const x=cx-.24+dx+(shelf?.052:.105)*joint+(j===2||j===4?split:0)+end*(.32+.13*Math.sin(k)),z=26+za*(1.08-.08*end)+.035*Math.sin(j*1.7+k),y=24.3+top+dy+.05*joint-end*(.26+.16*Math.cos(k+za))-.018*Math.sin(j+2.2*za);
    P.push(x,y,z);const shade=(j===1||j===4?.75:j===2?.63:j===6?.66:.93)+.052*joint;
    color.set(j===0||j===1?0x9b9d8b:0xb4ae98).multiplyScalar(shade);C.push(color.r,color.g,color.b);UV.push(z*.71,(x*.47+y*.73));
    if(t<N){const a=base+t*loop+j,b=base+t*loop+(j+1)%loop;I.push(a,b,b+loop,a,b+loop,a+loop);}
   }
  }
  for(const [t,s] of[[0,false],[N,true]])for(let j=1;j<loop-1;j++){const a=base+t*loop;I.push(a,a+(s?j:j+1),a+(s?j+1:j));}
 }
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(P,3)).setAttribute('color',new T.Float32BufferAttribute(C,3)).setAttribute('uv',new T.Float32BufferAttribute(UV,2)).setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();
 const grain=limestoneTexture(),m=new T.Mesh(g,new T.MeshStandardMaterial({name:'Pond / wet jointed limestone',map:grain,bumpMap:grain,bumpScale:.021,side:T.DoubleSide,vertexColors:true,roughness:.68}));m.name='Pond waterfall bedrock';m.userData.noCollide=true;parent.add(m);
}
