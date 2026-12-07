// The match itself: the world state, kickoff, and one fixed step of play.
// Rendering, input and the screenshot scenes live in their own files; this one
// only knows the rules.
import {
  BALL, FIELD, FORMATION, GOAL_LINE_LEFT, GOAL_LINE_RIGHT, MATCH_SECONDS,
  PALETTE, PITCH, PLAYER, STEP, TEAMS, pickBetween, rng, setSeed,
} from './config.js';
import { speciesFor } from './animals.js';
import {
  claimLooseBall, dribbleBall, keepPlayerOnPitch, separatePlayers,
  stepBall, EVENT_GOAL_CATS, EVENT_GOAL_DOGS, EVENT_NONE, kickBall,
  tryTackle,
} from './physics.js';
import { chooseControlledDog, stepTeams } from './ai.js';
import { playGoalCheer, playKick, playPass, playWhistle } from './audio.js';

export function createWorld() {
  const state = {
    phase: 'play',
    showHint: true,
    hintTimer: 6,
    timeLeft: MATCH_SECONDS,
    score: { dogs: 0, cats: 0 },
    goalTeam: null,
    goalTimer: 0,
    crowdJump: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, ownerTimer: 0 },
    players: [],
    crowd: [],
    controlled: null,
    lastKick: null,
    goalsScored: 0,
  };
  buildCrowd(state);
  resetKickoff(state, 'dogs');
  return state;
}

function buildCrowd(state) {
  const colours = PALETTE.crowd;
  const spots = [];
  for (let x = 44; x < FIELD.width - 40; x += 26) {
    spots.push({ x, y: 44 + pickBetween(0, 18) });
    spots.push({ x, y: FIELD.height - 44 - pickBetween(0, 18) });
  }
  for (let y = 96; y < FIELD.height - 90; y += 26) {
    spots.push({ x: 44 + pickBetween(0, 18), y });
    spots.push({ x: FIELD.width - 44 - pickBetween(0, 18), y });
  }
  state.crowd = spots.map((spot) => ({
    x: spot.x,
    y: spot.y,
    r: 6 + rng() * 3,
    colour: colours[Math.floor(rng() * colours.length)],
    phase: rng(),
    excited: rng() < 0.75,
  }));
}

function teamStartX(team, fraction) {
  const left = PITCH.x + PITCH.width * fraction;
  const right = PITCH.x + PITCH.width * (1 - fraction);
  return team === 'dogs' ? left : right;
}

function makePlayer(team, slot, index) {
  const x = teamStartX(team, slot.x);
  const y = PITCH.y + PITCH.height * slot.y;
  return {
    team,
    role: slot.role,
    species: speciesFor(team, slot.role),
    x,
    y,
    home: { x, y },
    vx: 0,
    vy: 0,
    angle: team === 'dogs' ? 0 : Math.PI,
    frame: rng() * 6,
    stamina: PLAYER.staminaMax,
    shootCooldown: 0,
    passCooldown: 0,
    stealTimer: 0,
    index,
  };
}

export function resetKickoff(state, kickoffTeam) {
  state.players = [];
  let index = 0;
  for (const team of ['dogs', 'cats']) {
    for (const slot of FORMATION) {
      state.players.push(makePlayer(team, slot, index));
      index += 1;
    }
  }
  state.ball.x = PITCH.x + PITCH.width / 2;
  state.ball.y = PITCH.y + PITCH.height / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.ownerTimer = 0;
  state.goalTeam = null;
  state.goalTimer = 0;
  state.crowdJump = 0;
  // The kickoff team's forward starts beside the ball, ready to claim it.
  const forward = state.players.find(
    (p) => p.team === kickoffTeam && p.role === 'forward',
  );
  if (forward) {
    forward.x = state.ball.x + (kickoffTeam === 'dogs' ? -40 : 40);
    forward.y = state.ball.y;
    forward.home.x = forward.x;
    forward.home.y = forward.y;
  }
  state.controlled = chooseControlledDog(state, null);
}

// The human's shoot and pass, applied to the controlled dog.
export function applyHumanActions(state, actions, clickPoint) {
  const player = state.controlled;
  if (!player || state.phase !== 'play') return;
  const hasBall = state.ball.owner === player;
  if (actions & 1) {
    if (hasBall) {
      const goalX = TEAMS[player.team].attackX;
      const goalY = PITCH.y + PITCH.height / 2;
      kickBall(state, player.x, player.y, goalX, goalY, BALL.shootSpeed, true);
      state.lastKick = { team: player.team, kind: 'shoot' };
      playKick();
    }
  }
  if (actions & 2) {
    if (hasBall) {
      let target = null;
      if (clickPoint && clickPoint.x > PITCH.x && clickPoint.x < PITCH.x + PITCH.width
        && clickPoint.y > PITCH.y && clickPoint.y < PITCH.y + PITCH.height) {
        target = clickPoint;
      } else {
        let best = null;
        let bestDistance = Infinity;
        for (const mate of state.players) {
          if (mate.team !== player.team || mate === player) continue;
          const d = Math.hypot(mate.x - player.x, mate.y - player.y);
          if (d < bestDistance) {
            bestDistance = d;
            best = mate;
          }
        }
        target = best;
      }
      if (target) {
        kickBall(state, player.x, player.y, target.x, target.y, BALL.passSpeed, false);
        state.lastKick = { team: player.team, kind: 'pass' };
        playPass();
      }
    }
  }
}

// One fixed step of the match. `human` is { move, sprint } or null when both
// teams are driven by the AI (self-test and screenshot scenes).
export function stepWorld(state, dt, human) {
  if (state.phase === 'end') return;
  if (state.crowdJump > 0) state.crowdJump -= dt;
  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      resetKickoff(state, state.goalTeam === 'dogs' ? 'cats' : 'dogs');
      state.phase = 'play';
    }
    return;
  }
  state.timeLeft -= dt;
  if (state.hintTimer > 0) {
    state.hintTimer -= dt;
    if (state.hintTimer <= 0) state.showHint = false;
  }
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.phase = 'end';
    playWhistle();
    return;
  }
  state.controlled = chooseControlledDog(state, state.controlled);
  stepTeams(state, dt, human, state.controlled);
  for (const player of state.players) keepPlayerOnPitch(player);
  separatePlayers(state);
  claimLooseBall(state);
  tryTackle(state, dt);
  dribbleBall(state, dt);
  const goal = stepBall(state, dt);
  if (goal !== EVENT_NONE) {
    const scoringTeam = goal === EVENT_GOAL_DOGS ? 'dogs' : 'cats';
    state.score[scoringTeam] += 1;
    state.goalsScored += 1;
    state.goalTeam = scoringTeam;
    state.goalTimer = 2.4;
    state.crowdJump = 2.4;
    state.phase = 'goal';
    state.ball.owner = null;
    playGoalCheer();
  }
}

// Run the match forward without drawing, for the self-test and the screenshot
// scenes. Stops early when `stopWhen` says so.
export function fastForward(state, seconds, stopWhen) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, STEP, null);
    if (stopWhen && stopWhen(state)) break;
  }
}

export { setSeed };
