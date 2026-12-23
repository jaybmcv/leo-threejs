import * as T from 'three';

// Six 5:2 prints in one sheet. These faces are artwork on the desks and
// wall instruments, with no connection to simulation or room activity.
const sections=[
 ['Air exchange','FLOW','86','%','#ffac62',['Intake','Filters','Return']],
 ['Water recovery','RESERVE','74','%','#5ce3da',['Collection','Purity','Storage']],
 ['Climate control','MEAN','21.4','°C','#ffda80',['Temperature','Humidity','Pressure']],
 ['Power balance','LOAD','62','%','#8dadff',['Supply','Reserve','Storage']],
 ['Grow lights','CYCLE','16','h','#aee794',['Nursery','Daylight','Rest']],
 ['Life support','DECK','04','','#86e1e4',['Service','Return','Reserve']]
];
const tau=Math.PI*2;
function paint(c,i){
 const [title,caption,value,unit,accent,labels]=sections[i];
 const pale='#ebf5ef',mute='#8faeba',line='#335964';
 function stroke(points,k,width=2,close=false){
  c.beginPath();points.forEach(([x,y],j)=>c[j?'lineTo':'moveTo'](x,y));
  if(close)c.closePath();c.strokeStyle=k;c.lineWidth=width;c.stroke();
 }
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 function text(str,x,y,size,k=pale,align='left',weight=600){
  c.fillStyle=k;c.font=weight+' '+size+'px "Segoe UI",Arial,sans-serif';
  c.textBaseline='middle';c.textAlign=align;c.fillText(str,x,y);
 }
 function arc(x,y,r,from,to,k,width){
  c.beginPath();c.arc(x,y,r,from,to);c.strokeStyle=k;c.lineWidth=width;c.stroke();
 }
 const bg=c.createLinearGradient(260,0,1060,510);
 bg.addColorStop(0,'#132f40');bg.addColorStop(.58,'#0b222f');bg.addColorStop(1,'#081824');
 rect(0,0,1280,512,bg);
 rect(36,31,8,57,accent);text(title,68,55,49,pale,'left',650);
 text('LEO     /     SYSTEMS     +     04',1237,48,22,mute,'right');
 text('0'+(i+1)+'     •     '+caption,1237,84,21,accent,'right');
 rect(36,113,1208,2,line);
 // Interrupted arc with minor ticks and index marks.
 const x=208,y=318,r=121,start=.365*tau,span=.77*tau,end=start+span;
 const phase=[.86,.74,.61,.62,.67,.82][i];
 arc(x,y,r,start,end,line,15);arc(x,y,r,start,start+phase*span,accent,15);
 arc(x,y,r-19,start,end,line,2);
 for(let j=0;j<=40;j++){
  const a=start+j/40*span,tx=Math.cos(a),ty=Math.sin(a),l=j%5?141:150;
  stroke([[x+tx*133,y+ty*133],[x+tx*l,y+ty*l]],j%5?mute:pale,j%5?1.6:3);
 }
 text(value,x,y-9,i===2?64:79,pale,'center');
 text(unit,x,y+54,29,accent,'center');
 text(caption,x,452,21,mute,'center');
 rect(392,144,2,323,line);
 text('TREND    /    24 H',439,164,20,mute);
 const left=441,step=14.66,base=337;
 for(let j=0;j<9;j++)rect(left+j*99,201,1.5,136,line);
 for(let j=0;j<5;j++)rect(left,201+j*34,792,1.6,line);
 const curve=[];
 for(let j=0;j<=54;j++){
  const t=j/54;
  const h=.48+.25*Math.sin(t*7.8+i*.8)+.121*Math.cos(23*t+i*2.4)+.047*Math.sin(72*t+i*37);
  const px=left+j*step,py=base-125*h;
  curve.push([px,py]);
  rect(px,py,8,base-py,accent+'27');
 }
 stroke(curve,accent,4);
 arc(curve[54][0],curve[54][1],6,0,tau,pale,4);
 for(let j=0;j<3;j++){
  const u=left+j*276;
  text(labels[j],u,391,27,pale,'left',500);
  for(let b=0;b<19;b++)rect(u+b*11.8,427,9,19,b<12+(j+i*3)%7?accent:line);
 }
 for(const [u,v] of [[18,19],[1261,19],[18,493],[1261,493]])rect(u,v,3,3,mute);
}

export function systemsGraphics(canvasFactory){
 const c=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!c)return;
 c.width=2560;c.height=1536;
 const ctx=c.getContext('2d');
 for(let i=0;i<6;i++){
  ctx.save();ctx.translate(i%2*1280,Math.floor(i/2)*512);paint(ctx,i);ctx.restore();
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
// Local forward is positive Z. Plane dimensions match the printed design.
export function face(dst,cell,pose,x,y,z,w,tilt=0,yaw=0){
 const k=dst.p.length/3,r=Math.floor(cell/2),col=cell%2;
 const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,yaw,0,'YXZ')).setPosition(x,y,z).premultiply(pose);
 const normal=new T.Vector3(0,0,1).transformDirection(m);
 for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
  const a=new T.Vector3(w*(u-.5),w*.4*(v-.5),0).applyMatrix4(m);
  dst.p.push(a.x,a.y,a.z);dst.n.push(normal.x,normal.y,normal.z);
  dst.uv.push((col+.003+.994*u)/2,1-(r+.992-.984*v)/3);
 }
 dst.ix.push(k,k+1,k+2,k,k+2,k+3);
}
