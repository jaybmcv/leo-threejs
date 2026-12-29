import {paint,fonts} from '../album.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {metalwork,gilt,lit,bronze,ivory,marine,teak} from './atrium-metalwork.js';
import {clumps} from './atrium-borders.js';
import {soft} from './atrium-brasserie.js';

const leather=[0x90432a,6],piping=[0xd88b4f,6],wood=[0x60311e,7],green=[0x0c3036,0];

function rose(g,x,y,r){
 g.save();g.translate(x,y);
 g.strokeStyle='#d3a464';g.lineWidth=2;g.beginPath();g.arc(0,0,r*.47,0,Math.PI*2);g.stroke();
 for(let i=0;i<8;i++){
  const length=r*(i%2?.65:1);
  for(const s of [-1,1]){
   g.fillStyle=s>0?'#c18a46':'#fff0b7';g.beginPath();g.moveTo(0,0);g.lineTo(r*.137,s*r*.137);
   g.lineTo(length,0);g.closePath();g.fill();
  }
  g.rotate(Math.PI/4);
 }
 g.restore();
}

function background(g,w,h){
 const grad=g.createLinearGradient(0,0,0,h);
 for(const [p,c] of [[0,'#04161e'],[.43,'#10323a'],[.92,'#062029'],[1,'#06181e']])grad.addColorStop(p,c);
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 for(const d of [10,24]){
  const k=33-d*.43;
  g.beginPath();g.moveTo(d+k,d);g.lineTo(w-d-k,d);g.quadraticCurveTo(w-d-k,d+k,w-d,d+k);
  g.lineTo(w-d,h-d-k);g.quadraticCurveTo(w-d-k,h-d-k,w-d-k,h-d);g.lineTo(d+k,h-d);
  g.quadraticCurveTo(d+k,h-d-k,d,h-d-k);g.lineTo(d,d+k);g.quadraticCurveTo(d+k,d+k,d+k,d);
  g.strokeStyle=d===10?'#bd8740':'#ffe9a9';g.lineWidth=d===10?3:5;
  g.shadowColor='#ffb544';g.shadowBlur=d===10?0:13;g.stroke();g.shadowBlur=0;
 }
 g.fillStyle='#ffe8b6';g.textBaseline='middle';g.textAlign='center';
}

function directory(g,title,side){
 background(g,2048,512);rose(g,255,134,96);
 g.font='174px Georgia, serif';g.fillText('06',253,287);
 g.font='44px Arial, sans-serif';g.fillText('A T R I U M',256,414);
 g.fillStyle='#d4ad69';g.fillRect(460,77,3,358);g.fillRect(550,254,1380,3);
 g.textAlign='left';
 for(let i=0;i<2;i++){
  const h=126+203*i;
  g.fillStyle='#fff2d8';g.font='71px Georgia, serif';g.fillText(i?'LIFTS  ·  STAIRS':'PARK  ·  LAKE  ·  DINING',558,h,1120);
  g.font=i?'37px Arial, sans-serif':'italic 48px Georgia, serif';g.fillStyle='#e8c991';
  g.fillText(i?'M E E T I N G   P O I N T':title,559,h+71,1050);
  // +X is forward. The two faces need opposite arrows.
  g.save();g.translate(1855,h+24);g.scale(i?-side:side,1);g.lineWidth=8;g.strokeStyle='#ffd987';
  g.beginPath();g.moveTo(-72,0);g.lineTo(72,0);g.moveTo(26,-46);g.lineTo(72,0);g.lineTo(26,46);g.stroke();g.restore();
 }
}

export function nameBoards(root,b,signs){
 // The phone ship keeps the native posts and boards. Face both sides
 // in one pass, turning the same enamel around the four exposed edges.
 const scale=b?1:.5;
 const c=walkCanvas();c.width=c.height=2048*scale;
 const g=c.getContext('2d'),pos=[],uv=[],index=[];
 g.scale(scale,scale);
 let top=0;
 for(const p of signs){
  const [x,y,z]=p.at,[w,h]=p.size,full=p.text.includes('\n'),yaw=p.yaw??0;
  const width=2048,height=Math.round(width*h/w),cs=Math.cos(yaw),sn=Math.sin(yaw);
  const depth=b?(full ? .239 : .17):p.size[2]+.008;
  const first=pos.length/3;
  b?.frame(x,y,z,w+.045,depth,[[0,-h/2-.029,gilt],[.018,-h/2-.011,gilt],[.018,-h/2+.008,marine],
   [.018,h/2-.008,gilt],[.018,h/2+.014,gilt],[0,h/2+.027,gilt],[-depth/2,h/2+.027]],yaw);
  b?.frame(x,y,z,w+.045,depth,[[0,-h/2-.029,bronze],[-depth/2,-h/2-.029]],yaw);
  for(const side of [-1,1]){
   if(full||side===-1){
    g.save();g.translate(0,top);
    if(full)directory(g,p.text.split('\n')[2],side*cs);
    else if(p.text.startsWith('REFLECTION LAKE')){
     g.fillStyle=paint.ink;g.fillRect(0,0,width,height);
     g.fillStyle=paint.teal;g.fillRect(24,22,27,height-44);
     // Keep the destination in wide capitals. Give the depth notice
     // its own measure so the whole line never has to be condensed.
     const [lake,safety]=p.text.split(' / ');
     g.textBaseline='middle';g.textAlign='left';
     const fit=(line,face,size,space)=>{
      g.font='800 '+size+'px '+face;
      const span=g.measureText(line).width;
      if(span>space)g.font='800 '+Math.floor(size*space/span)+'px '+face;
     };
     g.fillStyle=paint.paper;
     fit(lake,fonts.title,118,1208);
     g.fillText(lake,96,height*.535);
     g.fillStyle=paint.frost;g.textAlign='right';
     fit('/ '+safety,fonts.label,72,630);
     g.fillText('/ '+safety,width-54,height*.54);
    }else{
     background(g,width,height);rose(g,120,height/2,54);rose(g,width-120,height/2,54);
     g.font='bold '+Math.round(height*.47)+'px Georgia, serif';
     g.fillText(p.text.replace(' / ','   ·   '),1024,height*.535,1550);
    }
    g.restore();
   }
   const k=pos.length/3;
   for(const v of [-1,1])for(const u of [-1,1]){
    const dx=u*(w+.016)*side*.5,dz=side*(depth*.5+.026);
    pos.push(x+cs*dx+sn*dz,y+v*h*.5,z+cs*dz-sn*dx);
    uv.push(u>0?.999:.001,1-(top+(v<0?height-1:1))/2048);
   }
   index.push(k,k+1,k+2,k+2,k+1,k+3);
   if(full||side===1)top+=height+4;
  }
  if(!b){
   // The back reads from outside. Its right edge meets the front's
   // left edge. Use a clean sample under the border along each return.
   for(const edge of [[0,2,7,5],[1,4,6,3],[0,5,4,1],[2,3,6,7]]){
    const k=pos.length/3;
    for(const j of edge){
     const i=(first+j)*3;
     pos.push(pos[i],pos[i+1],pos[i+2]);
     uv.push(.006,1-(top-4-height*.5)/2048);
    }
    index.push(k,k+1,k+2,k,k+2,k+3);
   }
  }
 }
 if(!index.length)return;
 const map=new T.CanvasTexture(c);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 const geo=new T.BufferGeometry();geo.setIndex(index);
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false}));
 m.name='Atrium / two-sided wayfinding';m.userData={noCollide:true,renderOnly:true};root.add(m);
}

function information(b,x,y,z){
 // Use the existing central load-bearing spine as a third, recessed reed.
 b.frame(x,y,z,3.048,1.048,[[0,.014,bronze],[0,.051,lit],[.005,.068,gilt],[.011,.081,marine],
  [.011,.231,gilt],[-.008,.25,wood],[-.066,.25,gilt],[-.075,.25,wood],[-.524,.25]]);
 for(const i of [-1,0,1]){
  const w=i ? .158 : .19;
  b.frame(x+i*.57,y,z,w,.203,[[.066,.25,gilt],[.053,.283,bronze],[.015,.324,i?teak:marine],
   [.015,1.447,gilt],[.02,1.49,gilt],[.092,1.572,gilt],[.122,1.614]]);
  for(const j of [-1,1])b.frame(x+i*.57+j*(w/2+.008),y,z,.024,.245,[[0,.31,gilt],[0,1.489]]);
 }
 for(const i of [-1,1])b.round(x+i*1.1,y,z,[[.251,.251,gilt],[.243,.251,marine],[.209,.2515,gilt],[.205,.2515,teak],[0,.252]],24);
}

function reception(b,x,y,z,blooms){
 b.frame(x,y,z,6.075,1.065,[[0,.009,bronze],[.005,.086,lit],[.006,.108,gilt],[.012,.128,teak],
  [.012,.824,bronze],[.029,.852,gilt],[.029,.88,ivory],[.059,.932,gilt],[.059,.963,ivory],
  [.039,.989,ivory],[-.031,.9895,gilt],[-.039,.9895,ivory],[-.533,.99]]);
 for(const side of [-1,1]){
  for(const dx of [-2.8,-1.2,1.2,2.8])b.frame(x+dx,y,z+side*.55,.032,.022,[[0,.129,gilt],[0,.848]]);
  b.frame(x,y,z+side*.555,2.12,.028,[[0,.196,gilt],[0,.221,marine],[0,.742,gilt],[0,.768,gilt],[-.014,.772]]);
  for(let i=-9;i<=9;i++){
   const a=i*.107,u=Math.sin(a),v=Math.cos(a);
   const pt=(r,j)=>[x+u*r+j*v,y+.297+v*r-j*u,z+side*.574];
   b.quad(pt(.05,-.006),pt(.05,.006),pt(.413,-.009),pt(.413,.009),gilt,0,1,0,1);
  }
  for(const sign of [-1,1])b.frame(x+side*1.45,y,z+.16*sign,.68,.3,[[0,.99,wood],[0,1.007,gilt],[-.012,1.012,marine],[-.15,1.013]]);
  const vx=x+side*2.42;
  b.round(vx,y,z,[[.124,.991,bronze],[.15,1.01,green],[.193,1.25,gilt],[.201,1.292,teak],[0,1.292]],24);
  for(let i=0;i<5;i++)blooms.tuft(i%2,vx,y+1.246,z,.41,.39+.05*(i%3),i*1.257,.14,1,i%2===0);
 }
 b.round(x,y,z,[[.139,.991,bronze],[.155,1.024,gilt],[.122,1.042,gilt],[.106,1.112,gilt],
  [.069,1.155,gilt],[.017,1.161,bronze],[.017,1.189,gilt],[.031,1.192,gilt],[.029,1.207,gilt],[0,1.215]],28);
}

function loveseat(b){
 b.frame(0,0,0,1.796,.777,[[0,-.063,bronze],[0,.013,gilt],[.032,.019]]);
 b.frame(0,0,0,1.86,.832,[[0,.019,bronze],[0,.084,gilt],[.002,.105,teak],[.005,.299,gilt],
  [.002,.32,green],[-.416,.32]]);
 for(const i of [-1,1]){
  const x=i*.4;
  b.frame(x,0,0,.381,.384,[[0,.317,gilt],[0,.37]]);
  soft(b,x,0,.746,.717,.074,[[-.04,.334,green],[.002,.37,leather],[.002,.489,piping],[0,.5,leather],
   [-.024,.527,leather],[-.074,.531]]);
  b.frame(x,0,0,.598,.57,[[0,.531,leather],[-.285,.531]]);
  soft(b,x,.309,.759,.221,.065,[[0,.336,teak],[.003,.92,gilt],[-.005,.937,leather],[-.055,.965,leather],[-.065,.97]]);
  b.frame(x,0,.309,.629,.091,[[0,.97,leather],[-.0455,.97]]);
  b.frame(x,0,.198,.632,.043,[[0,.512,leather],[.003,.876,piping],[-.014,.903,leather],[-.022,.914]]);
  b.frame(i*.859,0,0,.107,.731,[[0,.306,green],[0,.627,gilt],[.006,.647,wood],[-.002,.671,wood],[-.054,.672]]);
 }
}

export function concierge(root,plan,floor,night,mat){
 const blooms=clumps(),b=metalwork(night),bank=metalwork(night),placements=[],boards=[];
 for(const p of plan){
  if(!['atrium6-lobby','atrium6-lake','atrium6-park','atrium6-stage'].includes(p.room))continue;
  const [x,y,z]=p.at;
  if(p.part==='sign'){
   boards.push(p);
   if(p.text.includes('\n'))information(b,x,floor,z);
  }
  if(p.part==='p6_lake_sign_post'||p.part==='p6_sign_post'){
   b.frame(x,floor,z,.116,.116,[[.054,.024,gilt],[.042,.119,bronze],[.016,.178,teak],
    [.011,2.18,gilt],[.016,2.24,gilt],[.047,2.282]]);
  }
  if(p.room!=='atrium6-lobby')continue;
  if(p.part==='sofa_plinth')placements.push(new T.Matrix4().makeTranslation(x,y-.15,z));
  if(p.part==='counter_body')reception(b,x,floor,z,blooms);
 }
 nameBoards(root,b,boards);
 loveseat(bank);bank.finish(root,'Atrium / lobby • club seating',placements);
 b.finish(root,'Atrium / concierge and directory');
 if(mat)blooms.mesh(root,mat,'Atrium / reception flowers');
 return {boards:boards.length,pairs:placements.length};
}
