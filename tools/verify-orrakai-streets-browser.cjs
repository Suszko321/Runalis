const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require(process.env.RUNALIS_NODE_MODULES + '/playwright');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'tmp', 'orrakai-streets');
const origin = 'http://orrakai.test';

(async () => {
  const browser = await chromium.launch({channel: 'msedge', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1100, height: 600}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(origin + '/**', async route => {
      const pathname = new URL(route.request().url()).pathname;
      if (pathname === '/') return route.fulfill({contentType: 'text/html', body: '<canvas width="1100" height="560"></canvas>'});
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({status: 404});
      return route.fulfill({path: file});
    });
    await page.goto(origin);
    await page.evaluate(async () => {
      const {createCapitalHubWorld} = await import('/src/hubSystem.js');
      const {createPlayer} = await import('/src/player.js');
      const {draw} = await import('/src/render.js');
      const {asset} = await import('/src/spriteArt.js');
      const {orrakaiArtReady} = await import('/src/orrakaiRenderer.js');
      const {material} = await import('/src/highlandArt.js');
      const canvas = document.querySelector('canvas');
      window.review = {canvas, draw, world: createCapitalHubWorld(), player: createPlayer('Street review'),
        artReady: () => !!material('scenery') && orrakaiArtReady() && asset('props-core').ready && asset('terrain-core').ready};
    });
    await page.waitForFunction(() => review.artReady());
    const evidence = await page.evaluate(async () => {
      const {world, draw, player} = review;
      const {queueOrrakaiPerimeterLayers} = await import('/src/orrakaiRenderer.js');
      const {drawObjects} = await import('/src/objectRenderer.js');
      const {isActorPositionPassable, moveActorWithCollision} = await import('/src/world.js');
      const {WORLD_ART_STANDARD} = await import('/src/worldArtDirection.js');
      const {TILE} = await import('/src/data.js');
      const camera = {x: 960, y: 1150};
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 420;
      const ctx = canvas.getContext('2d');
      const layers = [];
      queueOrrakaiPerimeterLayers(ctx, world, camera, layers);
      // Overlapping colour markers isolate the production depth sort from animation.
      const gateFoot = Math.max(...layers.map(layer => layer.sortY));
      const marker = (x, y, color) => ({y: y + WORLD_ART_STANDARD.actorFootOffset, drawActor: () => {
        ctx.fillStyle = color;
        ctx.fillRect(x - camera.x, 1354 - camera.y, 8, 8);
      }});
      layers.push(marker(1060, gateFoot - 40, '#ff0000'), marker(1160, gateFoot - 40, '#ff0000'),
        marker(1270, gateFoot + 6, '#00ff00'));
      drawObjects(ctx, {...world, objects: []}, camera, null, layers);
      const pixel = x => Array.from(ctx.getImageData(x - camera.x + 3, 1357 - camera.y, 1, 1).data);
      const depth = {behindPier: pixel(1060), behindOpening: pixel(1160), inFront: pixel(1270)};

      // The party cutaway draws the gate in a scratch buffer before compositing.
      const gate = [257,257,254,237];
      const prototype = CanvasRenderingContext2D.prototype;
      const drawImage = prototype.drawImage;
      let gateDraws = 0;
      prototype.drawImage = function(image, ...args) {
        if (image.src?.endsWith('/highlands/scenery.png') && gate.every((value, i) => value === args[i])) gateDraws++;
        drawImage.call(this,image, ...args);
      };
      Object.assign(player, {x: 1060, y: 1360});
      try { draw(ctx, world, player, camera); }
      finally { prototype.drawImage = drawImage; }
      const arrival = [];
      queueOrrakaiPerimeterLayers(ctx,world,camera,arrival,[world.spawn]);
      ctx.fillStyle='#00ff00';
      ctx.fillRect(world.spawn.x-camera.x-4,world.spawn.y-camera.y-30,8,8);
      drawObjects(ctx,{...world,objects:[]},camera,null,arrival);
      const visible=Array.from(ctx.getImageData(world.spawn.x-camera.x,world.spawn.y-camera.y-26,1,1).data);
      if(visible.join(',')!=='0,255,0,255')throw Error('South gate covered the arriving player');

      // The inclined street and the vertical arch have different transforms.
      // Check a full standing silhouette through each side of the opening.
      const {paintWorld,upright,projectPoint}=await import('/src/worldView.js');
      for(const offset of [-65,0,65]){
        const actor={x:world.spawn.x+offset,y:world.spawn.y};
        paintWorld(ctx,world,actor,camera,{},(c,w,a,cam)=>{
          const queue=[];
          queueOrrakaiPerimeterLayers(c,w,cam,queue,[a]);
          const x=a.x-cam.x,y=a.y-cam.y+18;
          upright(c,x,y,()=>{c.fillStyle='#00ff00';c.fillRect(x-10,y-64,20,64);});
          drawObjects(c,{...w,objects:[]},cam,null,queue);
        });
        const foot=projectPoint({x:actor.x,y:actor.y+18},camera,480,420);
        for(const h of [5,30,60]){
          const [r,g,b]=ctx.getImageData(Math.round(foot.x),Math.round(foot.y)-h,1,1).data;
          if(g<250||r>5||b>5)throw Error('Projected South Gate hid the player at '+offset+', '+h);
        }
      }
      const canWalk = (x, y) => isActorPositionPassable(world, x, y, 12);
      const canCross = (x, y, dy) => {
        const actor = {x, y};
        moveActorWithCollision(actor, world, 0, dy, 12);
        return Math.abs(actor.y - y - dy) < 1;
      };
      const southDoors = world.buildings.filter(b => b.y === 36).map(b => {
        const x = (b.x + b.door + 1) * TILE;
        const y = (b.y + b.h) * TILE + 16;
        return canCross(x, y, -52) && !canWalk(x, y + TILE);
      });
      const stairs = world.terraces.flatMap(t => t.stairs.map(([left, right]) =>
        [left + .5, right + .5].every(x => canCross(x * TILE, (t.y - .5) * TILE, (t.h + 1) * TILE))));
      const lamps = world.objects.filter(o => o.id.startsWith('orrakai-kit-light-'));
      const pairs = lamps.filter(o => o.lanternFacing === 1).map(left => {
        const right = lamps.find(o => o.id === 'orrakai-kit-light-' + (Number(left.id.split('-').at(-1)) + 1));
        return right?.lanternFacing === -1 && left.y === right.y && left.x < right.x &&
          canWalk(left.x, left.y) && canWalk(right.x, right.y);
      });
      return {...depth, gateDraws, gatePassage: canCross(36.5 * TILE, 42.5 * TILE, 3 * TILE), southDoors, stairs, pairs};
    });
    assert.equal(evidence.gateDraws, 1, 'The full renderer draws the South Gate once with a player behind a pier');
    assert.notDeepEqual(evidence.behindPier, [255, 0, 0, 255], 'The far-side actor is hidden by the pier');
    assert.equal(evidence.behindPier[3], 255, 'The pier is opaque');
    assert.deepEqual(evidence.behindOpening, [255, 0, 0, 255], 'The open arch reveals the far-side actor');
    assert.deepEqual(evidence.inFront, [0, 255, 0, 255], 'The near-side actor covers the gate in the same frame');
    assert(evidence.gatePassage, 'The original gate passage remains walkable');
    assert.deepEqual(evidence.southDoors, [true, true, true]);
    assert.deepEqual(evidence.stairs, [true, true, true, true]);
    assert.deepEqual(evidence.pairs, [true, true, true, true, true, true]);

    for (const [name, x, y, playerX, playerY] of [
      ['south-gate', 1168, 1275, 1168, 1388], ['south-west', 565, 1245, 736, 1392],
      ['market-stairs', 1040, 1020, 1264, 1068], ['upper-stairs', 1492, 615, 1168, 642],
      ['north-gate', 1168, 285, 1488, 240]
    ]) {
      await page.evaluate(([x, y, playerX, playerY]) => {
        const {draw, world, player, canvas} = review;
        Object.assign(player, {x: playerX, y: playerY});
        draw(canvas.getContext('2d'), world, player, {x: x - canvas.width / 2, y: y - canvas.height / 2});
      }, [x, y, playerX, playerY]);
      await page.locator('canvas').screenshot({path: path.join(out, name + '.png')});
    }
    assert.deepEqual(errors, []);
    console.log('PASS Orrakai gate depth, south door approaches, four stair crossings and six grounded lamp pairs.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
