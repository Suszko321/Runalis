import {TILE} from './data.js';

export const EASTWATCH = Object.freeze({east:640,south:480,thickness:4,gateNorth:396,gateSouth:402});
export const EASTWATCH_GATE_Y = (EASTWATCH.gateNorth+EASTWATCH.gateSouth)/2;
export const EASTWATCH_NOTICE = 'Eastwatch Gate stays sealed until the Primordial in Last Dawn Keep falls through the main story or the Adventurers Guild commission.';
export const EASTWATCH_ROADS = ['eastwatch-road','veyreign-eastwatch-road'];

export function hasEastwatchPassage(player){
  return player?.guildHunting?.passage===true||player?.story?.flags?.malakarDefeated===true||player?.completedBossFirstKills?.malakar===true;
}

export function insideActOne(x,y){
  return x<EASTWATCH.east*TILE&&y<EASTWATCH.south*TILE;
}

export function eastwatchBlocksEntry(game,entrance){
  if(game.world?.continentId!=='runalis'||hasEastwatchPassage(game.player)||
    !Number.isFinite(entrance?.x)||!Number.isFinite(entrance?.y)||insideActOne(entrance.x,entrance.y))return false;
  game.log?.(EASTWATCH_NOTICE);
  return true;
}

export function eastwatchTile(x,y){
  const {east,south,thickness,gateNorth,gateSouth}=EASTWATCH;
  if(x<east+thickness&&y>=south&&y<south+thickness)return 'wall';
  if(x>=east&&x<east+thickness&&y<south)return y>=gateNorth&&y<gateSouth?'gate':'wall';
  return null;
}

export function eastwatchLanding(world,actor,passage=hasEastwatchPassage(actor)){
  const x=Math.floor(actor.x/TILE),y=Math.floor(actor.y/TILE);
  if((passage||insideActOne(actor.x,actor.y))&&eastwatchTile(x,y)!=='wall')return null;
  return eastwatchSafeLanding(world);
}

export function eastwatchSafeLanding(world){
  const stone=world.navStones?.find(o=>o.id==='nav-hearthmereFrontier-demonCultLair')||world.spawn;
  return {x:stone.x,y:stone.y};
}

export const EASTWATCH_LANDMARK={
  id:'eastwatch-gate',name:'Eastwatch Gate',type:'gate',sourceRegionId:'hearthmereFrontier',
  x:(EASTWATCH.east-1)*TILE,y:EASTWATCH_GATE_Y*TILE,discoveryRadius:320,
  lore:'The only passage through the border of Echoryn.'
};

export function createEastwatchResidents(){
  const west=EASTWATCH.east;
  const guard=(id,name,x,y,dirY,talk)=>({
    id,npcId:id,kind:'npc',name,x:x*TILE,y:y*TILE,r:15,stationary:true,
    sourceRegionId:'hearthmereFrontier',factionId:'orrakai',disposition:'friendly',role:'guard',
    bodyType:'male',hairStyle:'short',hair:'#463b34',skin:'#b48b6e',
    shirt:'#53616b',pants:'#393b42',boots:'#2e2b27',dirX:0,dirY,talk
  });
  const signs=[
    ['keep',574,367.2,'Eastwatch Gate → Take the lamp-marked road east.'],
    ['fork',612,386,'Eastwatch Gate → Continue southeast along the stone road.'],
    ['marches',649,395.5,'Saint Orvane City by either road. North through Black Pine Pass or southeast via Blackfen Landing.']
  ].map(([id,x,y,talk])=>({id:'eastwatch-sign-'+id,kind:'signpost',name:'Eastwatch Road',x:x*TILE,y:y*TILE,r:16,talk}));
  const lamps=[[575,371.9],[588,371.6],[603,385.9],[617,390],[628,401.7],[635,396.1],[635,402]].map(([x,y],i)=>({
    id:'eastwatch-road-lamp-'+i,kind:'worldDressing',propType:'continentBrazier',style:'frontier',
    x:x*TILE,y:y*TILE,artWidth:30,artHeight:52,decorative:true,interactable:false,hideLabel:true,drawRadius:180
  }));
  return [
    ...signs,...lamps,
    {...guard('eastwatch-sergeant','Sergeant Rell · Eastwatch Gate',west-3.4,395.4,1,EASTWATCH_NOTICE),
      openGateTalk:'Word from the Keep confirms the Primordial has fallen. Eastwatch is open. Take the Pilgrim Road north once you’re through.'},
    guard('eastwatch-sentry','Eastwatch Sentry',west-3.4,402.6,-1,'The Pilgrim Road runs north from the far side of this gate. Take the lower road for Blackfen.')
  ].map(o=>({sourceRegionId:'hearthmereFrontier',...o}));
}
