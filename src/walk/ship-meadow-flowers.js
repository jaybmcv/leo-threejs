import * as T from 'three';
const tones=[0xf08cb3,0xfdfaf2,0xf6d257].map(v=>new T.Color(v)),eye=new T.Color(0xf2c94c),tau=2*Math.PI;
let stock;
function flowers(){
 if(stock)return stock;const cv=document.createElement('canvas');cv.width=768;cv.height=256;const c=cv.getContext('2d');
 const colors=[['#ac4774','#e285ab','#fadee9'],['#cac5b5','#e9e7dc','#fffaf0'],['#c88627','#efbb45','#ffe495']];
 const mat=new T.MeshStandardMaterial({name:'Park / cosmos and coreopsis',side:T.DoubleSide,roughness:.84,alphaTest:.39,alphaToCoverage:true});
 stock=colors.map(([base,mid,tip],k)=>{c.save();c.translate(128+k*256,128);const petals=k===1?9:k===2?7:8;
  for(let j=0;j<petals;j++){c.save();c.rotate(j*tau/petals+.048*Math.sin(j*1.93+k));const l=100+4*Math.cos(j*1.93+k),w=k===1?32:47;
   let grad=c.createLinearGradient(0,-10,0,-l);grad.addColorStop(0,base);grad.addColorStop(.55,mid);grad.addColorStop(1,tip);c.fillStyle=grad;c.beginPath();c.moveTo(0,-7);c.bezierCurveTo(-w*.24,-19,-w,-l*.78,-w*.69,-l*.96);c.quadraticCurveTo(-w*.40,-l*1.10,-w*.20,-l*.96);c.quadraticCurveTo(w*.04,-l*1.08,w*.17,-l*.98);c.quadraticCurveTo(w*.64,-l*1.07,w*.73,-l*.87);c.bezierCurveTo(w,-l*.63,w*.23,-20,0,-7);c.fill();
   c.lineWidth=1.4;for(let u=-2;u<=2;u++){c.beginPath();c.moveTo(u*1.9,-16);c.quadraticCurveTo(u*w*.18,-l*.56,u*w*.21,-l*.91);c.strokeStyle='rgba(118,76,56,.26)';c.stroke();}c.restore();}
  c.fillStyle='#8a662d';c.beginPath();c.arc(0,0,18,0,tau);c.fill();for(let n=0;n<94;n++){const a=n*2.3999,r=15.9*Math.sqrt(n/94);c.fillStyle=n%3?'#ebbd53':'#f9d97b';c.fillRect(Math.cos(a)*r,Math.sin(a)*r,2.8,3.2);}c.restore();
  const p=[0,0,0],uv=[(k+.5)/3,.5],ix=[];for(let j=0;j<8;j++){const a=j*tau/8;p.push(1.48*Math.cos(a),.24+.047*Math.cos(a*3+k),1.48*Math.sin(a));uv.push((k+.5+.5*Math.cos(a))/3,.5+.5*Math.sin(a));ix.push(0,1+(j+1)%8,j+1);}const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3)).setAttribute('uv',new T.Float32BufferAttribute(uv,2)).setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();return {g,mat};});
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;mat.map=tex;return stock;
}
export function dressMeadowFlowers(o,isolatedIndex,floor){
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,ix=g.index;if(!p||!c||!ix)return 0;
 const read=(j,v)=>v.fromBufferAttribute(p,ix.getX(j)),col=new T.Color(),s=new T.Vector3(),t=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0),norm=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),M=new T.Matrix4(),bins=[[],[],[]];let edited;
 for(let n=0;n+32<ix.count;n+=3){const j=ix.getX(n);if(p.getY(j)<floor+.09||p.getY(j)>floor+1.65||c.getX(j)<.64)continue;
  col.fromBufferAttribute(c,ix.getX(n+1));const k=tones.findIndex(a=>Math.abs(a.r-col.r)+Math.abs(a.g-col.g)+Math.abs(a.b-col.b)<.013);if(k<0)continue;
  col.fromBufferAttribute(c,ix.getX(n+30));if(Math.abs(col.r-eye.r)+Math.abs(col.g-eye.g)+Math.abs(col.b-eye.b)>.016)continue;
  read(n,s);let same=true;for(let a=3;a<30;a+=3)if(read(n+a,b).distanceToSquared(s)>.000025){same=false;break;}if(!same)continue;
  const tip=read(n+2,t).clone().sub(s),other=read(n+1,b).sub(s),r=Math.hypot(tip.x,tip.z);if(r<.06||r>.20)continue;
  norm.crossVectors(tip,other).normalize();if(norm.y<0)norm.negate();q.setFromUnitVectors(up,norm).multiply(new T.Quaternion().setFromAxisAngle(up,Math.atan2(tip.x,tip.z)));scale.setScalar(r);M.compose(s,q,scale);
  bins[k].push(M.clone());edited??=isolatedIndex(o);for(let i=n;i<n+33;i+=3)edited[i+1]=edited[i+2]=edited[i];n+=30;
 }
 bins.forEach((ms,k)=>{if(!ms.length)return;const {g,mat}=flowers()[k],m=new T.InstancedMesh(g,mat,ms.length);m.name='Park / flowering drifts';m.userData.noCollide=true;ms.forEach((v,i)=>m.setMatrixAt(i,v));m.computeBoundingSphere();o.add(m);});return bins.reduce((s,a)=>s+a.length,0);
}
