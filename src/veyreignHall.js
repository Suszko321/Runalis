// Physical dressing is shared by the renderer and local navigation. Keep
// the central lanes and both approaches to each seal unobstructed.
const halls=new WeakMap();
export function courtFittings(w){
 if(!w.dungeonState?.veyreign||!w.rooms)return [];
 const prior=halls.get(w);
 if(prior?.rooms===w.rooms&&prior.floor===w.floor)return prior.items;
 const items=[];
 for(const r of w.rooms){
  const L=r.x*32,T=r.y*32,R=L+r.w*32,B=T+r.h*32;
  if(r.id==='boss')items.push({x:r.cx*32,y:r.cy*32-220,kind:'throne',shape:[72,42]});
  for(const side of [-1,1]){
   const x=side<0?L+80:R-80;
   // Reuse the four authored corner placements. The banquet seating is
   // split in two, leaving a gap in front of side passages.
   for(const y of [T+80,B-80]){
    const kind=['','feast','tomb','bell','relic','pillar'][w.floor];
    items.push({x,y,side,kind,shape:[[0,0],[39,65],[23,47],19,19,19][w.floor]});
   }
  }
 }
 for(const o of w.objects||[])if(o.veyreignSeal)items.push({x:o.x,y:o.y,kind:'seal',id:o.veyreignSeal,shape:18});
 halls.set(w,{rooms:w.rooms,floor:w.floor,items});
 return items;
}
