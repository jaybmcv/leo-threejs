import * as T from 'three';import {createCanvas} from '@napi-rs/canvas';import fs from 'node:fs';import path from 'node:path';
const W=340,H=210;const textures=new Map(),axis=new T.Vector3(.39,.85,.37).normalize();
function texture(mat){const img=mat.map?.image;if(!img?.getContext)return null;if(!textures.has(img))textures.set(img,{W:img.width,H:img.height,p:img.getContext('2d').getImageData(0,0,img.width,img.height).data});return textures.get(img);}
function collect(c,draws,partMap){const chunks=[],M=new T.Matrix4();
 for(const[o,i]of draws){o.getMatrixAt(i,M);M.premultiply(o.matrixWorld);const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,idx=g.index?.array,C=o.material.color.getHex(),N=new T.Matrix3().getNormalMatrix(M),P=new Float32Array(p.count*3),L=new Float32Array(p.count);for(let j=0;j<p.count;j++){const v=new T.Vector3().fromBufferAttribute(p,j).applyMatrix4(M);P[j*3]=v.x;P[j*3+1]=v.y;P[j*3+2]=v.z;L[j]=.82+.19*(n?new T.Vector3().fromBufferAttribute(n,j).applyNormalMatrix(N).dot(axis):.5);}
  chunks.push({name:o.name,P,L,uv:u,ix:idx,parts:partMap.get(g),tex:texture(o.material),rgb:[C>>16,C>>8&255,C&255],glass:o.material.transparent});}
 return chunks;
}
function shellChunks(entries){return entries.map(([o,part])=>{
 const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,idx=g.index,N=new T.Matrix3().getNormalMatrix(o.matrixWorld),v=new T.Vector3(),P=new Float32Array(part.count*3),L=new Float32Array(part.count),C=o.material.color.getHex();
 for(let j=0;j<part.count;j++){const i=idx?idx.getX(part.start+j):part.start+j;v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).toArray(P,3*j);L[j]=.82+.19*(n?v.fromBufferAttribute(n,i).applyNormalMatrix(N).dot(axis):.5);}
 return {name:part.name,P,L,parts:[{name:part.name,start:0,count:part.count}],rgb:[C>>16,C>>8&255,C&255],glass:o.material.transparent};
});}
function picture(c,ds,mode,override=null){
 const A=new T.Vector3(...c.door.center),F=new T.Vector3(-c.door.outward[0],0,-c.door.outward[1]).normalize(),S=new T.Vector3(F.z,0,-F.x),center=new T.Vector3(...c.center);
 const extent=c.polygon.map(([x,z])=>(x-A.x)*F.x+(z-A.z)*F.z);const span=Math.max(4.7,Math.min(14.8,Math.max(...extent)));
 let cam;if(override){cam=new T.PerspectiveCamera(50,W/H,.045,60);cam.position.fromArray(override.eye);cam.lookAt(...override.target);}else if(mode==='eye'){cam=new T.PerspectiveCamera(63,W/H,.045,30);cam.position.copy(A).addScaledVector(F,.20).addScaledVector(S,-.11);cam.position.y=c.y+1.54;const t=A.clone().addScaledVector(F,4.1);t.y=c.y+1.05;cam.lookAt(t);}
 else{const size=Math.max(4.9,span*.64),t=A.clone().addScaledVector(F,span*.49);t.y=c.y+.70;cam=new T.OrthographicCamera(-size*W/H/2,size*W/H/2,size/2,-size/2,.01,65);cam.position.copy(t).addScaledVector(S,8).addScaledVector(F,4.4);cam.position.y+=8;cam.lookAt(t);}
 cam.updateMatrixWorld();const VP=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements,cvs=createCanvas(W,H),ct=cvs.getContext('2d');const grad=ct.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#34434b');grad.addColorStop(1,'#62716d');ct.fillStyle=grad;ct.fillRect(0,0,W,H);const img=ct.getImageData(0,0,W,H),px=img.data,depth=new Float32Array(W*H).fill(2);let triangles=0;
 for(const s of ds){if(s.glass)continue;const at=s.P,N=at.length/3,A=new Float32Array(N*4);
  for(let j=0;j<N;j++){const x=at[j*3],y=at[j*3+1],z=at[j*3+2],w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];A[j*4]=((VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w+1)*W*.5;A[j*4+1]=(1-(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w)*H*.5;A[j*4+2]=(VP[2]*x+VP[6]*y+VP[10]*z+VP[14])/w;A[j*4+3]=w;}
  for(const r of s.parts){if(mode==='plan'&&/^(?:side|ceiling|ceiling_cove|door_|front_|atrium_|Juliet_|hull_wall|party_walls|ensuite_(?:roof|side_wall|entry_wall|door|shower_screen)|Flowing_atrium|window_(?:jamb|head|sill|reveal))/.test(r.name))continue;
   for(let j=r.start;j<r.start+r.count;j+=3){const ia=s.ix?s.ix[j]:j,ib=s.ix?s.ix[j+1]:j+1,ic=s.ix?s.ix[j+2]:j+2,I=ia*4,J=ib*4,K=ic*4;if(A[I+3]<.045||A[J+3]<.045||A[K+3]<.045)continue;
    const ax=A[I],ay=A[I+1],bx=A[J],by=A[J+1],cx=A[K],cy=A[K+1],D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(D>-.015)continue;const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));if(x1<x0||y1<y0)continue;triangles++;const inv=1/D,tex=s.uv?s.tex:null,ua=tex?s.uv.getX(ia):0,ub=tex?s.uv.getX(ib):0,uc=tex?s.uv.getX(ic):0,va=tex?s.uv.getY(ia):0,vb=tex?s.uv.getY(ib):0,vc=tex?s.uv.getY(ic):0;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const b0=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))*inv,b1=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))*inv,b2=1-b0-b1;if(b0<0||b1<0||b2<0)continue;const zz=A[I+2]*b0+A[J+2]*b1+A[K+2]*b2,k=y*W+x;if(zz>1||zz< -1||zz>=depth[k])continue;depth[k]=zz;const l=s.L[ia]*b0+s.L[ib]*b1+s.L[ic]*b2;let color=s.rgb,offset=0;if(tex){const u=ua*b0+ub*b1+uc*b2,v=va*b0+vb*b1+vc*b2;color=tex.p;offset=4*(Math.min(tex.H-1,Math.max(0,Math.floor((1-v)*tex.H)))*tex.W+Math.min(tex.W-1,Math.max(0,Math.floor(u*tex.W))));}for(let c=0;c<3;c++)px[k*4+c]=color[offset+c]*l;px[k*4+3]=255;}
   }}
 }ct.putImageData(img,0,0);return{canvas:cvs,triangles,camera:cam.position.toArray(),orientation:cam.quaternion.toArray()};
}
export async function renderCabins({out,rows,byId,sources,parts,groups,shellById}){
 const dest=path.join(out,'decks');fs.mkdirSync(dest,{recursive:true});const output=[],actualDir=path.resolve(out,'../cabins'),rowById=new Map(rows.map(r=>[r.id,r]));for(const d of [...new Set(rows.map(r=>r.deck))]){
  const g=[...groups.entries()].filter(([k])=>Number(k.split('|')[0])===d),width=1360,thumbnailW=W*2,cardH=H+51,height=90+Math.ceil(g.length/2)*cardH+12,sc=createCanvas(width,height),k=sc.getContext('2d');k.fillStyle='#142227';k.fillRect(0,0,width,height);k.font='bold 29px Arial';k.fillStyle='#f4efe1';k.fillText('Deck '+d+'  /  Private cabins',17,41);k.font='15px Arial';k.fillStyle='#abcdc8';k.fillText(rows.filter(r=>r.deck===d).length+' IDs checked   ·   '+g.length+' occupied fitting and layout families   ·   paired entrance and cutaway views',18,68);
  for(const [i,[name,list]]of g.entries()){const real=list.filter(c=>fs.existsSync(path.join(actualDir,c.id+'-in.jpg'))),c=(real.length?real:list)[Math.floor((real.length?real:list).length/2)],record=rowById.get(c.id),ds=[...collect(c,sources.get(c.id),parts),...shellChunks(shellById?.get(c.id)||[])],v=picture(c,ds,'eye'),p=picture(c,ds,'plan'),x=(i%2)*thumbnailW,y=90+Math.floor(i/2)*cardH;k.drawImage(v.canvas,x,y);k.drawImage(p.canvas,x+W,y);k.fillStyle='#182b31';k.fillRect(x,y+H,thumbnailW,50);k.fillStyle='#efe9d9';k.font='bold 16px Arial';k.fillText(c.id+'  /  '+c.type+' · '+c.row+' · '+c.view+(record.profile.split('/').at(-1)?' · lounge '+record.profile.split('/').at(-1)+' m':''),x+10,y+H+21);k.fillStyle='#a2b9bb';k.font='13px Arial';k.fillText(list.length+' cabins share this deck and family  •  eye-level projection at left  •  open cutaway at right',x+10,y+H+40);output.push({id:c.id,deck:d,family:record.profile,represented:list.length,file:'decks/deck-'+d+'.jpg',previousFirstPerson:real.some(p=>p.id===c.id)?'../cabins/'+c.id+'-in.jpg':null,views:[{kind:'entrance',triangles:v.triangles,camera:v.camera,orientation:v.orientation},{kind:'cutaway',triangles:p.triangles,camera:p.camera,orientation:p.orientation}]});if(v.triangles<100||p.triangles<100)throw Error('Empty view '+c.id);}
  fs.writeFileSync(path.join(dest,'deck-'+d+'.jpg'),sc.toBuffer('image/jpeg',89));
 }
 fs.writeFileSync(path.join(out,'representatives.json'),JSON.stringify(output,null,1));console.log('Representative families',output.length,'views',output.length*2);
}

export function renderLowTables(root,layout,material,out){
 const c=layout.rooms.find(r=>r.id==='d02-launch-d-01'),draws=[],parts=new Map(),tops=[],reports={};
 for(const o of root.children){if(!o.isInstancedMesh||!o.name.startsWith('P4_'))continue;for(const run of o.userData.ownerRuns||[]){const room=layout.rooms.find(r=>r.id===run.room);if(!room)continue;
  for(let i=run.start;i<run.start+run.count;i++){if(o.name==='P4_low_table'&&o.material===material){const m=new T.Matrix4();o.getMatrixAt(i,m);const b=o.geometry.boundingBox.clone().applyMatrix4(m),h=b.min.y-room.y;if(h<.035&&h>-.020){const q={point:b.getCenter(new T.Vector3()).toArray(),topHeight:+(b.max.y-room.y).toFixed(3),footHeight:+h.toFixed(3)};(reports[run.room]??=[]).push(q);if(run.room===c.id)tops.push(q);}}
   if(run.room===c.id){draws.push([o,i]);const g=o.geometry;if(!parts.has(g))parts.set(g,[{name:o.name,start:0,count:g.index?.count||g.attributes.position.count}]);}
  }}
 }
 if(tops.length!==16)throw Error('The accessible transfer lounge has '+tops.length+' floor-contacting low tables; expected 16.');
 fs.mkdirSync(out,{recursive:true});const ds=collect(c,draws,parts),origin=new T.Vector3(...c.door.center),t=tops.sort((a,b)=>origin.distanceTo(new T.Vector3(...a.point))-origin.distanceTo(new T.Vector3(...b.point)))[0].point,front=new T.Vector3(origin.x-t[0],0,origin.z-t[2]).normalize(),side=new T.Vector3(front.z,0,-front.x),target=[t[0],c.y+.44,t[2]],sheet=createCanvas(3*W,H+52),ct=sheet.getContext('2d');ct.fillStyle='#142227';ct.fillRect(0,0,sheet.width,sheet.height);const views=[];
 for(const [i,d]of[2.6,5.4,12].entries()){const eye=new T.Vector3(...t).addScaledVector(front,d).addScaledVector(side,-.40*d);eye.y=c.y+1.63;const v=picture(c,ds,'eye',{eye:eye.toArray(),target});ct.drawImage(v.canvas,i*W,0);ct.fillStyle='#ede9d9';ct.font='16px Arial';ct.fillText('Accessible transfer lounge  ·  '+d+' m',i*W+12,H+26);views.push({distance:d,eye:eye.toArray(),target,triangles:v.triangles});}fs.writeFileSync(path.join(out,'low-table-distances.jpg'),sheet.toBuffer('image/jpeg',91));fs.writeFileSync(path.join(out,'low-table-supports.json'),JSON.stringify({room:c.id,accessibleTransferLounge:tops.length,total:Object.values(reports).reduce((n,a)=>n+a.length,0),rooms:Object.keys(reports).length,instances:reports,componentProjection:views},null,1));
}

// These studio views use the same finished geometry and material placed in the
// prepared ship. They are exported separately from player-camera evidence.
export function renderPurposeModels({samples,out}) {
 const width=W*4, h=H+40, height=72+Math.ceil(samples.length/2)*h, sheet=createCanvas(width,height),k=sheet.getContext('2d');
 k.fillStyle='#142227';k.fillRect(0,0,width,height);k.fillStyle='#eee9da';k.font='bold 27px Arial';k.fillText('Working ship  /  Additional equipment',16,35);
 k.font='14px Arial';k.fillStyle='#b9cecb';k.fillText('Native desktop meshes  ·  two model views per room  ·  gameplay placement and lighting are separate checks',17,58);
 const labels={loadBench:'Load-testing bench',grading:'Produce grading station',coldRack:'Chilled provision racks',galleyPass:'Heated galley pass',airFilters:'Filter fan cassette',careCart:'Bedside care cart',reactorCrowns:'Coolant manifold',pumpCutaway:'Pump cooling and coupling',conning:'Propulsion order pedestal',shopVise:'Bench vise',inspection:'Inspection cradle',maze:'Bead maze',briefing:'Voyage plotting table'};
 for(const [i,{name,geom,mat,room}]of samples.entries()){
  const b=geom.boundingBox,C=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),r=Math.max(s.x,s.z,s.y,1),o=new T.InstancedMesh(geom,mat,1);o.setMatrixAt(0,new T.Matrix4());
  const ds=collect(null,[[o,0]],new Map([[geom,[{name,start:0,count:geom.index.count}]]])),x=i%2*W*2,y=72+Math.floor(i/2)*h;
  const mock={door:{center:[0,0,0],outward:[0,1]},center:[0,0,0],polygon:[[0,0],[0,1]],y:0};
  for(const [j,dir]of [[.75,.62,1.20],[-.93,.88,1.19]].entries()){const eye=C.clone().addScaledVector(new T.Vector3(...dir),r);const v=picture(mock,ds,'eye',{eye:eye.toArray(),target:C.toArray()});k.drawImage(v.canvas,x+j*W,y);}
  k.fillStyle='#1d3338';k.fillRect(x,y+H,W*2,40);k.fillStyle='#f1eadb';k.font='bold 15px Arial';k.fillText(labels[name]+'   ·   '+room,x+10,y+H+25);
 }
 fs.writeFileSync(path.join(out,'purpose-models.jpg'),sheet.toBuffer('image/jpeg',92));
}
