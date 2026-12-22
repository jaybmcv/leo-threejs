import * as T from 'three';
// Lettering printed in the existing club sign sheet. The emblem is
// the seam on a ball at the waterline, with a small registration pip.
import {fonts,paint} from '../album.js';

const {ink,key,opal,teal,lit}=paint;
export function surfBall(ctx,x,y,r){
 ctx.save();ctx.translate(x,y);ctx.scale(r,r);
 ctx.lineWidth=.105;
 ctx.fillStyle=opal;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.clip();
 ctx.strokeStyle=ink;ctx.rotate(.42);
 for(let t=0;t<2;t++){
  ctx.beginPath();ctx.arc(-.97,0,.675,0,Math.PI*2);ctx.stroke();
  ctx.rotate(Math.PI);
 }
 ctx.restore();ctx.strokeStyle=teal;
 ctx.beginPath();ctx.moveTo(-1.52,.5);ctx.lineTo(-.63,.5);
 ctx.quadraticCurveTo(.14,.5,.66,.12);ctx.quadraticCurveTo(1.03,-.12,1.57,-.08);ctx.stroke();
 ctx.fillStyle=lit;ctx.beginPath();ctx.arc(1.09,-.735,.16,0,Math.PI*2);ctx.fill();
 ctx.restore();
}

export function courtFace(ctx,w,h){
 ctx.save();
 ctx.scale(w/526,h/128);
 ctx.fillStyle=key;ctx.fillRect(0,0,526,128);
 ctx.fillStyle=ink;ctx.fillRect(0,0,123,128);
 ctx.fillStyle=teal;ctx.fillRect(122,0,2,128);
 surfBall(ctx,62,62,34);
 ctx.font='900 81px '+fonts.title+',sans-serif';
 ctx.textAlign='left';ctx.textBaseline='middle';
 ctx.fillStyle=opal;ctx.fillText('TENNIS',149,59,289);
 ctx.fillStyle=lit;ctx.fillRect(152,102,151,6);
 ctx.fillStyle=teal;
 ctx.font='bold 27px '+fonts.label+',monospace';
 ctx.fillText('01',461,39);ctx.fillText('04',461,86);
 ctx.fillRect(462,61,29,3);
 ctx.restore();
}

// One printed face is an origin (bottom left), then the right
// and up vectors. All of these live on existing surfaces.
export function clubFace(sheet,pages,row,origin,right,up,left=0,width=1024){
 const g=new T.BufferGeometry(),p=[],uv=[];
 for(const [s,t] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
  for(let i=0;i<3;i++)p.push(origin[i]+s*right[i]+t*up[i]);
  uv.push((left+2+s*(width-4))/1024,1-(row*128+126-t*124)/(128*pages));
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.computeVertexNormals();
 sheet.push(g);
}

export // The number plate doubles as the float line of the club emblem.
// The type runs from the control joint to the two outboard ledgers.
function waveWorks(c){
 c.fillStyle=key;c.fillRect(0,0,1024,128);
 c.fillStyle=ink;c.fillRect(0,0,188,128);
 c.fillStyle=teal;c.fillRect(188,0,3,128);
 surfBall(c,94,62,48);
 c.save();
 c.fillStyle=opal;
 c.font='900 118px '+fonts.title+',sans-serif';
 c.textAlign='left';c.textBaseline='middle';
 const word='KEEL CLUB';
 c.translate(222,61);
 c.scale(749/c.measureText(word).width,1);
 c.fillText(word,0,0);
 c.restore();
 c.fillStyle=lit;c.fillRect(227,113,284,5);
}

export function teeBoards(c){
 c.fillStyle=ink;c.fillRect(0,0,1024,128);
 for(let i=0;i<7;i++){
  const a=144*i;
  c.fillStyle=key;c.fillRect(a+4,5,136,118);
  c.fillStyle=teal;c.fillRect(a+8,8,128,7);
  c.font='900 86px '+fonts.title+',sans-serif';c.fillStyle=opal;
  c.textAlign='center';c.textBaseline='middle';c.fillText('0'+(i+1),a+72,62,116);
  c.fillStyle=teal;c.fillRect(a+18,108,108,3);
  c.fillStyle=lit;c.fillRect(a+18+15*i,104,15,10);
 }
}
