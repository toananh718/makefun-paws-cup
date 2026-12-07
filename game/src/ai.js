// The brains: how a team without the ball presses, how a team with it builds
// an attack, where the keeper stands, and which dog the human controls. Both
// teams use the same code; the human's dog is just one the AI leaves alone.
import {
  BALL, GOAL_LINE_LEFT, GOAL_LINE_RIGHT, GOAL_MOUTH, PITCH, PLAYER, rng,
} from './config.js';
import { kickBall } from './physics.js';

function distanceTo(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function directionTo(from, to) {
  const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  return { x: (to.x - from.x) / d, y: (to.y - from.y) / d };
}

function goalCentre(team) {
  const x = team === 'dogs' ? GOAL_LINE_RIGHT : GOAL_LINE_LEFT;
  return { x, y: (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2 };
}

function ownGoalCentre(team) {
  const x = team === 'dogs' ? GOAL_LINE_LEFT : GOAL_LINE_RIGHT;
  return { x, y: (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2 };
}

// The spot a player drifts back to when the play is elsewhere: their kickoff
// spot, nudged toward the ball so the shape shifts with the game.
function homeSpot(player, state) {
  const ball = state.ball;
  const shift = player.role === 'keeper' ? 0.08 : 0.3;
  return {
    x: player.home.x + (ball.x - player.home.x) * shift,
    y: player.home.y + (ball.y - player.home.y) * shift,
  };
}

// The nearest outfield player of `team` to the ball.
export function nearestOutfield(state, team) {
  let best = null;
  let bestDistance = Infinity;
  for (const player of state.players) {
    if (player.team !== team || player.role === 'keeper') continue;
    const d = distanceTo(player, state.ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

// A keeper stands on the line between the ball and the middle of their goal,
// a step off the line, and dives across when a shot is coming. They guess
// where the shot is going and are sometimes wrong, so a well-placed shot at
// a corner beats them; against a hard shot they are a beat slow, too.
export function keeperMove(player, state) {
  const goal = ownGoalCentre(player.team);
  const ball = state.ball;
  player.keeperTick = (player.keeperTick || 0) + 1;
  if (player.keeperTick % 42 === 0 || player.keeperError === undefined) {
    player.keeperError = (rng() - 0.5) * 150;
  }
  const t = 0.22;
  const target = {
    x: goal.x + (ball.x - goal.x) * t,
    y: goal.y + (ball.y - goal.y) * t + player.keeperError,
  };
  const dir = directionTo(player, target);
  const d = distanceTo(player, target);
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const speedFactor = ballSpeed > 420 ? 0.4 : 1;
  if (d > 12) return { x: dir.x, y: dir.y, sprint: false, speedFactor };
  return { x: 0, y: 0, sprint: false, speedFactor: 1 };
}

// The ball carrier: dribble at the goal, and shoot once close enough that a
// shot has a chance; pressed by a defender, or further out, pass to the
// team-mate furthest forward instead of running into the tackle.
function carrierMove(player, state, dt) {
  const goal = goalCentre(player.team);
  const dGoal = distanceTo(player, goal);
  player.shootCooldown -= dt;
  player.passCooldown -= dt;
  if (dGoal < 360 && player.shootCooldown <= 0) {
    const aimY = goal.y + (rng() - 0.5) * (GOAL_MOUTH.bottom - GOAL_MOUTH.top) * 0.8;
    kickBall(state, player.x, player.y, goal.x, aimY, BALL.shootSpeed, true);
    player.shootCooldown = 1.6;
    state.lastKick = { team: player.team, kind: 'shoot' };
    return { x: 0, y: 0, sprint: false };
  }
  const nearestFoe = nearestFoeDistance(player, state);
  if (player.passCooldown <= 0 && (nearestFoe < 75 || (dGoal < 520 && rng() < 0.02))) {
    const mate = bestPassTarget(state, player);
    if (mate) {
      kickBall(state, player.x, player.y, mate.x, mate.y, BALL.passSpeed, false);
      state.lastKick = { team: player.team, kind: 'pass' };
      player.passCooldown = 0.9;
      return { x: 0, y: 0, sprint: false };
    }
  }
  const dir = directionTo(player, goal);
  return { x: dir.x, y: dir.y, sprint: dGoal > 380 };
}

function nearestFoeDistance(player, state) {
  let best = Infinity;
  for (const other of state.players) {
    if (other.team === player.team) continue;
    const d = distanceTo(player, other);
    if (d < best) best = d;
  }
  return best;
}

// The team-mate furthest toward the opponent's goal who is not crowded.
function bestPassTarget(state, passer) {
  const attackX = passer.team === 'dogs' ? GOAL_LINE_RIGHT : GOAL_LINE_LEFT;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== passer.team || mate === passer) continue;
    const forward = passer.team === 'dogs' ? mate.x - passer.x : passer.x - mate.x;
    const d = distanceTo(passer, mate);
    if (d < 60 || d > 560) continue;
    const score = forward * 2 - d * 0.4 + rng() * 60;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// One AI decision for one player: returns a move {x, y, sprint}.
export function decidePlayerMove(player, state, dt, controlled) {
  if (controlled === player) return null;
  const ball = state.ball;
  const myTeamHasBall = ball.owner && ball.owner.team === player.team;
  if (player.role === 'keeper') return keeperMove(player, state);
  if (myTeamHasBall) {
    if (ball.owner === player) return carrierMove(player, state, dt);
    const spot = homeSpot(player, state);
    const dir = directionTo(player, spot);
    return distanceTo(player, spot) > 18 ? { x: dir.x, y: dir.y, sprint: false } : { x: 0, y: 0, sprint: false };
  }
  const chaser = nearestOutfield(state, player.team);
  if (chaser === player) {
    const ahead = { x: ball.x + ball.vx * 0.25, y: ball.y + ball.vy * 0.25 };
    const dir = directionTo(player, ahead);
    return { x: dir.x, y: dir.y, sprint: distanceTo(player, ball) > 130 };
  }
  const spot = homeSpot(player, state);
  const dir = directionTo(player, spot);
  return distanceTo(player, spot) > 18 ? { x: dir.x, y: dir.y, sprint: false } : { x: 0, y: 0, sprint: false };
}

// The human controls the dog nearest the ball when the cats have it, and the
// carrier when the dogs have it. Switching waits until the new dog is clearly
// closer, so control never flickers between two animals.
export function chooseControlledDog(state, current) {
  const ball = state.ball;
  if (ball.owner && ball.owner.team === 'dogs') return ball.owner;
  let best = null;
  let bestDistance = Infinity;
  for (const player of state.players) {
    if (player.team !== 'dogs' || player.role === 'keeper') continue;
    const d = distanceTo(player, ball);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  if (!current) return best;
  if (best === current) return current;
  const currentDistance = distanceTo(current, ball);
  return bestDistance + 40 < currentDistance ? best : current;
}

// Run one fixed step of the whole match for both teams. `human` is the move
// the player asked for (or null when both teams are driven by the AI); the
// controlled dog is decided here, and the AI fills in every other animal.
export function stepTeams(state, dt, human, controlled) {
  // With no human move (self-test and screenshot scenes), the AI drives every
  // animal, controlled dog included; in real play the human's dog is theirs.
  const aiControlled = human ? controlled : null;
  for (const player of state.players) {
    let move = null;
    if (controlled === player && human) {
      move = human;
    } else {
      move = decidePlayerMove(player, state, dt, aiControlled);
    }
    if (!move) move = { x: 0, y: 0, sprint: false };
    const wantsSprint = move.sprint && player.stamina > PLAYER.staminaFloor
      && (move.x !== 0 || move.y !== 0);
    let speed = wantsSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    // The ball carrier gets a touch more pace, so attacks can build instead
    // of dying at the first challenge.
    if (state.ball.owner === player) speed *= 1.12;
    if (move.speedFactor) speed *= move.speedFactor;
    if (wantsSprint) {
      player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
    } else {
      player.stamina = Math.min(
        PLAYER.staminaMax,
        player.stamina + PLAYER.staminaRegen * dt,
      );
    }
    player.vx = move.x * speed;
    player.vy = move.y * speed;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    if (move.x !== 0 || move.y !== 0) {
      player.angle = Math.atan2(move.y, move.x);
      player.frame += dt * (wantsSprint ? 1.6 : 1);
    }
  }
}
