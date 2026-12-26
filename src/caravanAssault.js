import {assaultCalls} from './encounterDialogue.js';
import {playVoice} from './dialogueVoice.js';
import { TILE } from './data.js';
import { makeEnemy } from './overworldUtils.js';
import { xpRequired, XP_CURVES } from './progressionMath.js';
import { playSfx } from './audioSystem.js';
import { addStatusText } from './floatingText.js';

// The two rallies give the player time to explore before committing to the next fight.
export const caravanRallies = {
  crossing: { x: 27.5*TILE, y: 12.5*TILE, title: 'Find the overturned baggage', hint: 'Follow the bell to the blue lantern. Verran is holding the escape route.', next: 'shieldLine' },
  reliquary: { x: 36.5*TILE, y: 14.5*TILE, title: 'Reach the sealed wagon', hint: 'Follow the gold light. The raiders have cut the reliquary loose.', next: 'sealGuard' }
};

const waves = {
  weapon: { next:'signature', enemies:[
    ['caravanRoadRaider','Masked Raider','bandit',19,15,12,11,38]
  ]},
  signature: { next:'crossing', enemies:[
    ['caravanTorchBearer','Last Dawn Torchbearer','bandit',22,15,26,9,44]
  ]},
  shieldLine: { next:'reliquary', enemies:[
    ['caravanShield','Last Dawn Shieldbearer','shieldKnight',30,13,38,10,48],
    ['caravanBow','Last Dawn Bowhand','archer',32,16,25,9,46]
  ]},
  sealGuard: { next:'breach', enemies:[
    ['caravanCantor','Last Dawn Bell Cantor','cultist',39,13,38,10,45],
    ['caravanLancer','Last Dawn Vanguard','shieldKnight',39,17,42,12,51],
    ['caravanCaptain','Captain of the Last Dawn','bandit',41,15,65,15,56]
  ]}
};

export function createCaravanWave(stage, flags = {}) {
  if (stage === 'apparition' || stage === 'lastToll') {
    return [makeEnemy('cultist','caravanReliquaryEcho','Echo of Seraphel',39,14,{
      caravanEcho:true, isBoss:true, bossType:'seraphel', bossId:'caravanReliquaryEcho',
      rewardSuppressed:true, factionId:'lastDawn', hp:240, damage:16, speed:60,
      aggroRange:1600, r:23, boss:{type:'seraphel',name:'Echo of Seraphel',phase:1,specialTimer:2}
    })];
  }
  return (waves[stage]?.enemies || []).filter(([id]) => !flags.caravanFallen?.includes(id))
    .filter(([id]) => id !== 'caravanCaptain' || ['caravanCantor','caravanLancer'].some(guard => flags.caravanFallen?.includes(guard)))
    .map(raider => createRaider(stage,raider));
}

function createRaider(stage,[id,name,kind,x,y,hp,damage,speed]) {
  return makeEnemy(kind,id,name,x,y,{
    caravanStage:stage, factionId:'lastDawn', visualFactionId:'lastDawn', hp,damage,speed,
    aggroRange:600, baseCombatXp:stage === 'weapon' ? xpRequired(1,XP_CURVES.combat) : 50
  });
}

export function recordCaravanKill(player, enemy, world, log) {
  const flags = player.story.flags.opening ||= {};
  const stage = flags.caravanStage || 'weapon';
  const wave = waves[stage];
  if (!wave || enemy.caravanStage !== stage) return;
  const fallen = flags.caravanFallen ||= [];
  if (fallen.includes(enemy.id)) return;
  fallen.push(enemy.id);
  if (stage === 'sealGuard' && !fallen.includes('caravanCaptain') && !world.enemies.some(e=>e.id==='caravanCaptain')) {
    const captain=wave.enemies.find(([id])=>id==='caravanCaptain');
    world.enemies.push(createRaider(stage,captain));
    log?.('The captain takes up the fallen standard and charges from the eastern camp.');
    playSfx('boss',{volume:.7});
  }
  if (wave.enemies.every(([id]) => fallen.includes(id))) flags.caravanStage = wave.next;
}

export function fallAtCaravan(game) {
  const opening = game.world.opening;
  const flags = game.player.story.flags.opening ||= {};
  if (flags.caravanStage === 'rescued') return;
  flags.caravanFellAt = flags.caravanStage || 'weapon';
  flags.caravanStage = opening.stage = 'rescued';
  opening.stageTime = 0;
  game.player.hp = 0;
  game.keys?.clear();
  game.clearAbilityInputEdges?.(true);
  playSfx('bossImpact',{volume:.7});
  game.save?.(false);
}

const cues = {
  crossing: [assaultCalls.crossing[1],'caravanBell'],
  shieldLine: ['A bowstring snaps. Two Last Dawn soldiers close on the escape route.','attack'],
  reliquary: ['The baggage line breaks through. A second bell answers from inside the sealed wagon.','reliquaryToll'],
  sealGuard: [assaultCalls.sealGuard[1],'boss'],
  breach: ['The last chain falls. For a moment every flame on the road bends toward the seal.','bossWindup'],
  apparition: ['Something wearing a crown of broken light steps out of the reliquary.','bossImpact'],
  lastToll: ['The echo opens its wings. The shadow of every wagon vanishes.','reliquaryToll']
};

export function updateCaravanAssault(game, dt) {
  const {world,player} = game;
  const state = world.opening;
  const flags = player.story.flags.opening ||= {};
  let stage = flags.caravanStage || 'weapon';
  state.elapsed += dt;
  state.stageTime += dt;
  if (stage === 'rescued') return;
  if (player.hp <= 0 || player.lifeState === 'downed' || player.lifeState === 'dead') {
    fallAtCaravan(game);
    return;
  }
  if (stage === 'weapon' && state.stageTime >= 1 && !state.alarmRang) {
    state.alarmRang = true;
    playSfx('caravanBell',{volume:.55});
  }
  const rally = caravanRallies[stage];
  if (rally && Math.hypot(player.x-rally.x,player.y-rally.y) < 2.3*TILE) stage = rally.next;
  if (stage === 'breach' && state.stage === 'breach' && state.stageTime >= 4) stage = 'apparition';
  const echo = world.enemies.find(enemy => enemy.caravanEcho);
  if (stage === 'apparition' && echo && (state.stageTime >= 22 || (state.stageTime >= 5 && echo.hp <= echo.maxHp*.45))) stage = 'lastToll';
  if (stage === 'lastToll' && state.stage === stage && state.stageTime >= 3.5) {
    game.shake?.(9,.3);
    fallAtCaravan(game);
    return;
  }
  if (state.stage !== stage) {
    flags.caravanStage = state.stage = stage;
    state.stageTime = 0;
    if (!(stage === 'lastToll' && echo)) world.enemies.push(...createCaravanWave(stage,flags));
    if (cues[stage]) {
      const [line,sound] = cues[stage];
      game.log?.(line);
      const speaker=assaultCalls[stage]?.[0];
      if(speaker)playVoice(world,speaker,speaker,line);
      playSfx(sound,{volume:.68});
    }
    if (stage === 'breach' || stage === 'apparition') game.shake?.(5,.25);
  }
  const pilgrim = world.objects.find(object => object.id === 'pilgrimMother');
  if (pilgrim && flags.caravanPilgrimsSafe) {
    moveCaravanSurvivor(pilgrim,17,19,dt);
    if (pilgrim.x < 18*TILE) world.objects = world.objects.filter(object => object !== pilgrim);
  }
  const veteran = world.objects.find(object => object.id === 'oldVeteran');
  if (veteran && !['weapon','signature'].includes(stage)) {
    const leading = stage === 'crossing' || stage === 'shieldLine';
    moveCaravanSurvivor(veteran,leading ? 27 : 17,leading ? 12 : 10,dt);
  }
  const master = world.objects.find(object => object.id === 'caravanMaster');
  if (master && state.elapsed > 1.5) moveCaravanSurvivor(master,10,18,dt);
  // Optional detour. The pilgrim binds wounds once and escapes with her family.
  if (['crossing','shieldLine','reliquary'].includes(stage) && !flags.caravanPilgrimsSafe) {
    if (pilgrim && Math.hypot(player.x-pilgrim.x,player.y-pilgrim.y) < 1.8*TILE) {
      flags.caravanPilgrimsSafe = true;
      player.hp = Math.min(player.maxHp,player.hp + Math.ceil(player.maxHp*.32));
      addStatusText(player,'Wounds bound',{color:'#a1e5c5',ttl:2});
      game.log?.('Sava binds your wounds. Her family escapes along the ditch.');
      playSfx('shrine',{volume:.6});
    }
  }
}

function moveCaravanSurvivor(actor, tileX, tileY, dt) {
  const dx=(tileX+.5)*TILE-actor.x, dy=(tileY+.5)*TILE-actor.y;
  const distance=Math.hypot(dx,dy);
  actor.isMoving=distance>1;
  if (!actor.isMoving) return;
  const step=Math.min(distance,82*dt);
  actor.dirX=dx/distance;actor.dirY=dy/distance;
  actor.x+=actor.dirX*step;actor.y+=actor.dirY*step;
  actor.walkTime=(actor.walkTime||0)+dt*9;
}
