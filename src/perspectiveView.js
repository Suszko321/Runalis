import {drawOrchardDetail} from './orchardModels.js';
import {isVeyreignHuman,royalBeastScale,VEYREIGN_HUMAN_SCALE} from './veyreignPresentation.js';
import {eliteBrush} from './eliteBrush.js';
import {drawPerspectiveAura,modifierKinds,drawModifierIcons} from './eliteAspects.js';
import {drawEliteHazards} from './eliteHazardVolumes.js';
import {drawBossVolumes} from './bossSpectacle.js';
import {buildFixture} from './thresholdArt.js';
import {setInteractionSight} from './interactionRange.js';
import {isFallen,rememberFall,worldFalls} from './actorReactions.js';
import {bindActorView} from './creatureMotion.js';
import {drawFirstPersonHands} from './firstPersonHands.js';
import {shoulderActor} from './shoulderAnimation.js';
import {drawSteamSprite} from './steamhallSprites.js';
import {spellMeshes} from './spellMeshes.js';
import {crossed} from './worldMesh.js';
import {ferry,gateDepth} from './sceneryModels.js';
import {material,estateRects} from './highlandArt.js';
import {createPerspectiveSurface} from './perspectiveSurface.js';
import {sceneGeometry} from './perspectiveTerrain.js';
import {cameraFrame,floorHeight} from './orbitCamera.js';
import {getHumanoidEnemyActor,isHumanoidEnemy} from './humanoidEnemies.js';
import {drawEncounterEnemy,drawSummons,drawDefeatedActor} from './render.js';
import {drawHumanActor} from './humanRenderer.js';
import {drawObjects,drawWorldDrops} from './objectRenderer.js';
import {paintCombat} from './perspectiveCombat.js';
import {sampleEquipmentStance} from './weaponStance.js';
import {drawFloatingTexts} from './floatingText.js';
import {selectInteractionTarget} from './interactionTargets.js';
import {isQuestObjectVisible} from './questInteractables.js';
import {hasCastPath} from './world.js';
import {applyPixelArtContext} from './visualStyle.js';

const dressing={
 continentSign:['waypost',43,73],continentWagon:['cart',132,105],continentBrazier:['fire',32,54],
 continentPollard:['snag',86,97],continentFarm:['crop',69,44],memorialStone:['effigy',36,57],
 graveMarker:['effigy',27,45],sign:['waypost',42,71],planter:['roses',64,36],fuel:['log',63,47],
 awning:['canopy',102,77],barn:['rubble',102,61],warningBell:['beacon',49,92],
 estateGate:['gatehouse',303,282],marker:['waypost',39,62],ironFence:['ironFence',144,89],roadLamp:['lamp',45,96],
 tower:['tower',85,123],rubble:['rubble',88,48],crane:['crane',111,117],mooring:['mooring',41,34],
 beacon:['beacon',47,103],valve:['boiler',82,84],personalChest:['coffer',52,45],desk:['desk',70,61],bunks:['cot',52,80],
 stores:['cargo',56,48],shack:['cottage',168,125],wagon:['cart',126,110],barricade:['fence',108,64],
 board:['postings',67,68],poiInvestigation:['postings',57,55],dungeonPuzzle:['effigy',39,60],worldCache:['coffer',49,34],
 forge:['hearth',104,109],anvil:['anvil',45,40],weaponRack:['weapons',80,78],woodPile:['log',77,45],
 crateStack:['cargo',62,52],crate:['cargo',36,29],barrels:['cargo',56,42],sacks:['cargo',41,32],
 mapTable:['desk',74,55],contractTable:['desk',81,62],bankChest:['coffer',48,37],
 supplyWagon:['cart',123,107],harvestCart:['cart',119,101],sickWagon:['cart',114,96],
 banner:['standard',41,99],well:['well',80,95],lantern:['lamp',41,77],shrine:['shrine',78,103],
 candleCluster:['votive',30,38],plagueMarker:['effigy',43,71],campfire:['camp',54,47],
 purificationBrazier:['fire',36,62],brazier:['fire',31,64],bench:['seat',70,44],
 medicineCrates:['cargo',46,40],alchemyTable:['shelves',76,78],infirmaryCot:['cot',44,67],
 herbPlanter:['roses',49,44],shrub:['fern',40,33],quarantineTent:['tent',141,116],
 marketStall:['trade',126,98],noticeBoard:['postings',77,64],signpost:['waypost',41,69],
 smallBoulder:['slate',54,34],brokenWall:['rubble',78,55],ruinPillar:['pier',29,72],
 continentTower:['tower',152,245],pine:['pine',100,165],oak:['oak',147,174],willow:['oak',125,147],
 continentPine:['pine',112,180],continentWillow:['oak',148,170],forestKit:['pine',110,187],deadRoot:['snag',128,141],
 capitalExit:['arch',157,172],travelRouteGate:['gatehouse',159,185],
 dungeonChest:['coffer',49,38],dungeonStairs:['vault',95,110],dungeonExit:['arch',113,124],
 dungeonDoor:['oakDoors',62,83],dungeonEntrance:['vault',154,179],sideZoneEntrance:['arch',141,163],
 continentGate:['gatehouse',168,171],townBuilding:['cottage',193,160],brokenBellTower:['ruinTower',108,165]
};

function createRenderer(){
 let pass;
 try{pass=createPerspectiveSurface();}
 catch(error){
  console.warn('Perspective initialization failed. Using the classic view.',error);
  return null;
 }
 if(!pass)return null;
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1024;
 const pen=sheet.getContext('2d');
 pen.runalisPoseAtlas=true;
 return {pass,sheet,pen,pages:[pen],lights:new Float32Array(20)};
}
function turnActor(a,c,source=a){
 const local=(x=0,y=1)=>({x:x*c.cos+y*c.sin,y:-x*c.sin+y*c.cos});
 const dir=local(a.dirX,a.dirY),b={...a,dirX:dir.x,dirY:dir.y};
 if(a.actionState?.dashing){
  const dash=local(a.actionState.dashDirX,a.actionState.dashDirY);
  b.actionState={...a.actionState,dashDirX:dash.x,dashDirY:dash.y};
 }
 if(a.abilityCharge){
  const aim=local(a.abilityCharge.aimX,a.abilityCharge.aimY);
  b.abilityCharge={...a.abilityCharge,aimX:aim.x,aimY:aim.y};
 }
 if(a.combatAim){
  const aim=local(a.combatAim.x,a.combatAim.y);
  b.combatAim={...a.combatAim,...aim};
 }
 if(Number.isFinite(a.combatState?.attackDirX)){
  const aim=local(a.combatState.attackDirX,a.combatState.attackDirY);
  const lift=local(a.combatState.heavyChargeAimX,a.combatState.heavyChargeAimY);
  b.combatState={...a.combatState,attackDirX:aim.x,attackDirY:aim.y,heavyChargeAimX:lift.x,heavyChargeAimY:lift.y};
 }
 return bindActorView(b,source,c);
}
const aligned=(p,x,y)=>({x:p.x-x,y:p.y-y});
// All summon families grow with mastery. Preserve the full pose, including
// raised weapons and floating hair, even beyond the near-detail threshold.
const summonCell=208,summonFoot=150;
function populate(game,r,c,g,actor){
 const {player:p,world:w}=game,{pass}=r;
 let {pen:ctx,sheet}=r;
 const z=(o)=>floorHeight(w,o.x,o.y);
 ctx.clearRect(0,0,1024,1024);
 applyPixelArtContext(ctx);
 // Allocate a second page only when the visible crowd fills the first.
 // Keep page zero's top strip free for the shared contact shadow.
 let page=0,left=0,top=32,row=0;
 function stamp(o,size,foot,scale,draw,alpha=1,lift=0,fixed=false){
  if(left+size>1024){top+=row;left=0;row=0;}
  if(top+size>1024){
   page++;top=left=row=0;
   if(!r.pages[page]){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
    r.pages[page]=canvas.getContext('2d');r.pages[page].runalisPoseAtlas=true;
    pass.batch(canvas).livePoses=true;
   }
   ctx=r.pages[page];sheet=ctx.canvas;ctx.clearRect(0,0,1024,1024);applyPixelArtContext(ctx);
  }
  ctx.save();ctx.translate(left,top);ctx.beginPath();ctx.rect(1,1,size-2,size-2);ctx.clip();
  draw(aligned(o,size/2,foot));ctx.restore();
  const h=size*scale;
  const bottom=z(o)+lift+(foot-size)*scale;
  if(fixed)crossed(pass,sheet,[left,top,size,size],o.x,o.y,bottom,h,h,.36,1.17,alpha);
  else if(!c.firstPerson&&c.sp>.65){
   // With the boom against masonry a vertical billboard would be seen
   // almost edge-on. Lean the upper body into view, anchored to the feet.
   const angle=Math.min(.89,(c.sp-.65)*3.24);
   const corner=(side,rise)=>{
    const d=rise*Math.sin(angle);
    return [o.x+side*c.cos+d*c.sin,o.y+side*c.sin-d*c.cos,z(o)+lift+rise*Math.cos(angle)];
   };
   const high=foot*scale,low=high-h;
   pass.batch(sheet).face(corner(-h/2,high),corner(h/2,high),corner(h/2,low),corner(-h/2,low),
    left/1024,top/1024,(left+size)/1024,(top+size)/1024,1.17,alpha);
  }else g.cutout(sheet,[left,top,size,size],o.x,o.y,bottom,h,h,1.17,alpha);
  left+=size;row=Math.max(row,size);
 }
 function shadow(o,radius,solid=false){
  if(!solid&&c.project(o.x,o.y,z(o)+24).depth<3)return;
  const x=o.x,y=o.y,h=z(o)+.9;
  pass.batch(r.sheet).face([x-radius,y-radius*.6,h],[x+radius,y-radius*.6,h],
   [x+radius,y+radius*.6,h],[x-radius,y+radius*.6,h],0,0,60/1024,30/1024,.32,.48);
 }
 // Tiny soft-edged footprint, shared by every billboard.
 ctx.save();ctx.fillStyle='#110f15';ctx.beginPath();ctx.ellipse(30,15,29,13,0,0,Math.PI*2);ctx.fill();ctx.restore();
 // The camera can orbit a stationary actor. Combat and guard deliberately
 // face the reticle, while unlocked running follows the movement vector.
 const v=game.orbit;
 if(!c.firstPerson&&c.blend<.35){
  shadow(p,18,true);
  stamp(p,160,114,1,cam=>{
   const {ready,...stance}=sampleEquipmentStance(p,w);
   const pose={x:cam.x,y:cam.y+18,perspective:true};
   drawHumanActor(ctx,turnActor(actor,c,p),pose,{...stance,isPlayer:true,scale:1,classId:p.classId});
  });
 }
 paintCombat(game,r);
 spellMeshes(game,pass,g);
 const drawElite=eliteBrush(pass),time=performance.now()/1000;
 drawEliteHazards(game,c,drawElite,g);
 if(c.indoor)g.light(p.x,p.y,z(p)+54,1.03);
 const d=o=>(o.x-p.x)**2+(o.y-p.y)**2;
 const objects=[],actors=[],plan=w.continentRuntime?.landmarks;
 for(const o of w.objects||[]){
  if(!o||o.depleted||o.presentationRetired||o.serviceMarkerOnly||o.house||o.kind==='houseDoor'||o.kind==='poiMarker'||o.kind==='majorPoiPiece'||
     ['castleVeyrOverworldEntrance','emberVeilLairEntrance'].includes(o.id)||
     !g.visible(o.x,o.y,o.lastwatchArt==='gate'?400:145)||plan?.replaced.has(o.id)||plan?.modeled?.has(o.id)||!isQuestObjectVisible(o,p))continue;
  if(w.dungeonState?.veyreign&&!o.veyreignAuthored&&o.kind!=='npc'&&(o.decorative||o.id?.startsWith?.('room-')))continue;
  if(o.veyreignSeal||o.veyreignAuthored&&o.kind==='townProp'&&o.decorative)continue;
  if(o.townStairs||o.kind==='dungeonStairs'||o.lastwatchArt==='burial'||o.lastwatchArt==='gate'||o.lastwatchArt==='winch'){
   buildFixture(pass,g,w,o,z(o));continue;
  }
  if(o.kind==='npc'){actors.push({o,type:'npc'});continue;}
  if(o.kind==='marketStall'&&w.mode==='capital'){g.stall(o);continue;}
  const type=o.steamhallArt||o.propType||o.kind;
  if(type==='continentPine'&&o.id?.startsWith('terrain-detail-')&&d(o)>g.pineRange**2)continue;
  if(type==='ship'){
   if(!!w.steamhallView?.atLanding!==!!o.landingShip)continue;
   ferry(pass,o,z(o));
   continue;
  }
  if(type==='dungeonDoor'&&(o.opened||o.open))continue;
  if(o.orchardArt&&drawOrchardDetail(pass,g,o,z(o),time,d(o)<390**2)){
   if(d(o)<540**2)shadow(o,o.propType==='diseasedOrchardTree'?34:17);
   continue;
  }
  const item=dressing[type];
  if(item){
   const [name,baseWidth,baseHeight]=item;
   const width=type==='continentPine'?o.artWidth||baseWidth:baseWidth;
   const height=type==='continentPine'?o.artHeight||baseHeight:baseHeight;
   if(o.kind==='capitalExit'||o.kind==='travelRouteGate'){
    // Leave the actual road opening clear between the gate posts.
    gateDepth(pass,o.x,o.y,z(o),179,143);
    g.panel(9,o.x,o.y,z(o),172,141);
    for(const sign of [-1,1])g.panel(4,o.x+sign*86,o.y-2,z(o)+41,40,94);
   }else if(type==='estateGate'||type==='ironFence'){
    const image=material('estate'),rect=estateRects[name];
    if(!image)continue;
    const [x,y]=[o.x,o.y],base=z(o),half=width/2;
    const [u,v,b,h]=rect;
    gateDepth(pass,x,y,base,width,height,type==='ironFence');
    // The estate threshold stays in the plane of its perimeter fence.
    pass.batch(image).face([x-half,y,base+height],[x+half,y,base+height],[x+half,y,base],[x-half,y,base],
     u/image.width,v/image.height,(u+b)/image.width,(v+h)/image.height,1,-1);
    if(type==='estateGate')for(const side of [-1,1]){
     g.block('keep-stone',x+side*105-15,y-34,base,30,34,145);
     g.light(x+side*79,y+8,base+61,.92);
    }
   }else g.prop(name,o.x,o.y,z(o),width,height,/lamp|fire|camp|hearth/.test(name)?1.47:1);
   if(/lamp|fire|camp|hearth|votive/.test(name))g.light(o.x,o.y,z(o)+height*.72,1.17);
   if(width<130&&d(o)<360000)shadow(o,width*.39);
  }else if(d(o)<520*520&&!o.decorative)objects.push(o);
 }
 for(const o of p.summons||[])if(o){
  if(isFallen(o))rememberFall(w,o,p);
  else if(o.alive!==false&&g.visible(o.x,o.y,summonCell/2))actors.push({o,type:'summon'});
 }
 for(const o of w.enemies||[])if(o&&o.alive!==false&&!o.remove){
  if(isFallen(o))rememberFall(w,o);
  else if(g.visible(o.x,o.y,154))actors.push({o,type:'enemy'});
 }
 for(const fall of worldFalls(w)){
  const o=fall.actor;
  if(g.visible(o.x,o.y,154))actors.push({o,type:'fallen',fall});
 }
 // Keep the actual speaker in the atlas, followed by the lock target and
 // close opponents. Companions use the same opaque poses as other actors.
 const byDistance=(a,b)=>Number(b.o===c.speaker)-Number(a.o===c.speaker)||Number(v.lock===b.o)-Number(v.lock===a.o)||d(a.o)-d(b.o);
 actors.sort(byDistance);
 const fixtureWorld=Object.create(w);
 for(const {o,type,fall} of actors){
  const mid=c.project(o.x,o.y,z(o)+28);
  // Only reject a character when the entire sprite is outside the view.
  // A close flank or a tall boss can cross the near plane at chest height.
  const half=o.veyreignFeral?165:o.isBoss||o.worldBoss||o.bossType?127:type==='summon'||fall?.owner?summonCell/2:64;
  const depth=Math.max(mid.depth,c.project(o.x,o.y,z(o)).depth);
  const across=(o.x-c.x)*c.cos+(o.y-c.y)*c.sin;
  if(depth<3||Math.abs(across)>half+depth*game.canvas.width/(2*c.f))continue;
  const near=d(o)<140000;
  const unit=turnActor(o,c);
  if(o===c.speaker){
   unit.dirX=0;unit.dirY=1;unit.isMoving=false;
   g.light(o.x-c.sin*24,o.y+c.cos*24,z(o)+49,.67);
  }
  const boss=o.isBoss||o.worldBoss||o.bossType;
  const fullPose=type==='summon'||fall;
  const giant=o.veyreignFeral||o.ironMireForeman;
  const size=giant?476:boss?312:fullPose?summonCell:near?124:96,foot=giant?342:boss?220:fullPose?summonFoot:near?91:73;
  const h=z(o),humanLord=isVeyreignHuman(o);
  if(type==='enemy'){
   drawBossVolumes(pass,o,h,g.light);
   const ids=modifierKinds(o);
   if(ids.length)drawPerspectiveAura(pass,c,o,h,ids,time);
   if(near||v.lock===o||ids.length&&d(o)<760*760){
    const state=o.eliteHealing?'Healing':o.eliteGuardActive?'Guarding':'';
    const labelHeight=humanLord?71*VEYREIGN_HUMAN_SCALE:o.veyreignFeral?68*royalBeastScale(sheet.height,sheet.width)+18:boss?113:o.lastwatchCastellan?90:71;
    g.labels.push({x:o.x,y:o.y,h:h+labelHeight,enemy:o,
     text:o.lastwatchDisplayName||o.name||o.kind,modifiers:ids.length?ids:null,state});
   }
  }
  if(type==='npc'&&near)g.labels.push({x:o.x,y:o.y,h:h+(o.steamhallArt==='cat'?31:humanLord?69*VEYREIGN_HUMAN_SCALE:69),text:o.name,npc:true});
  if(o.steamhallArt==='cat'){
   shadow(o,11);
   stamp(o,48,36,1,()=>drawSteamSprite(ctx,performance.now()%3700<130?'blink':'cat',28,36),1);
   continue;
  }
  if(!fall||performance.now()/1000-fall.started<fall.duration*.76)shadow(o,boss?36:16);
  stamp(o,size,foot,1,cam=>{
   const pose={x:cam.x,y:cam.y+18,perspective:true};
   if(fall)drawDefeatedActor(ctx,fall,unit,w,pose);
   else if(type==='enemy'){
    const human=isHumanoidEnemy(o)?turnActor(getHumanoidEnemyActor(o),c):null;
    drawEncounterEnemy(ctx,unit,w,pose,{hideNameplate:true,perspective:true,human});
   }
   else if(type==='summon')drawSummons(ctx,p,pose,[unit]);
   else{
    fixtureWorld.objects=[{...unit,hideLabel:true,motionSource:o}];
    drawObjects(ctx,fixtureWorld,pose,p);
   }
  });
 }
 for(const o of (w.drops||[]).filter(a=>!a.collected&&d(a)<230400)){
  stamp(o,64,44,1,cam=>drawWorldDrops(ctx,{drops:[o]},cam),-1,3,true);
 }
 objects.sort((a,b)=>d(a)-d(b));
 for(const o of objects){
  if(c.project(o.x,o.y,z(o)+20).depth<c.cut-16)continue;
  stamp(o,110,84,1,cam=>{
   fixtureWorld.objects=[o];
   drawObjects(ctx,fixtureWorld,cam,p);
  },-1,3,true);
 }
 while(r.pages.length>Math.max(2,page+1))pass.release(r.pages.pop().canvas);
 g.bulbs.sort((a,b)=>a.d-b.d);
 r.lights.fill(0);
 for(const [i,o] of g.bulbs.slice(0,5).entries())r.lights.set([o.x,o.y,o.z,o.intensity],4*i);
}

function overlay(game,c,g){
 const {player:p,world:w,orbit:v,ctx}=game,{width:W,height:H}=ctx.canvas;
 const now=performance.now();
 const reticle=c.firstPerson?{x:W/2,y:H/2}:c.project(p.x+Math.sin(c.yaw)*200,p.y-Math.cos(c.yaw)*200,floorHeight(w,p.x,p.y)+33);
 // A compressed shoulder boom looks steeply down at the character.
 // Keep the aiming point on the visible approach in tight interiors.
 if(!c.firstPerson&&reticle.y<H*.25){
  const near=c.project(p.x+c.sin*56,p.y-c.cos*56,floorHeight(w,p.x,p.y)+33);
  reticle.x=near.x;reticle.y=Math.max(H*.25,near.y);
 }
 setInteractionSight(p,w,c,reticle);
 const near=selectInteractionTarget(w,p);
 ctx.save();
 const size=Math.round(Math.min(17,Math.max(12,W/88)));
 ctx.textAlign='center';ctx.font='bold '+size+'px Georgia, serif';ctx.lineWidth=3;ctx.lineJoin='round';
 function text(message,x,y,color='#f4dfb6'){
  ctx.strokeStyle='#120e0deb';ctx.strokeText(message,x,y);
  ctx.fillStyle=color;ctx.fillText(message,x,y);
 }
 const placed=[];
 // Reserve space for a focused elite before scenery or weaker foes.
 g.labels.sort((a,b)=>Number(!!b.modifiers)-Number(!!a.modifiers));
 for(const o of g.labels){
  const s=c.project(o.x,o.y,o.h);
  const lock=o.enemy&&o.enemy===v.lock;
  const distance=Math.hypot(o.x-p.x,o.y-p.y);
  const compact=o.modifiers&&!lock&&distance>305&&!o.state;
  const iconSize=compact?17:22;
  const iconWidth=o.modifiers?o.modifiers.length*(iconSize+2)-2:0;
  const title=o.state?o.text+' · '+o.state:o.text;
  // Keep the fixed-pixel health strip and glyphs above distant heads.
  if(o.modifiers)s.y-=compact?10:13;
  if((o.stairs||o.modifiers)&&s.depth>3)s.y=Math.max(s.y,compact?iconSize:lock?62:46);
  if(c.firstPerson&&lock&&s.y<48){s.y=48;s.x=W/2+66;}
  if(!o.text||s.depth<3||s.x<0||s.x>W||s.y<17||s.y>H*.87)continue;
  if(!lock&&(distance>(o.modifiers?760:o.stairs?400:236)||!hasCastPath(w,p.x,p.y,o.x,o.y,{endSkip:1})))continue;
  const labelWidth=compact?iconWidth+5:o.modifiers?Math.max(84,ctx.measureText(title).width,iconWidth)+10:134;
  const clashes=()=>placed.some(a=>Math.abs(a.x-s.x)<(a.labelWidth+labelWidth)*.5&&Math.abs(a.y-s.y)<(a.compact&&compact?iconSize+3:a.elite||o.modifiers?50:36));
  if(o.modifiers&&s.y>68&&clashes())s.y-=iconSize+3;
  if(!lock&&clashes())continue;
  s.labelWidth=labelWidth;s.elite=!!o.modifiers;s.compact=compact;
  placed.push(s);
  if(o.modifiers){
   const x=Math.max(iconWidth/2,Math.min(W-iconWidth/2,s.x));
   drawModifierIcons(ctx,o.modifiers,x,compact?s.y:s.y-size-iconSize/2-2,iconSize);
  }
  if(compact)continue;
  text(title,s.x,s.y,o.enemy?(o.enemy.eliteHealing?'#bbf69a':'#ffd3aa'):'#f6e6c9');
  if(o.enemy){
   const width=lock?92:65;
   ctx.fillStyle='#190e0d';ctx.fillRect(s.x-width/2-1,s.y+4,width+2,7);
   ctx.fillStyle='#cb4934';ctx.fillRect(s.x-width/2,s.y+5,width*Math.min(1,o.enemy.hp/(o.enemy.maxHp||o.enemy.hp)),4);
   if(lock)text('◆',s.x,s.y-(o.modifiers?size+iconSize+9:20));
  }
 }
 // One small indicator per side warns of a nearby opponent outside the view.
 if(!game.paused&&!game.dialogue?.active){
  const sides=new Set();
  for(const enemy of w.enemies||[]){
   if(!enemy||enemy.hp<=0||enemy.alive===false||enemy.remove||enemy.friendly||enemy.disposition==='friendly')continue;
   const dx=enemy.x-p.x,dy=enemy.y-p.y;
   if(dx*dx+dy*dy>145*145)continue;
   const pos=c.project(enemy.x,enemy.y,floorHeight(w,enemy.x,enemy.y)+28);
   if(pos.depth>=3&&pos.x>=0&&pos.x<W&&pos.y>=0&&pos.y<H)continue;
   const side=dx*c.cos+dy*c.sin<0?-1:1;
   if(sides.has(side)||!hasCastPath(w,p.x,p.y,enemy.x,enemy.y))continue;
   sides.add(side);text(side<0?'◀':'▶',side<0?23:W-23,H*.56,'#f27855');
  }
 }
 if(p.floatingTexts?.length)drawFloatingTexts(ctx,{floatingTexts:p.floatingTexts.flatMap(t=>{
  if(c.firstPerson&&Math.hypot(t.x-p.x,t.y-p.y)<22)return {...t,x:W*.44,y:H*.66+t.y-p.y};
  const s=c.project(t.x,t.y,floorHeight(w,t.x,t.y)+(c.firstPerson?56:74));
  return s.depth<3?[]:{...t,x:s.x,y:s.y};
 })},{x:0,y:0});
 if(!game.dialogue?.active&&!game.paused){
  if(g.eliteThreat)text(g.eliteThreat.text,W/2,H*.715,g.eliteThreat.color);
  const prompt=near?.name||near?.label||near?.kind;
  if(prompt){
   const line=prompt,x=W/2,y=H*.798,half=ctx.measureText(line).width/2+16;
   ctx.fillStyle='#120f10cc';ctx.fillRect(x-half,y-size-6,2*half,size+14);
   ctx.fillStyle='#c19a62';ctx.fillRect(x-half,y+7,2*half,1);
   text(line,x,y);
  }
  if(v.missed>now)text('No target in sight',W/2,H*.38);
  const heading=['N','NE','E','SE','S','SW','W','NW'][(Math.round(v.yaw/(Math.PI/4))+8)%8];
  text(heading,W/2,24,'#e4c48a');
  if(p.abilityCharge?.active){
   const x=Math.round(W/2)-23,y=Math.round(H*.59);
   const t=Math.min(1,Math.max(0,p.abilityCharge.progress||0));
   ctx.fillStyle='#180e10bc';ctx.fillRect(x-1,y-1,48,5);
   ctx.fillStyle=t>=1?'#fff2c7':'#daa55c';ctx.fillRect(x,y,Math.round(46*t),3);
  }
  if(!v.lock){
   const s=reticle;
   ctx.fillStyle='#1d1413';ctx.fillRect(s.x-2,s.y-2,5,5);
   ctx.fillStyle='#fff1c9';ctx.fillRect(s.x-1,s.y-1,3,3);
  }
 }
 ctx.restore();
}
export function drawThirdPerson(game){
 const v=game.orbit;
 const r=v.renderer??=createRenderer();
 if(!r||r.pass.lost){v.unavailable=true;return false;}
 const c=cameraFrame(game);
 const g=sceneGeometry(r,c,game);
 const actor=shoulderActor(game,c);
 populate(game,r,c,g,actor);
 r.pass.finish(game.ctx,c,r.lights,r.sheet,material('horizon'));
 if(c.firstPerson&&!c.speaker)drawFirstPersonHands(game,actor);
 v.dialogueShot=!!c.speaker;
 if(!c.speaker)overlay(game,c,g);
 return true;
}
