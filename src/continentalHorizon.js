// The near square and the outer mesh share an eight-tile world grid.
// A change of bearing never needs to page in another sector of terrain.
import {terrainVertex} from './surfaceElevation.js';
import {TILE} from './data.js';

export const horizonStep=8;
export const nearRadius=64;
export const horizonReach=192*TILE;

export function horizonPatch(w,x,y){
 const sample=w.continentRuntime.terrain.sample,step=horizonStep;
 const height=(i,j)=>terrainVertex(w,i,j,false,sample);
 const radius=horizonReach/TILE+step*2,faces=[];
 const left=x-nearRadius,right=x+nearRadius,top=y-nearRadius,bottom=y+nearRadius;
 const at=(i,j)=>[i*TILE,j*TILE,height(i,j)];
 for(let j=Math.max(0,y-radius);j<Math.min(y+radius,w.height);j+=step){
  for(let i=Math.max(0,x-radius);i<Math.min(x+radius,w.width);i+=step){
   const across=i>=left&&i<right,along=j>=top&&j<bottom;
   if(across&&along)continue;
   const end=Math.min(w.width,i+step),base=Math.min(w.height,j+step);
   const A=at(i,j),B=at(end,j),C=at(end,base),D=at(i,base);
   const low=Math.min(A[2],B[2],C[2],D[2]),high=Math.max(A[2],B[2],C[2],D[2]);
   const key=high===-23&&low===-23?'river':high-low>81||low< -60?'crag':'heath';
   const light=Math.max(.57,Math.min(1.15,.91+(A[2]+B[2]-C[2]-D[2])*.0013));
   const emit=(a,b,c,d)=>faces.push({a,b,c,d,key,light,x:(i+end)*16,y:(j+base)*16});
   // Split just the innermost course into strips. All 32-pixel vertices
   // on its inner edge must meet the exact ground, even on a ravine lip.
   const v=along&&(end===left||i===right),h=across&&(base===top||j===bottom);
   if(!v&&!h){emit(A,B,C,D);continue;}
   const blend=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
   let a=A,b=v?B:D;
   const n=v?base-j:end-i;
   for(let k=1;k<=n;k++){
    const d=v?i===right?at(i,j+k):blend(A,D,k/n):j===bottom?at(i+k,j):blend(A,B,k/n);
    const c=v?end===left?at(end,j+k):blend(B,C,k/n):base===top?at(i+k,base):blend(D,C,k/n);
    if(v)emit(a,b,c,d);else emit(a,d,c,b);
    a=d;b=c;
   }
  }
 }
 return faces;
}

export function drawHorizon(faces,visible,texture){
 for(const {x,y,a,b,c,d,key,light} of faces){
  if(!visible(x,y,192))continue;
  texture(key)?.face(a,b,c,d,a[0]/202,a[1]/202,c[0]/202,c[1]/202,light);
 }
}
