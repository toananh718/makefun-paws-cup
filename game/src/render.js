// Everything on screen: the stands and crowd, the striped pitch with its
// lines, the two goals, the animals, the ball with its shadow, and the
// scoreboard and clock that never leave the screen.
import {
  BALL, FIELD, FONT, FONT_BODY, GOAL_LINE_LEFT, GOAL_LINE_RIGHT, GOAL_MOUTH,
  PALETTE, PITCH,
} from './config.js';
import { drawAnimal } from './animals.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPitch(ctx, state) {
  // Stands.
  ctx.fillStyle = PALETTE.standRoof;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(24, 24, FIELD.width - 48, FIELD.height - 48);
  drawCrowd(ctx, state);
  // Grass stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassLight : PALETTE.grassDark;
    ctx.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes, PITCH.height);
  }
  // Lines: boundary, halfway, centre circle and spot, penalty boxes, spots.
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 6, 0, Math.PI * 2);
  ctx.fill();
  const boxW = 150;
  const boxH = 300;
  ctx.strokeRect(PITCH.x, PITCH.y + (PITCH.height - boxH) / 2, boxW, boxH);
  ctx.strokeRect(PITCH.x + PITCH.width - boxW, PITCH.y + (PITCH.height - boxH) / 2, boxW, boxH);
  ctx.beginPath();
  ctx.arc(PITCH.x + 104, PITCH.y + PITCH.height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width - 104, PITCH.y + PITCH.height / 2, 5, 0, Math.PI * 2);
  ctx.fill();
  drawGoals(ctx);
}

function drawGoals(ctx) {
  for (const side of ['left', 'right']) {
    const x = side === 'left' ? GOAL_LINE_LEFT - GOAL_MOUTH.depth : GOAL_LINE_RIGHT;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, GOAL_MOUTH.top - 6, GOAL_MOUTH.depth, GOAL_MOUTH.bottom - GOAL_MOUTH.top + 12);
    ctx.strokeStyle = '#dee2e6';
    ctx.lineWidth = 2;
    for (let gy = GOAL_MOUTH.top; gy < GOAL_MOUTH.bottom; gy += 14) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + GOAL_MOUTH.depth, gy);
      ctx.stroke();
    }
    ctx.fillStyle = '#e8590c';
    ctx.fillRect(side === 'left' ? GOAL_LINE_LEFT - 6 : GOAL_LINE_RIGHT, GOAL_MOUTH.top - 6, 6, GOAL_MOUTH.bottom - GOAL_MOUTH.top + 12);
  }
}

// The crowd: dots in the stands that jump when a goal goes in.
export function drawCrowd(ctx, state) {
  const jump = state.crowdJump > 0 ? Math.sin(state.crowdJump * 14) * 7 : 0;
  for (const fan of state.crowd) {
    const lift = fan.excited ? jump * (0.6 + fan.phase) : 0;
    ctx.fillStyle = fan.colour;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - Math.abs(lift), fan.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  // Shadow stays on the grass; the ball itself rises with its shot.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 4, ball.y + 5, BALL.radius * 0.9, BALL.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  const lift = ball.z || 0;
  const scale = 1 + lift / 160;
  const x = ball.x;
  const y = ball.y - lift;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(x, y, BALL.radius * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#adb5bd';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballMark;
  ctx.beginPath();
  ctx.arc(x, y, BALL.radius * 0.38 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(x - BALL.radius * 0.45, y - BALL.radius * 0.4, BALL.radius * 0.2, 0, Math.PI * 2);
  ctx.arc(x + BALL.radius * 0.5, y + BALL.radius * 0.35, BALL.radius * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlayers(ctx, state) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) {
    const r = player.role === 'keeper' ? 30 : 22;
    const tired = player.stamina < PLAYER_STAMINA_LOW;
    drawAnimal(ctx, player.species, player.team, player.x, player.y, r, player.angle, player.frame, tired);
    if (state.controlled === player && state.phase === 'play') {
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - r - 20);
      ctx.lineTo(player.x - 7, player.y - r - 30);
      ctx.lineTo(player.x + 7, player.y - r - 30);
      ctx.closePath();
      ctx.fill();
    }
  }
}

const PLAYER_STAMINA_LOW = 20;

export function drawScoreboard(ctx, state) {
  const w = 420;
  const h = 64;
  const x = (FIELD.width - w) / 2;
  const y = 8;
  ctx.fillStyle = PALETTE.scoreboard;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffa94d';
  ctx.font = `28px ${FONT}`;
  ctx.fillText('DOGS', x + 78, y + h / 2 + 1);
  ctx.fillStyle = '#74c0fc';
  ctx.fillText('CATS', x + w - 78, y + h / 2 + 1);
  ctx.fillStyle = PALETTE.scoreboardText;
  ctx.font = `34px ${FONT}`;
  ctx.fillText(`${state.score.dogs}  -  ${state.score.cats}`, x + w / 2, y + h / 2 + 1);
  // The clock sits beside the scoreboard, in the stands, clear of the pitch.
  const minutes = Math.floor(Math.max(0, state.timeLeft) / 60);
  const seconds = Math.floor(Math.max(0, state.timeLeft) % 60);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `28px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${minutes}:${String(seconds).padStart(2, '0')}`, x + w + 22, y + h / 2 + 1);
  // Stamina bar of the controlled dog, under the scoreboard.
  if (state.controlled && state.phase === 'play') {
    const barW = 150;
    const barX = x + w / 2 - barW / 2;
    const barY = y + h + 8;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    roundRect(ctx, barX - 4, barY - 4, barW + 8, 16, 6);
    ctx.fill();
    ctx.fillStyle = state.controlled.stamina < 25 ? '#ff6b6b' : '#69db7c';
    ctx.fillRect(barX, barY, barW * (state.controlled.stamina / 100), 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = `12px ${FONT_BODY}`;
    ctx.textAlign = 'left';
    ctx.fillText('STAMINA', barX + barW + 10, barY + 7);
  }
}

function centreBanner(ctx, title, subtitle, colour) {
  ctx.fillStyle = 'rgba(10, 12, 20, 0.55)';
  ctx.fillRect(0, FIELD.height / 2 - 92, FIELD.width, 184);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.font = `72px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, FIELD.height / 2 - 22);
  if (subtitle) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `26px ${FONT_BODY}`;
    ctx.fillText(subtitle, FIELD.width / 2, FIELD.height / 2 + 52);
  }
}

export function drawOverlays(ctx, state) {
  if (state.phase === 'goal') {
    const scorer = state.goalTeam === 'dogs' ? 'DOGS' : 'CATS';
    centreBanner(ctx, 'GOAL!', `${scorer} score — ${state.score.dogs} : ${state.score.cats}`, PALETTE.gold);
  }
  if (state.phase === 'end') {
    const winner = state.score.dogs > state.score.cats
      ? 'DOGS WIN THE PAWS CUP!'
      : state.score.cats > state.score.dogs
        ? 'CATS WIN THE PAWS CUP!'
        : 'A DRAW — SHARED GLORY!';
    centreBanner(ctx, winner, `Final score  DOGS ${state.score.dogs} : ${state.score.cats} CATS   •   Press R to play again`, '#ffffff');
  }
  if (state.phase === 'play' && state.showHint) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `22px ${FONT_BODY}`;
    ctx.fillText('Arrows / WASD to run  •  Space to shoot  •  X to pass  •  Shift to sprint  •  Click to pass there', FIELD.width / 2, FIELD.height - 14);
  }
}

export function drawWorld(ctx, state) {
  drawPitch(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  drawOverlays(ctx, state);
}
