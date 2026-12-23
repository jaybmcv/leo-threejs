import * as T from 'three';
import {bucket,appendBox,appendRange,finishBucket} from './ship-fixture-geometry.js';
const vec=a=>new T.Vector3(...a),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);
export function fitEngineHall(bands,mat,stats){
 // Native drive-train centres and saddle tops (aft.js). Only install when
 // the original engine hall is present. Pipe loops and ribs sit on its shells.
 if(![...bands.values()].some(b=>b.children.some(o=>o.geometry?.userData.preparedRanges?.some(r=>r.name==='Central_drive_train'))))return;
 const parts=new Map(),role='Flight Test',store=y=>{const d=Math.floor((y+40.7)/4),b=bands.get(d)||bands.get(String(d));if(!b)return null;if(!parts.has(b))parts.set(b,bucket());return parts.get(b);};
 const box=(x,y,z,w,h,d,c)=>{const S=store(y);if(S)appendBox(S,[w,h,d],[x,y,z],role,c);};
 const rod=(a,b,r,c,sides=8)=>{const p=vec(a),v=vec(b).sub(p),S=store((a[1]+b[1])*.5);if(!S)return;const g=new T.CylinderGeometry(r,r,v.length(),sides,1,true);g.computeBoundingBox();appendRange(S,g,0,g.index.count,role,c,g.boundingBox,null,new T.Matrix4().compose(p.lerp(vec(b),.5),new T.Quaternion().setFromUnitVectors(up,v.normalize()),one));g.dispose();};
 let mounts=0;
 for(const z of[-16,0,16]){
  for(const [x0,x1,r]of[[-280,-244,5.5],[-214,-190,4.4]]){
   const cy=-2,along=(t)=>x0+(x1-x0)*t,ring=(x,angle,dr=0)=>[x,cy+Math.sin(angle)*(r+dr),z+Math.cos(angle)*(r+dr)];
   // Sealed inspection ports, bolted retaining lips, bypass pipes and flanges.
   for(const ss of[-1,1]){const a=ss===1?-.31:Math.PI+.31,ap=ss===1?.04:Math.PI-.04;
    rod(ring(along(.14),a,.12),ring(along(.84),a,.12),.105,'stainless');
    for(const t of[.14,.30,.57,.84]){rod(ring(along(t)-.07,a,.12),ring(along(t)+.07,a,.12),.16,'graphite',12);rod(ring(along(t),a,-.14),ring(along(t),a,.13),.062,'aluminium');}
    const x=along(.40),pt=ring(x,ap,.045),out=[x,pt[1],pt[2]+ss*.18];
    rod(pt,out,.56,'graphite',24);rod([x,out[1],out[2]],[x,out[1],out[2]+ss*.04],.44,'stainless',24);
    for(let k=0;k<8;k++){const a=k*Math.PI/4,X=x+.49*Math.cos(a),Y=pt[1]+.49*Math.sin(a);rod([X,Y,out[2]-ss*.02],[X,Y,out[2]+ss*.06],.047,'aluminium',6);}
    for(const t of[.24,.67]){const X=along(t),Z=z+ss*(r-.06);box(X,-2.09,Z,1.61,.57,.18,'graphite');box(X,-2.04,Z+ss*.096,1.17,.32,.032,'label');}
   }
  }
  for(const x of[-274,-250,-208,-195]){const r=x<-218?5.5:4.4,top=-2-r+.08;for(const ss of[-1,1]){
   // Saddle liners reach the cylinder, removing the visible air gap under the smaller drums.
   for(const sx of[-1.12,1.12])rod([x+sx,-8.62,z+ss*2.55],[x+sx,top+1.00,z+ss*r*.56],.17,'aluminium');
   box(x,top+.32,z+ss*r*.46,2.83,.60,.83,'graphite');box(x,-10.95,z+ss*4.03,2.47,.47,.09,'perforated');
   for(const sx of[-1.04,1.04])rod([x+sx,-10.95,z+ss*4.07],[x+sx,-10.95,z+ss*4.13],.079,'stainless',6);
  }mounts++;}
 }
 let tris=0;for(const [band,s]of parts){if(!s.ix.length)continue;const o=new T.Mesh(finishBucket(s),mat);o.name='Machinery hall / service fittings';o.userData.shipFixtureFinish=true;band.add(o);tris+=s.ix.length/3;stats.staticDraws++;}
 stats.engineHall={trains:3,saddles:mounts,triangles:tris};
}
