import * as T from 'three';

// A warm blush rolls into the shoulder and dies away under the fruit. Keep
// this on the load instances, independent of the common furniture swatches.
const palettes=[
 ['#ce5921','#ffc34a','#ff9832'],['#638149','#e9d867','#b9c552'],
 ['#91172b','#f39644','#de3c27'],['#4f2551','#c87a8c','#713b70']
].map(row=>row.map(k=>new T.Color(k)));
export function tintFruit(p,mesh,i,seed){
 const start=p.d.p.length/3;
 p.solid(mesh,'enamel');
 const end=p.d.p.length/3,tint=p.fruitColours||=[];
 const c=new T.Color(),[dark,light,base]=palettes[i],phase=seed*2.237;
 // appendRange repacks the indexed source. Colour the output vertices.
 for(let j=start;j<end;j++){
  const x=p.d.n[3*j],y=p.d.n[3*j+1],z=p.d.n[3*j+2],sun=x*Math.cos(phase)+z*Math.sin(phase);
  const stripe=.065*Math.cos(14*Math.atan2(x,z)+y*1.7);
  c.copy(base).lerp(dark,Math.max(0,Math.min(1,.282-.662*y+stripe)));
  c.lerp(light,Math.max(0,Math.min(.84,sun*.481+.299*y+.098+stripe)));
  c.multiplyScalar(1.03+.13*Math.sin(phase*3));
  tint[j]=c.toArray();
 }
}
export function colourGeometry(g,p){
 if(!p.fruitColours)return g;
 const c=new Float32Array(g.attributes.position.count*3).fill(1);
 p.fruitColours.forEach((v,i)=>c.set(v,3*i));
 g.setAttribute('color',new T.BufferAttribute(c,3));return g;
}
export function fruitMaterial(mat){
 const coat=mat.clone();coat.vertexColors=true;coat.roughness=.49;coat.metalness=.025;
 coat.name='Orchard skin';return coat;
}
