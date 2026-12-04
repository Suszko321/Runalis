// Read compatibility only. Removed Infinite Tower worlds are never reconstructed.
const ids=new Set(['infinitetower','infinite-tower-entrance','orrakaitrialtower','aureateinfinitedungeon','wastesinfinitedungeon','tower-wardens','guild-hunt-tower-wardens','act1towerroadwarning']);
const kinds=new Set(['towerEntrance','towerStairs','towerExit','towerRewardChest']);
export const isRetiredTowerMode=mode=>['tower','infiniteDungeon'].includes(mode);
function obsolete(key,value){return String(key).startsWith('tower:')||String(key).split(':').some(part=>ids.has(part.toLowerCase()))||ids.has(String(value?.id||'').toLowerCase())||kinds.has(value?.kind);}
export const isRetiredTowerObject=value=>obsolete(value?.id,value);
const cleanMap=value=>Object.fromEntries(Object.entries(value||{}).filter(([key,entry])=>!obsolete(key,entry)));
export function retireTowerPlayerState(player){
 if(!player)return;
 delete player.tower;delete player.infiniteDungeons;
 for(const field of ['discoveredLocations','discoveredPois','poiEncounters'])if(player[field])player[field]=cleanMap(player[field]);
 if(player.guildBounties){player.guildBounties={...player.guildBounties};delete player.guildBounties.tower10Paid;}
 for(const field of ['quests','questState','guildHunting'])if(player[field]){
  const ledger=player[field]={...player[field]};
  for(const key of ['active','completed','failed','kills','seen'])if(ledger[key])ledger[key]=cleanMap(ledger[key]);
  if(ids.has(String(ledger.activeQuestId).toLowerCase()))ledger.activeQuestId=null;
 }
 if(player.worldMemory){
  const memory=player.worldMemory={...player.worldMemory};
  for(const field of ['locations','instances','instanceEncounters','surveys','exploration','secrets','harvests','inscriptions','stones'])if(memory[field])memory[field]=cleanMap(memory[field]);
  if(memory.continent){memory.continent={...memory.continent};for(const field of ['entities','events','generated'])if(memory.continent[field])memory.continent[field]=cleanMap(memory.continent[field]);}
 }
 if(player.lastSafeLocation&&isRetiredTowerMode(player.lastSafeLocation.worldMode||player.lastSafeLocation.mode))player.lastSafeLocation=null;
}
const surface=mode=>['overworld','capital','travelRoute','saintOrvane'].includes(mode);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.y>=0;
export function retireTowerSave(source){
 const state={...source};delete state.worldInfiniteDungeonRegionId;delete state.tower;delete state.infiniteDungeons;
 if(isRetiredTowerMode(state.overworldState?.mode))state.overworldState={mode:'capital',name:'Orrakai',regionId:'hearthmereFrontier'};
 const sourcePlayer=source.player||source.profile||{};
 const player=state.player=isRetiredTowerMode(state.worldMode)?structuredClone(sourcePlayer):{...sourcePlayer};retireTowerPlayerState(player);
 if(player.coop?.players)player.coop={...player.coop,players:player.coop.players.map(actor=>{const copy={...actor};retireTowerPlayerState(copy);return copy;})};
 if(Array.isArray(state.worldObjects))state.worldObjects=state.worldObjects.filter(o=>!obsolete(o?.id,o));
 if(!isRetiredTowerMode(state.worldMode))return state;
 const saved=state.overworldState,safe=player.lastSafeLocation;
 const back=surface(saved?.mode)&&point(saved?.returnPoint)?saved:
  ['capital','saintOrvane'].includes(safe?.worldMode||safe?.mode)&&point(safe)?{...safe,mode:safe.worldMode||safe.mode,returnPoint:{x:safe.x,y:safe.y}}:null;
 const mode=back?.mode||'capital',arrival=back?.returnPoint||{x:0,y:0};
 state.worldMode=mode;state.worldName=back?.name||back?.worldName||(mode==='capital'?'Orrakai':'Runalis');
 state.worldRegionId=back?.regionId||'hearthmereFrontier';state.geographyVersion=back?.geographyVersion||0;
 state.continentId=back?.continentId||null;state.worldActId=back?.actId||'act1';state.worldRouteId=back?.routeId||null;
 for(const field of ['worldTiles','worldTerrainFeatures','worldObjects','enemies','worldEncounterLayout','worldDungeonState','worldTheme','worldDepth','worldTier','worldSideZoneType','worldSeed','worldFloor','overworldState','camera'])state[field]=null;
 state.worldDrops=[];state.worldCleared=false;
 for(const actor of [player,...(player.coop?.players||[])]){
  Object.assign(actor,arrival,{currentPosition:{...arrival},currentZone:state.worldName,retiredTowerRelocationPending:true,retiredTowerNeedsFallback:!back});
  actor.moveTarget=null;actor.vx=actor.vy=0;
  if(actor.regions)actor.regions={...actor.regions,currentRegionId:state.worldRegionId};
 }
 return state;
}
