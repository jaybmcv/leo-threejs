// Guard the ship fixture against the original ride and the water level.
// Check the home, the closest shell intersection and the shared chart.
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {MeshBasicMaterial,CanvasTexture} from 'three';
import {BALL} from '../src/walk/hamster-ball.js';
import {rideBerth,berthPrint} from '../src/walk/ride-berth.js';

const c=createCanvas(2048,2048),g=c.getContext('2d');
g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
berthPrint(g);
for(const [x,y] of [[2031,2034],[60,1882]])
 assert.deepEqual([...g.getImageData(x,y,1,1).data],[255,255,255,255],'chart swatch');
const kit=new MeshBasicMaterial({map:new CanvasTexture(c)});
const berth=rideBerth(kit),p=berth.geometry.attributes.position;
const [x,y,z]=BALL.home,floor=y+.08,water=y+.30;
assert.ok(berth.userData.noCollide&&berth.userData.renderOnly);
assert.equal(berth.material,kit);
const tri=berth.geometry.index,at=i=>tri.getX(i);
function distance(i,j,weight){
 const u=1-weight,X=u*p.getX(i)+weight*p.getX(j)-x,
       Y=u*p.getY(i)+weight*p.getY(j)-floor-BALL.radius,
       Z=u*p.getZ(i)+weight*p.getZ(j)-z;
 return Math.hypot(X,Y,Z)-BALL.radius;
}
let margin=Infinity;
for(let i=0;i<p.count;i++){
 assert.ok(p.getY(i)>water&&p.getY(i)<water+.18,'tease out of water, clear of walkway');
}
for(let i=0;i<tri.count;i+=3)for(let k=0;k<3;k++){
 const a=at(i+k),b=at(i+(k+1)%3);
 for(let j=0;j<=12;j++)margin=Math.min(margin,distance(a,b,j/12));
}
assert.ok(margin>.022,'shell conflict');
console.log('Roll • markup above water, single chart, no collision,',tri.count/3,'triangles,',(margin*1000).toFixed(1),'mm edge clearance');