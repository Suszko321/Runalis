// Shared contours in tile coordinates. The old coastline ended at x=2860.
export const riftAxis=y=>2920+12*Math.sin(y*.023)+5*Math.sin(y*.061)+1.3*Math.sin(y*.31);
export const riftRadius=y=>12+1.5*Math.sin(y*.089)+.65*Math.cos(y*.49);
export function southCoast(x){
 const west=795+Math.sin(x*.008)*27+Math.sin(x*.025)*10;
 if(x<=2880)return west;
 const east=842+28*Math.sin(x*.012)+14*Math.cos(x*.04)+5*Math.sin(x*.13);
 return west+(east-west)*Math.min(1,(x-2880)/60);
}
export const valleyRiver=y=>3880-y*.41+64*Math.sin(y*.021)+16*Math.cos(y*.053);
export const riverRadius=y=>9+3*Math.cos(y*.037)+Math.max(0,y-770)*.24;
export const fordRows=[165,399,687];
export const fordAt=y=>fordRows.some(row=>Math.abs(row-y)<4);
export const ridges=[
 [3160,105,174,48],[3480,178,105,32],[3250,330,189,39],[3130,579,97,27],
 [3380,680,85,29],[4040,94,96,29],[4410,164,192,53],[4090,337,164,36],
 [4510,470,122,49],[3920,575,121,30],[4210,692,210,44],[4550,751,71,23]
];
export function ridgeDistance(x,y){
 let best=9;
 for(const [cx,cy,w,h] of ridges){
  const dx=x-cx;
  if(Math.abs(dx)>w*2)continue;
  best=Math.min(best,(dx/w)**2+((y-cy+dx*.24+5*Math.sin(x*.08))/h)**2);
 }
 return best;
}
export function valleyColor(x,y){
 const bank=Math.abs(x-valleyRiver(y))-riverRadius(y);
 if(bank<2||southCoast(x)-y<2)return '#b3a070';
 if(bank<7)return '#788956';
 const d=ridgeDistance(x,y);
 if(d<1.8)return '#425940';
 if(d<3)return '#586740';
 return Math.sin(x*.052+y*.074)+Math.cos(y*.12-x*.031)>.4?'#858749':'#79834a';
}
export function easternTile(t,x,y,width){
 const offset=x-riftAxis(y),edge=Math.abs(offset)-riftRadius(y);
 if(edge<0)return {...t,biome:'cliff',passable:false,rift:true};
 const shore=southCoast(x)-y;
 if(shore<0||x>=width-2)return {...t,biome:'water',passable:false,coast:true};
 if(y<2)return {...t,biome:'cliff',passable:false};
 if(edge<22)return {...t,scorch:edge};
 if(offset<0)return t;
 const bank=Math.abs(x-valleyRiver(y))-riverRadius(y);
 if(bank<0)return fordAt(y)?{...t,biome:'path',ford:true}:{...t,biome:'water',passable:false,riverId:'valley'};
 const d=ridgeDistance(x,y);
 if(d<.46)return {...t,biome:'cliff',passable:false,ridge:true,elevation:3};
 return {...t,grove:d<2.4,bank:Math.min(bank,shore),elevation:d<1.4?1:0};
}
