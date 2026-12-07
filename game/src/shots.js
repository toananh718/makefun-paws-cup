// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the
// real rules forward from a fresh kickoff for a fixed time, driven by the same
// AI that drives both teams in the self-test, so every frame is what a real
// match looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { createWorld, fastForward, resetKickoff } from './world.js';

const PLAY_SECONDS = 26;
const GOAL_HUNT_SECONDS = 100;
const MATCH_SECONDS = 120;

// Run until the first goal, then stop inside the GOAL! banner. When no goal
// comes in the hunt, force one: a shot from close range into the cats' goal.
function huntFirstGoal(state) {
  fastForward(state, GOAL_HUNT_SECONDS, (s) => s.phase === 'goal');
  if (state.phase !== 'goal') {
    resetKickoff(state, 'dogs');
    const shooter = state.players.find((p) => p.team === 'dogs' && p.role === 'forward');
    const ball = state.ball;
    ball.x = 880;
    ball.y = 360;
    ball.vx = 620;
    ball.vy = 0;
    ball.owner = null;
    shooter.x = 840;
    shooter.y = 360;
    fastForward(state, 3, (s) => s.phase === 'goal');
  }
}

// Set `state` to the named scene and return the phase to draw.
export function stageShot(name) {
  const state = createWorld();
  if (name === 'play') {
    fastForward(state, PLAY_SECONDS);
    return state;
  }
  if (name === 'goal') {
    huntFirstGoal(state);
    return state;
  }
  if (name === 'end') {
    fastForward(state, MATCH_SECONDS + 40, (s) => s.phase === 'end');
    return state;
  }
  return state;
}

export { STEP };
