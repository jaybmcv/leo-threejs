import * as T from 'three';
import survey from './bridge-casings.json' with {type:'json'};

// The normal desktop window kit spans a plane between four measured
// corners. Here a chord cuts through the glass by up to a metre. Roll a
// stepped return down the lining instead, right round the two shoulders.
// Only these three entries transfer from the wall batch to the flight kit.
// Match the unchanged feet so both the old and refreshed surveys work.
export function flightPane(row){
 const [deck,style,cabin,,,x,y,z,,,right]=row;
 if(deck!==20||style!==2||cabin||y!==36800)return false;
 return (x===176000&&Math.abs(z)===37840)||(z===-7400&&right===7400&&x>198000);
}

export function bridgeCasings(add){
 for(const {frame,points} of survey){
  const head=frame==='head',sign=frame==='port'?-1:1;
  // Each pair is distance across the rolled section and depth off
  // the measured wall. Flare the sill less where it meets the ledge.
  const at=(q,f,h)=>{
   const axis=i=>.001*(q[i]*(1-f)+q[i+3]*f);
   const y=axis(1),u=axis(0),d=axis(2)-h;
   return head?[d,y,u]:[u,y,d*sign];
  };
  const profile=[
   [0,.037,'ink'],[0,.126,'sky'],[.147,.181,'ink'],[.26,.19,'ocean'],
   [.74,.19,'porcelain'],[.858,.143,'key'],[1,.138,'ink'],[1,.037]
  ];
  for(let j=1;j<profile.length;j++){
   const [f,h,c]=profile[j-1],[F,H]=profile[j],positions=[],indices=[];
   for(const q of points)positions.push(...at(q,f,h),...at(q,F,H));
   for(let i=0;i<points.length;i++){
    const a=i*2,b=((i+1)%points.length)*2;
    if(frame==='starboard')indices.push(a,b,a+1,b,b+1,a+1);
    else indices.push(a,a+1,b,b,a+1,b+1);
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setIndex(indices);g.computeVertexNormals();add(g,0,0,0,c);
  }
 }
}
