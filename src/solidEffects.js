// Animated pixel rows are modelling input only. Convert occupied colour
// runs into closed prisms with independent position, thickness and normals.
// The WebGL batch carries vertex colours, never the source artwork.
const colors=Object.freeze({solidColors:true});
export function solids(pass){
 const mesh=pass.batch(colors);
 mesh.effects=true;
 function box(x,y,z,width,depth,height,cos,sin,r,g,b,opacity,tilt=0){
  const u=cos*width*.5,v=sin*width*.5,l=sin*depth*.5,m=cos*depth*.5;
  const h=height*.5,lo=z-h,hi=z+h;
  const A=[x-u+l,y-v-m,hi-tilt],B=[x+u+l,y+v-m,hi+tilt];
  const C=[x+u-l,y+v+m,hi+tilt],D=[x-u-l,y-v+m,hi-tilt];
  const a=[A[0],A[1],lo-tilt],e=[B[0],B[1],lo+tilt];
  const f=[C[0],C[1],lo+tilt],k=[D[0],D[1],lo-tilt];
  // Keeled underside, contrasting flanks, and a bright upper face.
  const alpha=Math.min(.95,opacity);
  mesh.face(a,e,f,k,r*.55,g*.55,r*.55,g*.55,b*.55,alpha*.55);
  mesh.face(A,B,e,a,r*.74,g*.74,r*.74,g*.74,b*.74,alpha*.71);
  mesh.face(B,C,f,e,r*.85,g*.85,r*.85,g*.85,b*.85,alpha*.79);
  mesh.face(D,A,a,k,r*.67,g*.67,r*.67,g*.67,b*.67,alpha*.74);
  mesh.face(C,D,k,f,r,g,r,g,b,alpha*.76);
  mesh.face(A,B,C,D,r*1.08,g*1.08,r*1.08,g*1.08,b*1.08,alpha);
 }
 return box;
}

// Join adjacent shades without joining empty spaces between sparks. The
// longest run controls how closely a long stroke follows the terrain.
export function colorRuns(ctx,n,maxLength,visit){
 const pixels=ctx.getImageData(0,0,n,n).data;
 for(let j=0;j<n;j++){
  for(let i=0;i<n;){
   const start=i++,a=(j*n+start)*4,opacity=pixels[a+3];
   if(opacity<21)continue;
   const r=pixels[a],g=pixels[a+1],b=pixels[a+2];
   for(;i<n&&i-start<maxLength;i++){
    const k=(j*n+i)*4;
    if(Math.abs(pixels[k+3]-opacity)>23||pixels[k+3]<21||
       Math.abs(pixels[k]-r)+Math.abs(pixels[k+1]-g)+Math.abs(pixels[k+2]-b)>49)break;
   }
   visit((start+i-n)*.5,j+.5-n*.5,i-start,r/255,g/255,b/255,opacity/255);
  }
 }
}

export function terrainEffects(pass,world,ctx,p,radius,floor,n){
 const solid=solids(pass),unit=2*radius/n;
 colorRuns(ctx,n,8,(u,v,len,r,g,b,a)=>{
  const x=p.x+u*unit,y=p.y+v*unit,half=len*unit*.5;
  const l=floor(world,x-half,y),h=floor(world,x+half,y);
  const height=1.2+Math.min(5,a*4.5);
  solid(x,y,(l+h+height)*.5+.7,len*unit,unit,height,1,0,r,g,b,a*.76,(h-l)*.5);
 });
}
