import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {WELCOME_COURT} from '../v2/atrium-lobby-park.js';
import {metalwork,gilt,bronze,lit,marine,teak,groove} from './atrium-metalwork.js';

// Radius / height profiles refer to the built desk in atrium-lobby-park. Keep
// the quartz work surface, its low inset and both original terminal hinges.
function counter(shop,x,y,z){
 shop.round(x,y,z,[
  [1.875,.006,bronze],[1.875,.062,lit],[1.881,.079,lit],[1.918,.093,gilt],
  [1.927,.12,bronze],[1.918,.145,teak],[1.918,.913,bronze],[1.937,.936,gilt],
  [1.941,.955,lit],[1.941,.968,marine],[1.936,1.002,gilt],[1.972,1.035,gilt],[1.976,1.049]
 ],112);
 shop.round(x,y,z,[[1.166,1.1124,gilt],[1.178,1.116,gilt],[1.206,1.1015]],72);
 shop.round(x,y,z,[[1.942,1.102,gilt],[1.964,1.102,gilt],[1.976,1.092,gilt],[1.976,1.043]],112);
 // Solid end rails of the curved enamel nameplate.
 shop.round(x,y,z,[[1.911,.299,gilt],[1.948,.318,gilt],[1.949,.682,gilt],[1.911,.703]],28,Math.PI-.582,Math.PI+.582);
}

function deskPlate(root,x,y,z,night){
 const c=walkCanvas();c.width=1536;c.height=262;const g=c.getContext('2d');
 g.fillStyle='#0b232e';g.fillRect(0,0,c.width,c.height);
 g.strokeStyle='#dda553';g.lineWidth=4;
 g.beginPath();g.roundRect(14,14,c.width-28,c.height-28,21);g.stroke();
 g.fillStyle='#ffdf9d';g.textAlign='center';g.textBaseline='middle';
 g.font='bold 99px Georgia, serif';
 const name='RECEPTION',step=113;
 for(let j=0;j<name.length;j++)g.fillText(name[j],768+step*(j-4),141);
 for(const cx of [132,1404]){
  g.beginPath();g.arc(cx,131,42,0,Math.PI*2);g.lineWidth=3;g.stroke();
  for(let k=0;k<8;k++){
   const a=k*Math.PI*.25,dx=Math.cos(a),dz=Math.sin(a),len=k%2?34:63;
   g.fillStyle=k%2?'#c79355':'#ffdf9d';g.beginPath();g.moveTo(cx-10*dz,131+10*dx);
   g.lineTo(cx+len*dx,131+len*dz);g.lineTo(cx+10*dz,131-10*dx);g.fill();
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
 mat.onBeforeCompile=s=>{
  s.uniforms.courtNight=night;
  s.fragmentShader='uniform float courtNight;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.38,1.08,.8),courtNight);`);
 };
 // theta 3pi/2 faces -X. Cylinder u increases towards +Z, the right
 // side of the guest's field of view on the walk in from the aft lift.
 const panel=new T.CylinderGeometry(1.956,1.956,.341,40,1,true,1.5*Math.PI-.57,1.14);
 const sign=new T.Mesh(panel,mat);sign.position.set(x,y+.5,z);
 sign.name='Atrium / concierge enamel';sign.userData={noCollide:true,renderOnly:true};root.add(sign);
}

// The two terminals are built into the original solid counter. Follow their
// exact hinge, pitch and yaw so the frame covers both faces at any angle.
function terminals(root,x,y,z){
 const c=walkCanvas();c.width=768;c.height=480;
 const g=c.getContext('2d');
 g.fillStyle='#bd8a4b';g.fillRect(0,0,768,480);
 g.fillStyle='#11232a';g.fillRect(7,7,754,466);
 g.fillStyle='#31525a';g.fillRect(24,24,720,76);
 g.fillStyle='#ffe6b0';g.font='bold 37px Georgia, serif';g.fillText('LEO',49,75);
 g.font='24px Arial';g.fillText('GUEST SERVICES',479,72);
 g.strokeStyle='#e6b66a';g.lineWidth=3;
 for(let j=0;j<4;j++){
  g.beginPath();g.ellipse(215,280,142-j*21,135-j*19,.13*j,0,Math.PI*2);g.stroke();
 }
 g.fillStyle='#64c7c0';g.beginPath();g.arc(215,280,26,0,Math.PI*2);g.fill();
 for(let j=0;j<9;j++){
  g.fillStyle=j%3===0?'#dfb472':'#66888e';
  g.fillRect(428,151+32*j,j%3===0?236:128+43*(j%4),11);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const face=new T.MeshBasicMaterial({map:tex,toneMapped:false}),sheet=new T.PlaneGeometry(.566,.346);
 for(const a of [160,200]){
  const t=a*Math.PI/180;
  for(const side of [-1,1]){
   const m=new T.Mesh(sheet,face);m.name='Atrium / reception terminal';m.userData={noCollide:true,renderOnly:true};
   m.position.set(x+1.482*Math.cos(t),y+1.4,z+1.482*Math.sin(t));
   m.rotation.set(-.12,Math.PI*.5-t,0,'YXZ');m.translateZ(.02*side);
   if(side<0)m.rotateY(Math.PI);
   root.add(m);
  }
 }
}

// Split the warm shade from its little pool of light. One soft additive
// sprite per standard, depth-tested against the post and any intervening leaf.
function courtLights(shop,root,x,y,z,night){
 const c=walkCanvas();c.width=c.height=128;const g=c.getContext('2d');
 const h=g.createRadialGradient(64,64,0,64,64,64);
 for(const [r,a] of [[0,1],[.16,.69],[.29,.28],[.5,.087],[.78,.021],[1,0]])h.addColorStop(r,'rgba(255,255,255,'+a+')');
 g.fillStyle=h;g.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(c),m=new T.SpriteMaterial({map,color:0xffbd5e,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 m.onBeforeCompile=s=>{
  s.uniforms.courtNight=night;
  s.fragmentShader='uniform float courtNight;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=.048+.37*courtNight;');
 };
 for(let k=0;k<4;k++){
  const a=(k+.5)*Math.PI*.5,px=x+5.3*Math.cos(a),pz=z+5.3*Math.sin(a);
  shop.round(px,y,pz,[[.176,.012,bronze],[.176,.051,gilt],[.156,.063,marine],[.082,.116,gilt],[.078,.141,bronze],
   [.073,.419,gilt],[.071,.438]],16);
  shop.round(px,y,pz,[[.055,3.24,gilt],[.061,3.304,bronze],[.083,3.395,gilt],[.153,3.466,bronze],
   [.156,3.51,gilt],[.14,3.524,lit],[.142,4.081,gilt],[.176,4.095,bronze],
   [.177,4.151,gilt],[.14,4.164,marine],[.04,4.2,gilt],[.019,4.232,gilt],[0,4.232]],24);
  const lamp=new T.Sprite(m);lamp.scale.set(2.63,3.19,1);lamp.position.set(px,y+3.79,pz);
  lamp.name='Atrium / opal light';lamp.userData={noCollide:true,renderOnly:true};root.add(lamp);
 }
}

function planters(shop,parts){
 const list=parts.filter(p=>p.part==='garden_planter').sort((a,b)=>a.at[2]-b.at[2]||a.at[0]-b.at[0]);
 let count=0;
 for(let i=0;i<list.length;i++){
  const p=list[i],[x,y,z]=p.at,[w,h,d]=p.size;
  let length=w;
  // The two beds flanking each tree share a plinth, with no double edge.
  while(i+1<list.length){
   const next=list[i+1],[nx,ny,nz]=next.at;
   if(Math.abs(ny-y)+Math.abs(nz-z)+Math.abs(nx-x-length)>.003)break;
   length+=next.size[0];i++;
  }
  shop.frame(x+(length-w)*.5,y-h*.5,z,length,d,[
   [.011,.004,bronze],[.011,.051,lit],[.021,.069,lit],[.044,.082,gilt],
   [.048,.099,groove],[.048,h-.028,gilt],[.056,h-.013,gilt],[.056,h+.012,bronze],
   [.056,h+.025,gilt],[.052,h+.04,gilt],[.035,h+.045]
  ]);count++;
 }
 return count;
}

export function fitCourt(root,d,parts,night){
 const shop=metalwork(night),{x,z}=WELCOME_COURT,y=d.y;
 terminals(root,x,y,z);counter(shop,x,y,z);courtLights(shop,root,x,y,z,night);deskPlate(root,x,y,z,night);
 const boxes=planters(shop,parts);
 return {boxes,triangles:shop.finish(root,'Atrium / welcome court and garden plinths')};
}
