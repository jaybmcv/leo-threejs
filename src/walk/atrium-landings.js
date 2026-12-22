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
  // Filter coverage before magnification on the tight glyph turns.
  g.fillStyle='#fff';g.filter='blur(1.18px)';g.textAlign='center';g.textBaseline='alphabetic';
  // A long enamel at the foot of each wing and at changes in
  // level. Keep the side marks the height of the open counter
  // of the zero so they still resolve from the other gallery.
  const long=i===6||i===10||i===15;
  if(long)g.scale(.632,1);
  g.font='900 '+(long?201:180)+'px '+fonts.title;
  g.fillText(String(i).padStart(2,'0'),long?169:144,long?173:148,long?274:237);
  g.strokeStyle='#fff';g.lineWidth=long?12:9;
  const cx=long?366:144,cy=long?102:176;
  const r=long?21:12;
  for(const k of port?[0]:[-1,1]){
   g.beginPath();g.arc(cx+(long?0:k*r*1.59),cy+(long?k*r*1.72:0),r,0,Math.PI*2);g.stroke();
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
      vec3 field=inverse?${rgb('ocean')}:white;
      vec3 type=inverse?${rgb('chalk')}:${rgb('ink')};
      float strike=sampleInk.r;
      float d=distance(cameraPosition,vGallery);
      float w=max(.006,fwidth(strike)*.57);
      float edge=smoothstep(.5-w,.5+w,strike);
      // Resolve each address from the opposite edge of the landing.
      // Drop to normal mip coverage before the rings get small.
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
  // Number every entrance at plaza level. The two through
  // galleries carry long-range addresses on the upper decks.
  const quiet=Math.floor(piers.indexOf(c.x)/2)%2===0;
  const small=quiet&&c.deck!==6;
  const long=c.deck===6||c.deck===10||c.deck===15;
  const major=!small&&long;
  // Set the low market addresses towards the planted side,
  // away from the standard on the lobby side of the canopy.
  const foot=side>0&&c.deck===6;
  const x=small?(side<0?Math.max(...xs)-.86:Math.min(...xs)+.86):(Math.min(...xs)+Math.max(...xs))*.5+(foot?.48:0);
  const z=c.z-side*(c.width*.5+.127);
  // The low wings above the market step out towards the light.
  // Aim down the overhang, keeping the digits clear of its edge.
  // Across the lake, lift the row above the continuous fern bed.
  const market=side>0&&c.deck<=12;
  const rise=market?[2.04,2.28,2.48,2.51,2.28,2.18,2.16][c.deck-6]:3.19;
  const h=small?(long?.62:.96):foot?1.44:market?1.64:1.97;
  const w=small?1.29:foot?3.44:major?4.48:2.84;
  const top=c.y+(small?2.47:rise),k=raw.position.length/3;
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
