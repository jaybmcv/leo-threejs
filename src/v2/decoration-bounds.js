import * as T from 'three';
// Sprite pixels face the camera. Lines can extend outside the projected
// positions by half their raster width. Neither shape can act as a blocker.
export function decorationBounds(){
 const cache=new WeakMap(),pos=new T.Vector3(),mv=new T.Vector3(),v=new T.Vector3(),local=new T.Box3(),view=new T.Box3(),full=new T.Vector4();
 function source(p){
  if(!p||p.itemSize!==3||p.normalized||p.isFloat16BufferAttribute||p.isGLBufferAttribute||p.count>100000||p.count===0)return null;
  const attr=p.isInterleavedBufferAttribute?p.data:p;if(!attr.array||attr.usage!==T.StaticDrawUsage)return null;
  let r=cache.get(p);if(r?.version!==attr.version){const box=new T.Box3().setFromBufferAttribute(p);cache.set(p,r={version:attr.version,box});}
  return r.box;
 }
 return function(o,g,m,cam,renderer,out){
  if(!o||g!==o.geometry||Object.keys(g.morphAttributes).length||g.isInstancedBufferGeometry||!cam?.isPerspectiveCamera||
   m.onBeforeCompile!==T.Material.prototype.onBeforeCompile||m.onBeforeRender!==T.Material.prototype.onBeforeRender||
   o.onBeforeRender!==T.Object3D.prototype.onBeforeRender||o.onAfterRender!==T.Object3D.prototype.onAfterRender)return false;
  const sprite=o.isSprite&&m.constructor===T.SpriteMaterial,line=o.isLine&&(m.constructor===T.LineBasicMaterial||m.constructor===T.LineDashedMaterial);if(!line&&!sprite)return false;
  const b=source(g.attributes.position);if(!b)return false;
  if(sprite){
   const e=o.matrixWorld.elements,sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6]),angle=m.rotation,c=Math.cos(angle),s=Math.sin(angle);
   pos.setFromMatrixPosition(o.matrixWorld);mv.copy(pos).applyMatrix4(cam.matrixWorldInverse);const scale=m.sizeAttenuation?1:-mv.z;
   if(!(scale>0))return false;out.makeEmpty();
   for(let j=0;j<4;j++){const x=((j&1?b.max.x:b.min.x)-o.center.x+.5)*sx*scale,y=((j&2?b.max.y:b.min.y)-o.center.y+.5)*sy*scale;
    out.expandByPoint(v.set(mv.x+c*x-s*y,mv.y+s*x+c*y,mv.z).applyMatrix4(cam.matrixWorld));}
  }else{
   renderer.getCurrentViewport(full);const W=full.z,H=full.w,p=cam.projectionMatrix.elements;if(!(W>0&&H>0&&p[0]>0&&p[5]>0)||p[1]||p[4]||p[3]||p[7]||p[11]!==-1||p[15]!==0)return false;
   out.copy(b).applyMatrix4(o.matrixWorld);view.copy(out).applyMatrix4(cam.matrixWorldInverse);if(-view.max.z<=cam.near)return false;
   // Bound the pixel footprint in view space before transforming back to world.
   const radius=Math.max(1,m.linewidth*renderer.getPixelRatio())*.5+1.5,z=-view.min.z;
   local.copy(view);local.min.x-=radius*2*z/(W*p[0]);local.max.x+=radius*2*z/(W*p[0]);
   local.min.y-=radius*2*z/(H*p[5]);local.max.y+=radius*2*z/(H*p[5]);out.copy(local).applyMatrix4(cam.matrixWorld);
  }
  out.expandByScalar(.065);return Number.isFinite(out.min.x+out.min.y+out.min.z+out.max.x+out.max.y+out.max.z);
 };
}
