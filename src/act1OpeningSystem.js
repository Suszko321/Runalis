// The caravan fight leads into the existing recovery and Mercy in Orrakai quest.
import { createCaravanWave, updateCaravanAssault } from './caravanAssault.js';
import { TILE } from './data.js';
import { createWorld } from './world.js';
import { createCapitalHubWorld, clearPartyTravelCombatState, placePartyNearHost } from './hubSystem.js';
import { openDialogue, startQuest } from './dialogueSystem.js';
import { applyStoryFlags } from './storyProgress.js';
import { ROOT_RETORT, GUILD_STAIRS } from './orrakaiLayout.js';

const OPENING_W = 58;
const OPENING_H = 30;
const PLAYER_SPAWN = { x: 16, y: 15 };
const ARTIFACT_TILE = { x: 36, y: 14 };
const MARA_HOUSE_SPAWN = { x: 7, y: 8 };

export function createCaravanOpeningWorld(player) {
  const stage = player?.story?.flags?.opening?.caravanStage || 'weapon';
  const tiles = [];
  for (let y = 0; y < OPENING_H; y++) {
    const row = [];
    for (let x = 0; x < OPENING_W; x++) {
      const boundary = x < 2 || y < 2 || x >= OPENING_W - 2 || y >= OPENING_H - 2;
      const verge = Math.round(Math.sin(x*.17)*1.25);
      const road = y >= 12+verge && y <= 17+verge;
      row.push({ biome: boundary ? 'wall' : road ? 'path' : 'grass', passable: !boundary });
    }
    tiles.push(row);
  }

  return {
    mode: 'act1Opening', name: 'The Zarynth Road', regionId: 'echoryn', actId: 'act1',
    safeZone: false, width: OPENING_W, height: OPENING_H, tileSize: TILE, tiles,
    objects: createOpeningObjects().filter(object => !(object.id === 'pilgrimMother' && player?.story?.flags?.opening?.caravanPilgrimsSafe)),
    enemies: createCaravanWave(stage, player?.story?.flags?.opening), drops: [], effects: [], combatEffects: [],
    spawn: { x: PLAYER_SPAWN.x * TILE + TILE / 2, y: PLAYER_SPAWN.y * TILE + TILE / 2 },
    opening: { elapsed: 0, stageTime: 0, stage }
  };
}

export function createMaraHouseWorld() {
  const width = 15;
  const height = 12;
  const tiles = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => {
      const wall = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      return { biome: wall ? 'wall' : 'path', passable: !wall };
    })
  );
  // The stairs descend into the apothecary below; this floor has no street exit.

  return {
    mode: 'maraHouse', name: 'The Root & Retort — Upstairs', regionId: 'orrakai', actId: 'act1', safeZone: true,
    width, height, tileSize: TILE, tiles, enemies: [], drops: [], effects: [], combatEffects: [],
    spawn: { x: MARA_HOUSE_SPAWN.x * TILE + TILE / 2, y: MARA_HOUSE_SPAWN.y * TILE + TILE / 2 },
    objects: [
      prop('maraBed', 'infirmaryCot', 11, 6, { scale: 1.1 }),
      prop('maraTable', 'contractTable', 4, 5, { scale: 0.85 }),
      prop('maraHerbs', 'sacks', 10, 4, { scale: 0.75 }),
      prop('maraLamp', 'lantern', 7, 3, { glow: '#d9ad4f' }),
      {
        kind: 'npc', id: 'maraVellOpening', npcId: 'maraVell', name: 'Mara Vell',
        dialogueId: 'maraMercyOpening', deferTalkObjective: true,
        instructorType:'class',classId:'thornbinder',companionId:'mara',stationary:true,
        x: 7 * TILE + TILE / 2, y: 5 * TILE + TILE / 2, r: 14, radius: 14,
        disposition: 'friendly', factionId: 'orrakai', dirX: 0, dirY: 1,
        bodyType:'female',hair:'#684c38',shirt: '#566b45', pants: '#554438', boots: '#251d18', labelPriority: 10
      },
      {
        kind: 'capitalExit', id: 'maraHouseDoor', name: 'Downstairs — Root & Retort',townStairs:true,direction:'down',
        x: 7 * TILE + TILE / 2, y: 10.5 * TILE, r: 20, radius: 20, labelPriority: 9
      }
    ],
    opening: { maraAddressDelay: 0.85 }
  };
}

export function createAdventurersLounge() {
  const world=createMaraHouseWorld();
  delete world.opening;
  return {...world,mode:'adventurersLounge',name:'Adventurers Guild — Upstairs',
    spawn:{x:7.5*TILE,y:9.5*TILE},objects:[
      prop('guildLoungeTable','contractTable',4,5),
      prop('guildLoungeLamp','lantern',7,3),
      prop('guildLoungeBenchWest','bench',3,7),
      prop('guildLoungeBenchEast','bench',11,7),
      prop('guildLoungeSupplies','sacks',11,4),
      {id:'guildLoungeStairs',kind:'capitalExit',name:'Downstairs — Guild Hall',
        townStairs:true,direction:'down',x:7.5*TILE,y:10.5*TILE,r:20}
    ]};
}

export function useGuildStairs(game,upstairs) {
  const host=game.hostGame||game;
  if(host.world.mode!==(upstairs?'capital':'adventurersLounge'))return false;
  host.world=upstairs?createAdventurersLounge():createCapitalHubWorld();
  const point=upstairs?host.world.spawn:{x:(GUILD_STAIRS.x+.5)*TILE,y:(GUILD_STAIRS.y+1.5)*TILE};
  Object.assign(host.player,point,{currentZone:host.world.name});
  clearPartyTravelCombatState(host);
  placePartyNearHost(host);
  host.camera.x=point.x-host.canvas.width/2;
  host.camera.y=point.y-host.canvas.height/2;
  return true;
}

export function updateAct1Opening(game, dt) {
  const world = game?.world;
  if (!game?.player) return false;

  if (world?.mode === 'capital') {
    prepareMercyWarden(game);
    return false;
  }

  if (world?.mode === 'maraHouse') {
    updateMaraHouseArrival(game, dt);
    return true;
  }
  if (world?.mode !== 'act1Opening') return false;
  if (caravanCinematicScene(game)) return true;
  updateCaravanAssault(game, dt);
  return true;
}

export function caravanCinematicScene(game) {
  if (game?.world?.mode !== 'act1Opening') return null;
  if (game.world.opening?.stage === 'rescued') return 'defeat';
  const scene = game.player?.story?.flags?.opening?.caravanCinematic;
  return scene === 'journey' || scene === 'ambush' ? scene : null;
}

export function beginCaravanCinematic(game) {
  if (game.world?.mode !== 'act1Opening' || game.world.opening.stage !== 'weapon') return false;
  const flags = game.player.story.flags.opening ||= {};
  flags.caravanCinematic = 'journey';
  return true;
}

export function advanceCaravanCinematic(game, scene) {
  if (!scene || caravanCinematicScene(game) !== scene) return false;
  const flags = game.player.story.flags.opening ||= {};
  if (scene === 'journey') {
    flags.caravanCinematic = 'ambush';
  } else {
    delete flags.caravanCinematic;
    if (scene === 'defeat') {
      game.clearDefeatCombatState?.(game.player);
      for (const ally of game.player.coop?.players || []) {
        if (!ally || ally.active === false) continue;
        game.clearDefeatCombatState?.(ally);
        if (ally.hp <= 0) ally.hp = Math.max(1,Math.floor(ally.maxHp*.68));
      }
      recoverInOrrakai(game);
    }
  }
  game.save?.(false);
  return true;
}

export function recoverInOrrakai(game) {
  if (!game?.player) return false;
  const frontier = createWorld();
  const hub = createCapitalHubWorld();
  game.overworldState = {
    tiles: frontier.tiles || [], objects: frontier.objects || [], enemies: frontier.enemies || [], drops: frontier.drops || [],
    mode: 'overworld', name: frontier.name, regionId: frontier.regionId || 'echoryn', actId: 'act1',
    camera: { x: 11 * TILE - game.canvas.width / 2, y: 27 * TILE - game.canvas.height / 2 },
    returnPoint: { x: 11 * TILE, y: 27 * TILE }
  };

  game.world = createMaraHouseWorld();
  game.player.x = game.world.spawn.x;
  game.player.y = game.world.spawn.y;
  game.player.hp = Math.max(1, Math.floor(game.player.maxHp * 0.68));
  game.player.stamina = Math.max(1, Math.floor(game.player.maxStamina * 0.55));
  game.player.dirX = 0; game.player.dirY = -1;
  game.player.currentZone = game.world.name;
  game.player.capitalUnlocked = true;
  game.player.act1OpeningPending = false;
  game.player.story = game.player.story || {};
  game.player.story.flags = game.player.story.flags || {};
  game.player.story.flags.opening = { ...(game.player.story.flags.opening || {}), introPlayed: true, wokeInOrrakai: true };
  game.player.story.flags.story = { ...(game.player.story.flags.story || {}), caravanDestroyed: true, artifactStolen: true, recoveredInOrrakai: true };
  game.player.mercyInOrrakai = { ...(game.player.mercyInOrrakai || {}), introPlayed: true, location: 'maraHouse' };
  game.player.discoveredLocations = game.player.discoveredLocations || {};
  game.player.discoveredLocations.orrakai = { id: 'orrakai', name: hub.name, discoveredAt: Date.now() };
  game.player.tower = game.player.tower || {}; game.player.tower.unlocked = true;
  startQuest(game.player, 'mercy_in_orrakai');
  game.camera.x = game.player.x - game.canvas.width / 2;
  game.camera.y = game.player.y - game.canvas.height / 2;
  game.logLines = ['You wake in Mara’s recovery room above the Root & Retort in Orrakai.', 'Main Quest: Mercy in Orrakai has begun.'];
  clearPartyTravelCombatState(game);
  placePartyNearHost(game);
  return true;
}

export function enterMaraHouse(game) {
  game = game?.hostGame || game;
  if(!game?.player||game.world?.mode!=='capital')return false;
  game.world=createMaraHouseWorld();game.world.opening.maraAddressDelay=Infinity;
  Object.assign(game.player,{x:7.5*TILE,y:9.5*TILE,dirX:0,dirY:-1,moveTarget:null,currentZone:game.world.name});
  game.player.mercyInOrrakai={...(game.player.mercyInOrrakai||{}),location:'maraHouse'};
  game.camera.x=game.player.x-game.canvas.width/2;game.camera.y=game.player.y-game.canvas.height/2;
  clearPartyTravelCombatState(game);
  placePartyNearHost(game);
  game.log?.('You climb to Mara’s room above the Root & Retort.');
  return true;
}

export function leaveMaraHouse(game) {
  game = game?.hostGame || game;
  if (!game?.player || game.world?.mode !== 'maraHouse') return false;
  const hub = createCapitalHubWorld();
  hub.safeZone = true;
  game.world = hub;
  game.player.x = (ROOT_RETORT.arrival.x+.5) * TILE;
  game.player.y = (ROOT_RETORT.arrival.y+.5) * TILE;
  game.player.moveTarget=null;
  game.player.orrakaiLayoutRevision=hub.orrakaiRevision;
  game.player.dirX = 0; game.player.dirY = 1;
  game.player.currentZone = hub.name;
  game.player.mercyInOrrakai = { ...(game.player.mercyInOrrakai || {}), location: 'orrakai' };
  clearPartyTravelCombatState(game);
  placePartyNearHost(game);
  game.rememberSafeLocation?.('rootRetortDownstairs');
  game.camera.x = game.player.x - game.canvas.width / 2;
  game.camera.y = game.player.y - game.canvas.height / 2;
  game.log?.('You descend into the Root & Retort. The shop’s south door leads to Orrakai; the Covenant infirmary is west along the lower ward.');
  return true;
}

function updateMaraHouseArrival(game, dt) {
  const state = game.world.opening || (game.world.opening = { maraAddressDelay: 0.85 });
  const flags = game.player.story?.flags?.opening || {};
  const resident=game.world.objects.find(object=>object.id==='maraVellOpening');
  if(flags.maraConversationComplete&&resident?.dialogueId==='maraMercyOpening')resident.dialogueId='maraTrainerDialogue';
  if (flags.maraConversationComplete || game.dialogue?.active) return;
  state.maraAddressDelay = Number(state.maraAddressDelay ?? 0.85) - dt;
  if (state.maraAddressDelay > 0) return;
  const mara = game.world.objects.find(object => object.id === 'maraVellOpening');
  if (mara && openDialogue(game.dialogue, mara, game.player, game.world)) {
    state.maraAddressDelay = Number.POSITIVE_INFINITY;
  }
}

function prepareMercyWarden(game) {
  for (const object of game.world.objects || []) {
    if (object.kind !== 'npc') continue;
    object.suppressQuestMarker = !!(
      game.dialogue?.active &&
      (game.dialogue.npcObjectId === object.id || game.dialogue.npcId === object.npcId)
    );
  }
  const quest = game.player.quests?.active?.mercy_in_orrakai;
  const warden = game.world.objects?.find(object => object.npcId === 'wardenMael');
  if (!warden || !quest) return;
  const flags = game.player.story?.flags || {};
  const mercyFlags = flags.mercy || {};
  if (quest.currentStageId === 'returnOldWellEvidence' && !mercyFlags.brokenLanternHeld && !mercyFlags.evidenceReported) {
    applyStoryFlags(game.player, ['mercy.brokenLanternAcquired', 'mercy.brokenLanternHeld']);
  }
  const dialogueId = quest.currentStageId === 'findWardenMael'
    ? 'wardenMercyIntroduction'
    : quest.currentStageId === 'aidPlagueTents'
      ? 'wardenMercyAidIncomplete'
      : quest.currentStageId === 'reportToWardenMael'
        ? 'wardenMercyAidReport'
        : quest.currentStageId === 'investigateOldWell'
          ? (mercyFlags.maelOldWellCheckInComplete ? 'wardenOldWellIncomplete' : 'wardenOldWellCheckIn')
          : quest.currentStageId === 'returnOldWellEvidence'
            ? 'wardenOldWellReturn'
        : 'wardenMaelIntro';
  warden.dialogueId = dialogueId;
  warden.deferTalkObjective = ['wardenMercyIntroduction', 'wardenMercyAidReport', 'wardenOldWellReturn'].includes(dialogueId);
  warden.talk = quest.currentStageId === 'aidPlagueTents'
    ? 'Warden Mael is waiting for you to finish the work at the plague tents.'
    : 'Warden Mael studies crossed-out caravan routes and witness statements.';

  const caelen = game.world.objects?.find(object => object.npcId === 'lightwardenCaelen');
  if (caelen) {
    caelen.dialogueId = quest.currentStageId === 'speakWithCaelen'
      ? 'lightwardenCaelenIntroduction'
      : quest.currentStageId === 'investigateOldWell'
        ? 'lightwardenCaelenOldWellReminder'
        : quest.currentStageId === 'returnOldWellEvidence'
          ? 'lightwardenCaelenReturnReminder'
          : 'lightwardenCaelenMilestone';
    caelen.deferTalkObjective = true;
  }

  const tentSupplies = game.world.objects?.find(object => object.id === 'plagueTentSupplies');
  const refugeeSupplies = game.world.objects?.find(object => object.id === 'refugeeBedrolls');
  if (tentSupplies && flags.orrakai_extra_supply_sick) {
    tentSupplies.scale = 1.2;
    tentSupplies.accent = '#d9ad4f';
  }
  if (refugeeSupplies && flags.orrakai_extra_supply_refugees) {
    refugeeSupplies.scale = 1.2;
    refugeeSupplies.accent = '#73d18a';
  }
}

function createOpeningObjects() {
  return [
    prop('rearWagon','supplyWagon',12,16,{scale:.94}),
    prop('rearGuardTent','quarantineTent',13,11,{scale:.84}),
    prop('abandonedFire','campfire',15,12),prop('rearGuardRoll','bedroll',14,12),
    prop('spilledBarrels','barrels',19,18),prop('rearCrates','crateStack',11,17),
    prop('merchantWagon', 'supplyWagon', 22, 14), prop('pilgrimWagon', 'supplyWagon', 29, 16),
    prop('artifactWagon', 'supplyWagon', ARTIFACT_TILE.x, ARTIFACT_TILE.y, { scale: 1.15, accent: '#d9ad4f' }),
    prop('roadCampfire', 'lantern', 18, 13, { glow: '#ef6f2f' }),
    prop('baggageCrates', 'crateStack', 27, 12), prop('baggageBell', 'lantern', 27, 11, {glow:'#89d9ef'}),
    prop('healersCart', 'medicineCrates', 25, 19),prop('pilgrimCamp','quarantineTent',24,20,{scale:.82}),
    prop('evacuationCot','bedroll',26,19),prop('fallenBaggage','barrels',33,15),
    prop('ordersBivouac','weaponRack',42,12),prop('ordersStores','crateStack',42,13),
    prop('brokenDefenses','barricade',34,11,{scale:.72}),prop('campWood','woodPile',20,11),
    prop('dawnCampBrazier', 'lantern', 40, 16, {glow:'#ff8c4e'}),
    npc('caravanMaster', 'Caravan Master Hedd', 18, 16, '#7c6548'),
    npc('pilgrimMother', 'Pilgrim Sava', 25, 18, '#9b8b72'),
    npc('oldVeteran', 'Old Guard Verran', 25, 16, '#6f7680'),
    npc('artifactCustodian', 'Covenant Custodian Ilye', 35, 12, '#eee6cf')
  ];
}

function prop(id, propType, tileX, tileY, extra = {}) { return { kind:propType==='campfire'?'campfire':'townProp', id, name:propType, x:tileX*TILE+TILE/2, y:tileY*TILE+TILE/2, r:0, propType, decorative:true, interactable:false, hideLabel:true, drawRadius:180, ...extra }; }
function npc(id, name, tileX, tileY, shirt) { return { kind:'npc', id, npcId:id, name, x:tileX*TILE+TILE/2, y:tileY*TILE+TILE/2, r:14, radius:14, disposition:'friendly', factionId:'caravan', dirX:0, dirY:1, shirt, pants:'#3b352f', boots:'#251d18', interactable:false, hideLabel:true }; }
