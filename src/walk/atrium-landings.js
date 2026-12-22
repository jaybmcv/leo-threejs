// The cabins along a wing look sideways into the atrium. The end
// cabin has a solid cheek facing the avenue. Put one deck number on
// the end cheek at each approach, never on a window or a door.
// Take the number and side directly from the gallery.
import * as T from 'three';
import {fonts,rgb} from '../album.js';
import {walkCanvas} from './canvas.js';

const W=288,H=208,cols=4,rows=5,scale=1.25;
function address(number,side){
 const key=(number-6)*2+(side>0?1:0);
 return [key%cols,Math.floor(key/cols)];
}
export function landingLetters(){
 const c=walkCanvas();c.width=W*cols*scale;c.height=H*rows*scale;
 const g=c.getContext('2d');g.scale(scale,scale);
 for(let i=6;i<=15;i++)for(const s of [-1,1]){
  const [u,v]=address(i,s),port=s<0;
  g.save();g.translate(W*u,H*v);
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  // Port has one ring and starboard two. Soften the mask before
  // magnification to keep a smooth edge on the tight glyph turns.
  g.fillStyle='#fff';g.filter='blur(1.18px)';g.textAlign='center';g.textBaseline='alphabetic';
  // On the three long-distance landings the enamel runs out to
  // either side of the number. Compress it onto the existing cell
  // and recover its aspect on the cheek. One ring for port, two
  // for starboard. Spelling survives a walk along the gallery.
  const broad=i===6||i===10||i===15;
  if(broad){
   g.scale(.5,1);
   g.font='900 165px '+fonts.title;
   g.fillText(String(i).padStart(2,'0'),134,161,219);
   g.font='800 '+(port?73:53)+'px '+fonts.title;
   g.fillText(port?'PORT':'STARBOARD',397,137,269);
   g.strokeStyle='#fff';g.lineWidth=7;
   for(const offset of port?[0]:[-27,27]){
    g.beginPath();g.arc(398+offset,52,15,0,Math.PI*2);g.stroke();
   }
   g.fillRect(278,50,59,5);g.fillRect(459,50,59,5);
  }else{
   g.font='900 174px '+fonts.title;
   g.fillText(String(i).padStart(2,'0'),W*.5,146,239);
   g.font='bold 30px '+fonts.label;
   g.fillText(port?'PORT':'STARBOARD',W*.5,185);
  }
  g.restore();
 }
 const texture=new T.CanvasTexture(c);texture.name='Atrium / wing ends';
 texture.anisotropy=4;return texture;
}
// The gallery and clock share one program. The landing enamel
// carries coverage alone. Its two pigments are selected once per
// face by the vertex colour. For an arm's-length view, recover the
// inside edge of the softened glyph at one screen pixel. Read back
// ordinary mip coverage from across the avenue.
export const wingInk=`
     vec3 sampleInk=texture2D(clockDial,vec2(vTrim.x,-2.-vTrim.y),-.46).rgb;
     if(terraceArch>.5){
      diffuseColor.rgb=sampleInk;
     }else{
      bool small=diffuseColor.r<.5;
      bool port=diffuseColor.g>.5;
      bool inverse=diffuseColor.b>.5;
      vec3 white=port?${rgb('paper')}:${rgb('lavender')};
      vec3 field=inverse?(port?${rgb('pine')}:${rgb('ocean')}):white;
      vec3 type=inverse?${rgb('chalk')}:port?${rgb('weft')}:${rgb('key')};
      float strike=sampleInk.r;
      float d=distance(cameraPosition,vGallery);
      float w=max(.006,fwidth(strike)*.57);
      float edge=smoothstep(.5-w,.5+w,strike);
      // Resolve a broad address from the opposite edge of the landing.
      // Return to normal mip coverage before the side caption gets small.
      float coverage=mix(edge,strike,smoothstep(4.8,11.4,d));
      float fade=small?smoothstep(10.,24.,d):smoothstep(109.,182.,d);
      diffuseColor.rgb=mix(mix(field,type,coverage),white,fade);
     }`;

// The prepared cabin envelope sits 12 cm beyond the finished face
// on each side. Keep the enamel in the plane of that end, 7 mm
// proud and safely inside the architrave. The number stays behind
// the rail and clear of the continuous passage between the two.
export function markGalleryEnds(raw,layout){
 const wings=new Map();
 for(const c of layout.cabins||[]){
  if(c.row!=='wing'||c.view!=='atrium'||c.deck<6||c.deck>15)continue;
  const side=Math.sign(c.z);
  // The left end wall as seen from the avenue. Only the innermost
  // end of a run is exposed. The other end keeps its open field.
  if(c.door.outward[0]!==-side)continue;
  const old=wings.get(c.corridor);
  if(!old||Math.abs(old.z)>Math.abs(c.z))wings.set(c.corridor,c);
 }
 const piers=[...new Set(Array.from(wings.values(),c=>c.x))].sort((a,b)=>a-b);
 const panes=[];
 for(const c of wings.values()){
  const side=Math.sign(c.z),face=c.corridor,[a,b]=address(c.deck,side);
  const xs=c.polygon.map(p=>p[0]);
  // Two out of the five wings give a reading from across the void.
  // The others are small addresses beside the corridor entrance.
  const small=Math.floor(piers.indexOf(c.x)/2)%2===0;
  const broad=c.deck===6||c.deck===10||c.deck===15,major=!small&&broad;
  const x=small?(side<0?Math.max(...xs)-.74:Math.min(...xs)+.74):(Math.min(...xs)+Math.max(...xs))*.5;
  const z=c.z-side*(c.width*.5+.127);
  // There is a progressively deeper balcony over the upper decks.
  // Place the address inside the clear view between the sill below
  // and the soffit above as seen from either side of the market.
  const w=small?(broad?1.25:.91):major?5.68:2.4,h=w*H/(broad?2*W:W);
  const centre=c.deck<=7?1.21:c.deck<=12?1.39:2.24;
  const top=c.y+(small?2.06:centre+h*.5),k=raw.position.length/3;
  const cut=.113;
  const shape=[[0,0],[1,0],[1,1-cut],[1-cut*h/w,1],[0,1]];
  for(const [u,v] of shape){
   raw.position.push(x-side*w*(u-.5),top-v*h,z);
   raw.color.push(small?0:1,side<0?1:0,major?1:0);
   raw.uv.push((a+(6+u*(W-12))/W)/cols,-3+(b+(5+v*(H-10))/H)/rows);
  }
  for(let i=1;i+1<shape.length;i++)raw.index.push(k,k+i,k+i+1);
  panes.push({id:c.id,deck:c.deck,side,face,x,z,w,h,top,small});
 }
 return panes;
}
