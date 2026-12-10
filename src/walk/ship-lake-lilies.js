import * as T from 'three';
let material,leaf;
function pad(){
 if(leaf)return;
 const n=256,data=new Uint8Array(n*n*4);
 for(let iy=0;iy<n;iy++)for(let ix=0;ix<n;ix++){
  const x=(ix+.5)/n*2-1,z=(iy+.5)/n*2-1,r=Math.hypot(x,z),a=Math.atan2(z,x);
  const sectors=12,ray=a*sectors/(2*Math.PI)+.054*Math.sin(5*a+4*r)+.13*r,fract=v=>v-Math.floor(v);
  const gap=Math.min(fract(ray),1-fract(ray)),rib=Math.max(0,1-gap*(9+16*r))*(1-Math.min(1,r)*.70);
  const minor=Math.max(0,1-7*Math.abs(2*fract(r*11+gap*2+.14*Math.sin(a*8+r*15))-1))*.32*(1-rib);
  const mottling=(Math.sin(a*3+r*21)*2.0+Math.sin(17*x+5*z)*2.4+Math.sin(23*z-9*x)*1.9+Math.sin(57*z+23*x)*.8);
  const edge=Math.min(1,Math.max(0,(r-.922)*14)),c=ix*4+iy*n*4;
  data[c]=66+19*r+14*rib+16*minor+mottling+20*edge;
  data[c+1]=106+21*r+17*rib+17*minor+mottling-18*edge;
  data[c+2]=63+8*r+8*rib+8*minor+mottling*.6-6*edge;data[c+3]=255;
 }
 const texture=new T.DataTexture(data,n,n);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=true;texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.needsUpdate=true;
 material=new T.MeshStandardMaterial({name:'Atrium / veined waterlily leaf',map:texture,roughness:.54,side:T.DoubleSide});
 const pts=[0,.012,0],uv=[.5,.5],tris=[],steps=32;
 for(let band=0;band<3;band++)for(let i=0;i<=steps;i++){
  const t=i/steps,a=.185+t*(Math.PI*2-.37),r=[.27,.72,1][band]*(1+.017*Math.sin(7*a)+.012*Math.sin(13*a));
  const x=r*Math.cos(a),z=r*Math.sin(a);pts.push(x,.015+.030*r*r+.015*r*r*Math.sin(a*5+.4),z);uv.push(.5+.5*x,.5+.5*z);
  if(i){const b=1+band*(steps+1)+i;if(!band)tris.push(0,b,b-1);else{const prev=b-steps-1;tris.push(prev-1,b, b-1,prev-1,prev,b);}}
 }
 leaf=new T.BufferGeometry();leaf.setAttribute('position',new T.Float32BufferAttribute(pts,3));leaf.setAttribute('uv',new T.Float32BufferAttribute(uv,2));leaf.setIndex(tris);leaf.computeVertexNormals();leaf.computeBoundingBox();leaf.computeBoundingSphere();
}
export function replaceLakeLilies(o,floorY,isolatedIndex){
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,index=g.index,n=index?.count??p.count;
 if(!c)return 0;const at=i=>index?index.getX(i):i,poses=[],a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),col=new T.Color();let dest;
 for(let i=0;i+27<=n;i+=3){
  const k0=at(i);if(Math.abs(p.getY(k0)-(floorY-.003))>.002)continue;
  let ci=-1;for(let j=0;j<3;j++){
   a.fromBufferAttribute(p,at(i+j));if([3,6,12,24].every(t=>a.distanceToSquared(b.fromBufferAttribute(p,at(i+t+j)))<.000004)){ci=j;break;}
  }
  if(ci<0||a.x<10||a.x>115||a.z<-59||a.z>-7)continue;const center=at(i+ci);
  col.fromBufferAttribute(c,center);if(col.g<col.r*1.18||col.g<col.b*1.22)continue;
  let ok=true,radius=0;
  for(let t=0;t<9;t++){
   const k=at(i+3*t+ci);if(Math.abs(p.getX(k)-a.x)+Math.abs(p.getZ(k)-a.z)>.002){ok=false;break;}
   for(let f=0;f<3;f++){if(f===ci)continue;b.fromBufferAttribute(p,at(i+t*3+f));const radi=b.distanceTo(a);if(Math.abs(a.y-b.y)>.001||radi<.30||radi>.63||(radius&&Math.abs(radius-radi)>.004)){ok=false;break;}radius=radi;}
   if(!ok)break;
  }
  if(!ok)continue;const first=dir.fromBufferAttribute(p,at(i+(ci+1)%3)).sub(a),angle=Math.atan2(first.z,first.x);dest??=isolatedIndex(o);for(let k=i;k<i+27;k+=3)dest[k+1]=dest[k+2]=dest[k];poses.push({at:a.clone(),scale:radius,angle});i+=24;
 }
 if(!poses.length)return 0;pad();const im=new T.InstancedMesh(leaf,material,poses.length),m=new T.Matrix4();for(let i=0;i<poses.length;i++){const v=poses[i],s=v.scale;im.setMatrixAt(i,m.compose(v.at,q.setFromAxisAngle(up,-v.angle),new T.Vector3(s,s,s)));im.setColorAt(i,new T.Color().setRGB(.82+Math.sin(i*.92)*.1,.91+Math.sin(i*.65)*.08,.83+Math.cos(i*1.2)*.12));}
 im.name='Atrium / waterlily drifts';im.userData.noCollide=true;im.computeBoundingSphere();o.add(im);return poses.length;
}
