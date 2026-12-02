// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the night's pattern. ?shot=start|play|storm|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_COLLECT, EVENT_EMBER, EVENT_HIT, EVENT_MOTH, EVENT_OVER, EVENT_WAVE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.click();
    announce('Playing. Three flames. Catch fireflies, dodge the rain.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    audio.gameOver();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
      announce(`Game over. New best score: ${best}.`);
    } else {
      announce(`Game over. Final score ${world.state.score}. Best ${best}.`);
    }
  }

  function steerFromInput() {
    const keys = input.steer();
    if (keys.x !== 0 || keys.y !== 0) return keys;
    // No key held: steer toward the mouse if it moved recently.
    const pointer = input.pointer;
    if (pointer.x !== null && performance.now() - pointer.activeAt < 2000) {
      const dx = pointer.x - world.state.lantern.x;
      const dy = pointer.y - world.state.lantern.y;
      const d = Math.hypot(dx, dy);
      if (d > 24) return { x: dx / d, y: dy / d };
    }
    return { x: 0, y: 0 };
  }

  function frame(now) {
    const actions = input.pollActions();
    if (actions.has(ACTION_MUTE)) {
      audio.setMuted(!audio.isMuted());
      announce(audio.isMuted() ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE && actions.has(ACTION_CONFIRM)) startGame();
    else if (screen === SCREEN_PLAY && actions.has(ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && (actions.has(ACTION_PAUSE) || actions.has(ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (screen === SCREEN_OVER && (actions.has(ACTION_RESTART) || actions.has(ACTION_CONFIRM))) {
      startGame();
    }

    if (screen === SCREEN_PLAY) {
      const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
      last = now;
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const events = world.step(STEP, steerFromInput());
        if (events & EVENT_COLLECT) audio.collect(world.state.combo);
        if (events & EVENT_MOTH) audio.moth();
        if (events & EVENT_EMBER) audio.ember();
        if (events & EVENT_WAVE) {
          audio.waveUp();
          announce(`Wave ${world.state.wave}. The night grows darker.`);
        }
        if (events & EVENT_HIT) {
          audio.hit();
          if (!(events & EVENT_OVER)) announce(`A flame went out. ${world.state.flames} left.`);
        }
        if (events & EVENT_OVER) {
          endGame();
          break;
        }
      }
    } else {
      last = now;
      // The title screen still drifts: the lantern bobs and fireflies wander behind the panel.
      // It is peaceful up there: nothing is caught or lost until the flight begins.
      if (screen === SCREEN_TITLE) {
        world.step(STEP, { x: 0, y: 0 }, { peaceful: true });
      }
    }
    renderer.draw(world.state, screen, best);
    requestAnimationFrame(frame);
  }

  announce('Lantern Drift. Press Enter to light your lantern.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
