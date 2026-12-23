import * as T from 'three';

// The rippled streaks wrap in both directions so the repeats and downward scroll have no seams.
export function paintFallingWater(c){
 if(!c)return null;
 const w=64,h=256;c.width=w;c.height=h;
 // The Node canvas also has a method named data. Three expects image data or a canvas.
 if(typeof c.data==='function')Object.defineProperty(c,'data',{value:undefined});
 const g=c.getContext('2d');g.fillStyle='#9fc4d9';g.fillRect(0,0,w,h);
 let seed=8181;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<78;i++){
  const x=rand()*w,y=rand()*h,wide=1+rand()*4,len=18+rand()*94,alpha=.45+rand()*.5;
  for(const yy of[y,y-h]){
   const streak=g.createLinearGradient(0,yy,0,yy+len);
   streak.addColorStop(0,'rgba(249,253,255,0)');streak.addColorStop(.38,`rgba(249,253,255,${alpha})`);streak.addColorStop(1,'rgba(249,253,255,0)');
   g.fillStyle=streak;g.fillRect(x,yy,wide,len);if(x+wide>w)g.fillRect(x-w,yy,wide,len);
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;return map;
}
