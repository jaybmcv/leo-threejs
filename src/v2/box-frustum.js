import {Box3,Frustum,Material,Sphere} from 'three';
// three culls a mesh by its geometry's bounding sphere. Long, thin baked meshes (floor and glazing runs) have spheres far
// larger than they are, so many pass while every part of them is off screen: about a tenth of a frame's draws in the
// atrium views. A mesh whose sphere passes is also tested by its geometry's box in world space, against the same planes;
// a box wholly outside one plane holds no visible vertex. Only plain meshes drawn where their vertices are get the box:
// instanced, batched and skinned objects (bounds of their own), morphs, interleaved positions (their version is the
// shared buffer's) and materials that move vertices in the shader (hooks, shader materials, displacement maps) keep the
// sphere alone. The box is made from the position attribute, again whenever that attribute changes.
// An indexed part that draws a few of a large pool's vertices (the prepared walk's band parts share one pool per band:
// Deck 16's 8.8 million vertices back 4,270 parts) gets the box of the vertices its draw range indexes. Over the whole
// pool each box took 110 ms (the first turn at the open atrium froze for 1.5 s over four frames) and held the whole
// band, so it culled nothing.
const boxes=new WeakMap();
function indexedBox(p,ix,start,end,box){
 const a=p.array,n=p.itemSize;let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
 if(p.normalized||n<3){for(let i=start;i<end;i++){const k=ix[i],x=p.getX(k),y=p.getY(k),z=p.getZ(k);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}}
 else for(let i=start;i<end;i++){const k=ix[i]*n,x=a[k],y=a[k+1],z=a[k+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;}
 box.min.set(x0,y0,z0);box.max.set(x1,y1,z1);return box;
}
const plain=m=>m.onBeforeCompile===Material.prototype.onBeforeCompile&&!m.isShaderMaterial&&!m.displacementMap;
function localBox(g){
 const p=g.attributes.position;if(!p||p.isInterleavedBufferAttribute||g.morphAttributes.position)return null;
 // Deck pieces can share uploaded attributes. Their displayed runs have exact
 // bounds which the deck-visibility update maintains, even after CPU release.
 if(g.userData.desktopRunBounds||!p.array)return g.boundingBox??null;
 const ix=g.index,r=g.drawRange,start=ix?Math.max(0,r.start):0,end=ix?Math.min(ix.count,r.start+r.count):0,slice=!!ix?.array&&end-start<p.count;
 let b=boxes.get(g);
 if(b?.attribute!==p||b.version!==p.version||slice!==b.slice||slice&&(b.index!==ix||b.indexVersion!==ix.version||b.start!==start||b.end!==end))
  boxes.set(g,b={attribute:p,version:p.version,slice,index:ix,indexVersion:ix?.version,start,end,box:slice?indexedBox(p,ix.array,start,end,new Box3()):new Box3().setFromBufferAttribute(p)});
 return b.box.isEmpty()?null:b.box;
}
export function cullByBox(){
 const sphere=Frustum.prototype.intersectsObject;if(sphere.byBox)return;
 Frustum.prototype.intersectsObject=Object.assign(function(o){
  const g=o.geometry,p=g?.attributes.position;
  // A mesh can enter a frustum for the first time after another mesh using
  // its buffer uploaded it. Three normally calculates a missing sphere from
  // the vertex data here. Use the retained box or leave the mesh visible.
  if(p&&!p.array&&!g.boundingSphere&&o.boundingSphere==null){
   if(!g.boundingBox||g.boundingBox.isEmpty())return true;
   g.boundingSphere=g.boundingBox.getBoundingSphere(new Sphere());
  }
  if(!sphere.call(this,o))return false;
  if(!o.isMesh||o.boundingSphere!==undefined||!(Array.isArray(o.material)?o.material.every(plain):plain(o.material)))return true;
  const box=localBox(o.geometry);if(!box)return true;
  const e=o.matrixWorld.elements,{min,max}=box,cx=(min.x+max.x)/2,cy=(min.y+max.y)/2,cz=(min.z+max.z)/2,hx=(max.x-min.x)/2,hy=(max.y-min.y)/2,hz=(max.z-min.z)/2;
  const x=e[0]*cx+e[4]*cy+e[8]*cz+e[12],y=e[1]*cx+e[5]*cy+e[9]*cz+e[13],z=e[2]*cx+e[6]*cy+e[10]*cz+e[14];
  const rx=Math.abs(e[0])*hx+Math.abs(e[4])*hy+Math.abs(e[8])*hz,ry=Math.abs(e[1])*hx+Math.abs(e[5])*hy+Math.abs(e[9])*hz,rz=Math.abs(e[2])*hx+Math.abs(e[6])*hy+Math.abs(e[10])*hz;
  for(const {normal:n,constant} of this.planes)if(n.x*x+n.y*y+n.z*z+constant<-(Math.abs(n.x)*rx+Math.abs(n.y)*ry+Math.abs(n.z)*rz))return false;
  return true;
 },{byBox:true});
}
