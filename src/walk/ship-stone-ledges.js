import * as T from 'three';
import {paint} from '../album.js';

// Viewed from the three crossings, the falls need a bank on BOTH sides.
// Each section runs from the plane of its spill to the bed inside the
// matching Zen_waterfall_wall. Adjacent shelves overlap by a handspan.
export function lineZenWaterfall(parent){
 const points=[],colours=[],indices=[],tint=new T.Color();
 const beds=[[128.5,3.05,4.8],[127.5,2.05,5.4],[126.5,1.1,6.0]];
 function face(a,b,c,d,stock){
  tint.set(paint[stock]);
  const i=points.length/3;
  for(const p of d?[a,b,c,d]:[a,b,c]){
   points.push(...p);
   colours.push(tint.r,tint.g,tint.b);
  }
  indices.push(i,i+1,i+2);
  if(d)indices.push(i,i+2,i+3);
 }
 const n=17;
 for(const [k,[x,top,width]] of beds.entries()){
  const rim=[];
  for(let t=0;t<=n;t++){
   const u=t/n-.5,z=width*u,f=2*u;
   const joint=.45*Math.sin(1.73*z+k)+.33*Math.cos(4.22*z-k)+.16*Math.cos(7.13*z);
   const bevel=f**6;
   const lip=top+.036*joint-.075*bevel;
   // Left lip kisses the sheet. The back is terraced down to the
   // waterline, with one deep bed joint and a narrow damp course.
   const cut=joint*.10-bevel*.10;
   const h=.34+(top-.58)*(.52+.084*Math.sin(1.2*z+k));
   const at=(a,b,c=0)=>[x+a,24.3+b,26+z+c*f];
   const section=[
    at(-.35+.02*joint,lip),
    at(-.29,lip-.093,.02),
    at(-.18+cut*.6,lip-.14,.046),
    at(-.22+cut*.4,.13,.21),
    at(.87+cut,.13,.17),
    at(.88+cut,.34,.18),
    at(.74+cut,h-.1,.13),
    at(.66+cut,h,.08),
    at(.79+cut,h+.038,.1),
    at(.79+cut*.5,lip-.18,.076),
    at(.91+.06*joint,lip-.12,.07),
    at(.90+cut*.55,lip-.055,.035),
    at(.76+cut,lip+.014,.012),
    at(.17+cut,lip+.045)
   ];
   // The bed joint stops before the exposed end block. A recess
   // returning all the way round the end makes a dark tooth on the
   // skyline from the middle bridge. Leave a continuous quoin here.
   const end=Math.max(0,1-Math.min(t,n-t)*.5);
   if(end)for(let i=4;i<=9;i++){
    const p=section[i];
    p[0]+=(x+.76-p[0])*end;
    p[2]+=(26+z+.125*f-p[2])*end;
   }
   rim.push(section);
  }
  for(let t=0;t<n;t++){
   const a=rim[t],b=rim[t+1],i=(t+k*3)%n;
   const deep=i===5||i===9||i===10||i===16;
   // Moss sits on the wet lip, not evenly round all three courses.
   const moss=i<=4||i>=11&&i<=13;
   const bands=['seaSalt','current',deep?'weft':'ripple','ink','weft',
    deep?'watchBlue':'sky','ocean','key',deep?'sky':'underside','current',
    moss?'pine':'stoneware',moss?'leaf':'linen','vapour','mint'];
   for(let j=0;j<a.length;j++){
    const next=(j+1)%a.length;
    face(a[j],a[next],b[next],b[j],bands[j]);
   }
  }
  for(const t of [0,n]){
   const v=rim[t];
   // Return the two courses round the cheeks. Keep the bed joint
   // level on each end, without a visible fan of triangulation.
   const slice=(a,b,c,d,colour)=>face(v[a],v[b],v[c],v[d],colour);
   slice(0,1,10,11,'vapour');
   slice(13,0,11,12,t?'leaf':'mint');
   slice(1,2,9,10,'ripple');
   // Follow the real edge from the lip to the bed. The next course
   // steps in at the back only. Offsetting the seam at the front
   // left a triangular view into the dark underside from the bridge.
   const bank=i=>{
    const u=(v[i][1]-v[2][1])/(v[3][1]-v[2][1]);
    return v[2].map((a,j)=>a+u*(v[3][j]-a));
   };
   const top=bank(8),joint=bank(7),base=bank(6);
   face(v[2],top,v[8],v[9],'underside');
   face(top,joint,v[7],v[8],'current');
   face(joint,base,v[6],v[7],'watchBlue');
   face(base,v[3],v[5],v[6],'sky');
   face(v[3],v[4],v[5],null,'weft');
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,new T.MeshBasicMaterial({name:'Pond / wet jointed limestone',side:T.DoubleSide,vertexColors:true,toneMapped:false}));
 m.name='Pond waterfall bedrock';m.userData.noCollide=true;parent.add(m);
}
