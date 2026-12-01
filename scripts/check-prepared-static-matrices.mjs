import assert from 'node:assert/strict';
import * as T from 'three';
import {rememberPreparedStatic,settlePreparedStatic} from '../src/v2/prepared-static.js';

// The prepared statics' matrix pass (src/v2/prepared-static.js) keeps every world matrix three would compute, frame after
// frame, while it skips unchanged nodes: auto-updating ones by their transform, and (handSet) nodes with hand-set
// matrices by their matrix. Each case runs the pass on a scene and compares every world matrix with a plain copy updated
// by three alone.
let checks=0;const pass=name=>{checks++;console.log('PASS '+name);};
function build(handSet){
 const scene=new T.Scene(),band=new T.Group(),root=new T.Group(),live=new T.Group();band.name='Walk_band_3';scene.add(band,live);band.add(root);
 // fixed contents (settled), a live branch with an auto-updating node, a hand-set node with a child, a hand-set leaf
 const fixed=new T.Mesh();fixed.position.set(1,2,3);root.add(fixed);
 const mover=new T.Group();mover.position.set(0,1,0);mover.userData.keepLive=true;root.add(mover);
 const hand=new T.Group();hand.matrixAutoUpdate=false;hand.matrix.makeTranslation(2,0,0);mover.add(hand);
 const kid=new T.Mesh();kid.position.set(0,0,1);hand.add(kid);
 const leaf=new T.Mesh();leaf.matrixAutoUpdate=false;leaf.matrix.makeRotationY(.5);mover.add(leaf);
 const outside=new T.Group();outside.matrixAutoUpdate=false;outside.matrix.makeScale(2,2,2);live.add(outside);
 const ship={root:scene,v2PreparedBake:{bands:new Map([[3,band]])},liveDraws:live};
 rememberPreparedStatic(ship);settlePreparedStatic(ship,{handSet});
 return {scene,band,mover,hand,kid,leaf,outside,fixed};
}
// The same scene without the pass: three's own update, forced (what three does each frame under auto-updating parents).
const reference=a=>{const copy=a.scene.clone(true);copy.traverse(o=>{delete o.updateMatrixWorld;});copy.updateMatrixWorld(true);return copy;};
const same=(a,label)=>{const ref=reference(a),mine=[],theirs=[];a.scene.traverse(o=>mine.push(o));ref.traverse(o=>theirs.push(o));
 assert.equal(mine.length,theirs.length);for(let i=0;i<mine.length;i++)assert(mine[i].matrixWorld.equals(theirs[i].matrixWorld),label+': '+(mine[i].name||mine[i].type)+' world matrix differs');};
const frame=a=>a.scene.updateMatrixWorld();

for(const handSet of [true,false]){
 const a=build(handSet),tag=handSet?'checked':'forced';
 frame(a);same(a,tag+' first frame');frame(a);same(a,tag+' unchanged frame');
 // a hand-set matrix changed in place, without matrixWorldNeedsUpdate: caught by its own matrix
 a.hand.matrix.makeTranslation(5,0,0);frame(a);same(a,tag+' hand-set matrix changed in place');
 a.leaf.matrix.makeRotationY(1.2);frame(a);same(a,tag+' hand-set leaf changed');
 // the auto-updating parent moves: every hand-set child below recomputes
 a.mover.position.x=4;frame(a);same(a,tag+' parent moved');frame(a);same(a,tag+' still after the move');
 // a child of the hand-set node moves on its own
 a.kid.position.z=3;frame(a);same(a,tag+' child of a hand-set node moved');
 // hidden, changed while hidden, shown again: caught up
 a.hand.visible=false;frame(a);a.hand.matrix.makeTranslation(-1,0,2);a.mover.position.y=2;frame(a);a.hand.visible=true;frame(a);same(a,tag+' changed while hidden');
 // moved to another parent
 a.outside.add(a.leaf);frame(a);same(a,tag+' moved to another parent');
 // a hand-set node outside the bands (under the live root)
 a.outside.matrix.makeScale(3,3,3);frame(a);same(a,tag+' hand-set node in the live root changed');
 pass('world matrices as three computes them ('+tag+' hand-set nodes): unchanged, changed in place, parent moved, child moved, hidden, reparented');
}
// The check skips: an unchanged hand-set node is not recomputed (its world matrix object is not rewritten).
{
 const a=build(true);frame(a);frame(a);let writes=0;const m=a.hand.matrixWorld,copy=m.multiplyMatrices.bind(m);m.multiplyMatrices=(x,y)=>{writes++;return copy(x,y);};
 frame(a);frame(a);assert.equal(writes,0,'an unchanged hand-set node keeps its world matrix');
 a.hand.matrix.makeTranslation(7,0,0);frame(a);assert.equal(writes,1,'a changed one recomputes once');
 const b=build(false);frame(b);let forced=0;const n=b.hand.matrixWorld,c2=n.multiplyMatrices.bind(n);n.multiplyMatrices=(x,y)=>{forced++;return c2(x,y);};frame(b);frame(b);assert.equal(forced,2,'without the check, recomputed every frame');
 pass('an unchanged hand-set node is skipped; a changed one recomputes; without the check every frame recomputes');
}
console.log(`prepared static matrices: ${checks} checks passed`);
