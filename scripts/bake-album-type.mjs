// Flat faces for the few wayfinding titles read from both sides of
// a large room. Do the type layout, curves and holes once, off ship.
// Run node scripts/bake-album-type.mjs after editing the inscriptions.
import * as T from 'three';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {GlobalFonts,convertSVGTextToPath} from '@napi-rs/canvas';

const font='LeoSignArchivo';
assert(GlobalFonts.registerFromPath('src/fonts-src/archivo.ttf',font));
function title(text,weight){
 assert.match(text,/^[A-Z ]+$/);
 const svg=convertSVGTextToPath(
  '<svg width="3200" height="180" xmlns="http://www.w3.org/2000/svg">'+
  '<text x="0" y="140" font-family="'+font+'" font-weight="'+weight+'" font-size="128">'+
  text+'</text></svg>').toString();
 const contours=[],positions=[],triangles=[];
 let letters=0;
 for(const [,offset,outline] of svg.matchAll(/<path transform="translate\(([.\d]+) 140\)" d="([^"]+)"/g)){
  const path=new T.ShapePath();
  for(const [,cmd,values] of outline.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)){
   const [x,y,u,v]=values.trim().split(/\s+/).map(Number);
   switch(cmd){
    case 'M':path.moveTo(x,-y);break;
    case 'L':path.lineTo(x,-y);break;
    case 'Q':path.quadraticCurveTo(x,-y,u,-v);break;
    case 'Z':path.currentPath.closePath();break;
    default:throw Error('Unexpected Archivo command '+cmd);
   }
  }
  const shapes=path.toShapes();
  assert.equal(shapes.length,1,'Unsupported compound letter');
  assert.equal(shapes[0].holes.length,(outline.match(/M/g)||[]).length-1);
  const {shape,holes}=shapes[0].extractPoints(3);
  const rings=[shape,...holes].map(points=>points.map(p=>p.add(new T.Vector2(+offset,0))));
  contours.push(rings);letters++;
 }
 assert.equal(letters,text.replaceAll(' ','').length);
 // Centre the sign. One unit is a thousandth of the capitals' height.
 const box=new T.Box2().setFromPoints(contours.flat(2));
 const centre=box.getCenter(new T.Vector2()),scale=1000/box.getSize(new T.Vector2()).y;
 for(const rings of contours){
  for(const ring of rings){
   for(const p of ring)p.sub(centre).multiplyScalar(scale).round();
   // Drop curve samples that disappear below a thousandth of the
   // letter height, before triangulating the rounded contours.
   for(let i=ring.length-1;i>=0;i--){
    const a=ring.at(i-1),b=ring[i],c=ring[(i+1)%ring.length];
    const d=c.clone().sub(a);
    if(Math.abs(d.cross(b.clone().sub(a)))<=d.length())ring.splice(i,1);
   }
   assert(ring.length>=3);
  }
  const origin=positions.length/2;
  for(const face of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1))){
   for(const i of face)triangles.push(origin+i);
  }
  for(const p of rings.flat())positions.push(p.x,p.y);
 }
 assert(positions.every(Number.isSafeInteger));
 const width=Math.round(box.getSize(new T.Vector2()).x*scale);
 return {text,width,xy:positions,triangles};
}
const faces={windowSeats:title('WINDOW SEATS',685),pressure:title('PRESSURE',685),
 navigation:title('NAVIGATION',770),orbitalPlot:title('ORBITAL PLOT',685),
 tagReader:title('TAG READER',735)};
const file='src/walk/album-type.json',body=JSON.stringify(faces)+'\n';
if(process.argv.includes('--check'))assert.equal(readFileSync(file,'utf8').replaceAll('\r',''),body);
else writeFileSync(file,body);
