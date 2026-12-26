// Perspective pass for Runalis. The horizontal plane uses simulation x/y in
// pixels. Height z exists only in the renderer. Keep a real depth buffer so
// an arch, a hillside or a weapon can cross a silhouette at any camera yaw.
const sunlight=`
uniform vec2 centre;
uniform highp int sunPass;
vec2 lightPlane(vec3 p){
 return (p.xy-centre+vec2(.74,-.66)*p.z)/512.;
}
`;
const vertex=`${sunlight}
attribute vec3 point;
attribute vec2 uv;
attribute vec2 paint;
uniform vec3 eye;
uniform vec4 turn;
uniform vec2 lens;
varying vec2 tex;
varying vec3 place;
varying vec2 tint;
varying float distanceZ;
void main(){
 vec3 d=point-eye;
 float across=dot(d.xy,turn.xy), forward=dot(d.xy,vec2(turn.y,-turn.x));
 float depth=turn.z*forward-turn.w*d.z;
 // Three-pixel near plane, 12,003-pixel far plane. Include the corners
 // of the terrain patch in a diagonal view, even at maximum arm length.
 gl_Position=vec4(across*lens.x,(turn.z*d.z+turn.w*forward)*lens.y,depth*1.0005-6.0015,depth);
 if(sunPass==1)gl_Position=vec4(lightPlane(point),-point.z/512.,1.);
 tex=uv;place=point;tint=paint;distanceZ=depth;
}`;
const fragment=`
precision highp float;
${sunlight}
uniform sampler2D shadeMap;
uniform sampler2D atlas;
uniform int pigment;
uniform bool eyeEffects;
uniform sampler2D trail;
uniform sampler2D meadow;
uniform vec2 origin;
uniform vec3 mist;
uniform vec4 lights[5];
uniform float gloom;
uniform float reach;
uniform float cut;
uniform float foreground;
uniform float dialogue;
uniform vec3 eye;
uniform vec4 turn;
varying vec2 tex;
varying vec3 place;
varying vec2 tint;
varying float distanceZ;
void main(){
 // Thin out the caster's near-field glow without fading actors or scenery.
 float opacity=eyeEffects?smoothstep(9.,37.,distanceZ):1.;
 // Solid effect meshes carry RGB directly in the three material
 // channels. No image or transparency mask is projected onto them.
 if(pigment==2||pigment==3){
  // Snap grain and bevels to each moving facet, never to the screen.
  float code=floor(tint.x+.5);
  vec3 rgb=mod(floor(code/vec3(1024.,32.,1.)),32.)/31.;
  if(pigment==3){
   float falloff=1.-smoothstep(.08,1.,length(tex));
   gl_FragColor=vec4(mix(rgb,mist,smoothstep(155.,reach,distanceZ)),falloff*tint.y*opacity);
   return;
  }
  vec2 cell=floor(tex*vec2(7.,10.));
  float grain=fract((cell.x*13.+cell.y*31.+cell.x*cell.y*7.+mod(code,29.))/37.);
  float bevel=(cell.x<1. || cell.y>8.) ? .57 : (cell.x>5. || cell.y<1.) ? 1.14 : .88;
  vec3 ink=rgb*bevel*(grain<.24 ? .73 : grain>.84 ? 1.18 : 1.);
  gl_FragColor=vec4(mix(ink,mist,smoothstep(155.,reach,distanceZ)),tint.y*opacity);
  return;
 }
 if(pigment==1){
  gl_FragColor=vec4(mix(vec3(tex,tint.x),mist,smoothstep(130.,reach,distanceZ)),tint.y*opacity);
  return;
 }
 // Tree coverage is encoded as 2..3. Keep the shadow intact and use
 // one fixed 4x4 pixel mask across all faces. Overlapping leaves cannot
 // fill the gaps or write depth over the player through a faded trunk.
 if(tint.y>1.5 && tint.y<3. && sunPass!=1){
  if(tint.y<2.03)discard;
  vec2 p=mod(floor(gl_FragCoord.xy),4.);
  vec2 lo=mod(p,2.),hi=floor(p*.5);
  float a=mod(lo.x+lo.y,2.)*2.+lo.y;
  float b=mod(hi.x+hi.y,2.)*2.+hi.y;
  if((tint.y-2.)*16.<4.*a+b+.5)discard;
 }
 vec4 px=texture2D(atlas,tex);
 if(px.a<.12)discard;
 if(sunPass==1){
  if(px.a<.65||abs(tint.y)<.9)discard;
  gl_FragColor=vec4(1.);return;
 }
 // Billboard centres share one horizontal depth.
 if(dialogue>.5 && tint.y<0. && dot(place.xy-eye.xy,vec2(turn.y,-turn.x))<foreground)discard;
 if(tint.y< -1.1){
  if(dot(place.xy-eye.xy,vec2(turn.y,-turn.x))<foreground)discard;
 }else if(tint.y<0.0 && distanceZ<cut){
  vec2 local=place.xy-eye.xy;
  float dx=abs(dot(local,turn.xy));
  if(distanceZ<cut*.56 || dx<max(33.,distanceZ*.38))discard;
 }
 if(tint.x<0.){
  vec2 p=floor(place.xy);
  vec3 turf=texture2D(meadow,p/202.).rgb;
  float amount=texture2D(trail,(p-origin)/4096.).r;
  float wear=amount+.29*(turf.g-.23)+.22*(px.r-.38);
  float track=smoothstep(.23,.72,wear);
  px.rgb=mix(turf,px.rgb,track)*(.84+.16*abs(2.*track-1.));
 }
 // Light aerial perspective across the detailed foreground, then a
 // slower falloff for ridgelines. Use ground range so turning the camera
 // doesn't pull the same landmark in and out of mist at the screen edge.
 float fog=smoothstep(130.,reach,distanceZ);
 if(reach>2000.){
  float range=length(place.xy-eye.xy);
  fog=.30*smoothstep(240.,2130.,range)+.70*smoothstep(1550.,reach,range);
 }
 float pool=0.;
 for(int i=0;i<5;i++){
  vec3 delta=place-lights[i].xyz;
  pool+=lights[i].w*max(0.,1.-length(delta)/137.);
 }
 vec3 sun=mix(vec3(1.12,1.015,.92),vec3(.52,.56,.68),gloom);
 if(sunPass==2){
  vec2 coord=.5+.5*lightPlane(place);
  float edge=max(abs(coord.x-.5),abs(coord.y-.5));
  if(edge<.5){
   float shade=0.;
   for(int j=0;j<2;j++)for(int k=0;k<2;k++){
    vec2 shift=(vec2(float(j),float(k))-.5)/1024.;
    shade+=.25*step(texture2D(shadeMap,coord+shift).r,.5-place.z/1024.-.0024);
   }
   sun=mix(sun,vec3(.61,.65,.79),shade*(1.-smoothstep(.365,.5,edge)));
  }
 }

 vec3 c=px.rgb*(abs(tint.x)*sun+min(1.35,pool)*vec3(.67,.35,.14));
 if(tint.x>1.2)c=max(c,px.rgb);
 gl_FragColor=vec4(mix(c,mist,fog*.94),px.a*opacity*min(1.,abs(tint.y)));
}`;

function pipeline(gl){
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,size,offset] of [['point',3,0],['uv',2,12],['paint',2,20]]){
  const idx=gl.getAttribLocation(program,name);
  gl.vertexAttribPointer(idx,size,gl.FLOAT,false,28,offset);
  gl.enableVertexAttribArray(idx);
 }
 const uniforms={};
 for(const name of ['eye','turn','lens','mist','lights[0]','gloom','reach','cut','foreground','dialogue','centre','sunPass','eyeEffects','pigment','shadeMap','trail','meadow','origin'])uniforms[name]=gl.getUniformLocation(program,name);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 return uniforms;
}

// Batch all triangles for a source bitmap together. The only texture that
// changes each frame is the packed sheet of live actor and effect poses.
class Batch{
 constructor(gl,image,tile){
  this.image=image;
  this.texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,this.texture);
  const wrap=tile?gl.REPEAT:gl.CLAMP_TO_EDGE;
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,wrap);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
  if(image.solidColors){
   this.effects=true;
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  this.data=new Float32Array(42*32);
  this.used=0;
 }
 face(a,b,c,d,u,v,r,t,light=1,alpha=1){
  if(this.used+42>this.data.length){
   const next=new Float32Array(this.data.length*2);next.set(this.data);this.data=next;
  }
  this.vertex(a,u,v,light,alpha);this.vertex(b,r,v,light,alpha);this.vertex(c,r,t,light,alpha);
  this.vertex(a,u,v,light,alpha);this.vertex(c,r,t,light,alpha);this.vertex(d,u,t,light,alpha);
 }
 vertex(p,u,v,l,alpha){
  const a=this.data,i=this.used;
  a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];a[i+3]=u;a[i+4]=v;a[i+5]=l;a[i+6]=alpha;
  this.used+=7;
 }
}

// One local orthographic depth map. The moving sun footprint follows the
// player in whole texels to avoid shimmering on stationary stonework.
function createSunMap(gl){
 if(!gl.getExtension('WEBGL_depth_texture'))return null;
 const target=gl.createFramebuffer(),map=gl.createTexture();
 gl.bindFramebuffer(gl.FRAMEBUFFER,target);
 gl.bindTexture(gl.TEXTURE_2D,map);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT,1024,1024,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_SHORT,null);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
 const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.bindTexture(gl.TEXTURE_2D,null);
 if(!ok){gl.deleteFramebuffer(target);gl.deleteTexture(map);return null;}
 return {target,map};
}

// Wrap the painted panorama in its original direction. Crossfade a short
// overlap once so cloud banks and birds aren't mirrored at east and west.
function skyBand(image){
 const overlap=Math.round(image.width*.12);
 const strip=document.createElement('canvas');
 strip.width=image.width-overlap;strip.height=image.height;
 const ctx=strip.getContext('2d');
 ctx.drawImage(image,-strip.width,0);
 const fade=ctx.createLinearGradient(0,0,overlap,0);
 fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent');
 ctx.globalCompositeOperation='destination-in';
 ctx.fillStyle=fade;ctx.fillRect(0,0,strip.width,strip.height);
 ctx.globalCompositeOperation='destination-over';
 ctx.drawImage(image,0,0);
 return strip;
}

export function createPerspectiveSurface(){
 let painting,skyline;
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:true,premultipliedAlpha:true});
 if(!gl)return null;
 const uniforms=pipeline(gl),batches=new Map(),sun=createSunMap(gl);
 gl.uniform1i(uniforms.shadeMap,1);
 gl.uniform1i(uniforms.trail,2);gl.uniform1i(uniforms.meadow,3);
 const trail=gl.createTexture();
 let lastRoads=null;
 function paths(m,grass){
  if(lastRoads===m.roads)return;
  lastRoads=m.roads;
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,trail);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,128,128,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,m.roads);
  gl.uniform2f(uniforms.origin,m.x*32-2048,m.y*32-2048);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,grass.texture);gl.activeTexture(gl.TEXTURE0);
 }
 let lost=false;
 canvas.onwebglcontextlost=e=>{e.preventDefault();lost=true;};
 function batch(image,repeat=false){
  if(!image)return null;
  if(!batches.has(image)){
   let source=image;
   if(repeat&&((image.width&(image.width-1))||(image.height&(image.height-1)))){
    source=document.createElement('canvas');source.width=source.height=256;
    source.getContext('2d').drawImage(image,0,0,256,256);
   }
   batches.set(image,new Batch(gl,source,repeat));
  }
  return batches.get(image);
 }
 function finish(ctx,camera,lights,dynamic,sky){
  const {width:w,height:h}=ctx.canvas;
  const bw=Math.min(w,Math.max(520,Math.min(1440,Math.round(840*w/h)))),bh=Math.round(bw*h/w);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  gl.viewport(0,0,bw,bh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const c=camera,u=uniforms;
  gl.uniform3f(u.eye,c.x,c.y,c.z);
  gl.uniform4f(u.turn,c.cos,c.sin,c.cp,c.sp);
  gl.uniform2f(u.lens,2*c.f/w,2*c.f/h);
  if(c.court)gl.uniform3f(u.mist,.094,.047,.092);
  else if(c.indoor)gl.uniform3f(u.mist,.055,.061,.092);
  else gl.uniform3f(u.mist,.43,.465,.55);
  gl.uniform1f(u.gloom,c.indoor ? .85 : .13);
  gl.uniform1f(u.reach,c.court?1010:c.indoor?775:c.reach||1800);
  gl.uniform1f(u.dialogue,c.blend||0);
  gl.uniform1f(u.cut,c.cut);gl.uniform1f(u.foreground,c.foreground);
  gl.uniform4fv(u['lights[0]'],lights);
  gl.uniform2f(u.centre,Math.round(c.x+260*c.sin),Math.round(c.y-260*c.cos));
  // Draw the contact shadows and other alpha poses after opaque surfaces,
  // even when those surfaces decoded a frame later.
  const sheet=batches.get(dynamic);
  if(sheet){batches.delete(dynamic);batches.set(dynamic,sheet);}
  const cast=sun&&!c.indoor;
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
  if(cast){
   gl.bindFramebuffer(gl.FRAMEBUFFER,sun.target);
   gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);
   gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1,1);
   gl.uniform1i(u.sunPass,1);
   paint(true);
   gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
   gl.viewport(0,0,bw,bh);
   gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,sun.map);gl.activeTexture(gl.TEXTURE0);
  }
  gl.uniform1i(u.sunPass,cast?2:0);
  paint(false);
  // Spell facets test against the world and characters, without writing
  // opaque depth into a translucent shield or covering a second spell.
  gl.depthMask(false);
  paint(false,true);
  gl.depthMask(true);
  function paint(depthOnly,effects=false){
   gl.uniform1i(u.eyeEffects,c.firstPerson&&effects?1:0);
   for(const [source,b] of batches){
   if(!b.used||!!b.effects!==effects)continue;
   gl.uniform1i(u.pigment,source.eliteAura?3:source.eliteFacets?2:source.solidColors?1:0);
   gl.bindTexture(gl.TEXTURE_2D,b.texture);
   if((source===dynamic||b.livePoses)&&(!cast||depthOnly||effects))gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
   gl.bufferData(gl.ARRAY_BUFFER,b.data.subarray(0,b.used),gl.DYNAMIC_DRAW);
   gl.drawArrays(gl.TRIANGLES,0,b.used/7);
   if(!depthOnly)b.used=0;
   }
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.fillStyle=c.indoor?'#15131a':'#63748b';ctx.fillRect(0,0,w,h);
  if(!c.indoor&&sky){
   const horizon=h*.5-c.f*c.sp/c.cp;
   // A wider upward look can reveal the edge of the short sky panorama.
   // Keep the skyline on the horizon and its horizontal bearing fixed.
   if(painting!==sky){skyline=skyBand(sky);painting=sky;}
   const band=Math.round(.84*c.f),sw=Math.round(Math.PI*c.f);
   const sh=Math.max(band,Math.ceil(horizon/.92));
   const y=Math.round(horizon-sh*.92);
   // Extend the lower treeline under distant edges and outside the map.
   // A perspective floor approaches this horizon at infinite distance.
   const lower=ctx.createLinearGradient(0,y+sh-1,0,Math.max(h+1,y+sh+1));
   lower.addColorStop(0,'#2b3b51');lower.addColorStop(1,'#667789');
   ctx.fillStyle=lower;ctx.fillRect(0,y+sh-1,w,h);
   const x=Math.round(w/2-(c.yaw/Math.PI+.5)*sw);
   for(let i=Math.floor(-x/sw);i*sw+x<w;i++){
    ctx.drawImage(skyline,x+i*sw,y,sw,sh);
   }
  }
  ctx.drawImage(canvas,0,0,w,h);ctx.restore();
 }
 function release(source){
  const item=batches.get(source);
  if(item){gl.deleteTexture(item.texture);batches.delete(source);}
 }
 return {batch,finish,paths,release,get lost(){return lost;},destroy(){batches.clear();gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}
