import assert from 'node:assert/strict';
import {createDungeonWorld,restoreDungeonFromSaveState,sanitizeDungeonSaveState} from '../src/dungeonSystem.js';

const signature=w=>w.tiles.map(row=>row.map(t=>t.passable===false||t.biome==='wall'?'#':'.').join('')).join('\n');
function checkRoute(w,key){
 const W=w.width,H=w.height;
 const start=Math.floor(w.spawn.x/32)+Math.floor(w.spawn.y/32)*W;
 const seen=new Set([start]);
 for(const at of seen){
  for(const dest of [at+1,at-1,at+W,at-W]){
   if(dest<0||dest>=W*H||seen.has(dest)||Math.abs(dest%W-at%W)>1)continue;
   const t=w.tiles[Math.floor(dest/W)][dest%W];
   if(t?.biome!=='wall'&&t?.passable!==false)seen.add(dest);
  }
 }
 for(const room of w.rooms.filter(r=>r.role==='boss'||r.role==='floorExit')){
  const x=Math.floor(room.cx??room.x+room.w/2),y=Math.floor(room.cy??room.y+room.h/2);
  assert(seen.has(x+y*W),key+' no route to '+room.role);
 }
 for(const o of w.objects.filter(o=>o.expeditionWing||o.kind==='dungeonStairs')){
  assert(seen.has(Math.floor(o.x/32)+Math.floor(o.y/32)*W),key+' disconnected '+o.id);
 }
}
const sites={oldHollowDungeon:'grave',castleVeyr:'castle',ironMireDungeon:'mine',ashenOrchard:'thorn',demonCultLair:'cult',
 thornrootHollow:'thorn',lastStandBastion:'ruin',forgottenOssuary:'grave',unfinishedHour:'ruin',bellwadeOldMill:'mine',zarynthCapital:'ruin'};
let count=0;
for(const [dungeonId,theme] of Object.entries(sites)){
 const signatures=new Set();
 const settings={dungeonId,theme,name:dungeonId,depth:3,tier:3};
 const first=createDungeonWorld(settings);
 assert.notEqual(first.seed,createDungeonWorld(settings).seed);
 for(let run=0;run<4;run++)for(let floor=1;floor<=first.totalFloors;floor++){
  const seed='routes-'+run,key=dungeonId+' '+seed+' floor '+floor;
  const w=createDungeonWorld({...settings,floor,seed});
  const print=signature(w);
  if(!w.safeZone)assert(!signatures.has(print),key+' repeats');
  if(!w.safeZone)signatures.add(print);
  checkRoute(w,key);
  if(!run){
   const saved=JSON.parse(JSON.stringify(sanitizeDungeonSaveState(w)));
   const restored=restoreDungeonFromSaveState(saved);
   assert(signature(restored)===print,key+' changed on reload');
  }
  if(!w.safeZone)count++;
 }
 console.log('PASS',dungeonId,signatures.size,'layouts');
}
console.log('PASS',count,'distinct connected floors and saved layouts');
