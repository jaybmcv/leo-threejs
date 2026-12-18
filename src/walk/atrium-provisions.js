import * as T from 'three';
import {seed} from './arrival-botany.js';
import {gilt,bronze,ivory,marine,lit} from './atrium-metalwork.js';

const cocoa=[0x48261a,0],steel=[0xcfc9b3,1],pottery=[0xf6dfbc,0],rattan=[0xbd7737,5];
const loaf=[0xc47126,0],crust=[0xe39a3f,0],milky=[0xffdda2,0],jade=[0x167064,0];
const citrus=[[0xffae28,0],[0xc94a22,0],[0x7a902d,0],[0xa2382e,0],[0x719741,0]];
const green=[[0x33642c,0],[0x748a18,0],[0xa0ab37,0],[0x425e22,0],[0x657726,0]];
const tea=[[0x316366,0],[0x23515a,0],[0xc77c46,0],[0x7e3e2c,0]];
const ceramic=[[0xebe4cf,0],[0xeee5cb,0],[0xc4cbbe,0],[0x48747a,0]];
const dust=[[0xc88231,0],[0x8e3621,0],[0xe9b83f,0],[0x8e4320,0]];

// On the coffee counter the port vase gives way to a pickup coaster.
// Offsets are from the stall origin, including the top of the coaster.
export const PICKUP={x:-1.53,y:.98,z:-.801,reach:.441,across:.11};

function topped(b,x,y,z,w,d,h,col,top=col){
 b.frame(x,y,z,w,d,[[0,0,col],[0,h,top],[-Math.min(w,d)*.5,h]]);
}
function cup(b,x,y,z){
 b.round(x,y,z,[[.036,0,ivory],[.051,.069,gilt],[.052,.076,ivory],[.046,.076,cocoa],[0,.069]],10);
}
function tray(b,x,y,z,width,depth){
 topped(b,x,y,z,width,depth,.026,bronze,ivory);
 b.frame(x,y,z,width,depth,[[.002,.008,gilt],[.002,.033,gilt],[-.009,.035]]);
}

// A curved front and level top use one strip of glass per display. Brass
// ribs follow the same profile so they cannot cross the case at an angle.
function cases(){
 const pos=[],indices=[];
 function pastryCase(b,x,y,z){
  const path=[[.31,.018],[.31,.595],[-.028,.595]];
  for(let i=1;i<=8;i++){
   const t=i*Math.PI/16;
   path.push([-.028-.284*Math.sin(t),.31+.285*Math.cos(t)]);
  }
  path.push([-.312,.018]);
  const k=pos.length/3;
  path.forEach(([dz,h],j)=>{
   for(const i of [-1,1])pos.push(x+i*1.06,y+h,z+dz);
   const a=k+2*j;
   if(j)indices.push(a-2,a-1,a,a-1,a+1,a);
  });
  for(const dx of [-1.06,1.06]){
   for(let i=1;i<path.length;i++){
    const [p,q]=path[i-1],[r,s]=path[i],L=Math.hypot(p-r,q-s),a=(q-s)*.009/L,c=(r-p)*.009/L;
    const at=(d,h,t)=>[x+dx+t*.012,y+h,z+d];
    for(const side of [-1,1]){
     b.quad(at(p+a,q+c,side),at(r+a,s+c,side),at(p-a,q-c,side),at(r-a,s-c,side),gilt,0,1,0,1);
     b.quad(at(p+a*side,q+c*side,-1),at(r+a*side,s+c*side,-1),at(p+a*side,q+c*side,1),at(r+a*side,s+c*side,1),gilt,0,1,0,1);
    }
   }
  }
  for(const h of [0,.284])tray(b,x,y+h,z,2.14,.614);
  for(const dz of [-.036,.31])topped(b,x,y+.578,z+dz,2.13,.022,.024,gilt);
  topped(b,x,y+.553,z-.036,2.09,.021,.019,lit);
 }
 function build(root){
  if(!indices.length)return;
  const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const m=new T.MeshBasicMaterial({name:'Arcade / display glass',color:0xb5edf3,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false});
  m.forceSinglePass=true;
  m.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 vCurved;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCurved=position;');
   s.fragmentShader='varying vec3 vCurved;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 n=normalize(cross(dFdx(vCurved),dFdy(vCurved)));
    vec3 V=normalize(cameraPosition-vCurved);
    vec3 R=reflect(-V,n);
    float lamp=pow(max(0.,1.-abs(R.y-.66)),18.);
    diffuseColor.a=.076+.3*pow(1.-abs(dot(n,V)),3.)+.24*lamp;
    outgoingLight+=vec3(.53,.34,.12)*lamp;
    #include <opaque_fragment>`);
  };
  const o=new T.Mesh(g,m);o.name='Atrium / patisserie glass';o.userData={noCollide:true,renderOnly:true};root.add(o);
 }
 return {pastryCase,build};
}

// Small scored loaves. Cross sections roll out from a narrow crust at each
// end and three lighter cuts break the top. The basket loaves stand on end.
function baguette(b,x,y,z,length,turn,upright){
 const rad=upright?.046:.064,c=Math.cos(turn),s=Math.sin(turn);
 const at=(u,v)=>{
  const t=u*length,r=rad*Math.pow(Math.max(0,Math.sin(u*Math.PI)),.33),a=v*Math.PI*2;
  const i=Math.cos(a)*r,j=Math.sin(a)*r;
  if(upright)return [x+c*i+s*t*.22,y+t,z+j+s*i*.2];
  return [x+(t-length*.5)*c-s*i,y+j*.84,z+(t-length*.5)*s+c*i];
 };
 for(let i=0;i<9;i++)for(let j=0;j<7;j++){
  const a=i/9,t=(i+1)/9,v=j/7,w=(j+1)/7;
  const cut=(upright?j>=4&&j<6:j===1)&&i%2===0&&i>0&&i<8;
  b.quad(at(a,v),at(t,v),at(a,w),at(t,w),cut?milky:j>3&&!upright?loaf:crust,0,1,0,1);
 }
}
function bakery(b,x,y,z,glass,r){
 glass.pastryCase(b,x,y,z);
 for(let j=0;j<2;j++)for(let i=-2;i<=2;i++){
  const a=x+i*.385;
  baguette(b,a,y+.098+j*.284,z-.113,.344,r()*.3-.15,false);
  b.round(a,y+.032+j*.284,z+.137,[[.116,.002,loaf],[.126,.058,crust],[.072,.136,crust],[.039,.144,milky],[0,.153]],10);
 }
 b.round(x+1.437,y,z+.05,[[.122,0,rattan],[.166,.207,bronze],[.163,.23,rattan],[.154,.23,cocoa],[0,.223]],14);
 for(let j=0;j<5;j++)baguette(b,x+1.437+.076*Math.sin(j*2.3),y+.165,z+.05+.095*Math.cos(j*2.3),.36+.21*r(),j*2.3,true);
}
function espresso(b,x,y,z){
 topped(b,x,y,z,.86,.46,.088,bronze,steel);
 topped(b,x,y+.088,z+.119,.82,.204,.376,marine);
 topped(b,x,y+.355,z,.89,.453,.157,marine,steel);
 topped(b,x,y+.375,z-.227,.78,.02,.116,steel);
 for(const s of [-1,1]){
  b.round(x+s*.184,y+.288,z-.106,[[.033,0,steel],[.062,.04,bronze],[.065,.081]],10);
  topped(b,x+s*.184,y+.303,z-.202,.029,.213,.037,bronze);
  for(let i=0;i<3;i++)topped(b,x+s*.184+(i-1)*.075,y+.415,z-.241,.036,.013,.029,i===0?lit:marine);
  cup(b,x+s*.184,y+.089,z-.102);
 }
 for(let i=-2;i<=2;i++)cup(b,x+i*.14,y+.513,z);
}
function jar(b,x,y,z,k,tint,pitch=.26){
 b.round(x,y,z,[[.063,0,bronze],[.078,.024,tint],[.078,pitch*.52,gilt],[.081,pitch*.57,tint],
  [.078,pitch*.88,bronze],[.066,pitch*.94,gilt],[.071,pitch,ivory],[0,pitch]],k);
}

export function marketProduce(root,stalls,b){
 const glass=cases(),r=seed(1317);
 for(const {x,y,z,text} of stalls){
  const yy=y+.979,zz=z-1.105;
  const bake=/BAKERY|BREAD/.test(text),cafe=/COFFEE|TEA/.test(text),fresh=/JUICE|FRUIT|GREENS|FLOWERS|SEED/.test(text);
  if(bake)bakery(b,x,yy,zz,glass,r);
  if(cafe||bake){
   espresso(b,x,y+.947,z+1.18);
   for(const side of [-1,1])for(let j=0;j<5;j++)jar(b,x+side*(.619+j*.26),y+.944,z+1.21,9,tea[j%4],.21+r()*.19);
  }else{
   for(const dx of [-1.37,-.45,.45,1.37])tray(b,x+dx,y+.944,z+1.19,.82,.52);
   for(let i=-7;i<=7;i++)jar(b,x+i*.244,y+.974,z+1.23,8,ceramic[Math.floor(r()*4)],.236+r()*.28);
  }
  if(fresh){
   const kind=/FLOWERS|SEED|GREENS/.test(text)?green:citrus;
   for(let k=-2;k<=2;k++){
    const xx=x+k*.644;
    b.frame(xx,yy,zz,.485,.49,[[0,0,bronze],[.01,.032,rattan],[.051,.18,bronze],[.049,.202,rattan],[.022,.206,cocoa],[-.245,.153]]);
    for(let row=0;row<3;row++)for(let i=-1;i<=1;i++){
     const col=kind[(k+2)%5];
     b.round(xx+i*.161,yy+.149+.036*r(),zz+(row-1)*.16,[[.066,0,col],[.081,.06,col],[.042,.123,col],[0,.135]],7);
    }
   }
  }else if(!bake){
   tray(b,x,yy,zz,2.57,.657);
   if(cafe){
    for(let i=-4;i<=4;i++){
     jar(b,x+i*.26,yy+.029,zz+.104,12,tea[(i+4)%4],.27+r()*.18);
     cup(b,x+i*.26,yy+.029,zz-.155);
    }
   }else for(let i=-2;i<=2;i++){
    const a=x+i*.485;
    b.round(a,yy+.03,zz,[[.115,0,marine],[.18,.119,ceramic[i+2&3]],[.182,.145,gilt],[.167,.154,dust[(i+2)%4]],[0,.167]],12);
    if(text!=='SPICES')b.round(a,yy+.184,zz,[[.156,0,steel],[.087,.057,gilt],[.03,.066,bronze],[.035,.088,bronze],[0,.093]],12);
   }
  }
  for(const side of bake?[-1]:[-1,1]){
   const xj=x+side*1.55;
   if(fresh)continue;
   if(side<0&&text==='COFFEE'){
    b.round(x+PICKUP.x,y+PICKUP.y-.01,z+PICKUP.z,[[.119,0,marine],[.118,.009,gilt],[.102,.01,marine],[0,.01]],20);
    // Keep the seeded planting at all subsequent stalls unchanged.
    for(let j=0;j<9;j++)r();
    continue;
   }
   b.round(xj,yy,zz,[[.076,0,marine],[.128,.142,jade],[.071,.221,gilt],[.068,.268,marine],[0,.265]],12);
   for(let j=0;j<9;j++){
    const a=j*2.39996,h=.339+r()*.281,dx=Math.sin(a)*.175,dz=Math.cos(a)*.145;
    b.quad([xj,yy+.25,zz],[xj+dx*.35-dz*.41,yy+h-.048,zz+dz*.5+dx*.31],
     [xj+dx*.62+dz*.36,yy+h-.052,zz+dz*.68-dx*.32],[xj+dx,yy+h,zz+dz],green[j%5],0,1,0,1);
   }
  }
 }
 glass.build(root);
}
