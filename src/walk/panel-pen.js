import {paint as stock,fonts} from '../album.js';

// The shared pen works in the painted sheet’s pixel coordinates.
export function pen(c){
 const fill=s=>c.fillStyle=stock[s]||s;
 const rect=(s,x,y,w,h)=>{fill(s);c.fillRect(x,y,w,h);};
 const start=(s,t)=>{c.beginPath();if(t){c.lineWidth=t;c.strokeStyle=stock[s]||s;}else fill(s);};
 const path=(s,t,p)=>{
  start(s,t);c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  if(t)c.stroke();else c.fill();
 };
 const rule=(s,t,...p)=>path(s,t,p);
 const cut=(s,...p)=>path(s,0,p);
 const ring=(s,t,x,y,r,a=0,b=2*Math.PI)=>{
  start(s,t);c.arc(x,y,r,a,b);if(t)c.stroke();else c.fill();
 };
 const type=(s,n,x,y,text,f=fonts.label,align='left')=>{
  c.font='bold '+n+'px '+f+',sans-serif';c.textBaseline='middle';c.textAlign=align;
  fill(s);c.fillText(text,x,y);
 };
 const pin=(x,y,r)=>{
  ring('ink',0,x,y,r);ring('returnFace',0,x,y-r*.08,r*.73);
  rule('ink',r*.27,x-r*.37,y+r*.25,x+r*.33,y-r*.4);
 };
 return {rect,cut,rule,ring,type,pin};
}
