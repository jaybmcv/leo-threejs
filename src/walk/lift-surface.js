// One surface for the lift globes and the Deck 2 model. A desktop
// can paint it during the download without delaying input on the
// boarding pass. Keep ordinary canvas pixels after retiring the worker.
import {CanvasTexture, RepeatWrapping, SRGBColorSpace} from 'three';
import {marsSurface} from '../mars.js';

let liftMap;
export function liftMars(){return liftMap||marsSurface();}

export async function prepareLiftArt(){
 const url=globalThis.LEO_LIFT_PAINTER;
 if(!url||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return;
 let worker,timer;
 try{
  worker=new Worker(url);
  const image=await new Promise(resolve=>{
   timer=setTimeout(resolve,4000);
   worker.onmessage=e=>resolve(e.data);
   worker.onerror=e=>{e.preventDefault();resolve();};
  });
  if(image?.width!==2048||image.height!==1024)return;
  const c=document.createElement('canvas');
  c.width=image.width;c.height=image.height;
  c.getContext('2d',{willReadFrequently:true}).putImageData(new ImageData(image.data,c.width,c.height),0,0);
  const texture=new CanvasTexture(c);
  texture.colorSpace=SRGBColorSpace;texture.anisotropy=8;
  texture.wrapS=RepeatWrapping;texture.offset.x=.5;
  liftMap=texture;
 }catch{
  // No worker or 2D surface here. Use the ordinary drawing on demand.
 }finally{
  clearTimeout(timer);
  worker?.terminate();
 }
}
