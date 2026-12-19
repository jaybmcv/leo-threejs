import {roomKeys} from './light-sources.js';
import * as T from 'three';
import {paint as p,fonts} from '../album.js';

// Original line work, in metres. U is starboard and up the sheet is
// forward. Pack only occupied rectangles. All four corners retire at
// the same range, before a pull, screw or stencil becomes a stipple.
export function deckTransfer(parent,key,draw){
 if(!key||roomKeys[key.id]!==key)throw Error('Missing floor receiver');
 const side=2048,sheet=document.createElement('canvas');
 sheet.width=sheet.height=side;
 const g=sheet.getContext('2d');
 const vertices=[],uv=[],centre=[],indices=[];
 let left=8,top=8,row=0;
 function patch(x,z,w,h,plan,scale=134,angle=0,raise=0){
  const a=Math.ceil(w*scale),b=Math.ceil(h*scale);
  if(left+a>side-8){top+=row+16;row=0;left=8;}
  if(top+b>side-8)throw Error('Deck sheet overflow '+key.id);
  g.save();g.beginPath();g.rect(left,top,a,b);g.clip();
  g.translate(left+a/2,top+b/2);g.scale(a/w,b/h);
  g.strokeStyle=p.ink;g.fillStyle=p.ink;g.lineWidth=.013;
  plan(g);
  g.restore();
  const i=vertices.length/3,c=Math.cos(angle),s=Math.sin(angle);
  for(const [u,v] of [[0,0],[0,1],[1,1],[1,0]]){
   const r=(u-.5)*w,t=(v-.5)*h;
   vertices.push(x-s*r-c*t,key.y+key.lift+raise,z+c*r-s*t);
   centre.push(x,z);
   uv.push((left+a*u)/side,1-(top+b*v)/side);
  }
  indices.push(i,i+1,i+2,i,i+2,i+3);
  left+=a+16;row=Math.max(row,b);
 }
 draw(patch);
 const geo=new T.BufferGeometry();
 for(const [name,data,count] of [['position',vertices,3],['uv',uv,2],['station',centre,2]])
  geo.setAttribute(name,new T.Float32BufferAttribute(data,count));
 geo.setIndex(indices);
 const map=new T.CanvasTexture(sheet);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec2 station; varying float reach;\n'+s.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n reach=1.-smoothstep(5.5,14.,length(cameraPosition.xz-station)); if(reach==0.)gl_Position=vec4(2.,2.,2.,1.);');
  s.fragmentShader='varying float reach;\n'+s.fragmentShader.replace('#include <map_fragment>',
   '#include <map_fragment>\n diffuseColor.a*=reach;');
 };
 const print=new T.Mesh(geo,m);
 print.renderOrder=-3;print.name='Deck service transfers / '+key.id;
 print.userData={noCollide:true,renderOnly:true};
 parent.add(print);
}
export function stencil(g,word,u,v,h,c=p.ink){
 g.save();g.fillStyle=c;g.textAlign='center';g.translate(u,v);g.scale(.001,.001);
 g.font='800 '+Math.round(1000*h)+'px '+fonts.title+', sans-serif';
 g.fillText(word,0,0);g.restore();
}
export function sweep(g,x,y,r,start,end,c=p.ink,w=.014){
 g.save();g.beginPath();g.arc(x,y,r,start,end);g.strokeStyle=c;g.lineWidth=w;g.stroke();g.restore();
}
// A shoe or wheel polishes a tapered path. The two edges diverge at
// the turn, then meet again where the tread lifts.
export function tread(g,u,v,run,bend,w,c=p.sky){
 g.save();g.fillStyle=c;g.beginPath();g.moveTo(u,v);
 g.quadraticCurveTo(u,v-run*.78,u+bend,v-run);
 g.quadraticCurveTo(u+w,v-run*.77,u,v);g.fill();g.restore();
}
export function cover(g,w,h,code,pull,colour=p.ocean){
 const a=w/2,b=h/2;
 g.beginPath();g.moveTo(-a+.09,-b);g.lineTo(a,-b);g.lineTo(a,b-.12);
 g.lineTo(a-.12,b);g.lineTo(-a,b);g.lineTo(-a,-b+.09);g.closePath();
 g.fillStyle=p.porcelain;g.fill();g.stroke();
 g.fillStyle=p.ink;
 for(const i of [-1,1])for(const j of [-1,1]){
  g.beginPath();g.arc(i*(a-.102),j*(b-.103),.021,0,Math.PI*2);g.fill();
 }
 g.fillRect(pull*a-.035,-.129,.07,.258);g.fillStyle=colour;
 g.fillRect(pull*a-.076,-.073,.152,.146);
 g.fillStyle=p.ink;g.fillRect(-pull*(a-.132)-.047,-.129,.094,.258);
 g.fillStyle=p.paper;g.fillRect(-pull*(a-.136)-.023,-.081,.046,.162);
 stencil(g,code,0,.078,Math.min(.255,.32*w));
}
