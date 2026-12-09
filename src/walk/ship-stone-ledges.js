import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// The Zen garden has solid waterfall tiers. Expose their supporting rock down
// to the pond bed so the crowns do not hang above water when seen from the side.
export function lineZenWaterfall(parent){
 const bases=[],rock=new T.Color(),vv=new T.Vector3();
 for(const [x,top,width] of [[128.5,3.05,4.8],[127.5,2.05,5.4],[126.5,1.10,6.0]]){
  const steps=9,pos=[],colors=[],index=[];
  for(let i=0;i<=steps;i++)for(let c=0;c<4;c++){
   const t=i/steps,angle=Math.sin(i*5.1+top),z=26+(t-.5)*width;
   let xx=c===0||c===3?x-.23+.08*angle:x+.90+.13*angle;
   let yy=c<2?24.28:24.3+top-.31+.13*Math.sin(i*2.8+top);
   pos.push(xx,yy,z);rock.set(c<2?0x555c53:0x74786c).multiplyScalar(.91+.10*Math.sin(i*2+top));colors.push(rock.r,rock.g,rock.b);
   if(i){const a=(i-1)*4+c,b=(i-1)*4+(c+1)%4;index.push(a,b,b+4,a,b+4,a+4)}
  }
  const j=steps*4;index.push(0,2,1,0,3,2,j,j+1,j+2,j,j+2,j+3);
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('color',new T.Float32BufferAttribute(colors,3)).setIndex(index).toNonIndexed();g.computeVertexNormals();bases.push(g);
 }
 const geom=mergeGeometries(bases);bases.forEach(g=>g.dispose());const mes=new T.Mesh(geom,new T.MeshStandardMaterial({name:'Pond / wet stone ledges',side:T.DoubleSide,vertexColors:true,roughness:.78}));mes.name='Pond waterfall bedrock';mes.userData.noCollide=true;parent.add(mes);
}
