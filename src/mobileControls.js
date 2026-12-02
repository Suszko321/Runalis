import {HOTBAR_SLOT_COUNT} from './hotbarConfig.js';
import {hudArtIcon} from './artIcons.js';

// Control glyphs are UI vectors; equipped skills retain their authored artwork.
function controlIcon(name) {
  const paths = {
    attack:'<path d="m8 18 3-7L23 2l-2 12-7 3M6 13l7 7M8 18l-5 5M2 21l3 3"/>',
    sprint:'<circle cx="17" cy="4" r="2"/><path d="m10 9 4-2 4 5 4 1M14 7l-3 8 5 3-2 6M11 15l-5 6H2M3 9h5M1 13h5"/>',
    dash:'<path d="M3 17h17l-5-5M20 17l-5 5M5 14a8 8 0 0 1 13-9M3 4v6h6"/>',
    interact:'<path d="M4 3h16a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-9l-6 4v-4H4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z"/><path d="M7 11h.1M12 11h.1M17 11h.1" stroke-width="3"/>',
  };
  return `<svg viewBox="0 0 26 26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}

// Touch is another controller for the host player. It never changes saved bindings.
export function isMobileInputDevice() {
  return navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
}

export async function requestMobileLandscape() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
    await screen.orientation?.lock?.('landscape');
  } catch {
    // iOS and embedded browsers may require the player to rotate the device.
  }
}

export function initMobileShell() {
  if (!isMobileInputDevice()) return;
  document.body.classList.add('mobile-input');
  const rotate = document.createElement('div');
  rotate.id = 'mobileRotate';
  rotate.setAttribute('role', 'dialog');
  rotate.setAttribute('aria-label', 'Landscape play');
  rotate.innerHTML = '<div><h2>Turn your device sideways</h2><p>Runalis plays best in landscape.</p><button data-mobile-landscape>Enter fullscreen</button><button data-mobile-portrait>Continue in portrait</button></div>';
  document.body.append(rotate);
  rotate.querySelector('[data-mobile-landscape]').onclick = requestMobileLandscape;
  rotate.querySelector('[data-mobile-portrait]').onclick = () => rotate.classList.add('dismissed');
  addEventListener('orientationchange', () => rotate.classList.remove('dismissed'));
  matchMedia('(orientation: landscape)').addEventListener('change', () => rotate.classList.remove('dismissed'));
  document.addEventListener('click', event => {
    if (event.target.closest('[data-load],#continueGameBtn,#newGameBtn,#createProfileBtn')) requestMobileLandscape();
  }, true);
}

export function createMobileControls(game, actions) {
  if (!isMobileInputDevice()) return null;
  const root = document.createElement('div');
  root.id = 'mobileControls';
  root.setAttribute('aria-label', 'Touch controls');
  root.innerHTML = `<div class="mobile-tools"><button data-action="menu">Menus</button><button data-action="pause">Pause</button></div>
    <div class="mobile-gameplay"><div id="mobileStick" role="group" aria-label="Movement thumbstick"><span></span></div>
    <div class="mobile-actions">${Array.from({length:HOTBAR_SLOT_COUNT}, (_, i) => `<button class="mobile-skill" data-hold="ability${i}" aria-label="Skill slot ${i+1}" hidden><span class="mobile-skill-name">Skill ${i+1}</span><span class="mobile-skill-icon" aria-hidden="true"></span><span class="mobile-skill-shade" aria-hidden="true"></span><small></small><span class="mobile-skill-charges" aria-hidden="true"></span><span class="mobile-skill-resource" aria-hidden="true">LOW</span><span class="mobile-skill-channel" aria-hidden="true">CAST</span><span class="mobile-skill-progress" aria-hidden="true"></span></button>`).join('')}
    <button data-hold="attack" class="mobile-attack" aria-label="Attack. Hold for heavy attack." title="Attack · Hold for heavy attack">${controlIcon('attack')}</button>
    <button data-hold="sprint" class="mobile-utility" aria-label="Sprint">${controlIcon('sprint')}<small>Sprint</small></button><button data-hold="dash" class="mobile-utility" aria-label="Dodge">${controlIcon('dash')}<small>Dodge</small></button><button data-hold="interact" class="mobile-interact" aria-label="Interact">${controlIcon('interact')}<small>Interact</small></button></div></div>
    <div class="mobile-aim-reticle" hidden aria-hidden="true"></div>`;
  document.body.append(root);
  const input = {connected:true, mobile:true, slotIndex:-2, moveX:0, moveY:0};
  const pointers = new Map();
  const pointerTypes = new Map();
  const abort = new AbortController();
  const listen = (target, type, fn, options={}) => target.addEventListener(type, fn, {signal:abort.signal, passive:false,...options});
  const stick = root.querySelector('#mobileStick');
  const knob = stick.querySelector('span');
  const reticle = root.querySelector('.mobile-aim-reticle');
  let aimPointerId = null, aimPoint = null;
  let stickId = null, uiAt = 0, wasBlocked = false;
  const originalHeight = game.canvas.height;
  function resizeCanvas() {
    const rect = game.canvas.getBoundingClientRect();
    if (rect.width && rect.height) game.canvas.height = Math.round(game.canvas.width * rect.height/rect.width);
  }
  resizeCanvas();
  const held = name => [...pointers.values()].some(value => value === name);
  function reset() {
    pointers.clear(); pointerTypes.clear(); stickId = null;
    aimPointerId = aimPoint = null;
    input.mouseAimActive = false;
    reticle.hidden = true;
    for (const key of Object.keys(input)) if (/(Held|Pressed|Released)$/.test(key)) input[key] = false;
    input.moveX = input.moveY = 0;
    knob.style.transform = '';
    root.querySelectorAll('.held').forEach(el => el.classList.remove('held'));
  }
  function blocked() {
    return game.caravanCinema || game.paused || game.dialogue?.active&&!game.dialogue.actor?.networkRemote || game.isActorInterfaceBusy(game.player) ||
      game.couchCoopJoinMenu?.active ||
      !!document.querySelector('#yourOrderLedger,#characterCreatorOverlay.active,#pvpArenaOverlay.active');
  }
  function move(event) {
    const rect = stick.getBoundingClientRect(), radius = rect.width * .35;
    const x = event.clientX - rect.left - rect.width/2, y = event.clientY - rect.top - rect.height/2;
    const length = Math.hypot(x,y), scale = Math.min(1, radius/(length || 1));
    input.moveX = length > radius*.16 ? x/Math.max(radius,length) : 0;
    input.moveY = length > radius*.16 ? y/Math.max(radius,length) : 0;
    knob.style.transform = `translate(${x*scale}px,${y*scale}px)`;
  }
  function capture(element,id) {
    // A browser can end/reassign a contact before capture is established.
    // Global termination and touch reconciliation still own its cleanup.
    try { element.setPointerCapture(id); } catch {}
  }
  listen(root, 'pointerdown', event => {
    const button = event.target.closest('[data-hold]');
    if (!button && event.target !== stick && !stick.contains(event.target)) return;
    event.preventDefault(); event.stopPropagation(); actions.unlock();
    if (blocked() || game.primaryControllerActive) return;
    if(pointers.has(event.pointerId))endPointer(event.pointerId,true);
    if (!button) {
      if (stickId !== null) return;
      stickId = event.pointerId; pointers.set(stickId,'move'); pointerTypes.set(stickId,event.pointerType); move(event);
      capture(stick,stickId); return;
    }
    const name = button.dataset.hold;
    if (button.disabled) return;
    const alreadyHeld = held(name);
    pointers.set(event.pointerId,name); pointerTypes.set(event.pointerId,event.pointerType); capture(button,event.pointerId);
    if (!alreadyHeld) input[`${name}Pressed`] = true;
    input[`${name}Held`] = true;
    if (name === 'interact') { input.confirmPressed = !alreadyHeld; input.confirmHeld = true; }
    button.classList.add('held');
  });
  listen(root, 'pointermove', event => {
    if (event.pointerId !== stickId) return;
    event.preventDefault(); move(event);
  });
  function endPointer(id,cancelled) {
    const name = pointers.get(id);
    if (!name) return;
    pointers.delete(id); pointerTypes.delete(id);
    if (name === 'move') { stickId = null; input.moveX = input.moveY = 0; knob.style.transform = ''; return; }
    if (held(name)) return;
    input[`${name}Held`] = false;
    if (!cancelled) input[`${name}Released`] = true;
    else { input[`${name}Pressed`] = false; actions.cancelCharge(); }
    if (name === 'interact') { input.confirmHeld = false; input.confirmReleased = !cancelled; }
    root.querySelector(`[data-hold="${name}"]`)?.classList.remove('held');
  }
  function release(event) {
    if(!pointers.has(event.pointerId))return;
    event.preventDefault();endPointer(event.pointerId,event.type!=='pointerup');
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(window,type,release,{capture:true});
  function touchControl(target) {
    const button=target?.closest?.('[data-hold]');
    if(button&&root.contains(button))return button.dataset.hold;
    if(target===stick||stick.contains(target))return 'move';
    if(target===game.canvas)return 'aim';
    return null;
  }
  // Pointer capture can lose its terminal event on mobile. TouchEvent targets
  // retain the original control, so reconcile with contacts still physically
  // down; lifting a skill finger must not release a separate movement finger.
  for(const type of ['touchend','touchcancel'])listen(window,type,event=>{
    const down=new Set(Array.from(event.touches||[],t=>touchControl(t.target)));
    for(const [id,name]of [...pointers])if(pointerTypes.get(id)==='touch'&&!down.has(name))endPointer(id,type==='touchcancel');
    if(aimPointerId!==null&&!down.has('aim')){aimPointerId=null;if(type==='touchcancel')aimPoint=null;}
  },{capture:true});
  // A separate finger on the world steers aim; buttons and the movement wheel
  // never count as aiming touches. Capture lets a held aim continue off canvas.
  listen(game.canvas, 'pointerdown', event => {
    if (event.pointerType !== 'touch' || blocked() || game.primaryControllerActive || aimPointerId !== null) return;
    event.preventDefault(); actions.unlock();
    aimPointerId = event.pointerId;
    aimPoint = {x:event.clientX,y:event.clientY};
    capture(game.canvas,event.pointerId);
  });
  listen(game.canvas, 'pointermove', event => {
    if (event.pointerId !== aimPointerId) return;
    event.preventDefault(); aimPoint = {x:event.clientX,y:event.clientY};
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(game.canvas,type,event => {
    if (event.pointerId !== aimPointerId) return;
    aimPointerId = null;
    if (type !== 'pointerup') aimPoint = null;
    // A quick tap survives until one gameplay frame consumes its direction.
  });
  root.querySelectorAll('[data-action]').forEach(button => {
    button.onclick = event => {
      event.stopPropagation(); actions.unlock(); reset(); actions.cancelCharge();
      const action = button.dataset.action;
      actions[action]?.();
    };
  });
  listen(window, 'blur', () => {reset(); actions.cancelCharge();});
  listen(document, 'visibilitychange', () => {if(document.hidden){reset(); actions.cancelCharge();}});
  listen(window, 'resize', () => {reset(); actions.cancelCharge(); resizeCanvas();});
  return {
    input,
    update(now) {
      const locked = !!blocked() || game.primaryControllerActive;
      if (locked && !wasBlocked) {reset(); actions.cancelCharge();}
      wasBlocked = locked;
      input.mouseAimActive = !locked && !!aimPoint;
      reticle.hidden = !input.mouseAimActive;
      if (input.mouseAimActive) {
        const rect = game.canvas.getBoundingClientRect();
        input.mouseWorldX = (aimPoint.x-rect.left)*game.canvas.width/rect.width + game.camera.x;
        input.mouseWorldY = (aimPoint.y-rect.top)*game.canvas.height/rect.height + game.camera.y;
        reticle.style.left = `${aimPoint.x}px`;
        reticle.style.top = `${aimPoint.y}px`;
      }
      root.classList.toggle('gameplay-hidden', locked);
      root.classList.toggle('hardware-controller', game.primaryControllerActive);
      if (now < uiAt) return;
      uiAt = now + .2;
      // Mirror the authoritative HUD, including morph names, charges and cooldowns.
      const skillButtons = [...root.querySelectorAll('[data-hold^="ability"]')];
      skillButtons.forEach((button, index) => {
        const id = game.player.loadout?.abilitySlots?.[index];
        const slot = [...document.querySelectorAll('#combatSkillHud .combat-hud-slot')].find(el => el.dataset.abilityId === id);
        button.classList.toggle('new-hotbar-skill', !!id && game.levelNotice?.until > performance.now() && game.levelNotice.learned.includes(id));
        const name = slot?.querySelector('.combat-hud-body b')?.textContent || actions.abilityName(id) || `Empty ${index+1}`;
        button.querySelector('.mobile-skill-name').textContent = name;
        button.setAttribute('aria-label', `Skill ${index+1}: ${name}`);
        button.title = slot?.title || name;
        button.hidden = !id;
        button.disabled = !id || !!slot?.classList.contains('locked');
        const icon = button.querySelector('.mobile-skill-icon');
        const markup = id ? slot?.querySelector('.combat-hud-icon')?.innerHTML || hudArtIcon(id, '', game.player) : '';
        if (icon.innerHTML !== markup) icon.innerHTML = markup;
        const cooldownText = slot?.querySelector('.combat-hud-cd-text')?.textContent || '';
        const charges = slot?.querySelector('.combat-hud-charge-text')?.textContent || '';
        button.querySelector('small').textContent = cooldownText || charges;
        button.querySelector('.mobile-skill-charges').textContent = cooldownText ? charges : '';
        button.classList.toggle('cooling', !!slot?.querySelector('.combat-hud-cooldown'));
        button.classList.toggle('resource-low', !!slot?.classList.contains('resource-failed'));
        button.classList.toggle('channel-active', !!slot?.classList.contains('channel-active'));
        const cooldown = slot?.querySelector('.combat-hud-cooldown');
        button.querySelector('.mobile-skill-shade').style.height = cooldown?.style.height || '0%';
        const progress = slot?.querySelector('.combat-hud-hold,.combat-hud-charge-recharge');
        button.querySelector('.mobile-skill-progress').style.width = progress?.style.width || '0%';
      });
      // Hide empty slots without renumbering the input bindings. Portrait uses
      // an upper arc so the leftmost skill clears the movement thumbstick.
      const equipped = skillButtons.filter(button => !button.hidden);
      const portrait = innerHeight > innerWidth;
      const start = portrait ? 160 : 200;
      const end = portrait ? 20 : innerWidth < 620 ? 50 : 40;
      equipped.forEach((button, index) => {
        const step = (start-end)/Math.max(1,HOTBAR_SLOT_COUNT-1);
        const angle = (equipped.length === 1 ? 90 : (start+end)/2 + ((equipped.length-1)/2-index)*step)*Math.PI/180;
        button.style.setProperty('--skill-x', Math.cos(angle).toFixed(5));
        button.style.setProperty('--skill-y', Math.sin(angle).toFixed(5));
      });
    },
    endFrame() {
      for (const key of Object.keys(input)) if (/(Pressed|Released)$/.test(key)) input[key] = false;
      if (aimPointerId === null) aimPoint = null;
    },
    destroy() {reset(); abort.abort(); root.remove(); game.canvas.height = originalHeight;}
  };
}
