import assert from 'node:assert/strict';
import * as T from 'three';
import {createCanvas} from '@napi-rs/canvas';
import {cabinPrivacy} from '../src/v2/cabin-privacy.js';
import {addressCabins} from '../src/walk/cabin-addresses.js';
import {fitCabinInstruments} from '../src/walk/cabin-instruments.js';

globalThis.document={createElement:()=>createCanvas(1,1)};

function exerciseInstruments(){
 const rows=[];
 for(const hand of [1,-1])for(const size of ['single','twin']){
  const template=size+'-'+hand+'-atrium';
  const obj=new T.InstancedMesh(new T.BoxGeometry(.025,.42,.72),new T.MeshBasicMaterial(),2);
  obj.name='Cabin_v2_fit_Residential_cabin_screen';
  const all=[new T.Matrix4(),new T.Matrix4().makeTranslation(60,0,0)];
  obj.userData={template,cabins:true,near:{all}};
  // A phone visitor can already be in a cabin during the last slice.
  obj.count=1;
  rows.push(obj);
 }
 const art=rows[0].clone(),other=rows[0].clone();
 art.material=new T.MeshBasicMaterial({map:new T.Texture()});
 other.name='Cabin_v2_fit_Residential_oak';
 art.userData=other.userData=rows[0].userData;
 const original=art.geometry;
 for(const phone of [false,true]){
  const members=rows.map(o=>{const a=o.clone();a.userData=o.userData;return a});
  fitCabinInstruments([...members,art,other],phone);
  const mat=members[0].material;
  assert.equal(mat.map.image.width,phone?512:1536);
  for(const o of members){
   assert.equal(o.material,mat);
   assert.equal(o.count,1);
   assert(o.boundingBox.max.x>58);
   const g=o.geometry,twin=o.userData.template.startsWith('twin');
   const sign=o.userData.template.includes('--')?-1:1;
   assert(g.index.count/3<=48);
   const {position:a,uv,normal}=g.attributes;
   for(let j=0;j<a.count;j++){
    assert(Math.abs(a.getX(j))>.5,'no fitting in the centre aisle');
    assert(sign*a.getZ(j)<-1.48,'all plates at their mounts');
    assert(a.getY(j)>1.1&&a.getY(j)<2.06);
    assert(!(!twin&&a.getX(j)>0),'no absent bed');
    for(const t of [uv.getX(j),uv.getY(j)])assert(t>0&&t<1);
   }
   for(let j=0;j<a.count;j+=4){
    if(uv.getX(j)===uv.getX(j+1))continue;
    // A reader on either hand sees the drawing right way up.
    const right=new T.Vector3().fromBufferAttribute(a,j+1).sub(new T.Vector3().fromBufferAttribute(a,j));
    const towards=new T.Vector3().fromBufferAttribute(normal,j);
    assert(right.cross(new T.Vector3(0,1,0)).dot(towards)>0);
   }
  }
  assert.equal(new Set(members.map(m=>m.geometry)).size,4);
  for(const o of [art,other])assert.equal(o.geometry,original);
 }
}
exerciseInstruments();
console.log('The desk and both berths face the reader in each cabin hand');

// Follow the visible room band through a stair landing. Never change
// the separate span of the transparent glass or its paired leaves.
const doors=cabinPrivacy({inside:new T.Group()},new T.Scene(),[],()=>new T.Group());
const glass=new T.Mesh();
glass.userData.y=4;
doors.root.add(glass);
addressCabins(doors.root,[0,4,8].map((y,i)=>({
 id:'N02-10'+i,side:1,y,matrix:new T.Matrix4().makeTranslation(0,y,0).toArray()
})));
for(const [y,visible] of [[0,[0]],[2,[0,4]],[4,[4]],[5.7,[4,8]],[8,[8]]]){
 const seen=[];
 doors.update(new T.Vector3(0,y,0),null,(lo,hi,p)=>{
  seen.push(hi-3.5);
  assert(Math.abs(hi-lo-3.64)<1e-6);
  return lo<p+3.49&&hi>p-.49;
 });
 assert.deepEqual(seen,[0,4,8]);
 assert.deepEqual(doors.root.children.filter(t=>t.userData.fixedTrack&&t.visible).map(t=>t.userData.y),visible);
 assert(glass.visible);
}
