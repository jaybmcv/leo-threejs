import * as T from 'three';

// Main opaque desktop pass only. Keep local coordinates intact, including
// Three's inverse-transpose normal matrix for non-uniformly scaled furniture.
export const POSE_SLOTS=12;
export const poseMaterial=m=>(m?.constructor===T.MeshBasicMaterial||m?.constructor===T.MeshStandardMaterial)&&
 (m.onBeforeCompile===T.Material.prototype.onBeforeCompile||m.onBeforeCompile.poseMatrices===true||m.onBeforeCompile?.shipPlateOffsets===true&&m.onBeforeCompile.solidPlateWitness===true)&&!m.transparent&&!m.wireframe&&!m.displacementMap&&!m.transmission&&!m.clippingPlanes&&!m.stencilWrite&&m.normalMapType!==T.ObjectSpaceNormalMap&&!m.defines?.USE_INSTANCING;
export function packetPoses(){
 const model=new Float32Array(POSE_SLOTS*16),view=new Float32Array(POSE_SLOTS*16),norm=new Float32Array(POSE_SLOTS*9),mv=new T.Matrix4(),nm=new T.Matrix3();
 return {set(i,o,c){o.matrixWorld.toArray(model,i*16);mv.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld).toArray(view,i*16);nm.getNormalMatrix(mv).toArray(norm,i*9);},
 shader(s){s.uniforms.deckModel={value:model};s.uniforms.deckView={value:view};s.uniforms.deckNormal={value:norm};
 s.vertexShader='uniform highp mat4 deckModel['+POSE_SLOTS+'],deckView['+POSE_SLOTS+'];\nuniform highp mat3 deckNormal['+POSE_SLOTS+'];\n#define modelMatrix deckModel[gl_DrawID]\n#define modelViewMatrix deckView[gl_DrawID]\n#define normalMatrix deckNormal[gl_DrawID]\n'+s.vertexShader;},
 upload(u,gl){u.setValue(gl,'deckModel',model);u.setValue(gl,'deckView',view);u.setValue(gl,'deckNormal',norm);}};
}
