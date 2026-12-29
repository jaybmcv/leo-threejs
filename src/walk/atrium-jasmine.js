import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {paint,rgb} from '../album.js';
import {reducePrint} from './print-distance.js';
import {walkCanvas} from './canvas.js';

// A spray arches out of the actual trough and falls past the lip of the cove.
// This stays three-dimensional in oblique views and seen from the floor.
// Each spray is cut from one quadrant of the transparent botanical atlas.
export function flowers(){
 const pos=[],uv=[],col=[],index=[],p=new T.Vector3(),color=new T.Color();
 function spray(m,kind,x,y,z,w,h,lean,turn,flip,hex){
  const base=pos.length/3,c=Math.cos(turn),s=Math.sin(turn);color.set(hex);
  const row=[[0,.04,.74],[.33,.39,1],[.59,.5,.91],[1,.47,.74]];
  for(let j=0;j<4;j++){
   const [v,bow,light]=row[j];
   for(let i=0;i<=2;i++){
    const u=i*.5,dx=w*(u-.5)+v*v*lean,dz=-bow*(i===1?1:.59)*Math.min(w*.65,1);
    p.set(x+dx*c+dz*s,y-h*v,z-dx*s+dz*c).applyMatrix4(m);
    pos.push(p.x,p.y,p.z);
    col.push(light*color.r,light*color.g,light*color.b);
    uv.push(((kind&1)+.005+.99*(flip?1-u:u))*.5,1.-((kind>>1)+.008+.984*v)*.5);
    const k=base+3*j+i;
    if(i<2&&j<3)index.push(k,k+1,k+3,k+1,k+4,k+3);
   }
  }
 }
 function build(name,mat){
  if(!index.length)return null;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(index);g.computeBoundingSphere();
  const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.userData={noCollide:true,renderOnly:true};return mesh;
 }
 return {spray,build};
}
// The falling sprays keep their positions on the actual ledges. Draw
// the pendulous habit as one linked mass with a turned underside and
// two or three leaves beyond it. One spray in four is in flower.
function waterJasmine(scale){
 const sheet=walkCanvas();sheet.width=sheet.height=1024*scale;
 const g=sheet.getContext('2d');g.scale(scale,scale);
 function blade(x,y,dx,dy,w,k,tone){
  g.save();g.translate(x,y);g.rotate(-Math.atan2(dx,dy));
  const h=Math.hypot(dx,dy);
  g.fillStyle=paint.ink;
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(k-w,.23*h,k-w,.61*h,0,h);
  g.bezierCurveTo(k+.79*w,.71*h,k+1.28*w,.23*h,0,0);
  g.fill();
  g.fillStyle=paint.pine;
  g.beginPath();g.moveTo(0,6);
  g.bezierCurveTo(k-w+4,.23*h,k-w+4,.61*h,0,h-7);
  g.bezierCurveTo(k+.79*w-4,.71*h,k+1.28*w-4,.23*h,0,6);
  g.fill();
  g.fillStyle=tone;g.beginPath();g.moveTo(0,6);
  g.bezierCurveTo(k-8,.29*h,k-3,.68*h,0,h-7);
  g.bezierCurveTo(k+.79*w-4,.71*h,k+1.28*w-4,.23*h,0,6);
  g.fill();g.restore();
 }
 for(let i=0;i<4;i++){
  g.save();g.translate(i%2*512,Math.floor(i/2)*512);
  const tip=[-117,46,132,-51][i];
  g.beginPath();g.moveTo(151,14);
  g.bezierCurveTo(63,96,133,242,259+tip,454);
  g.bezierCurveTo(317,312,475,121,339,24);
  g.lineTo(252,10);g.closePath();
  g.fillStyle=paint.current;g.fill();
  g.lineWidth=4;g.strokeStyle=paint.ink;g.stroke();
  blade(147,46,-85,204+i*21,49,-9,paint.leaf);
  blade(301,32,132,286-i*24,56,23,paint.pine);
  blade(234,142,tip+32,352,61,-22,paint.leaf);
  blade(206,67,-107,234-i*21,76,34,paint.leaf);
  blade(219,84,122,206+i*20,82,-18,i&1?paint.leaf:paint.pine);
  blade(276,18,tip*.72-27,170+i*17,82,12,i===1?paint.shoot:paint.leaf);
  if(i===2)for(const [x,y,r] of [[214,114,27],[177,167,19],[267,108,14]]){
   g.beginPath();
   for(let j=0;j<10;j++){
    const a=.3+j*Math.PI*.2,d=j%2?r*.46:r;
    g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a));
   }
   g.closePath();g.fillStyle=paint.chalk;g.fill();
   g.beginPath();g.arc(x,y,r*.21,0,2*Math.PI);g.fillStyle=paint.ochre;g.fill();
  }
  g.restore();
 }
 return sheet;
}
export function jasmineMaterial(night,compact=false){
 const tex=new T.CanvasTexture(waterJasmine(compact ? .5 : 1));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mat=new T.MeshBasicMaterial({name:'Atrium / jasmine and fern',map:tex,side:T.DoubleSide,alphaTest:.37,alphaToCoverage:true,toneMapped:false});
 mat.onBeforeCompile=s=>{
  s.uniforms.lanternHour=night;
  s.fragmentShader='uniform float lanternHour;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.86,.98),lanternHour);
  `);
 };
 mat.onBeforeCompile.desktopRigid=true;
 return mat;
}

// The three density classes and their transforms come from the ship. Each
// strip folds across the lip of a real trough. Paint a grouped silhouette,
// then a few lit leaves at its edge. No twig-sized geometry in the skyline.
function terraceInk(scale){
 const sheet=walkCanvas();sheet.width=1536*scale;sheet.height=1280*scale;
 const g=sheet.getContext('2d');g.scale(scale,scale);
 function leaf(x,y,w,h,turn,light,crease=false){
  g.save();g.translate(x,y);g.rotate(turn);g.scale(w,h);
  g.beginPath();g.moveTo(0,.14);g.bezierCurveTo(-.16,-.07,-.57,.09,-.48,.39);
  g.quadraticCurveTo(-.39,.67,.025,1);g.bezierCurveTo(.09,.8,.62,.53,.43,.23);
  g.quadraticCurveTo(.29,-.04,0,.14);
  g.fillStyle=light;g.fill();
  if(crease){
   g.fillStyle=paint.pine;g.beginPath();g.moveTo(.01,.18);
   g.quadraticCurveTo(-.08,.53,.025,.94);g.quadraticCurveTo(.1,.6,.01,.18);g.fill();
  }
  g.restore();
 }
 function spill(x,y,w,h,side,tone){
  g.save();g.translate(x,y);g.scale(w*side,h);
  g.beginPath();g.moveTo(-.44,.02);
  g.bezierCurveTo(-.59,.09,-.64,.28,-.5,.31);
  g.lineTo(-.39,.265);g.bezierCurveTo(-.48,.43,-.42,.56,-.33,.58);
  g.lineTo(-.22,.525);g.bezierCurveTo(-.18,.66,-.22,.72,-.11,.805);
  g.lineTo(-.06,.725);g.quadraticCurveTo(-.12,.94,.118,1);
  g.bezierCurveTo(.18,.88,.32,.77,.23,.65);
  g.lineTo(.295,.69);g.bezierCurveTo(.45,.53,.39,.44,.31,.355);
  g.lineTo(.46,.427);g.bezierCurveTo(.54,.31,.52,.16,.365,.05);
  g.quadraticCurveTo(-.03,-.09,-.44,.02);g.fillStyle=tone;g.fill();
  g.restore();
 }
 // Three habits, with different breaks in the silhouette. A bare end
 // reveals the channel behind the shorter beds.
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  g.save();g.translate(512*col+14,328*row+8);g.scale(.947,.795);
  const [lo,hi]=[[30,480],[29,422],[38,323]][row];
  const side=col===1?-1:1;
  if(side<0){g.translate(512,0);g.scale(-1,1);}
  const drops=[
   [[.15,213],[.37,270],[.7,365],[.89,188]],
   [[.14,324],[.385,306],[.65,192],[.88,285]],
   [[.14,215],[.315,283],[.53,235],[.85,201]],
  ][col];
  const roots=drops.map(([t,b],j)=>{
   const x=lo+(hi-lo)*t,top=48+17*Math.sin(col*9+j*5+row*2);
   return {x,y:top,w:Math.min(180,(hi-lo)*(j===1||j===2 ? .427 : .33)),h:100+(b-158)*[1,.73,.35][row]};
  });
  for(const {x,y,w,h} of roots)spill(x,y+14,w,h,1,paint.weft);
  for(const [i,{x,y,w,h}] of roots.entries()){
   const s=(i+row)%2?-1:1;
   spill(x+s*7,y,w*.94,h*.83,-s,paint.pine);
   if((i+col)%3===2){
    // Pinched leaflet pairs on a single bent fern stem.
    for(let j=0;j<4;j++)for(const face of [-1,1]){
     const t=j*.112,reach=h*(.37+t);
     leaf(x+s*(5+j*2),y+reach,w*(.4-t*.56),w*(.62-t*.84),face*(1.13-j*.12),j<2?paint.leaf:paint.pine);
    }
   }else{
    leaf(x+s*w*.32,y+h*.46,w*.44,h*.34,.35*s,paint.current);
    leaf(x+s*w*.04,y+h*.735,w*.28,h*.16,.57*s,paint.pine);
   }
   leaf(x-s*w*.27,y+h*.32,w*.51,h*.33,-.41*s,paint.leaf,true);
   leaf(x+s*w*.16,y+h*.17,w*.52,55,.21*s,(i+row+col)%3?paint.leaf:paint.mint,true);
   leaf(x,y,w*.62,73,.46*s,paint.leaf);
   if((i+row*col)%3!==0)leaf(x+s*6,y+7,w*.47,62,-.74*s,paint.shoot,true);
  }
  if((col+row)%3===1){
   const {x,y}=roots[1];
   // A handful of jasmine stars on one side of the trailing stems.
   for(const [dx,dy,r] of [[-17,34,11],[12,49,15],[30,26,9]]){
    g.beginPath();for(let n=0;n<10;n++){
     const radius=n%2?r*.48:r,a=2*Math.PI*n/10;
     g.lineTo(x+dx+Math.cos(a)*radius,y+dy+Math.sin(a)*radius);
    }
    g.fillStyle=paint.chalk;g.fill();
   }
  }
  g.restore();
 }
 // From a gallery the near, upward side is what a visitor sees.
 // In the fourth strip, grow small tufts out of the channel, cupped
 // toward the rail. These stay below the outer canopy's skyline.
 for(let col=0;col<3;col++)for(let j=0;j<3;j++){
  g.save();g.translate(512*col+85+170*j,1148);
  g.beginPath();g.rect(-79,-154,158,154);g.clip();
  const flip=(col+j)%2===0?1:-1;
  g.scale(flip,-1);
  const shape=(col+2*j)%3;
  // New leaf still cupped at its stem. The larger one has unfurled.
  const blade=(x,height,reach,width,tint)=>{
   g.save();g.translate(x,-5);g.rotate(-Math.atan2(reach,height));
   g.scale(width,Math.hypot(reach,height));
   g.fillStyle=paint.pine;
   g.beginPath();g.moveTo(0,.025);
   g.bezierCurveTo(-.28,.26,-.68,.95,-.18,.93);
   g.quadraticCurveTo(.03,.91,.27,1);
   g.bezierCurveTo(.63,.68,.32,.31,0,.025);g.fill();
   g.fillStyle=tint;
   g.beginPath();g.moveTo(0,.14);g.quadraticCurveTo(-.12,.68,.27,1);
   g.bezierCurveTo(.63,.68,.32,.31,0,.14);g.fill();
   g.restore();
  };
  blade(0,91,-57,70,paint.leaf);
  blade(-3,83,59,67,paint.shoot);
  blade(-18,[114,147,136][shape],[-25,29,5][shape],75,paint.leaf);
  blade(2,112-col*8,40,shape===0?42:69,shape===0?paint.mint:paint.leaf);
  blade(3,62,-53,60,paint.shoot);
  leaf(12,-24,76,84,-.56,paint.current,true);
  leaf(-21,-15,69,74,.27,paint.leaf,true);
  if(shape===2)for(const [x,y,r] of [[-21,63,14],[-43,49,10],[-29,43,7]]){
   g.fillStyle=paint.chalk;g.beginPath();
   for(let k=0;k<10;k++){
    const a=k*Math.PI/5,d=k%2 ? .45*r : r;
    g.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);
   }
   g.fill();
  }
  g.restore();
 }
 // The same strip has a 3.60 x .26 m sealed channel beneath the bed.
 // The cap and drain band use its UVs only. The roots overhang it.
 g.fillStyle=paint.ocean;g.fillRect(0,1152,1536,128);
 g.fillStyle=paint.sky;g.fillRect(0,1165,1536,19);
 g.fillStyle=paint.vapour;g.fillRect(0,1165,1536,5);
 g.fillStyle=paint.current;g.fillRect(0,1191,1536,54);
 g.fillStyle=paint.ink;g.fillRect(0,1245,1536,9);
 for(const x of [61,1475]){
  g.fillStyle=paint.ink;g.fillRect(x-10,1173,20,73);
  g.fillStyle=paint.ochre;g.fillRect(x-10,1174,20,18);
  g.fillStyle=paint.sky;g.fillRect(x-5,1213,10,9);
 }
 return sheet;
}

// Pick one of the three silhouettes in the right density band by the
// original instance position. Both distance passes use the same column.
export function hangingLeaves(night,compact=false){
 const map=new T.CanvasTexture(terraceInk(compact ? .5 : 1));
 map.name='Ship / terrace ferns';map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshBasicMaterial({name:map.name,map,alphaTest:.34,alphaToCoverage:true,
  side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.evening=night;
  s.vertexShader=`attribute vec3 drape;
   varying vec4 bedPrint;
   varying vec3 crownBed;
   ${reducePrint}
  `+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   bedPrint=vec4(0.,0.,1.,0.);
   crownBed=vec3(0.,0.,-1.);
   #ifdef USE_INSTANCING
    vec3 bed=instanceMatrix[3].xyz;
    float cultivar=floor(3.*fract(dot(bed,vec3(.167,.309,.081))));
    if(vMapUv.y>=.1)vMapUv.x+=cultivar/3.;
    // The long strands gather to one side of a bay. Keep the
    // crossing and each deck address clear. The next gallery over
    // grows from the far end of its trough instead.
    float deck=floor((bed.y+19.7)*.25+.5)+6.;
    float tower=floor((bed.x+127.)/46.);
    float x=bed.x+104.-46.*tower;
    float tier=mod(deck+floor(tower*1.37)+step(0.,bed.z)*2.,4.);
    bool rim=uv.y<.10;
    float side=sign(bed.z);
    bool atLetter=abs(x-5.*side)<5.4&&deck<=16.;
    float reach=x*side;
    bool flowing=(tier==0.&&reach< -1.)||(tier==2.&&reach>13.&&deck<=12.);
    bool trailing=!atLetter&&flowing;
    float range=length((modelViewMatrix*instanceMatrix[3]).xyz);
    // Retire individual leaf cuts beyond the nearest wing. Bring
    // the overlapping sprays together under the next balcony.
    float turn=reducePrint(range,.062);
    float shape=drape[int(cultivar)];
    // The near shoots have their own low UV strip. Group only the
    // curtain on the outside of the planter into the distance print.
    if(uv.y>.23){
     // Silhouette chosen for a whole trough. Decks above the
     // galleries and the near balconies use the same growth habit.
     float seed=fract(dot(bed,vec3(.387,.438,.043)));
     float dx=(seed-.5)*.59;
     float mirror=seed<.48?-1.:1.;
     crownBed=vec3((position.x-dx)*mirror,position.y,cultivar+seed);
    }
    float cut=1.;
    if(!rim&&!trailing){
     // Cut a cupped edge above the lip. Keep the shoots seen
     // from a balcony, trim the long fringe seen from below.
     float root=position.y-(atLetter?.27:.14)-.10*abs(position.x);
     // The untrimmed crown curls back over the trough. Cropping at
     // both ends slices through these leaves when seen from above.
     cut=root;
     if(uv.y<.23)cut=1.;
     shape=min(shape,root);
    }
    float crown=position.y-.12*position.x*side+.1*(cultivar-1.);
    bedPrint=vec4(shape,turn,cut,rim?-4.:crown);
   #endif`);
  s.fragmentShader=`uniform float evening;
   varying vec4 bedPrint;
   varying vec3 crownBed;
  `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // Three joined clumps shelter one end of the trough. The short
   // upper leaves turn back over the sill. A lower spray keeps the
   // gap between successive plants, with rounded, pendant tips.
   float edge=bedPrint.x;
   float cut=bedPrint.z;
   float curl=0.;
   if(crownBed.z>=0.){
    vec2 p=crownBed.xy;
    float seed=fract(crownBed.z),form=floor(crownBed.z);
    vec2 a=(p-vec2(-.68+.31*seed,.32))*vec2(1.36+.38*form,2.87);
    vec2 b=(p-vec2(-.02,.37))*vec2(1.81-form*.33,3.13-.4*seed);
    vec2 c=(p-vec2(.62+.13*seed,.30))*vec2(1.89,3.93-.43*form);
    float upper=.153*(1.-min(min(dot(a,a),dot(b,b)),dot(c,c)));
    // Stay inside the actual curled top of the bed on each flank.
    float tip=min(upper,p.y-.15);
    float lower=min(edge-.058,.37-p.y);
    // Draw two overlapping trailing leaves. Taper them to a point
    // before the folded sheet ends, even looking into a trough.
    float lean=p.x+(.12-.24*seed)*p.y;
    float end=.7+.16*form-.3*seed;
    float left=1.-abs(lean+.257)*3.5+p.y/end;
    float right=.71-abs(lean-.23)*2.48+p.y/(1.13-.33*seed);
    float spill=min(lower,.24*max(left,right));
    edge=max(tip,spill);
    float lipY=.38-.11*p.x+.036*form;
    curl=p.y-lipY+.065*abs(1.2*p.x+seed-.45);
   }
   float fringe=max(.002,.64*fwidth(edge));
   float mass=smoothstep(-fringe,fringe,edge);
   float leafEdge=max(.002,.66*fwidth(cut));
   diffuseColor.a*=smoothstep(-leafEdge,leafEdge,cut);
   // The channel remains a continuous rail, even at the far end.
   vec3 shoot=mix(${rgb('pine')},${rgb('leaf')},.29);
   vec3 high=mix(${rgb('leaf')},${rgb('shoot')},.23);
   float width=max(.002,.61*fwidth(curl));
   vec3 body=bedPrint.w< -2.?${rgb('sky')}:mix(shoot,high,smoothstep(-width,width,curl));
   float line=1.-smoothstep(.33,1.68,edge/fringe);
   line*=1.-smoothstep(.061,.158,fringe);
   if(bedPrint.w> -2.)body=mix(body,${rgb('ink')},line);
   diffuseColor=mix(diffuseColor,vec4(body,mass),bedPrint.y);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.78,.87),evening);`);
 };
 m.onBeforeCompile.desktopRigid=true;
 return m;
}

function drape(row){
 // Fold the back down into the open channel. The curl stays on the
 // void side of the guard even at the two outermost points.
 const cross=[
  [.212,-.17,.342],[.415,-.29,.29],[.88,-.41,.052],
  [.48,-.60,.23],[.02,-.65,.39],[-.72,-.696,.69],[-1.51,-.683,.97]
 ];
 const width=4;
 const g=new T.PlaneGeometry(1,1,width,cross.length-1);
 const {position,uv}=g.attributes;
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),j=Math.floor(i/(width+1)),[y,z,t]=cross[j];
  const edge=(2*u-1)**4,bound=j<2?3.56:3.84;
  const back=j===0,tip=back?0:.094*Math.sin(7*u+row*1.93);
  position.setXYZ(i,(u-.5)*bound,y+tip,back ? z : z+edge*Math.min(.31,-z-.057));
  uv.setXY(i,u/3,1-(328/1280)*(row+t));
 }
 g.computeVertexNormals();
 return g;
}

function rootChannel(){
 const box=new T.BoxGeometry(3.6,.26,.28).translate(0,.15,-.19);
 const {uv,normal}=box.attributes;
 for(let i=0;i<uv.count;i++){
  const nx=normal.getX(i),ny=normal.getY(i);
  // The underside is in shade, the inner lip catches a line of sky.
  const row=ny<-.5 ? .01 : ny>.5 ? .084 : .012+.072*uv.getY(i);
  uv.setXY(i,Math.abs(nx)>.5 ? .22 : uv.getX(i),row);
 }
 return box;
}

function sprig(row,k){
 const g=new T.PlaneGeometry(1,1,2,2),{position,uv}=g.attributes;
 const x=[[-1.17,-.18,.87],[-1.09,.34,.96],[-1.11,-.43,.29]][row][k];
 const h=[.676,.588,.653][(row+k)%3],s=k===1?-.185:.13;
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),v=uv.getY(i),tip=v===1,outer=u!==.5;
  const depth=tip?-.102:v===0?-.19:-.081;
  position.setXYZ(i,x+(u-.5)*(.57+.32*v)+s*v,.209+h*v+(outer?0:.061),
   depth-(outer ? .038:0));
  uv.setXY(i,(3+k*170+u*164)/1536,(128+3+v*162)/1280);
 }
 g.computeVertexNormals();
 return g;
}

// Heights below the rim along the five existing fold lines, in metres.
// The long, forked and cropped sprays share their footprint with the
// near print. At a distance the tips join back into one hanging body.
// The channel stays, and the little shoots behind the curl fold away.
const silhouettes=[
 [-.52,.68,.37,1.12,-.77],[-.90,.26,1.14,.77,-.53],[-.47,.75,.38,.63,-1.13]
];
function bedProfile(parts,row){
 const [channel,curtain]=parts,channelSize=channel.attributes.position.count;
 const pos=curtain.attributes.position,width=curtain.parameters.widthSegments+1;
 const drape=new T.BufferAttribute(new Float32Array(parts.reduce((n,g)=>n+g.attributes.position.count,0)*3).fill(-1),3);
 drape.array.fill(1,0,channelSize*3);
 for(let i=0;i<pos.count;i++){
  const x=i%width,y=pos.getY(i);
  for(let col=0;col<3;col++){
   const drop=silhouettes[col][x];
   const cut=drop<0?drop:drop*[1,.72,.38][row];
   drape.setComponent(channelSize+i,col,Math.min(y+cut,.39+.36*drop-y));
  }
 }
 return drape;
}

// The near and distant outline uses the same folds. Spend only the
// remaining 24 triangles near the rail on new shoots behind the curl.
export function hangingBed(row,far){
 const parts=[rootChannel(),drape(row)];
 if(!far)for(let k=0;k<3;k++)parts.push(sprig(row,k));
 const whole=mergeGeometries(parts);
 whole.setAttribute('drape',bedProfile(parts,row));
 for(const g of parts)g.dispose();
 whole.computeBoundingBox();whole.computeBoundingSphere();
 return whole;
}
