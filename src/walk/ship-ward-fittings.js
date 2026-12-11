import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';
import {cushion,coverlet} from './ship-soft-furnishings.js';

export const wardParts={
 Patient_bay_screen:'curtain',Patient_bay_back:'wall',Privacy_partition:'wall',
 Bedhead_services:'bridge',Patient_monitor:'display',Pillow:'pillow',Blanket:'duvet',
 IV_stand:'pole',Nursing_station:'counter',Nursing_records:'files'
};

export function wardFitting(dst,role,look,[w,h,d],{box,face,cyl}){
 // Measured from the source bed, never from a guessed global deck plane.
 const block=(a,b,c,x,y,z,skin,r=0)=>appendBox(dst,[a,b,c],[x,y-h/2,z],look,skin,null,r);
 if(role==='pillow')return cushion(dst,look,[0,-.008,0],[w,h+.025,d]);
 if(role==='duvet')return coverlet(dst,look,[0,0,0],[w,h,d],'sage','ocean');
 if(role==='display'){
  block(.26,.024,.185,0,-.138,.045,'graphite',.008);
  block(.067,.17,.046,0,-.055,.031,'aluminium',.011);
  box(0,.5,0,.993,.995,.94,'enamel',.021);
  box(0,.50,-.457,.963,.94,.11,'graphite',.004);
  face(0,.54,-.524,.887,.771,'monitor');
  for(let i=0;i<3;i++)box(.30+i*.052,.079,-.534,.031,.021,.03,i===2?'amber':'sage');
  box(0,.55,.482,.72,.26,.04,'perforated');
 }else if(role==='bridge'){
  // Double-sided services spine. Feet and upright supports stay within
  // the original headrail width. Each end has a radiused release cap.
  for(const x of [-.397,.397]){
   block(.084,.935,.093,w*x,-.429,0,'aluminium',.014);
   block(.226,.057,.12,w*x,-.861,0,'graphite',.016);
   block(.098,.135,.109,w*x,-.77,0,'petrol',.013);
  }
  box(0,.5,0,.998,.99,.946,'enamel',.032);
  box(0,.502,0,.991,.659,.99,'petrol',.015);
  for(const s of [-1,1]){
   box(.0,.507,.50*s,.55,.517,.032,'sage',.001);
   box(.0,.82,.49*s,.91,.031,.05,'lamp');
   for(const j of [-1,1]){
    box(j*.387,.5,s*.50,.118,.445,.04,'graphite');
    for(let k=-1;k<2;k++)cyl(j*.387+k*.027,.5,s*.537,.014,.128,.062,k===1?'ochre':'aluminium',true,10);
    box(j*.478,.49,s*.485,.011,.83,.037,'aluminium');
   }
  }
 }else if(role==='curtain'){
  // Three pleats per carrier under the original round curtain track.
  // Fold amplitude is bounded by its existing 80 mm slot.
  for(const [lo,hi,key] of [[.038,.16,'ocean'],[.16,.171,'linen'],[.171,1.45,'sage'],[1.45,1.49,'ocean'],[1.49,h,'linen']]){
   const p=[],ix=[],n=24*6;
   for(let i=0;i<=n;i++){const t=i/n,z=.033*Math.sin(t*48*Math.PI),x=w*(t-.5);
    p.push(x,lo-h/2,z,x,hi-h/2,z);if(i){const j=2*i;ix.push(j-2,j,j+1,j-2,j+1,j-1);}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();
   for(let i=0;i<2;i++){appendRange(dst,g,0,ix.length,look,key,g.boundingBox);g.rotateY(Math.PI);}
   g.dispose();
  }
  for(const s of [-1,1]){
   block(.049,2.54,.072,s*(w/2-.028),1.27,0,'aluminium',.009);
   block(.053,.122,.076,s*(w/2-.028),.063,0,'petrol',.007);
  }
  block(w,.047,.076,0,h,0,'enamel',.009);
  for(let j=0;j<8;j++){const x=((j+.5)/8-.5)*w;
   block(.014,2.55-h,.014,x,(h+2.55)/2,0,'stainless');
   block(.045,.071,.069,x,2.524,0,'graphite',.011);
  }
 }else if(role==='wall'){
  box(0,.50,0,1,.998,.79,'enamel',.023);
  for(const s of [-1,1]){
   box(0,.055,s*.41,.998,.103,.147,'graphite');
   box(0,.817,s*.41,.998,.042,.147,'petrol');
   for(let j=0;j<4;j++)box((j+.5)/4-.5,.473,s*.419,.243,.594,.10,'linen',.004);
  }
 }else if(role==='pole'){
  cyl(0,.5,0,.87,.87,1,'stainless',false,10);cyl(0,.02,0,5.2,5.2,.04,'graphite');
  block(.265,.016,.016,0,h-.022,0,'stainless');
  for(const s of [-1,1])block(.014,.043,.017,.124*s,h-.018,0,'stainless');
 }else if(role==='counter'){
  box(0,.055,0,.95,.11,.90,'graphite');
  box(0,.51,0,.989,.87,.958,'petrol',.05);
  box(0,.955,0,1,.09,1,'enamel',.026);
  for(const s of [-1,1]){box(0,.86,s*.481,.979,.022,.02,'lamp');for(let j=0;j<5;j++)box((j-2)*.193,.475,s*.481,.188,.59,.016,'sage',.004);}
 }else if(role==='files'){
  box(0,.5,0,1,1,.93,'enamel',.025);
  for(const s of [-1,1])for(let j=0;j<4;j++){const x=(j-1.5)*.24;box(x,.50,s*.478,.228,.90,.044,'face',.009);box(x,.68,s*.504,.13,.031,.019,'graphite');}
 }
}
