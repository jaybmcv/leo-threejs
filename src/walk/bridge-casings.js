import * as T from 'three';
import survey from './bridge-casings.json' with {type:'json'};

// A four-corner casing cuts through the pressure glass by the time it
// reaches the middle of a curved pane. Match the unchanged feet in both
// aperture tables, then fit the full ring using the inner hull survey.
export function flightPane(row){
 const [deck,style,cabin,,,x,y,z,,,right]=row;
 if(deck!==20||style!==2||cabin||y!==36800)return false;
 if(z===-7400&&right===7400&&x>198000)return true;
 if((z===-19400&&right===-9900||z===9900&&right===19400)&&x>193000)return true;
 if(x===176000)return Math.abs(z)===37840;
 return x>=150150&&x<=169950&&(x-150150)%3300===0&&Math.abs(z)>41000;
}

export function bridgeCasings(add){
 for(const {frame,points,small} of survey){
  const head=frame==='head',sign=frame==='port'?-1:1;
  // Each pair is distance across the rolled section and depth off
  // the measured wall. Flare the sill less where it meets the ledge.
  const at=(q,f,h)=>{
   const axis=i=>.001*(q[i]*(1-f)+q[i+3]*f);
   const y=axis(1),u=axis(0),d=axis(2)-h;
   return head?[d,y,u]:[u,y,d*sign];
  };
  // A narrow satin return on the two flanks and fourteen clear side
  // panes. Like the main frames the lip is rolled over a dark seal.
  const profile=small?[
   [0,.037,'ink'],[0,.084,'sky'],[.163,.129,'key'],[.296,.137,'ocean'],
   [.706,.137,'sky'],[.841,.115,'key'],[1,.111,'ink'],[1,.037]
  ]:[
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
