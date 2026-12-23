import {limestoneTexture} from './ship-cascade-outcrop.js';
import * as T from 'three';
import {boundsFor} from './ship-fixture-geometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),TAU=Math.PI*2;
function limestone(){
 // Joint planes give this specimen a broad, sloping crown and a broken toe.
 // Sample the same continuous surface for both placement and smooth normals.
 const lightStone=new T.Color(0xbab09a),g=new T.IcosahedronGeometry(1,14),p=g.attributes.position,n=g.attributes.normal,c=[],uv=[],co=new T.Color(),a=V(),b=V(),lo=V(),hi=V(),du=V(),dv=V(),norm=V(),up=V(0,1,0),east=V(1,0,0),d=V(),v=V(),s=V();
 const shape=(q,out)=>{
  let {x,y,z}=q;const cut=Math.max(.96*x,-.91*x,.96*z,-z,.92*y,-y,.77*x+.54*z,-.64*x-.60*z,.70*x-.58*z,-.65*x+.59*z,.27*x+.94*y+.12*z,-.51*x+.69*y+.43*z,.66*x+.52*y-.36*z,-.36*x-.74*y+.30*z);
  const r=1/cut;x*=r;y*=r;z*=r;const bed=y+.23*x-.11*z+.035*Math.sin(3.4*x+z),joint=.5+.5*Math.sin(15.5*bed+1.21*Math.sin(4.3*bed)+.22*Math.sin(z*3));
  const face=.042*Math.sin(4.6*x+3.1*z)*Math.cos(3.8*y-1.3*z)+.018*Math.sin(12*z+6.2*y-2*x),ledge=.056*Math.pow(joint,5);
  return out.set(x*(1+face-ledge)-.15*y+.1*z, y+.048*x-.025*Math.sin(4*x-1.5*z)+.012*Math.cos(13*bed),z*(1+face*.76-ledge*.88)+.12*y);
 };
 for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();shape(d,v);a.crossVectors(Math.abs(d.y)<.89?up:east,d).normalize();b.crossVectors(d,a).normalize();
  du.subVectors(shape(s.copy(d).addScaledVector(a,.005).normalize(),hi),shape(s.copy(d).addScaledVector(a,-.005).normalize(),lo));dv.subVectors(shape(s.copy(d).addScaledVector(b,.005).normalize(),hi),shape(s.copy(d).addScaledVector(b,-.005).normalize(),lo));
  norm.crossVectors(du,dv).normalize();n.setXYZ(i,norm.x,norm.y,norm.z);p.setXYZ(i,v.x,v.y,v.z);
  const bed=v.y+.23*v.x-.11*v.z+.038*Math.sin(3*v.x+v.z),seam=Math.pow(.5+.5*Math.sin(15.5*bed+1.21*Math.sin(4.3*bed)),7),vein=Math.pow(.5+.5*Math.sin(29.3*bed+1.2*Math.sin(2.3*v.z+bed)),13);
  co.set(0x817c6b).lerp(lightStone,.51+.22*Math.sin(8.9*bed+v.z)-.18*seam).multiplyScalar(.94-.26*seam+.13*vein+.032*Math.sin(18*v.x+8*v.z));c.push(co.r,co.g,co.b);
  uv.push(Math.atan2(d.z,d.x)/TAU*3+.5,bed*1.9);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function koi(){
 const P=[],I=[],C=[],U=[],clr=new T.Color();const v=(x,y,z,hex,u=0,t=0)=>{const id=P.length/3;P.push(x,y,z);clr.set(hex);C.push(clr.r,clr.g,clr.b);U.push(u,t);return id};
 // Carp have broad shoulders, a short blunt snout, narrow caudal peduncle and forked tail.
 const stations=[[-.165,.007,.010],[-.14,.014,.017],[-.10,.026,.028],[-.055,.038,.037],[0,.047,.044],[.047,.049,.043],[.089,.042,.036],[.121,.030,.029],[.14,.017,.019],[.144,.004,.010]],N=20;
 for(let j=0;j<stations.length;j++){const [z,w,h]=stations[j];for(let i=0;i<=N;i++){const a=i/N*TAU,s=Math.sin(a),x=w*Math.cos(a),y=h*s,patch=Math.sin(44*z+1.5*Math.cos(a))+.5*Math.sin(72*z-2*Math.cos(a))+.33*Math.cos(3*a+26*z);
  v(x,y,z,s<-.36?0xe4dcd1:patch>.12?patch>1.19&&j>2&&j<7?0x563d32:0xc84c24:0xeae0ca,i/N,j/(stations.length-1));if(i<N&&j<stations.length-1){const k=j*(N+1)+i;I.push(k,k+1,k+N+1,k+N+1,k+1,k+N+2);}}}
 function fan(org,pts,tone){const root=v(...org,0xa99978);let prev;for(const [i,p] of pts.entries()){const h=v(...p,i%2?tone:0xc3aa7e);if(i)I.push(root,prev,h);prev=h;}}
 fan([0,0,-.149],[[0,.025,-.171],[.002,.051,-.207],[0,.046,-.215],[0,.024,-.201],[0,.002,-.185],[0,-.015,-.194],[0,-.037,-.21],[0,-.027,-.184],[0,-.015,-.166]],0xd18b52);
 fan([0,.036,.041],[[0,.046,.044],[0,.068,.020],[0,.065,-.001],[0,.054,-.049],[0,.039,-.079],[0,.021,-.093]],0xc3a376);
 for(const sign of [-1,1])fan([sign*.034,-.009,.062],[[sign*.052,-.014,.057],[sign*.077,-.024,.023],[sign*.087,-.024,.002],[sign*.076,-.023,-.006],[sign*.056,-.017,.002],[sign*.035,-.014,.018]],0xd8bc8c);
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();let parts=[g.toNonIndexed()];g.dispose();
 for(const s of[-1,1])for(const [r,x,col] of [[.0062,.0358,0xdbc48e],[.0040,.0393,0x171d1b]]){const o=new T.SphereGeometry(r,8,5).scale(.44,1,1).translate(s*x,.012,.095).toNonIndexed(),c=[];clr.set(col);for(let i=0;i<o.attributes.position.count;i++)c.push(clr.r,clr.g,clr.b);o.setAttribute('color',new T.Float32BufferAttribute(c,3));parts.push(o);}
 g=mergeGeometries(parts);parts.forEach(k=>k.dispose());g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function fitRecordingGarden(objects,report,isolatedIndex,clock){
 let fish,stone;const unique=new Set();report.koi=0;report.crownStone=0;
 for(const o of objects){if(!o.isMesh||unique.has(o))continue;unique.add(o);
  if(/^(Zen|Blossom)_koi$/.test(o.name)){o.geometry=fish??=koi();o.material=o.material.clone();o.material.emissive?.set(0x090806);o.material.emissiveIntensity=.1;o.material.roughness=.38;o.material.metalness=.04;o.material.side=T.DoubleSide;
   // Native transforms steer each animal round its own circuit. A travelling
   // bend grows behind the shoulder and reaches its maximum at the tail fork.
   if(clock){o.material.onBeforeCompile=sh=>{sh.uniforms.swimTime=clock;sh.vertexShader='uniform float swimTime;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat wag=smoothstep(.032,.21,-position.z);float phase=swimTime*5.4+position.z*17.;\n#ifdef USE_INSTANCING\nphase+=instanceMatrix[3].x*.54+instanceMatrix[3].z*.42;\n#endif\ntransformed.x+=sin(phase)*wag*.047;');};o.material.customProgramCacheKey=()=>'swimming-carp-v1';}
   report.koi+=o.count;continue;}
  const g=o.geometry;for(const r of g.userData.preparedRanges||[]){if(r.name!=='Crown_boulder')continue;
   const b=boundsFor(g,r.start*3,r.count*3),s=b.getSize(V()),c=b.getCenter(V()),ix=isolatedIndex(o);for(let i=r.start*3;i<(r.start+r.count)*3;i+=3)ix[i+1]=ix[i+2]=ix[i];const geo=stone??=limestone(),bb=geo.boundingBox,sz=bb.getSize(V()),cc=bb.getCenter(V());const m=new T.Mesh(geo,new T.MeshStandardMaterial({name:'Crown / stratified limestone',vertexColors:true,map:limestoneTexture(),bumpMap:limestoneTexture(),bumpScale:.018,roughness:.83}));m.scale.copy(s).divide(sz);m.position.copy(c).sub(cc.multiply(m.scale));m.name='Crown / limestone specimen';m.userData.noCollide=true;o.add(m);report.crownStone++;
  }
 }
}
