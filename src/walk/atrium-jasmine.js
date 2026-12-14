import * as T from 'three';
import {seed} from './arrival-botany.js';

// A spray arches out of the actual trough and falls past the lip of the cove.
// This stays three-dimensional in oblique views and seen from the floor.
// Each spray is cut from one quadrant of the transparent botanical atlas.
export function flowers(){
 const pos=[],uv=[],col=[],index=[],p=new T.Vector3(),color=new T.Color();
 function spray(m,kind,x,y,z,w,h,lean,turn,flip,hex){
  const base=pos.length/3,c=Math.cos(turn),s=Math.sin(turn);color.set(hex);
  const row=[[0,.04,.74],[.33,.39,1],[.59,.5,.91],[1,.47,.74]];
  for(let j=0;j<4;j++){
   const [v,bow,light]=row[j];
   for(let i=0;i<=2;i++){
    const u=i*.5,dx=w*(u-.5)+v*v*lean,dz=-bow*(i===1?1:.59)*Math.min(w*.65,1);
    p.set(x+dx*c+dz*s,y-h*v,z-dx*s+dz*c).applyMatrix4(m);
    pos.push(p.x,p.y,p.z);
    col.push(light*color.r,light*color.g,light*color.b);
    uv.push(((kind&1)+.005+.99*(flip?1-u:u))*.5,1.-((kind>>1)+.008+.984*v)*.5);
    const k=base+3*j+i;
    if(i<2&&j<3)index.push(k,k+1,k+3,k+1,k+4,k+3);
   }
  }
 }
 function build(name,mat){
  if(!index.length)return null;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(index);g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.userData={noCollide:true,renderOnly:true};return mesh;
 }
 return {spray,build};
}
export function jasmineMaterial(night){
 const url=typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-atrium-jasmine.webp'];
 if(!url)return;
 const tex=new T.TextureLoader().load(url);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mat=new T.MeshBasicMaterial({name:'Atrium / jasmine and fern',map:tex,vertexColors:true,side:T.DoubleSide,alphaTest:.43,toneMapped:false});
 mat.onBeforeCompile=s=>{
  s.uniforms.lanternHour=night;
  s.fragmentShader='uniform float lanternHour;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=mix(vec3(1.05,1.04,1.12),vec3(.47,.38,.25),lanternHour);
  `);
 };
 mat.onBeforeCompile.desktopRigid=true;
 return mat;
}

export function floralGalleries(root,facade,mat){
 if(!mat)return 0;
 const rng=seed(1703),at=new T.Matrix4(),a=flowers();let count=0;
 for(const v of [0,1,2]){
  const troughs=facade.getObjectByName('P6_hanging_garden_'+v);if(!troughs?.isInstancedMesh)continue;
  for(let j=0;j<troughs.count;j++){
   troughs.getMatrixAt(j,at);
   // Clusters of jasmine run into looser fern and trailing golden pothos.
   const [x,y,z]=at.elements.slice(12,15);
   const wave=Math.cos(x*.174+z*.158+y*.85)+.48*Math.sin(y+z*.56);
   if(v===2&&wave<-.21)continue;
   const thick=v===0||wave>.38,top=.74+rng()*.19;
   for(let i=0;i<2;i++){
    const roll=rng(),kind=roll<.42?0:roll<.68?1:roll<.92?2:3;
    const upper=y>20;
    const w=1.78+rng()*.47,h=(thick?1.82:1.28)+.59*rng()+(upper ? .29 : 0),t=i?1:-1;
    a.spray(at,kind,t*.84,top+.15*rng(),-.355,w,h,rng()*.46-.23,t*(rng()*.3-.06),rng()<.5,
     rng()<.5?0xfffbea:0xedfff8);count++;
   }
   if(thick){
    a.spray(at,rng()<.55?1:0,rng()*.56-.28,top-.05,-.393,1.74,1.58+rng()*.93,rng()*.45-.25,.12,rng()<.5,0xf3ffeb);count++;
   }
  }
 }
 const mesh=a.build('Atrium / cascading jasmine',mat);if(mesh)root.add(mesh);return count;
}
