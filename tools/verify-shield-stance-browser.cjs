const assert = require('node:assert/strict');
const { chromium } = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    const base = process.env.RUNALIS_URL || 'http://127.0.0.1:8766';
    await page.route(`${base}/shield-review`, route => route.fulfill({ body: '<canvas width="720" height="380"></canvas>', contentType: 'text/html' }));
    await page.goto(`${base}/shield-review`);
    const result = await page.evaluate(async () => {
      const { ITEMS } = await import('/src/data.js');
      const { createPlayer, addItem } = await import('/src/player.js');
      const { equipGearEntry } = await import('/src/equipmentProgressionSystem.js');
      const { fittedWearable } = await import('/src/playerWearableArt.js');
      const { isFactionGuard } = await import('/src/factionEquipmentArt.js');
      const { drawHumanActor } = await import('/src/humanRenderer.js');
      const { sampleEquipmentStance, WEAPON_READY_SECONDS } = await import('/src/weaponStance.js');
      const { asset } = await import('/src/spriteArt.js');
      const shields = Object.values(ITEMS).filter(item => isFactionGuard({ equipment: { trinket: item.id } }));
      const canvas = document.querySelector('canvas');
      const ctx = canvas.getContext('2d');
      const rapier = asset('tideglass-rapier');
      const bodies = ['male', 'female'].map(body => asset(`human-${body}`));
      const atlases = shields.map(item => asset(fittedWearable(item.id).sheet));
      for (let i = 0; i < 150 && [rapier, ...bodies, ...atlases].some(image => !image.ready); i++) {
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      if ([rapier, ...bodies, ...atlases].some(image => !image.ready)) throw Error('Shield review assets failed to load');

      const world = { enemies: [] };
      const facings = [[0, 1], [1, 0], [0, -1], [-1, 0]];
      const check = (condition, label) => { if (!condition) throw Error(label); };
      function draw(actor, stance, shieldImage, label) {
        const original = ctx.drawImage;
        const calls = [];
        ctx.drawImage = function (image, ...rect) {
          calls.push({ image, rect });
          original.call(this, image, ...rect);
        };
        const before = JSON.stringify(actor);
        try {
          drawHumanActor(ctx, actor, { x: 0, y: 0 }, { ...stance, scale: 2.5, animationTime: 0 });
        } finally {
          ctx.drawImage = original;
        }
        check(JSON.stringify(actor) === before, `${label} mutated the actor`);
        check(calls.filter(call => call.image === shieldImage).length === 1, `${label} must draw one equipped shield`);
        const body = calls.findIndex(({ image, rect }) => image.width === 256 && image.height === 320 && rect[2] === 64 && rect[3] > 10);
        const shield = calls.findIndex(call => call.image === shieldImage);
        const weapon = calls.findIndex(call => call.image === rapier.image);
        check(body >= 0 && weapon >= 0, `${label} must draw the body and weapon`);
        return { body, shield, weapon, column: Math.floor(calls[shield].rect[0] / 64), rect: calls[shield].rect.slice(4) };
      }

      let samples = 0;
      for (const [index, item] of shields.entries()) {
        for (const bodyType of ['male', 'female']) {
          for (const [direction, [dirX, dirY]] of facings.entries()) {
            const actor = createPlayer('Shield review');
            actor.skillState.combat.level = 100;
            actor.combatLevel = 100;
            actor.inventory = [];
            actor.equipment = { weapon: 'tideglassRapier' };
            actor.equippedGear = {};
            check(addItem(actor, item.id) && equipGearEntry(actor, 0), `Could not equip ${item.id}`);
            check(actor.equipment.trinket === item.id && actor.equipment.weapon === 'tideglassRapier', `${item.id} must equip in Charm`);
            Object.assign(actor, { bodyType, dirX, dirY, x: 90 + 180 * direction, y: 145, combatState: { attackId: 0 } });
            ctx.clearRect(direction * 180, 0, 180, 380);
            const idle = draw(actor, sampleEquipmentStance(actor, world, 0), atlases[index].image, `${item.id} stowed`);
            check(direction === 2 ? idle.body < idle.weapon && idle.weapon < idle.shield : idle.shield < idle.weapon && idle.weapon < idle.body,
              `${item.id} stowed shield must cover the weapon from outside the character's back`);
            actor.combatState.attackId++;
            const drawn = sampleEquipmentStance(actor, world, 1);
            check(drawn.ready && !drawn.shieldStowed && !drawn.weaponSheathed, 'Attack must draw both pieces of equipment');
            actor.y = 320;
            const held = draw(actor, drawn, atlases[index].image, `${item.id} held`);
            check((held.shield < held.body) === [2, 3].includes(direction), `${item.id} held shield is on the wrong body layer`);
            check(held.column === direction && idle.column === (direction + 2) % 4, `${item.id} shield face must point outward when mounted`);
            check(idle.rect.join() !== held.rect.join(), `${item.id} did not move between back and offhand`);
            check(!sampleEquipmentStance(actor, world, WEAPON_READY_SECONDS + .999).shieldStowed, 'Shield put away too early');
            check(sampleEquipmentStance(actor, world, WEAPON_READY_SECONDS + 1.001).shieldStowed, 'Shield did not stow after combat');
            samples++;
          }
        }
      }

      for (const weapon of [null, 'cindervowBow']) {
        const actor = { id: 'shield-only', equipment: { weapon, trinket: 'crackedVowShield' }, actionState: { blocking: true } };
        const guard = sampleEquipmentStance(actor, world, 0);
        check(guard.ready && !guard.weaponSheathed && !guard.shieldStowed, 'Blocking must draw the shield with a bow or empty weapon slot');
        actor.actionState.blocking = false;
        check(sampleEquipmentStance(actor, world, 7).shieldStowed, 'Shield stow must be independent of weapon type');
        const threat = { enemies: [{ hp: 10, combatTargetKind: 'player', combatTargetId: actor.id }] };
        check(!sampleEquipmentStance(actor, threat, 8).shieldStowed, 'Targeted actors must raise their shields');
      }
      return { shields: shields.length, samples, starterShield: shields.some(item => item.id === 'crackedVowShield') };
    });
    assert(result.starterShield);
    assert.equal(result.samples, result.shields * 8);
    console.log(`PASS ${result.shields} Charm shields equipped and drawn in both stances, both body types and all four facings`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
