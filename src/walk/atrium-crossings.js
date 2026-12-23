import {rgb,fonts} from '../album.js';
import {landingLens,landingOpal} from './light-sources.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {compass} from './atrium-inlays.js';
import {metalwork,gilt,bronze,lit,ivory,marine} from './atrium-metalwork.js';

// Open half-span at a given station, clipping the fascia to the room-side
// slab. Both ends of the bridge have to fit even on the tapered upper levels.
function halfSpan(poly,x){
 let extent=0;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  if(a[0]===b[0]||(x-a[0])*(x-b[0])>0)continue;
  extent=Math.max(extent,Math.abs(a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])));
 }
 return extent;
}
const range=(polygon,k)=>[Math.min(...polygon.map(p=>p[k])),Math.max(...polygon.map(p=>p[k]))];
export function crossings(layout){
 const out=[];
 for(const landing of layout.circulation.towers){
  const d=layout.decks[landing.deck-1];
  if(landing.deck<7||!d.atrium?.outline)continue;
  const [nose]=range(landing.polygon,0),[left,right]=range(landing.polygon,1);
  const wings=[];
  for(const part of layout.circulation.bridges.filter(p=>p.deck===landing.deck)){
   const [a,b]=range(part.polygon,0),[u,v]=range(part.polygon,1);
   const s=Math.sign(u+v),start=Math.min(Math.abs(u),Math.abs(v));
   const stop=Math.min(Math.max(Math.abs(u),Math.abs(v)),halfSpan(d.atrium.outline,a),halfSpan(d.atrium.outline,b));
   if(stop-start>.64)wings.push({a,b,s,start,stop});
  }
  if(!wings.length)continue;
  const back=Math.min(...wings.map(w=>w.a));
  if(back-nose<1.1||halfSpan(d.atrium.outline,nose)<right+.05)continue;
  out.push({deck:landing.deck,y:d.y,nose,back,left,right,wings});
 }
 return out;
}

// Keep the rose over the avenue. On the upper landings the enamel
// is a flight indicator. The two arrows line up with the forward
// lifts, six metres either side of the axis. The gallery levels
// get a quiet rule. Keep the rose at each change of use.
const atlasH=1024;
function fascia(g){
 g.save();g.translate(0,640);g.fillStyle='#000';g.fillRect(0,0,2048,384);
 g.strokeStyle=g.fillStyle='#fff';
 function plate(x,w,h,r,t=4){
  g.beginPath();g.roundRect(x,192-h/2,w,h,r);g.lineWidth=t;g.stroke();
 }
 function wing(x,y,s,step){
  g.save();g.translate(x,y);g.scale(s,1);
  g.beginPath();
  for(const [a,b] of [[-step,-step*.61],[step,0],[-step,step*.61],[-step*.46,0]])g.lineTo(a,b);
  g.fill();g.restore();
 }
 plate(18,988,284,23);
 g.lineWidth=2;for(const s of [-1,1]){
  g.beginPath();g.moveTo(512+s*45,192);g.lineTo(512+s*280,192);g.stroke();
  wing(512+s*343,192,s,37);
  g.fillRect(512+s*387,189,s*55,6);
 }
 // The flat diamonds register the centre of the crossing without
 // copying the compass fourteen times.
 for(const s of [-1,1])wing(512+s*16,192,s,16);
 g.translate(1024,0);
 g.font='900 118px '+fonts.title;g.textAlign='center';g.textBaseline='middle';
 g.fillText('LIFTS',512,197,488);
 for(const sign of [-1,1]){
  g.save();g.translate(512+sign*349,192);
  for(const s of [-1,1]){
   g.save();g.translate(-s*31,0);g.scale(1,s);g.beginPath();
   for(const [a,b] of [[-10,48],[-10,-7],[-30,-7],[0,-49],[30,-7],[10,-7],[10,48]])g.lineTo(a,b);
   g.fill();g.restore();
  }
  g.restore();
 }
 // Read the address from behind the rail at the first landing.
 g.font='bold 49px '+fonts.label;
 g.fillText('STARBOARD   07   PORT',512,45,700);
 g.restore();
}

// The enamel panel ends well ahead of the first lift opening. Its long
// dimension is across the promenade. Nothing spans the lift or stair shafts.
function chart(){
 const c=walkCanvas();c.width=2048;c.height=atlasH;
 const g=c.getContext('2d'),h=g.createLinearGradient(0,0,0,640);
 for(const [t,k] of [[0,'#091925'],[.21,'#0c2130'],[.52,'#1a3948'],[1,'#081521']])h.addColorStop(t,k);
 g.fillStyle=h;g.fillRect(0,0,c.width,c.height);
 const edge=g.createLinearGradient(0,0,c.width,0);
 for(const [u,v] of [[0,'#dc9c52'],[.25,'#f5d289'],[.47,'#ffe5a4'],[.74,'#c5823c'],[1,'#f2bb68']])edge.addColorStop(u,v);
 g.strokeStyle=edge;
 for(const [m,w] of [[14,8],[31,2.5],[47,1.5]]){
  g.lineWidth=w;g.beginPath();g.roundRect(m,m,2048-2*m,640-2*m,50-m*.5);g.stroke();
 }
 for(const s of [-1,1]){
  g.save();g.translate(1024,320);g.scale(s,1);
  for(const j of [-1,1]){
   g.lineWidth=2;g.beginPath();g.moveTo(227,j*69);g.lineTo(772,j*69);g.lineTo(838,j*136);g.lineTo(928,j*136);g.stroke();
  }
  g.fillStyle=edge;g.fillRect(246,-3,702,6);
  for(const x of [416,728]){
   g.fillStyle='#ffeab5';g.beginPath();g.moveTo(x-15,0);g.lineTo(x,-14);g.lineTo(x+15,0);g.lineTo(x,14);g.fill();
  }
  g.restore();
 }
 const rose=compass();g.drawImage(rose.image,755,51,538,538);rose.dispose();
 fascia(g);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}

function illuminatedPanels(root,levels,night){
 const pos=[],uv=[],idx=[];
 for(const {y,nose,back,left,right,deck} of levels){
  const k=pos.length/3,rose=landmark(deck);
  for(const x of [nose+landingLens.front,back-landingLens.back])for(const z of [left+landingLens.side,right-landingLens.side]){
   pos.push(x,y-landingLens.drop,z);
   if(rose)uv.push(z<0?0:1,x<nose+.5?1-640/atlasH:1);
   else uv.push(z<0?.002:.498,1-(x<nose+.5?990:674)/atlasH);
  }
  idx.push(k,k+1,k+2,k+2,k+1,k+3);
  if(deck===7){
   for(const h of [-.202,.77])for(const z of [-2.42,2.42]){
    const p=crossingSign(nose,h,z);
    pos.push(p[0],y+h,z);uv.push(z<0?.508:.992,1-(h<0?932:732)/atlasH);
   }
   idx.push(k+4,k+5,k+6,k+6,k+5,k+7);
   // Face the lift lobbies. The stanchions either side of the panel
   // have their own bronze returns, leaving a clear central strip.
   for(const h of [.32,.726])for(const z of [1.78,-1.78]){
    pos.push(nose-.108,y+h,z);
    uv.push((z>0?1176:1896)/2048,1-(h<.45?725:645)/atlasH);
   }
   idx.push(k+8,k+9,k+10,k+10,k+9,k+11);
  }
 }
 const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=new T.MeshBasicMaterial({name:'Atrium / crossing enamel',map:chart(),side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.bridgeNight=night;
  const a=landingOpal(levels);
  s.uniforms.lantern={value:a?new T.Vector3(a.x,a.y,a.z):new T.Vector3(0,-80,0)};
  s.uniforms.opening={value:a?new T.Vector3(a.reach,a.span,a.mitre):new T.Vector3()};
  s.vertexShader='varying vec3 chartP;\n'+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n chartP=position;');
  s.fragmentShader='uniform float bridgeNight; uniform vec3 lantern,opening; varying vec3 chartP;\n'+s.fragmentShader.replace('#include <color_fragment>',
   `#include <color_fragment>
   // Keep the compass drawing at the landing. A distant crossing gets
   // one blue enamel face instead of six glints per floor.
   vec3 base=mix(${rgb('ocean')},${rgb('key')},bridgeNight);
   vec3 paint=mix(base,${rgb('sand')},smoothstep(.07,.56,diffuseColor.r));
   if(vMapUv.y>.366&&abs(chartP.y-lantern.y)<.01){
    // The first crossing carries a translucent blue compass
    // printed on the opal itself. Both wings share its diffuser.
    // The two mitres and the long shoulders bound the light.
    vec2 q=chartP.xz-lantern.xz;
    vec2 d=opening.xy-abs(q);
    float aperture=min(min(d.x,d.y),(d.x+d.y-opening.z)*.7071);
    float stroke=max(.002,.55*fwidth(aperture));
    float shell=1.-smoothstep(.068-stroke,.068+stroke,abs(aperture+.11));
    paint=mix(paint,${rgb('tuck')},shell);
    float ring=length(q)-${landingLens.rose};
    float fw=max(.002,.55*fwidth(ring));
    float chart=smoothstep(.07,.56,diffuseColor.r);
    vec3 opal=mix(${rgb('opal')},${rgb('tuck')},chart);
    vec3 rose=mix(${rgb('ocean')},${rgb('warmPool')},chart);
    paint=mix(paint,opal,smoothstep(-stroke,stroke,aperture));
    paint=mix(rose,paint,smoothstep(-fw,fw,ring));
    paint=mix(paint,${rgb('tuck')},1.-smoothstep(.043-fw,.043+fw,abs(ring+.11)));
   }
   if(vMapUv.y<.366&&vMapUv.x>.5){
    // An opal behind the lift arrows and the lobby address.
    diffuseColor.rgb=mix(base,${rgb('chalk')},diffuseColor.r);
   }else{
    // Carry the two shaft casings round the underside. From the
    // landings keep the chart and its warm edge above the compass.
    float side=abs(chartP.z)-4.05;
    float w=max(.003,.55*fwidth(side));
    float flank=smoothstep(-w,w,side);
    vec3 sky=mix(${rgb('sky')},${rgb('returnFace')},.17);
    vec3 sleeve=mix(${rgb('ocean')},${rgb('key')},.72);
    vec3 distant=mix(sky,sleeve,flank);
    diffuseColor.rgb=mix(paint,distant,smoothstep(24.,83.,distance(chartP,cameraPosition)));
   }`);
 };
 const mesh=new T.Mesh(g,m);mesh.name='Atrium / the compass landings';mesh.userData={renderOnly:true,noCollide:true};root.add(mesh);
}

const cove=[[.01,-.008,bronze],[.056,-.023,gilt],[.084,-.066,ivory],[.086,-.176,gilt],
 [.077,-.206,bronze],[.055,-.228,gilt],[.039,-.261,lit],[.018,-.319,lit],[-.094,-.356,
  gilt],[-.242,-.358,bronze],[-.279,-.346,ivory],[-.309,-.327]];
function light(b,x,y,z){
 b.round(x,y,z,[[.118,-.326,bronze],[.104,-.37,gilt],[.084,-.384,lit],[0,-.39]],8);
}
// The lower edge stays above the existing underside. The folded
// return carries the deck and side names on the landing side. Keep
// the upper crossings clear to see the clock below the guard.
function landmark(level){
 return level===7||level===16||level===20;
}
function crossingSign(x,y,z){return [x-.31-.19*y,y,z];}
function cabHeaders(b,{y,nose}){
 const corner=(h,z)=>{const p=crossingSign(nose,h,z);return [p[0]+.016,p[1]+y,z];};
 function run(a,c,d,e,stock){
  b.quad(a,c,d,e,stock,0,1,0,1);
 }
 const glass=[lit[0],6],frame=[marine[0],5];
 for(const s of [-1,1]){
  // A clipped wing runs to the throat of each lift.
  const face=(h,k)=>corner(h,k*s);
  const gild=(h,k)=>{const p=face(h,k);p[0]-=.007;return p;};
  const back=(h,k)=>[nose-.119,y+h,s*k];
  const lip=(k,h)=>[nose-.052,y+h,s*k];
  const profile=[[0,.85,-.277],[2.51,.85,-.277],[3.13,.803,-.225],[4.43,.81,-.101],[6.03,.456,.132]];
  for(let j=1;j<profile.length;j++){
   const [a,u,v]=profile[j-1],[q,r,t]=profile[j];
   run(face(u,a),face(r,q),face(v,a),face(t,q),frame);
   run(back(u,a),back(r,q),back(v,a),back(t,q),marine);
   for(const [i,l] of [[u,r],[v,t]]){
    run(gild(i,a),gild(l,q),back(i,a),back(l,q),bronze);
    run(gild(i+.025,a),gild(l+.025,q),gild(i-.025,a),gild(l-.025,q),gilt);
   }
   if(j>1){
    const h1=(u+v)/2,h2=(r+t)/2;
    run(gild(h1+.174,a),gild(h2+.132,q),gild(h1-.174,a),gild(h2-.132,q),glass);
   }
  }
  const [end,top,under]=profile.at(-1);
  run(face(top,end),face(under,end),back(top,end),back(under,end),bronze);
  for(const z of [1.55,3.31]){
   run(back(.22,z),back(.22,z+.18),lip(z,.22),lip(z+.18,.22),bronze);
   run(back(-.03,z),back(-.03,z+.18),lip(z,-.03),lip(z+.18,-.03),bronze);
   for(const k of [z,z+.18])run(back(.22,k),back(-.03,k),lip(k,.22),lip(k,-.03),bronze);
  }
 }
}
// A pair of folded fins at the corners ties the landings together.
// Each turns through the cove, ahead of the glass rail. The breaks
// mark the end of the neighbourhoods and the top of the open volume.
function liftFins(b,levels){
 // Only the narrow heel is next to the viewing rail. Spread the
 // rest into the void so a visitor can lean right into the corner.
 const rows=levels.slice().sort((a,b)=>a.y-b.y);
 for(const s of [-1,1]){
  const jamb=row=>s<0?row.left:row.right;
  for(const [i,row] of rows.entries()){
   const lower=rows[i-1];
   if(!lower)continue;
   const liftKnees=[marine[0],5],narrow=[lit[0],6];
   // A continuous enamel back runs up the drum. Gather the milk
   // glass into two long flights. The caps stop it at the transfers.
   const shape=[[-.09,.055,gilt],[-.206,.33,liftKnees],[-.198,.503,gilt],[-.142,.536,narrow],
    [.142,.536,gilt],[.198,.503,liftKnees],[.206,.33,gilt],[.09,.055,liftKnees],[-.09,.055]];
   const x=row.nose,z=jamb(row)-s*.052;
   b.rail(shape,(y,r,h)=>[x-h,y,z+r*s],[[lower.y-.29,0],[row.y-.29,row.y-lower.y]]);
  }
  for(const row of rows){
   const {y,nose:x,deck}=row;
   const z=jamb(row)-s*.052;
   if(landmark(deck)){
    const cap=[[-.21,.04,marine],[-.21,.54,gilt],[-.162,.668,[marine[0],5]],[.162,.668,gilt],[.21,.54,marine],[.21,.04]];
    b.rail(cap,(t,r,h)=>[x-h,y+t,z+r*s],[[-.31,0],[.27,.58]]);
    for(const t of [-.31,.27]){
     b.quad([x-.04,y+t,z+.21],[x-.04,y+t,z-.21],[x-.668,y+t,z+.162],[x-.668,y+t,z-.162],marine,0,1,0,1);
    }
    b.quad([x-.674,y-.228,z-.101],[x-.674,y-.228,z+.101],[x-.674,y+.198,z-.101],[x-.674,y+.198,z+.101],[lit[0],6],0,1,0,1);
   }
  }
 }
}

export function skyBridges(root,layout,night,levels=crossings(layout)){
 const b=metalwork(night,true);
 if(!levels.length)return 0;
 liftFins(b,levels);
 // Profile seven keeps the coffer reveal on the broad side of the
 // lift. The two wings use their normal gallery colour.
 const sill=cove.map(([d,h,coat])=>[d,h,coat&&[coat[0],7]]);
 for(const level of levels){
  const {nose,back,y,left,right,wings}=level;
  if(level.deck===7)cabHeaders(b,level);
  const mid=(back+nose)/2;
  b.frame(mid,y,0,back-nose,right-left,sill);
  // Seat the chart in the frame. The laminate lap at the skirt hides
  // the prepared under-slab lamp, leaving a single luminous reveal.
  b.frame(mid,y,0,back-nose-.46,right-left-.46,[[0,-.347,[marine[0],7]],[-.09,-.349]]);
  for(const z of [left+1.74,right-1.74])for(const dx of [-1.27,0,1.27])light(b,mid+dx,y,z);
  for(const {a,b:far,s,start,stop} of wings){
   const l=stop-start,centre=(a+far)/2,width=far-a;
   for(const sign of [-1,1]){
    const x=sign<0?a:far;
    b.rail(cove,(z,q,h)=>[x+sign*q,y+h,z*s],[[start,0],[stop,l]]);
   }
   // Split the flight into equal coffers, without altering clear headroom.
   const count=Math.max(1,Math.round(l/3.4)),length=l/count;
   for(let j=0;j<count;j++){
    const z=s*(start+length*(j+.5));
    const w=width-.558;
    b.frame(centre,y,z,w,length,[[0,-.31,[0x84745a,0]],[-.014,-.338,[0x84745a,0]],[-.063,-.338,marine],
      [-.095,-.339,ivory],[-.19,-.331,[0xc7b78e,0]],[-.21,-.327,ivory],[-length/2,-.327]]);
    for(const side of [-1,1])light(b,centre+side*(width*.5-1.22),y,z);
   }
  }
 }
 b.finish(root,'Atrium / skybridge fascias and coffered returns');
 illuminatedPanels(root,levels,night);
 return levels.length;
}
