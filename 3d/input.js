// Each local seat owns its held state, edge-triggered actions and look deltas.
export function controls(canvas, menu, padIndex = 0) {
  const held = new Set(), taps = new Set();
  let lookX = 0, lookY = 0, previous = [], padActive = false, dragging = false;
  const click = code => {
    if (menu(code)) return;
    taps.add(code);
    held.add(code);
  };
  function clear() {
    taps.clear();
    held.clear();
    lookX = lookY = 0;
    dragging = false;
  }
  window.addEventListener('blur', clear);
  window.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select')) return;
    if (e.altKey || e.metaKey || e.ctrlKey || e.code === 'Tab') return;
    if (e.target.closest('a') && e.code === 'Enter') return;
    if (['F3','F4','F6'].includes(e.code) || e.code.startsWith('Arrow') || e.code==='Space' || e.code==='Enter') e.preventDefault();
    padActive = false;
    if (!e.repeat) click(e.code);
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  canvas.oncontextmenu = e => e.preventDefault();
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType==='touch') return;
    padActive = false;
    canvas.setPointerCapture(e.pointerId);
    if (e.button === 0) click('Mouse0');
    if (e.button === 2) click('Mouse2');
    dragging = true;
  });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    lookX += e.movementX*.005;
    lookY += e.movementY*.004;
  });
  canvas.addEventListener('pointerup', e => {
    if (e.pointerType==='touch') return;
    dragging = false;
    held.delete('Mouse0');
    held.delete('Mouse2');
  });
  const tap = key => taps.has(key);
  const down = key => held.has(key) || tap(key);
  const axis = n => Math.abs(n)>.17 ? n : 0;
  return {
    clear,
    get pad() { return padActive; },
    sample(disabled=false) {
      const pad = disabled?null:navigator.getGamepads?.()[padIndex];
      const buttons = pad?.buttons.map(b => b.pressed) || [];
      const axes = pad?.axes || [];
      const pressed = i => buttons[i] && !previous[i];
      if (buttons.some((v,i) => v && !previous[i]) || axes.some(axis)) padActive = true;
      const actions = {0:'KeyE',1:'Space',2:'KeyQ',3:'KeyF',4:'Digit4',15:'Digit5',5:'KeyC',9:'Escape',14:'KeyX',12:document.getElementById('panel').hidden?'KeyR':'ArrowUp',13:document.getElementById('panel').hidden?'Digit3':'ArrowDown'};
      for (const [i,k] of Object.entries(actions)) if (pressed(i) && !menu(k)) taps.add(k);
      previous = buttons;
      const out = {lock:tap('BracketLeft')||pressed(11),cycle:tap('BracketRight')||pressed(8),heldSkills:[down('KeyQ')||down('Digit1')||!!buttons[2],down('KeyR')||down('Digit2')||!!buttons[12],down('Digit3')||!!buttons[13],down('Digit4')||!!buttons[4],down('Digit5')||!!buttons[15]],forward:down('KeyW')-down('KeyS')-axis(axes[1]),right:down('KeyD')-down('KeyA')+axis(axes[0]),
        turn:down('ArrowRight')-down('ArrowLeft')+axis(axes[2]),tilt:down('ArrowDown')-down('ArrowUp')+axis(axes[3]),
        lookX,lookY,focus:tap('KeyF'),use:tap('KeyE'),dodge:tap('Space'),strike:tap('KeyQ')||tap('Digit1'),channel:down('KeyQ')||!!buttons[2],leap:tap('KeyR')||tap('Digit2'),third:tap('Digit3'),fourth:tap('Digit4'),fifth:tap('Digit5'),
        running:!!(down('ShiftLeft')||down('ShiftRight')||buttons[10]),summon:tap('KeyC'),guard:!!(down('Mouse2')||down('KeyK')||buttons[6]),attack:!!(down('Mouse0')||down('KeyJ')||buttons[7])};
      taps.clear();
      lookX = lookY = 0;
      return out;
    }
  };
}
