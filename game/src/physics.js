// The ball and the bodies: rolling, bouncing off the touchlines, goals, kicks,
// passes, tackles and dribbling. Nothing here knows about the screen.
import {
  BALL, GOAL_LINE_LEFT, GOAL_LINE_RIGHT, GOAL_MOUTH, PITCH, PLAYER, rng,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL_DOGS = 1;
export const EVENT_GOAL_CATS = 2;

function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

// Roll the ball one step: friction, a little hop height on a hard shot, and
// bounces off the touchlines (top and bottom) and the back walls behind each
// goal. A ball crossing a goal line inside the mouth is a goal.
export function stepBall(state, dt) {
  const ball = state.ball;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 0) {
    const drag = Math.max(0, 1 - BALL.friction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    if (Math.hypot(ball.vx, ball.vy) < 4) {
      ball.vx = 0;
      ball.vy = 0;
    }
  }
  // Shot rise: a hard kick lifts the ball, which grows and casts a longer
  // shadow until it lands again.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 520 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
  const inMouth = ball.y > GOAL_MOUTH.top && ball.y < GOAL_MOUTH.bottom;
  // A hard shot flying at the goal can be saved: if it passes within the
  // defending keeper's reach, the keeper palms it away. A shot aimed at a
  // corner, away from the keeper, beats them.
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  if (ballSpeed > 380 && inMouth) {
    const keeper = state.players.find(
      (p) => p.role === 'keeper'
        && ((ball.vx > 0 && p.team === 'cats') || (ball.vx < 0 && p.team === 'dogs')),
    );
    if (keeper) {
      const dKeeper = Math.hypot(ball.x - keeper.x, ball.y - keeper.y);
      if (dKeeper < PLAYER.keeperRadius + BALL.radius + 8) {
        ball.vx = -ball.vx * 0.45;
        ball.vy += (rng() - 0.5) * 320;
        ball.vz = 120;
        state.lastSave = { team: keeper.team };
      }
    }
  }
  if (ball.y < PITCH.y + BALL.radius) {
    ball.y = PITCH.y + BALL.radius;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > PITCH.y + PITCH.height - BALL.radius) {
    ball.y = PITCH.y + PITCH.height - BALL.radius;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  if (ball.x < GOAL_LINE_LEFT - GOAL_MOUTH.depth && !inMouth) {
    ball.x = GOAL_LINE_LEFT - GOAL_MOUTH.depth;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > GOAL_LINE_RIGHT + GOAL_MOUTH.depth && !inMouth) {
    ball.x = GOAL_LINE_RIGHT + GOAL_MOUTH.depth;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  if (!inMouth) {
    if (ball.x < GOAL_LINE_LEFT + BALL.radius && ball.vx < 0 && ball.y < GOAL_MOUTH.top) {
      ball.x = GOAL_LINE_LEFT + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.6;
    }
    if (ball.x > GOAL_LINE_RIGHT - BALL.radius && ball.vx > 0 && ball.y > GOAL_MOUTH.bottom) {
      ball.x = GOAL_LINE_RIGHT - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.6;
    }
  }
  if (ball.x <= GOAL_LINE_LEFT - GOAL_MOUTH.depth + 1 && inMouth) return EVENT_GOAL_CATS;
  if (ball.x >= GOAL_LINE_RIGHT + GOAL_MOUTH.depth - 1 && inMouth) return EVENT_GOAL_DOGS;
  return EVENT_NONE;
}

// Kick the ball from (x, y) toward (tx, ty) at `speed`; a hard kick rises.
export function kickBall(state, x, y, tx, ty, speed, hard) {
  const dx = tx - x;
  const dy = ty - y;
  const length = Math.hypot(dx, dy) || 1;
  const capped = Math.min(speed, BALL.maxSpeed);
  state.ball.x = x + (dx / length) * (PLAYER.radius + BALL.radius + 2);
  state.ball.y = y + (dy / length) * (PLAYER.radius + BALL.radius + 2);
  state.ball.vx = (dx / length) * capped;
  state.ball.vy = (dy / length) * capped;
  if (hard) {
    state.ball.z = 2;
    state.ball.vz = 190;
  }
  state.ball.owner = null;
  state.ball.ownerTimer = 0;
}

// The nearest player of either team to the ball, within reach.
export function nearestPlayerToBall(state, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const player of state.players) {
    const d = Math.hypot(player.x - state.ball.x, player.y - state.ball.y);
    if (d < bestDistance) {
      bestDistance = d;
      best = player;
    }
  }
  return best;
}

// A loose ball close to a player, and slow enough, is theirs to dribble.
export function claimLooseBall(state) {
  if (state.ball.owner) return;
  if (Math.hypot(state.ball.vx, state.ball.vy) > 380) return;
  const player = nearestPlayerToBall(state, PLAYER.radius + BALL.radius + 16);
  if (player) {
    state.ball.owner = player;
    state.ball.ownerTimer = 0;
  }
}

// The carrier dribbles: the ball rides just ahead of them, at their pace.
export function dribbleBall(state, dt) {
  const owner = state.ball.owner;
  if (!owner) return;
  const speed = Math.hypot(owner.vx, owner.vy);
  const facing = speed > 10
    ? { x: owner.vx / speed, y: owner.vy / speed }
    : { x: Math.cos(owner.angle), y: Math.sin(owner.angle) };
  const ahead = PLAYER.radius * 0.9;
  state.ball.x = owner.x + facing.x * ahead;
  state.ball.y = owner.y + facing.y * ahead;
  state.ball.vx = owner.vx * 0.9;
  state.ball.vy = owner.vy * 0.9;
  state.ball.ownerTimer += dt;
}

// An opponent pressed against the carrier can win it back; the longer they
// press, the likelier the steal, so tackles feel earned, not random. A player
// who just won the ball gets a short shield while they settle on it.
export function tryTackle(state, dt) {
  const owner = state.ball.owner;
  if (!owner) return;
  if (state.ball.ownerTimer < 0.7) return;
  for (const player of state.players) {
    if (player.team === owner.team || player === owner) continue;
    const d = Math.hypot(player.x - owner.x, player.y - owner.y);
    if (d < PLAYER.radius * 1.7) {
      player.stealTimer += dt;
      if (player.stealTimer > 0.9) {
        player.stealTimer = 0;
        state.ball.owner = player;
        state.ball.ownerTimer = 0;
        state.ball.vx = player.vx;
        state.ball.vy = player.vy;
        return;
      }
    } else {
      player.stealTimer = 0;
    }
  }
}

// Keep a player inside the pitch (keepers stay near their own goal).
export function keepPlayerOnPitch(player) {
  player.x = clamp(player.x, PITCH.x + 14, PITCH.x + PITCH.width - 14);
  player.y = clamp(player.y, PITCH.y + 14, PITCH.y + PITCH.height - 14);
  if (player.role === 'keeper') {
    const homeX = player.home.x;
    player.x = clamp(player.x, homeX - 70, homeX + 70);
    // A keeper never stands behind their own goal line.
    player.x = clamp(player.x, PITCH.x + 10, PITCH.x + PITCH.width - 10);
  }
}

// Push two overlapping players apart so the pack never piles into one dot.
export function separatePlayers(state) {
  const players = state.players;
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.radius * 1.6;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
