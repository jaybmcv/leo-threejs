// A pixel-size rejection is safe only if we know where the samples are.
// Cover just the four little squares in each pixel of an RGBA8 MSAA target.
// Require full coverage after resolve across the entire tile. Try both y
// directions, since translation layers can flip the pattern. One startup
// probe, no copies or readbacks from the walk itself.
export function sampleOrder(gl){
 const size=16,frames=[],buffers=[],shaders=[],program=gl.createProgram();
 const get=k=>gl.getParameter(k);
 const saved=[get(gl.READ_FRAMEBUFFER_BINDING),get(gl.DRAW_FRAMEBUFFER_BINDING),get(gl.RENDERBUFFER_BINDING),get(gl.CURRENT_PROGRAM)];
 const viewport=get(gl.VIEWPORT),mask=get(gl.COLOR_WRITEMASK);
 const caps=[gl.BLEND,gl.CULL_FACE,gl.SCISSOR_TEST,gl.DEPTH_TEST,gl.STENCIL_TEST,gl.SAMPLE_COVERAGE,gl.SAMPLE_ALPHA_TO_COVERAGE,gl.RASTERIZER_DISCARD].filter(k=>gl.isEnabled(k));
 try{
  for(const cap of caps)gl.disable(cap);
  gl.colorMask(true,true,true,true);
  gl.viewport(0,0,size,size);
  for(const samples of [4,0]){
   const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();frames.push(fb);buffers.push(rb);
   gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindRenderbuffer(gl.RENDERBUFFER,rb);
   gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,size,size);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE||get(gl.SAMPLES)!==samples)return 0;
  }
  function shader(type,src){
   const s=gl.createShader(type);shaders.push(s);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`
   uniform int flip;
   void main(){
    int v=gl_VertexID;
    int sampleIndex=(v/6)%4;
    int column=(sampleIndex*2+1)%5;
    float x=float(column)*.25+.125;
    float y=float(sampleIndex)*.25+.125;
    vec2 center=vec2(float((v/24)%16)+x,float(v/384)+(flip==0?y:1.-y));
    const int corners[6]=int[6](0,1,2,2,1,3);
    int c=corners[v%6];
    vec2 offset=vec2(float(c%2),float(c/2))-.5;
    gl_Position=vec4((center+offset/32.)/8.-1.,0.,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,'precision highp float; out vec4 pixel; void main(){pixel=vec4(1.);}');
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return 0;
  gl.useProgram(program);
  const pixels=new Uint8Array(4*size*size);
  for(const flip of [0,1]){
   gl.bindFramebuffer(gl.FRAMEBUFFER,frames[0]);
   gl.clearBufferfv(gl.COLOR,0,new Float32Array(4));gl.uniform1i(gl.getUniformLocation(program,'flip'),flip);
   gl.drawArrays(gl.TRIANGLES,0,24*size*size);
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frames[1]);
   gl.blitFramebuffer(0,0,size,size,0,0,size,size,gl.COLOR_BUFFER_BIT,gl.NEAREST);
   gl.bindFramebuffer(gl.READ_FRAMEBUFFER,frames[1]);gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   if(pixels.every(x=>x===255))return flip?-1:1;
  }
  return 0;
 }finally{
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,saved[0]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,saved[1]);gl.bindRenderbuffer(gl.RENDERBUFFER,saved[2]);gl.useProgram(saved[3]);
  gl.viewport(...viewport);gl.colorMask(...mask);for(const cap of caps)gl.enable(cap);
  for(const fb of frames)gl.deleteFramebuffer(fb);for(const rb of buffers)gl.deleteRenderbuffer(rb);
  for(const s of shaders)gl.deleteShader(s);gl.deleteProgram(program);
 }
}
