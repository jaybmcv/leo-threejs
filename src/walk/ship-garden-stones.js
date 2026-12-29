import {lineZenWaterfall} from './ship-stone-ledges.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {inCascade,makeCascadeRock,cutLimestone} from './ship-cascade-outcrop.js';
import * as T from 'three';
const shade=[0xd9d2c3,0xcfc7b6,0xe3ddd0,0xc4bba9,0x7f867e,0x93988a,0x727c73].map(x=>new T.Color(x));
let texture,rock,material;
function riverStone(){
 if(material)return;
 // A filtered grain map and smooth, uneven shoulders keep the shoreline stones
 // readable as wet, tumbled rock. Instance dimensions come from the old stone.
 const N=128,bytes=new Uint8Array(N*N*4);
 const noise=(x,z,k)=>{let n=Math.imul(x,374761393)^Math.imul(z,668265263)^k;n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296;};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const a=x/N*6.283,b=y/N*6.283,n=noise(x,y,73),vein=Math.sin(a*3+b*5+.9*Math.sin(2*a)+.6*Math.sin(3*b)),m=(163+12*Math.sin(a+b*2)+7*Math.sin(a*11+b*7)+(n-.5)*38+8*Math.max(0,1-5*Math.abs(vein)))/255,i=(y*N+x)*4;
  bytes[i]=m*255;bytes[i+1]=m*255;bytes[i+2]=(m*1.015)*255;bytes[i+3]=255;
 }
 texture=new T.DataTexture(bytes,N,N);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
 material=new T.MeshStandardMaterial({name:'Ship / waterworn stone',map:texture,bumpMap:texture,bumpScale:.031,roughness:.68});
 rock=new T.SphereGeometry(1,12,7);const p=rock.attributes.position;
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const f=1+.16*Math.sin(3.2*x+z)*Math.cos(2.7*z+y*.9)+.105*Math.sin(y*5+z*3);const signed=(a,e)=>Math.sign(a)*Math.pow(Math.abs(a),e);p.setXYZ(i,signed(x,.82)*f,signed(y,.86)*(.86+.11*Math.cos(x*4))+x*.13,signed(z,.79)*f*(1+.12*y));}
 rock.computeVertexNormals();rock.computeBoundingBox();const sz=rock.boundingBox.getSize(new T.Vector3()),ctr=rock.boundingBox.getCenter(new T.Vector3());rock.translate(-ctr.x,-ctr.y,-ctr.z);rock.scale(1/sz.x,1/sz.y,1/sz.z);rock.computeBoundingSphere();rock.computeBoundingBox();
}
function limestone(o,floorY){
 const bed=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false});
 bed.name='Atrium / damp limestone';o.add(makeCascadeRock(floorY,bed));
}

// The phone simplifier reorders the triangles of a fitting. A run of
// twenty faces no longer identifies one stone. The six spillways have
// their own reserved volume in the lake. Check for the upper stone and
// its foam rim first. Only retire complete faces inside that volume on
// the garden draw. Keep the separate water, bridge, lilies and shore.
export function compactCascade(o,isolatedIndex,y){
 return buildInTurns(trimCascade(o,isolatedIndex,y));
}
export function* trimCascade(o,isolatedIndex,y){
 if(o?.name!=='P6_atrium_gardens'||!o.isMesh||o.isInstancedMesh)return 0;
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,ix=g.index?.array;
 if(!c||!ix||g.groups.length||g.drawRange.start||g.drawRange.count<ix.length)return 0;
 const cut=new Uint8Array(p.count),tones=shade.slice(0,4);
 let rock=false,foam=false;
 for(let j=0;j<p.count;j++){
  if((j&16383)===0)yield;
  const h=p.getY(j)-y;
  if(h<-.65||h>7.4||!inCascade(p.getX(j),p.getZ(j)))continue;
  cut[j]=1;
  if(h<5.9)continue;
  const r=c.getX(j),g=c.getY(j),b=c.getZ(j);
  // One rounded byte in each linear channel.
  if(r>.84&&g>.925&&b>.925)foam=true;
  if(!rock&&tones.some(t=>Math.abs(r-t.r)+Math.abs(g-t.g)+Math.abs(b-t.b)<.006))rock=true;
 }
 if(!rock||!foam)return 0;
 const dst=isolatedIndex(o);
 let kept=0;
 for(let i=0;i<ix.length;i+=3){
  if((i&131071)===0)yield;
  const a=ix[i],b=ix[i+1],c=ix[i+2];
  if(cut[a]&&cut[b]&&cut[c])continue;
  dst[kept++]=a;dst[kept++]=b;dst[kept++]=c;
 }
 if(kept===ix.length)return 0;
 o.geometry.setDrawRange(0,kept);
 yield* cutLimestone();
 limestone(o,y);
 return (ix.length-kept)/3;
}

export function replaceGardenStones(o,isolatedIndex,floorY,{weirOnly=false}={}){
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,idx=g.index,N=idx?.count??p.count;if(!c)return 0;
 const zen=o.name==='Zen_rocks_moss_and_pines',tones=zen?shade.slice(4):shade.slice(0,4),col=new T.Color(),v=new T.Vector3(),bounds=new T.Box3(),points=[],m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),ctr=new T.Vector3(),s=new T.Vector3();
 const get=k=>idx?idx.getX(k):k;
 let ix,cascade=0;
 if(zen)lineZenWaterfall(o.parent);
 if(zen&&!weirOnly){const moss=new T.Color(0x76915a);for(let i=0;i+2<N;i+=3){const k=get(i);col.fromBufferAttribute(c,k);if(Math.abs(col.r-moss.r)+Math.abs(col.g-moss.g)+Math.abs(col.b-moss.b)<.004 && [0,1,2].every(d=>p.getY(get(i+d))>=24.53&&p.getY(get(i+d))<24.70)){ix??=isolatedIndex(o);ix[i+1]=ix[i+2]=ix[i];}}}for(let i=0;i+60<=N;i+=3){const first=get(i);col.fromBufferAttribute(c,first);if(!tones.some(t=>Math.abs(col.r-t.r)+Math.abs(col.g-t.g)+Math.abs(col.b-t.b)<.003))continue;
  // The authored river stones have 20 contiguous faces of one stone colour.
  // Prove this is exactly one icosahedron before removing any triangles.
  const corners=new Set();bounds.makeEmpty();let match=true;
  for(let j=0;j<60;j++){const k=get(i+j);if(Math.abs(c.getX(k)-col.r)+Math.abs(c.getY(k)-col.g)+Math.abs(c.getZ(k)-col.b)>.002){match=false;break;}
   v.fromBufferAttribute(p,k);corners.add(v.x.toFixed(3)+','+v.y.toFixed(3)+','+v.z.toFixed(3));if(corners.size>12){match=false;break;}bounds.expandByPoint(v);}
  if(!match||corners.size!==12)continue;bounds.getCenter(ctr);bounds.getSize(s);if(s.x<.09||s.y<.06||s.x>7||s.z>7)continue;
  if(zen){ctr.y-=s.y*.085;s.x*=1.10;s.z*=1.09;}
  const weir=zen&&[[128.85,3.05],[127.85,2.05],[126.85,1.10]].some(([x,h])=>Math.abs(ctr.x-x)<.16&&Math.abs(ctr.y-(24.3+h-.25))<.23&&Math.abs(ctr.z-26)<2.9);
  if(weirOnly&&!weir){i+=57;continue;}
  ix??=isolatedIndex(o);for(let j=i;j<i+60;j+=3)ix[j+1]=ix[j+2]=ix[j];
  if(weir){i+=57;continue;}
  const phase=points.length*2.39996;
  if(!zen&&Number.isFinite(floorY)&&inCascade(ctr.x,ctr.z)&&ctr.y>floorY+.23){cascade++;i+=57;continue;}
  points.push({m:m.compose(ctr,q.setFromAxisAngle(up,phase),s).clone(),color:col.clone().lerp(new T.Color(0x9b998b),zen?.19:.08).multiplyScalar(1.12)});i+=57;
 }
 if(!points.length&&!cascade)return 0;riverStone();
 if(cascade)limestone(o,floorY);
 if(!points.length)return 0;const im=new T.InstancedMesh(rock,material,points.length);im.name='Ship / waterworn stones';im.userData.noCollide=true;
 for(let i=0;i<points.length;i++){im.setMatrixAt(i,points[i].m);im.setColorAt(i,points[i].color);}im.computeBoundingSphere();o.add(im);return points.length;
}
