const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(path.resolve(process.env.RUNALIS_NODE_MODULES || 'node_modules', 'playwright'));
const base = process.env.RUNALIS_URL || 'http://127.0.0.1:8768';
const preview = process.env.RUNALIS_ART_PREVIEW;
const launchGame = require('./browser-game-smoke.cjs');

function saveFrames(frames, prefix = '') {
  if (!preview) return;
  for (const [name, png] of Object.entries(frames)) {
    fs.writeFileSync(path.join(preview, prefix + name + '.png'), Buffer.from(png.split(',')[1], 'base64'));
  }
}

async function verifyHellstalker(page) {
  await page.goto(base + '/combat-overhaul-lab.html?skill=fellhunterBombToss&morph=hellstalker');
  await page.waitForFunction(() => window.combatReview?.game?.player?.classId === 'fellhunter');
  const result = await page.evaluate(async () => {
    const { selectAbilityMorph } = await import('/src/abilityMorphSystem.js');
    const { updateCombat, useAbility } = await import('/src/combat.js');
    const { getSubclassCombatState } = await import('/src/subclassCombat.js');
    const { drawHellstalkerEffect } = await import('/src/hellstalkerArt.js');
    const review = window.combatReview;
    review.reset('fellhunter');
    const { player, world } = review.game;
    const ids = ['fellhunterBearTrap', 'fellhunterCaltrops', 'fellhunterBombToss'];
    review.game.dev.equip([...ids, null, 'block']);
    for (const id of ids) {
      review.game.dev.setMastery(id, 20);
      if (!selectAbilityMorph(player, id, 'hellstalker', 100).ok) throw Error('Morph unavailable: ' + id);
    }
    const target = world.enemies[0];
    world.enemies = [target];
    Object.assign(target, { x: player.x + 470, y: player.y, hp: 10000, maxHp: 10000 });
    const input = { combatAimX: 1, combatAimY: 0, hasAim: true };
    let now = 100;
    Object.defineProperty(performance, 'now', { value: () => now * 1000, configurable: true });
    updateCombat(player, world, input, 0, now, () => {});
    player.maxSpirit = player.spirit = player.maxStamina = player.stamina = 10000;
    const cast = slot => {
      if (!useAbility(slot, player, world, () => {}, now, input)) throw Error('Cast failed: ' + ids[slot]);
    };
    const advance = seconds => {
      for (let remaining = seconds; remaining > 1e-6;) {
        const dt = Math.min(remaining, .02);
        remaining -= dt;
        now += dt;
        updateCombat(player, world, input, dt, now, () => {});
        for (const fx of world.effects) fx.age = (fx.age || 0) + dt;
        world.effects = world.effects.filter(fx => fx.age < fx.ttl);
      }
    };
    const frames = {};
    const capture = name => {
      review.draw(now);
      frames[name] = document.querySelector('#arena').toDataURL('image/png');
    };
    cast(0);
    const trap = getSubclassCombatState(player).fields[0];
    const initialSeal = world.effects.find(f => f.abilityId === ids[0] && f.geometry === 'field');
    capture('seal-arming');
    advance(.65);
    const armedSeal = world.effects.find(f => f.abilityId === ids[0] && f.geometry === 'field' && f.armed);
    capture('seal-armed');
    cast(1);
    const setup = getSubclassCombatState(player).fields.find(f => f.a.id === ids[1]);
    Object.assign(target, { x: setup.x + 90, y: setup.y });
    advance(.04);
    const hp = target.hp;
    cast(2);
    const warning = world.effects.find(f => f.geometry === 'hellWarning');
    advance(.28);
    const warningStillActive = world.effects.includes(warning) && !world.effects.some(f => f.geometry === 'hellRupture');
    capture('rupture-warning');
    advance(.13);
    const impact = world.effects.find(f => f.geometry === 'hellRupture');
    const flash = world.effects.find(f => f.geometry === 'flashover');
    capture('rupture-impact');
    advance(.36);
    capture('rupture-recovery');

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 420;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const sample = (effect, age, camera = { x: 0, y: 0 }) => {
      ctx.clearRect(0, 0, 420, 420);
      const fx = { ...effect, x: 200, y: 200, age };
      const before = JSON.stringify(fx);
      drawHellstalkerEffect(ctx, fx, camera);
      if (before !== JSON.stringify(fx) || ctx.globalAlpha !== 1 || ctx.getLineDash().length)
        throw Error('Drawing changed effect or context state');
      return ctx.getImageData(30 - camera.x, 30 - camera.y, 340, 340).data;
    };
    const countRim = (pixels, radius) => {
      let count = 0;
      for (let i = 0; i < 120; i++) {
        const angle = i * Math.PI / 60;
        const x = Math.round(170 + radius * Math.cos(angle));
        const y = Math.round(170 + radius * Math.sin(angle));
        if (pixels[(y * 340 + x) * 4 + 3] > 120) count++;
      }
      return count;
    };
    const tell = sample(warning, .27);
    const sampleEarly = sample(warning, .03);
    const shifted = sample(warning, .27, { x: 13, y: 11 });
    const strike = sample(impact, .08);
    const late = sample(impact, .48);
    return {
      frames, armed: initialSeal.armed, trapRadius: trap.radius,
      sealRim: countRim(sample(armedSeal, .12), trap.radius),
      warningRim: countRim(tell, warning.radius), warningStillActive,
      matchingImpact: warning.x === impact.x && warning.y === impact.y && warning.radius === impact.radius,
      damaged: target.hp < hp, flashover: !!flash,
      animated: tell.some((v, i) => v !== sampleEarly[i]),
      decays: strike.some((v, i) => v !== late[i]),
      cameraPixelDifferences: tell.reduce((count, v, i) => count + Number(i % 4 === 3 && Math.abs(v - shifted[i]) > 16), 0)
    };
  });
  saveFrames(result.frames);
  assert.equal(result.armed, false);
  assert(result.trapRadius > 55 && result.sealRim >= 80);
  assert(result.warningRim >= 100 && result.warningStillActive);
  assert(result.matchingImpact && result.damaged && result.flashover);
  assert(result.animated && result.decays);
  assert(result.cameraPixelDifferences <= 20, `Warning camera difference: ${result.cameraPixelDifferences} pixels`);
}

async function verifyArrival(page) {
  const layouts = await page.evaluate(async () => {
    const { drawPresentationFront } = await import('/src/presentationRenderer.js');
    const subtitle = 'A Lantern River village with a busy harvest market, a hilltop bell and a working millrace.';
    return [1100, 420, 300, 190].map(width => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = 220;
      const ctx = canvas.getContext('2d');
      const lines = [];
      const fillText = ctx.fillText.bind(ctx);
      ctx.fillText = (line, x, y, maxWidth) => {
        lines.push({ line, x, y, maxWidth, nativeWidth: ctx.measureText(line).width });
        fillText(line, x, y, maxWidth);
      };
      const player = { hp: 100, maxHp: 100, poiArrival: {
        name: 'Bellwade', type: 'Settlement', danger: 'Recommended Level 7', subtitle,
        duration: 4200, shownAt: performance.now() - 500
      } };
      drawPresentationFront(ctx, { enemies: [] }, player, { x: 0, y: 0 });
      return { lines, subtitle, width, height: canvas.height };
    });
  });
  for (const { lines, subtitle, width, height } of layouts) {
    assert(lines.length >= (width < 500 ? 4 : 3));
    assert.equal(lines.slice(2).map(item => item.line).join(' '), subtitle);
    for (const entry of lines) {
      assert(entry.maxWidth <= width - 60 && entry.x === width / 2 && entry.y < height - 9);
    }
    assert(lines.slice(2).every(entry => entry.nativeWidth <= entry.maxWidth));
  }
}

async function verifyWheel(page) {
  await page.evaluate(async () => {
    const { drawBellwadeObject } = await import('/src/bellwadeArt.js');
    const wheel = { x: 235.8 * 32, y: 111.4 * 32, bellwadeArt: 'wheel' };
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 100;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let time = 0;
    Object.defineProperty(performance, 'now', { value: () => time, configurable: true });
    window.wheelSample = ms => {
      time = ms;
      ctx.clearRect(0, 0, 100, 100);
      drawBellwadeObject(ctx, wheel, { x: wheel.x - 50, y: wheel.y - 50 }, {}, { mode: 'overworld' });
      return canvas.toDataURL();
    };
  });
  const frames = await page.evaluate(() => [0, 60, 375, 1000].map(window.wheelSample));
  assert.equal(frames[0], frames[1], 'The wheel holds each pose');
  assert.notEqual(frames[0], frames[2], 'The paddles advance');
  assert.equal(frames[0], frames[3], 'The next set of paddles matches the cycle');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.evaluate(() => window.wheelSample(375)), frames[0]);
}

async function verifyVessel(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1360, height: 800 },
    isMobile: mobile, hasTouch: mobile
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/src/main.js*', route => route.fulfill({
    contentType: 'text/javascript',
    body: fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8') + '\nwindow.artGame=()=>currentGame;'
  }));
  await launchGame(page, base);
  await page.waitForFunction(() => window.artGame()?.started);
  const result = await page.evaluate(async () => {
    const { createDungeonWorld } = await import('/src/dungeonSystem.js');
    const { makeEnemy } = await import('/src/overworldUtils.js');
    const { createPlayer, chooseClass } = await import('/src/player.js');
    const { handleBellwadeInteraction } = await import('/src/bellwadeQuest.js');
    const { BELLWADE_ROOM } = await import('/src/bellwadeQuestData.js');
    const { updateBellwadeCombat } = await import('/src/bellwadeCombat.js');
    const { drawBellwadeTells } = await import('/src/bellwadeArt.js');
    const { useAbility, updateCombat } = await import('/src/combat.js');
    const { unlockActiveAbility, assignAbilityToSlot } = await import('/src/abilityLoadoutSystem.js');
    const { getAbilityMastery } = await import('/src/abilityMasterySystem.js');
    const { asset } = await import('/src/spriteArt.js');
    const atlases = ['fae-spirit-golem', 'fae-spirit-fairy', 'fae-spirit-hunter'].map(asset);
    for (let i = 0; i < 100 && !atlases.every(a => a.ready); i++) await new Promise(r => setTimeout(r, 20));
    if (atlases.some(a => !a.ready)) throw Error('Fae spirit atlas did not load');
    const g = window.artGame();
    const player = g.player;
    const world = g.world = createDungeonWorld({ dungeonId: 'bellwadeOldMill' });
    const room = BELLWADE_ROOM.collector;
    const vessel = world.objects.find(o => o.bellwadeStation === 0);
    Object.assign(player, { x: vessel.x + 21, y: vessel.y + 11, poiArrival: null });
    const partner = createPlayer('Fae partner');
    chooseClass(partner, 'thornbinder', undefined, { startingSubclass: 'fae' });
    Object.assign(partner, { active: true, joined: true, slot: 2, playerNumber: 2,
      x: vessel.x + 115, y: vessel.y + 39, spiritAwakened: true });
    player.coop.players = [partner];
    const boss = makeEnemy('cultist', 'visual-lysa', 'Lysa Venn, the Dawn’s Tithe', room.cx, room.cy, {
      hp: 740, maxHp: 740, isBoss: true, bellwadeBoss: 'collector', bellwadeRound: 1, bellwadeStationIndex: 0
    });
    world.enemies = [boss];
    world.bossArena = { phase: 'active', x: room.x * 32, y: room.y * 32, w: room.w * 32, h: room.h * 32 };
    world.dungeonState.bellwadeBattle = 'collector';
    const now = performance.now() / 1000;
    const input = { hasAim: true, combatAimX: -1, combatAimY: 0 }, log = () => {};
    const summonId = 'thornbinderSummonThornlings';
    unlockActiveAbility(partner, summonId, { autoAssignEmpty: false });
    getAbilityMastery(partner, summonId, true).level = 20;
    if (!assignAbilityToSlot(partner, 0, summonId).ok) throw Error('Could not equip Fae spirits');
    updateCombat(partner, world, input, 0, now, log);
    partner.spirit = partner.maxSpirit = 1000;
    if (!useAbility(0, partner, world, log, now, input)) throw Error('Could not summon Fae spirits');
    partner.summons.forEach((s, i) => Object.assign(s, { x: vessel.x + 25 + i * 38, y: vessel.y + 30 + i % 2 * 18 }));
    updateBellwadeCombat(boss, world, player, .42, now, g);
    const attack = boss.bellwadeAttack;
    if (attack?.key !== 'vessel' || attack.station !== 0) throw Error('Expected a locked vessel attack');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 320;
    const c = canvas.getContext('2d', { willReadFrequently: true });
    const camera = { x: vessel.x - 160, y: vessel.y - 160 };
    const captureTell = () => {
      c.clearRect(0, 0, 320, 320);
      drawBellwadeTells(c, world, camera);
      return c.getImageData(0, 0, 320, 320).data;
    };
    const alpha = (pixels, x, y) => pixels[(y * 320 + x) * 4 + 3];
    const before = captureTell();
    const frames = {};
    const capture = name => {
      g.drawSplitScreen([player, partner]);
      frames[name] = g.canvas.toDataURL('image/png');
    };
    capture('vessel-warning');
    handleBellwadeInteraction(g, vessel);
    const after = captureTell();
    capture('vessel-interrupted');
    const hp = [player.hp, partner.hp];
    updateBellwadeCombat(boss, world, player, 1.1, now + 1.1, g);
    const recovery = captureTell();
    const interrupted = attack.released && attack.vesselInterrupted && !world.effects.some(f => f.move === 'vessel') &&
      hp[0] === player.hp && hp[1] === partner.hp;

    boss.bellwadeAttack = null;
    boss.bellwadeRound = 3;
    boss.bellwadeStationIndex = 1;
    updateBellwadeCombat(boss, world, player, 1.43, now + 2.53, g);
    capture('vessel-fired');
    return {
      frames, summons: partner.summons.length, views: g.currentSplitLayout.viewports.length,
      armed: alpha(before, 84, 160) > 90, cleared: alpha(after, 84, 160) === 0,
      cue: alpha(after, 150, 127) > 150 && alpha(recovery, 150, 127) > 100, interrupted,
      fired: !boss.bellwadeAttack.vesselInterrupted && world.effects.some(f => f.move === 'vessel')
    };
  });
  saveFrames(result.frames, mobile ? 'mobile-' : 'desktop-');
  assert.deepEqual(errors, []);
  assert.equal(result.summons, 3);
  assert.equal(result.views, 2);
  assert(result.armed && result.cleared && result.cue && result.interrupted && result.fired);
  await page.close();
}

(async () => {
  if (preview) fs.mkdirSync(preview, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await verifyHellstalker(page);
    await verifyArrival(page);
    await verifyWheel(page);
    assert.deepEqual(errors, []);
    await page.close();
    for (const mobile of [false, true]) await verifyVessel(browser, mobile);
    console.log('PASS Hellstalker setup and impact, four arrival widths, reduced-motion waterwheel, and vessel interruption/discharge in desktop and emulated mobile split-screen');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
