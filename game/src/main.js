// Paws Cup — boot, game loop, query modes and the self-test. The match rules
// live in world.js; this file only wires input, timing and the screen together.
//
// Query modes (for screenshots and checks, all from the same real game):
//   ?shot=start  kickoff formation, 0-0, clock at 2:00
//   ?shot=play   mid-match, the ball rolling
//   ?shot=goal   frozen inside the GOAL! banner after a real goal
//   ?shot=end    the full-time screen with the final score
//   ?test=match  both teams AI-driven at full speed; when the match ends the
//                 result goes into #status and document.title as TEST PASS.
import { FIELD, MATCH_SECONDS, STEP, setSeed } from './config.js';
import { Input, ACTION_RESTART } from './input.js';
import { applyHumanActions, createWorld, fastForward, stepWorld } from './world.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { playWhistle, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const testName = params.get('test');

let world = null;
let input = null;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
  document.title = text;
}

// Any uncaught error is written where the headless check can see it.
window.addEventListener('error', (event) => {
  setStatus(`TEST FAIL js error: ${event.message}`);
});

function describeWinner(state) {
  if (state.score.dogs > state.score.cats) return 'DOGS';
  if (state.score.cats > state.score.dogs) return 'CATS';
  return 'DRAW';
}

// ?test=match: run a whole match with both teams AI-driven, then report it.
// Also proves the keyboard path works: a synthetic keydown must steer.
function runSelfTest() {
  setSeed(20261207);
  const testWorld = createWorld();
  const testInput = new Input(canvas);
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
  const keysSteer = testInput.moveDirection().x > 0;
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowRight' }));
  fastForward(testWorld, MATCH_SECONDS + 40, (s) => s.phase === 'end');
  world = testWorld;
  drawWorld(ctx, world);
  const winner = describeWinner(testWorld);
  if (testWorld.phase !== 'end') {
    setStatus('TEST FAIL match did not end');
    return;
  }
  if (!keysSteer) {
    setStatus('TEST FAIL keyboard steering did not register');
    return;
  }
  setStatus(
    `TEST PASS goals=${testWorld.score.dogs}-${testWorld.score.cats} winner=${winner} shots=${testWorld.goalsScored}`,
  );
}

function boot() {
  if (testName === 'match') {
    runSelfTest();
    return;
  }
  if (shotName) {
    setSeed(20261207);
    world = stageShot(shotName);
    drawWorld(ctx, world);
    setStatus(`SHOT ${shotName} score=${world.score.dogs}-${world.score.cats} phase=${world.phase}`);
    return;
  }
  setSeed((Date.now() % 2147483647) || 1);
  world = createWorld();
  input = new Input(canvas);
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    const move = input.moveDirection();
    const actions = input.takeActions();
    const clickPoint = input.takeClickPoint();
    if (actions & ACTION_RESTART && world.phase === 'end') {
      world = createWorld();
      playWhistle();
    }
    applyHumanActions(world, actions, clickPoint);
    while (accumulator >= STEP) {
      stepWorld(world, STEP, {
        x: move.x,
        y: move.y,
        sprint: input.sprinting(),
      });
      accumulator -= STEP;
    }
    drawWorld(ctx, world);
    if (world.phase === 'play') {
      setStatus(`DOGS ${world.score.dogs} - ${world.score.cats} CATS`);
    }
  }
  requestAnimationFrame(frame);
}

boot();
