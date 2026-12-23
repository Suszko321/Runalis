const facets=Object.freeze({solidColors:true,eliteFacets:true});

// Sweep a tapered square section along a 3D stroke. Closed ends and
// different values on each face keep small details readable in pixel view.
// Both projections consume the same world-space paths, with no sprite mask.
export function eliteBrush(pass){
 const batch=pass.batch(facets);
 function face(a,b,c,d,color,shade,alpha){
  // A 5-bit palette per channel leaves UVs free for the pixel grain.
  const channel=n=>Math.min(31,Math.round((n&255)*shade/8));
  const pigment=channel(color>>16)*1024+channel(color>>8)*32+channel(color);
  batch.face(a,b,c,d,0,0,1,1,pigment,alpha);
 }
 return (a,b,r,s,color,alpha=1)=>{
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],flat=Math.hypot(x,y),length=Math.hypot(flat,z);
  if(length<.01||alpha<.015)return;
  const u=flat?-y/flat:1,v=flat?x/flat:0,i=-v*z/length,j=u*z/length,k=flat/length;
  const corner=(p,w,h)=>[p[0]+u*w+i*h,p[1]+v*w+j*h,p[2]+k*h];
  const A=corner(a,r,r),B=corner(a,-r,r),C=corner(a,-r,-r),D=corner(a,r,-r);
  const E=corner(b,s,s),F=corner(b,-s,s),G=corner(b,-s,-s),H=corner(b,s,-s);
  face(A,B,C,D,color,.59,alpha);
  face(D,C,G,H,color,.63,alpha);
  face(A,D,H,E,color,.8,alpha);
  face(B,F,G,C,color,.94,alpha);
  face(A,E,F,B,color,1.08,alpha);
  if(s)face(E,H,G,F,color,1.12,alpha);
 };
}

export function classicBrush(ctx,camera){
 return (a,b,r,s,color,alpha=1)=>{
  const x=Math.round(a[0]-camera.x),y=Math.round(a[1]-camera.y+13-a[2]*.78);
  const X=Math.round(b[0]-camera.x),Y=Math.round(b[1]-camera.y+13-b[2]*.78);
  const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
  ctx.globalAlpha=alpha;
  ctx.fillStyle='#'+color.toString(16).padStart(6,'0');
  for(let i=0;i<=n;i++){
   const t=i/n,w=Math.max(1,Math.round((r+(s-r)*t)*1.5));
   ctx.fillRect(Math.round(x+t*(X-x)-w/2),Math.round(y+t*(Y-y)-w/2),w,w);
  }
 };
}
