import {advanceCaravanCinematic,caravanCinematicScene} from './act1OpeningSystem.js';
import {loadArtImage} from './worldArtLoading.js';

const panels = {
  journey: {
    title: 'The Journey',
    image: new URL('../assets/art/caravan-opening/journey.jpg', import.meta.url).href,
    paragraphs: [
      'Although your life has not been easy, fortune has favored you recently. You have been granted a contract to escort a deep-pocketed merchant through the Echoryn Forests to the capital. While you aren’t generally a ruthless cutthroat, this contract provides generous coin and destines you for the city of Zarynth, brimming with wealth and opportunity.'
    ]
  },
  ambush: {
    title: 'The Ambush',
    image: new URL('../assets/art/caravan-opening/ambush.jpg', import.meta.url).href,
    paragraphs: [
      'Deep within the forest, an ambush is sprung. Your band of hired escorts is caught off guard as cultists descend in a storm of fire and violence. What begins as a routine journey is shattered in moments beneath an overwhelming assault.'
    ]
  },
  defeat: {
    title: 'Defeat',
    image: new URL('../assets/art/caravan-opening/defeat.jpg', import.meta.url).href,
    paragraphs: [
      'Overwhelmed by your attackers, you collapse to the forest floor. The sounds of battle grow distant as your vision fades into darkness.',
      'Your vision blurs. As consciousness slips away, the last thing you see is an imposing cultist striding hurriedly toward you.'
    ]
  }
};
const images = new Map();

export function preloadCaravanArt() {
  for (const [scene, panel] of Object.entries(panels)) {
    if (!images.has(scene)) images.set(scene, loadArtImage(panel.image));
  }
}

function resetControls(game) {
  game.keys.clear();
  game.keyboardAttackHeld = false;
  game.pointerAttackHeld = false;
  game.pointerBlockHeld = false;
  game.mouseAimPosition = null;
  game.clearAbilityInputEdges(true);
  Object.assign(game.input, {
    moveX: 0, moveY: 0, attackHeld: false, attackPressed: false, attackReleased: false,
    dashPressed: false, sprintHeld: false, blockHeld: false, mouseAimActive: false,
    combatAimX: null, combatAimY: null, aimSource: null
  });
}

function setPanel(state, scene) {
  const {title, paragraphs} = panels[scene];
  state.scene = scene;
  state.phase = 'entering';
  state.elapsed = 0;
  state.revealed = 0;
  state.words = [];
  state.root.dataset.scene = scene;
  state.curtain.style.opacity = '1';
  state.title.textContent = title;
  state.visualCopy.replaceChildren();
  state.accessibleCopy.textContent = paragraphs.join('\n\n');
  state.prompt.disabled = true;
  state.root.focus({preventScroll:true});
  state.art = images.get(scene);
  state.art.image.alt = '';
  state.picture.replaceChildren(state.art.image);
  let letters = 0;
  for (const paragraph of paragraphs) {
    const line = document.createElement('p');
    for (const word of paragraph.match(/\S+\s*/g)) {
      const span = document.createElement('span');
      span.textContent = word;
      letters += word.trimEnd().length;
      state.words.push({span, at:letters / 42});
      line.append(span);
    }
    state.visualCopy.append(line);
    letters += 12;
  }
}

function openCinematic(game, scene) {
  preloadCaravanArt();
  resetControls(game);
  const root = document.createElement('section');
  root.id = 'caravanCinematic';
  root.tabIndex = -1;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'caravanCinematicTitle');
  root.setAttribute('aria-describedby', 'caravanCinematicTranscript');
  root.innerHTML = `
    <div class="caravan-cinematic-picture" aria-hidden="true"></div>
    <div class="caravan-cinematic-shade" aria-hidden="true"></div>
    <div class="caravan-cinematic-panel">
      <h2 id="caravanCinematicTitle"></h2>
      <div class="caravan-cinematic-story" aria-hidden="true"></div>
      <p id="caravanCinematicTranscript" class="caravan-cinematic-transcript"></p>
      <button type="button" data-caravan-continue disabled>Press Interact to Continue</button>
    </div>
    <div class="caravan-cinematic-curtain" aria-hidden="true"></div>`;
  const app = document.getElementById('app');
  const state = game.caravanCinema = {
    root, app, previousInert: app.inert,
    title: root.querySelector('h2'),
    picture: root.querySelector('.caravan-cinematic-picture'),
    visualCopy: root.querySelector('.caravan-cinematic-story'),
    accessibleCopy: root.querySelector('#caravanCinematicTranscript'),
    prompt: root.querySelector('[data-caravan-continue]'),
    curtain: root.querySelector('.caravan-cinematic-curtain'),
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches
  };
  state.fadeTime = state.reducedMotion ? .15 : .65;
  state.prompt.addEventListener('click', () => requestCaravanContinue(game));
  state.visualCopy.addEventListener('click', () => {
    if (state.phase === 'reading') revealWords(state, Infinity);
  });
  app.inert = true;
  document.body.classList.add('caravan-cinematic-active');
  document.body.append(root);
  setPanel(state, scene);
  if (scene === 'defeat') {
    state.phase = 'blackout';
    state.root.dataset.handoff = 'true';
    state.curtain.style.opacity = '0';
  }
  return state;
}

export function closeCaravanCinematic(game) {
  const state = game.caravanCinema;
  if (!state) return;
  state.app.inert = state.previousInert;
  state.picture.replaceChildren();
  state.root.remove();
  document.body.classList.remove('caravan-cinematic-active');
  game.caravanCinema = null;
  resetControls(game);
}

function revealWords(state, elapsed) {
  while (state.revealed < state.words.length && state.words[state.revealed].at <= elapsed) {
    state.words[state.revealed++].span.classList.add('revealed');
  }
  if (state.revealed === state.words.length) {
    state.phase = 'waiting';
    state.prompt.disabled = false;
  }
}

export function requestCaravanContinue(game) {
  const state = game.caravanCinema;
  if (!state) return false;
  if (state.phase === 'reading') revealWords(state, Infinity);
  else if (state.phase === 'waiting') {
    state.prompt.disabled = true;
    state.phase = 'leaving';
    state.elapsed = 0;
  }
  return true;
}

export function handleCaravanCinematicKey(game, event) {
  if (!game.caravanCinema && !caravanCinematicScene(game)) return false;
  const key = event.key.toLowerCase();
  if (key === 'tab' || (['enter',' '].includes(key) && event.target === game.caravanCinema?.prompt)) return true;
  event.preventDefault();
  if (!event.repeat && key === 'e') requestCaravanContinue(game);
  return true;
}

function fadeProgress(state, dt) {
  state.elapsed += dt;
  const t = Math.min(1, state.elapsed / state.fadeTime);
  return t*t*(3 - 2*t);
}

export function updateCaravanCinematic(game, dt) {
  const scene = caravanCinematicScene(game);
  const state = game.caravanCinema || (scene && openCinematic(game, scene));
  if (!state) return false;

  const controller = game.getPrimaryControllerInput();
  if (controller?.interactPressed || controller?.confirmPressed) requestCaravanContinue(game);
  if (state.phase === 'blackout') {
    state.curtain.style.opacity = String(fadeProgress(state, dt));
    if (state.elapsed >= state.fadeTime) {
      delete state.root.dataset.handoff;
      state.phase = 'entering';
      state.elapsed = 0;
    }
  } else if (state.phase === 'entering') {
    if (!state.art.ready && !state.art.failed) return true;
    if (state.art.failed) state.art.image.remove();
    state.curtain.style.opacity = String(1 - fadeProgress(state, dt));
    if (state.elapsed >= state.fadeTime) {
      state.phase = 'reading';
      state.elapsed = 0;
      if (state.reducedMotion) revealWords(state, Infinity);
    }
  } else if (state.phase === 'reading') {
    state.elapsed += dt;
    revealWords(state, state.elapsed);
  } else if (state.phase === 'leaving') {
    state.curtain.style.opacity = String(fadeProgress(state, dt));
    if (state.elapsed >= state.fadeTime) {
      advanceCaravanCinematic(game, state.scene);
      const next = caravanCinematicScene(game);
      if (next) setPanel(state, next);
      else {
        state.phase = 'preparing';
        state.root.dataset.handoff = 'true';
        game.prepareCurrentWorldPresentation().catch(error => {
          console.error('Could not prepare caravan transition artwork:', error);
        }).finally(() => {
          if (game.caravanCinema === state) {
            state.phase = 'returning';
            state.elapsed = 0;
          }
        });
      }
    }
  } else if (state.phase === 'returning') {
    state.curtain.style.opacity = String(1 - fadeProgress(state, dt));
    if (state.elapsed >= state.fadeTime) closeCaravanCinematic(game);
  }
  return true;
}
