// The animals, drawn from flat shapes only: circles, ellipses, triangles and
// arcs. Every player is the same skeleton (body, head, ears, tail, shirt band)
// with the team's colours and the species' own ears, snout and tail, so the two
// teams read at a glance and no art is copied from anywhere.
import { TEAMS } from './config.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function triangle(ctx, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
}

function drawDogEars(ctx, team, r) {
  ctx.fillStyle = team.ear;
  triangle(ctx, -r * 0.55, -r * 0.45, -r * 0.95, -r * 1.05, -r * 0.1, -r * 0.8);
  triangle(ctx, r * 0.55, -r * 0.45, r * 0.95, -r * 1.05, r * 0.1, -r * 0.8);
}

function drawCatEars(ctx, team, r) {
  ctx.fillStyle = team.ear;
  triangle(ctx, -r * 0.6, -r * 0.35, -r * 0.55, -r * 1.1, -r * 0.05, -r * 0.55);
  triangle(ctx, r * 0.6, -r * 0.35, r * 0.55, -r * 1.1, r * 0.05, -r * 0.55);
  ctx.fillStyle = '#ff8787';
  triangle(ctx, -r * 0.42, -r * 0.5, -r * 0.5, -r * 0.85, -r * 0.2, -r * 0.55);
  triangle(ctx, r * 0.42, -r * 0.5, r * 0.5, -r * 0.85, r * 0.2, -r * 0.55);
}

function drawLionMane(ctx, r) {
  ctx.fillStyle = '#e8a13c';
  ellipse(ctx, 0, 0, r * 1.15, r * 1.1);
  ctx.fillStyle = '#c47a2e';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ellipse(ctx, Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, r * 0.32, r * 0.32);
  }
}

function drawCrocSnout(ctx, r) {
  // A long snout pointing up (the keeper faces the pitch), with teeth dots.
  ctx.fillStyle = '#2f9e44';
  ellipse(ctx, 0, -r * 0.75, r * 0.55, r * 0.75);
  ctx.fillStyle = '#40c057';
  ellipse(ctx, 0, -r * 0.95, r * 0.38, r * 0.5);
  ctx.fillStyle = '#ffffff';
  for (let i = -2; i <= 2; i += 1) {
    ellipse(ctx, i * r * 0.16, -r * 1.15, r * 0.07, r * 0.1);
  }
  ctx.fillStyle = '#1b4332';
  ellipse(ctx, -r * 0.28, -r * 0.35, r * 0.1, r * 0.12);
  ellipse(ctx, r * 0.28, -r * 0.35, r * 0.1, r * 0.12);
}

function drawTail(ctx, team, r, species, wag) {
  ctx.strokeStyle = team.furDark;
  ctx.lineWidth = r * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.8);
  if (species === 'cat') {
    ctx.quadraticCurveTo(r * 0.7, r * 1.1 + wag, r * 0.9, r * 0.35 + wag);
  } else if (species === 'croc') {
    ctx.quadraticCurveTo(-r * 0.9, r * 1.2, -r * 1.3, r * 0.7);
  } else {
    ctx.quadraticCurveTo(r * 0.8, r * 1.15 + wag, r * 0.45, r * 1.35 + wag);
  }
  ctx.stroke();
}

// Draw one animal at (x, y), facing `angle`, with a run-cycle `frame`.
// `species` is 'dog' | 'cat' | 'lion' | 'croc'; keepers are bigger.
export function drawAnimal(ctx, species, teamName, x, y, r, angle, frame, tired) {
  const team = TEAMS[teamName];
  ctx.save();
  ctx.translate(x, y);
  // Soft shadow on the grass.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ellipse(ctx, 3, r * 0.55, r * 0.95, r * 0.4);
  const wag = Math.sin(frame * 10) * r * 0.12;
  drawTail(ctx, team, r, species === 'lion' ? 'dog' : species, wag);
  ctx.rotate(angle + Math.PI / 2);
  // Body: the shirt band is the team colour, so kits read at speed.
  ctx.fillStyle = team.fur;
  ellipse(ctx, 0, 0, r * 0.82, r * 0.95);
  ctx.fillStyle = team.shirt;
  ctx.fillRect(-r * 0.82, -r * 0.28, r * 1.64, r * 0.56);
  ctx.fillStyle = team.shorts;
  ellipse(ctx, 0, r * 0.55, r * 0.5, r * 0.35);
  // Head.
  if (species === 'lion') drawLionMane(ctx, r * 0.85);
  ctx.fillStyle = species === 'croc' ? '#2f9e44' : team.fur;
  ellipse(ctx, 0, -r * 0.25, r * 0.62, r * 0.6);
  if (species === 'dog' || species === 'lion') drawDogEars(ctx, team, r * 0.62);
  if (species === 'cat') drawCatEars(ctx, team, r * 0.62);
  if (species === 'croc') drawCrocSnout(ctx, r * 0.62);
  // Muzzle, nose and eyes.
  if (species !== 'croc') {
    ctx.fillStyle = team.furDark;
    ellipse(ctx, 0, -r * 0.55, r * 0.3, r * 0.22);
    ctx.fillStyle = '#212529';
    ellipse(ctx, 0, -r * 0.72, r * 0.12, r * 0.09);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, -r * 0.24, -r * 0.3, r * 0.13, r * 0.15);
    ellipse(ctx, r * 0.24, -r * 0.3, r * 0.13, r * 0.15);
    ctx.fillStyle = '#212529';
    ellipse(ctx, -r * 0.24, -r * 0.3, r * 0.07, r * 0.09);
    ellipse(ctx, r * 0.24, -r * 0.3, r * 0.07, r * 0.09);
  }
  // Little running feet.
  const step = Math.sin(frame * 10) * r * 0.18;
  ctx.fillStyle = team.furDark;
  ellipse(ctx, -r * 0.45, r * 0.85 + step, r * 0.2, r * 0.14);
  ellipse(ctx, r * 0.45, r * 0.85 - step, r * 0.2, r * 0.14);
  ctx.restore();
  if (tired) {
    // Three small puffs above a tired sprinter, so stamina reads on the pitch.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ellipse(ctx, x - 6, y - r - 10, 3.5, 3.5);
    ellipse(ctx, x, y - r - 16, 4.5, 4.5);
    ellipse(ctx, x + 6, y - r - 10, 3.5, 3.5);
  }
}

// Species each player is, by team and role. Dogs field dogs and a lion keeper;
// cats field cats and a crocodile keeper.
export function speciesFor(teamName, role) {
  if (role === 'keeper') return teamName === 'dogs' ? 'lion' : 'croc';
  return teamName === 'dogs' ? 'dog' : 'cat';
}
