// A render-range tree whose leaves omit only triangles the active guide shader
// certainly discards. The caller must revalidate the material, atlas and buffers.
// Kept off the collision geometry and owner bake.
import {NearestFilter,ClampToEdgeWrapping,RGBAFormat,UnsignedByteType} from 'three';
const validZones=z=>z?.minFilter===NearestFilter&&z.magFilter===NearestFilter&&z.wrapS===ClampToEdgeWrapping&&z.wrapT===ClampToEdgeWrapping&&z.format===RGBAFormat&&z.type===UnsignedByteType;
const saved=new WeakMap(),zones=new WeakMap();
function summed(z){
 if(!z?.image?.getContext||!z.flipY||z.generateMipmaps||z.colorSpace||z.image.width%4||z.image.height%6)return null;
 const im=z.image,W=im.width,H=im.height,prev=zones.get(z);if(prev?.version===z.version&&prev.image===im)return prev;
 const rgba=im.getContext('2d').getImageData(0,0,W,H).data,stride=W+1,s=new Uint32Array(stride*(H+1));
 for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=rgba[(y*W+x)*4]<32?1:0;s[(y+1)*stride+x+1]=s[y*stride+x+1]+row;}}
 const v={version:z.version,image:im,W,H,stride,s};zones.set(z,v);return v;
}
function active(mask,d,x0,z0,x1,z1){
 const {s,stride,W,H}=mask,w=W/4,h=H/6,cell=(v,scale,offset,n)=>Math.max(0,Math.min(n-1,Math.floor(Math.max(.0001,Math.min(.9999,(v+offset)/scale))*n)));
 const dx=d%4*w,dy=Math.floor(d/4)*h,a=dx+Math.max(0,cell(x0,576,288,w)-1),b=dx+Math.min(w,cell(x1,576,288,w)+2),c=dy+Math.max(0,cell(z0,240,120,h)-1),e=dy+Math.min(h,cell(z1,240,120,h)+2);
 return ! (s[e*stride+b]-s[c*stride+b]-s[e*stride+a]+s[c*stride+a]);
}
export function definitelyDiscarded(tag,x0,y0,z0,x1,y1,z1,zone){
 if(tag===242)return y0>39.881&&y1<45.999&&x0>170.001&&x1<199.999&&z0> -37.999&&z1<37.999;
 if(y0< -39.879||!(tag===251||tag===252||tag<234&&tag%8===7||tag>=128&&tag<192&&tag%8!==0))return false;
 const role=(tag===251||tag===252)?4:tag%8,dd=y=>Math.max(1,Math.min(20,1+Math.floor((y+39.7)/4)));
 // Unknown geometric normal on role 5 can select either deck at the seam.
 const low=dd(y0+(role===3||role===5?-.08:.08)-.001),hi=dd(y1+(role===3?-.08:.08)+.001);
 for(let d=low;d<=hi;d++){
  if(tag>=128&&tag<192&&d===2&&role!==7)return false;
  if(tag!==251&&tag!==252&&Math.floor(tag%64/8)>0)continue;
  if(!zone(d,x0,z0,x1,z1))return false;
 }return true;
}
export function finishRangeTree(g,m){
 const p=g.attributes.position,tag=g.attributes.shipPart,i=g.index,z=m?.onBeforeCompile?.finishZones;if(!p||!tag||!i||!z||!m.onBeforeCompile?.solidPlateWitness||!m.onBeforeCompile.shipPlateOffsets)return null;
 if(!validZones(z))return null;const rec=saved.get(i);if(rec&&rec.p===p&&rec.t===tag&&rec.z===z&&rec.iv===i.version&&rec.pv===p.version&&rec.tv===tag.version&&rec.zv===z.version&&rec.image===z.image)return rec.tree;
 if(!(p.array instanceof Float32Array)||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute||tag.normalized||tag.isInterleavedBufferAttribute||tag.itemSize!==1||!tag.array||!i.array||i.count%3||i.count>8000000)return null;
 const mask=summed(z);if(!mask)return null;
 const a=i.array,pos=p.array,tags=tag.array,stride=24,count=i.count;let leaves=1;while(leaves*stride<count)leaves*=2;
 let boxes=null,kept=[],removed=0;
 const pass=(d,x,z,X,Z)=>active(mask,d,x,z,X,Z);
 for(let j=0;j<count;j+=3){const n=a[j],v=a[j+1],k=a[j+2],t=tags[n];
  if(n>=p.count||v>=p.count||k>=p.count)return null;
  if(t!==tags[v]||t!==tags[k]||!(t===242||t===251||t===252||t<234&&t%8===7||t>=128&&t<192))continue;
  const o=3*n,q=3*v,r=3*k;
  if(definitelyDiscarded(t,Math.min(pos[o],pos[q],pos[r]),Math.min(pos[o+1],pos[q+1],pos[r+1]),Math.min(pos[o+2],pos[q+2],pos[r+2]),Math.max(pos[o],pos[q],pos[r]),Math.max(pos[o+1],pos[q+1],pos[r+1]),Math.max(pos[o+2],pos[q+2],pos[r+2]),pass)){kept.push(j);removed++;}
 }
 let tree=null;
 if(removed){
  boxes=new Float32Array(12*leaves);for(let j=6;j<boxes.length;j+=6){boxes[j]=boxes[j+1]=boxes[j+2]=Infinity;boxes[j+3]=boxes[j+4]=boxes[j+5]=-Infinity;}
  for(let j=0,d=0;j<count;j+=3){if(j===kept[d]){d++;continue;}const o=(leaves+Math.floor(j/stride))*6;for(let k=0;k<3;k++){const v=a[j+k]*3;for(let h=0;h<3;h++){const n=pos[v+h];boxes[o+h]=Math.min(boxes[o+h],n);boxes[o+3+h]=Math.max(boxes[o+3+h],n);}}}
  for(let n=leaves-1;n>0;n--)for(let a=0;a<3;a++){const l=n*12+a,b=n*6+a;boxes[b]=Math.min(boxes[l],boxes[l+6]);boxes[b+3]=Math.max(boxes[l+3],boxes[l+9]);}
  tree={boxes,count,leaves,stride};
 }
 saved.set(i,{p,t:tag,z,iv:i.version,pv:p.version,tv:tag.version,zv:z.version,image:z.image,tree});return tree;
}
