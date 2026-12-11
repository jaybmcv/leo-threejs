import * as T from 'three';
import {destination} from './liner-type.js';

// The English names are deliberately short enough for the same transom
// aspect at both ends of the gallery. The number belongs to the physical
// counter, so the two sides of a sign always agree.
export const booths={
 'd02-launch-d-02':'help','d02-launch-d-03':'guide',
 'd02-launch-d-14':'crew','d02-launch-d-15':'check','d02-launch-d-17':'guide',
 'd02-launch-d-19':'lost','d02-launch-d-20':'docs','d02-launch-d-25':'crew',
 'd02-launch-d-27':'guide','d02-launch-d-30':'docs'
};
const titles={help:'Assistance',guide:'Orientation',crew:'Crew Check-in',check:'Check-in',lost:'Lost Property',docs:'Travel Documents'};
export const plate={y:1.046,z:.319,w:1.305,h:.29};
export function fitTerminalSigns({objects,bands,stats,canvasFactory}){
 const group=bands.get(1),stations=[];
 if(!group)return;
 for(const o of objects){
  if(o.name!=='P4_desk_top'||!o.userData.ownerRuns||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns){
   const k=booths[run.room];if(!k||run.component?.includes('-escape-'))continue;
   for(let i=run.start;i<run.start+run.count;i++){
    const pose=new T.Matrix4();o.getMatrixAt(i,pose);
    stations.push({pose:pose.premultiply(o.matrixWorld),k,id:run.room});
   }
  }
 }
 if(!stations.length)return;
 const sheet=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!sheet)return;
 const cols=4,rows=Math.ceil(stations.length/cols),w=720,h=160;
 sheet.width=cols*w;sheet.height=rows*h;
 const ctx=sheet.getContext('2d'),p=[],uv=[],ix=[],v=new T.Vector3(),count={};
 const inverse=group.matrixWorld.clone().invert();
 stations.sort((a,b)=>a.id.localeCompare(b.id));
 for(const [j,{pose,k}] of stations.entries()){
  const col=j%cols,row=Math.floor(j/cols),number=count[k]=(count[k]||0)+1;
  ctx.save();ctx.translate(col*w,row*h);
  destination(ctx,w,h,titles[k],'DESK   /   '+String(number).padStart(2,'0'));
  ctx.restore();pose.premultiply(inverse);
  for(const s of [-1,1]){
   const index=p.length/3;
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
    v.set((a-.5)*plate.w*s,plate.y+(b-.5)*plate.h,plate.z+s*.038).applyMatrix4(pose);
    p.push(v.x,v.y,v.z);
    uv.push((col+.003+.994*a)/cols,1-(row+.992-.984*b)/rows);
   }
   ix.push(index,index+1,index+2,index,index+2,index+3);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,toneMapped:false}));
 mesh.name='Ship_liner_counter_letters';mesh.userData.noCollide=true;mesh.userData.shipFixtureFinish=true;
 group.add(mesh);stats.staticDraws++;stats.counterPlates=count;
}
