// Kampung Kickoff — everything the eye sees: the stands and crowd, the
// striped pitch and its markings, the goals and nets, the players and the
// ball, the scoreboard, and the title, goal and full-time screens. Nothing
// here changes the match; it only draws the world it is given.

import {
  BALL_RADIUS,
  CANVAS_H,
  CANVAS_W,
  CENTER,
  COLOURS,
  CROWD_GAP,
  CROWD_ROWS,
  GOAL_DEPTH,
  GOAL_MOUTH,
  PITCH,
  PLAYER_RADIUS,
  TEAMS,
} from './config.js';
import { goalMouthBottom, goalMouthTop } from './world.js';
import { makeRng } from './random.js';

const crowdRng = makeRng(20261207);
const CROWD = [];
for (let side = 0; side < 4; side += 1) {
  for (let row = 0; row < CROWD_ROWS; row += 1) {
    const count = side < 2 ? 44 : 30;
    for (let i = 0; i < count; i += 1) {
      CROWD.push({
        side,
        row,
        t: crowdRng.next(),
        hue: crowdRng.pick(['#f4d35e', '#ee964b', '#e4572e', '#17c3b2', '#f2f2f2', '#ff7bac', '#9b5de5']),
        phase: crowdRng.next() * Math.PI * 2,
      });
    }
  }
}

let confetti = [];
const confettiRng = makeRng(777);

function crowdPosition(dot) {
  const inset = 14 + dot.row * CROWD_GAP;
  if (dot.side === 0) return { x: 30 + dot.t * (CANVAS_W - 60), y: inset + 6 };
  if (dot.side === 1) return { x: 30 + dot.t * (CANVAS_W - 60), y: CANVAS_H - inset - 6 };
  if (dot.side === 2) return { x: inset, y: 130 + dot.t * (CANVAS_H - 260) };
  return { x: CANVAS_W - inset, y: 130 + dot.t * (CANVAS_H - 260) };
}

function spawnConfetti() {
  confetti = [];
  for (let i = 0; i < 160; i += 1) {
    confetti.push({
      x: confettiRng.range(120, CANVAS_W - 120),
      y: confettiRng.range(-40, 220),
      vy: confettiRng.range(60, 190),
      sway: confettiRng.range(20, 70),
      phase: confettiRng.next() * Math.PI * 2,
      size: confettiRng.range(5, 10),
      colour: confettiRng.pick(['#ffd23f', '#e23b3b', '#2f6fe0', '#ffffff', '#3ddc84']),
    });
  }
}

function drawStands(ctx, world, now) {
  ctx.fillStyle = COLOURS.stand;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = COLOURS.standDark;
  ctx.fillRect(0, 96, CANVAS_W, 8);
  const jumping = world.celebrate > 0 ? Math.min(1, world.celebrate) : 0;
  for (const dot of CROWD) {
    const pos = crowdPosition(dot);
    const lift = jumping > 0 ? Math.abs(Math.sin(now * 9 + dot.phase)) * 9 * jumping : 0;
    ctx.fillStyle = dot.hue;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - lift, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  const stripes = 11;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? COLOURS.grassA : COLOURS.grassB;
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.y);
  ctx.lineTo(CENTER.x, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLOURS.line;
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal boxes and spots, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), CENTER.y - 150, 150, 300);
    ctx.strokeRect(Math.min(x0, x0 + dir * 64), CENTER.y - 95, 64, 190);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, CENTER.y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [PITCH.y, PITCH.y + PITCH.h]) {
      ctx.beginPath();
      ctx.arc(x0, cy, 18, side === 0 ? (cy === PITCH.y ? 0 : -Math.PI / 2) : (cy === PITCH.y ? Math.PI / 2 : Math.PI), side === 0 ? (cy === PITCH.y ? Math.PI / 2 : 0) : (cy === PITCH.y ? Math.PI : Math.PI * 1.5));
      ctx.stroke();
    }
  }
}

function drawGoal(ctx, side) {
  const x = side === 'left' ? PITCH.x : PITCH.x + PITCH.w;
  const depth = side === 'left' ? -GOAL_DEPTH : GOAL_DEPTH;
  const top = goalMouthTop();
  const bottom = goalMouthBottom();
  // Net: a pale grid behind the line.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(Math.min(x, x + depth), top, GOAL_DEPTH, GOAL_MOUTH);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let gy = top; gy <= bottom; gy += 14) {
    ctx.beginPath();
    ctx.moveTo(Math.min(x, x + depth), gy);
    ctx.lineTo(Math.max(x, x + depth), gy);
    ctx.stroke();
  }
  for (let gx = 0; gx <= GOAL_DEPTH; gx += 12) {
    const nx = side === 'left' ? x - gx : x + gx;
    ctx.beginPath();
    ctx.moveTo(nx, top);
    ctx.lineTo(nx, bottom);
    ctx.stroke();
  }
  // Posts and crossbar, thick and white.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x + depth, top);
  ctx.lineTo(x + depth, bottom);
  ctx.lineTo(x, bottom);
  ctx.stroke();
}

function drawPlayer(ctx, p, controlled) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled player: a gold ring and a marker above.
  if (controlled) {
    ctx.strokeStyle = COLOURS.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLOURS.gold;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER_RADIUS - 14);
    ctx.lineTo(p.x - 6, p.y - PLAYER_RADIUS - 24);
    ctx.lineTo(p.x + 6, p.y - PLAYER_RADIUS - 24);
    ctx.closePath();
    ctx.fill();
  }
  // Shirt.
  ctx.fillStyle = team.colour;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Keeper wears a sash of the trim colour.
  if (p.isKeeper) {
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS - 5, -0.6, 0.9);
    ctx.stroke();
  }
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(p.x + p.faceX * (PLAYER_RADIUS - 3), p.y + p.faceY * (PLAYER_RADIUS - 3));
  ctx.lineTo(p.x + p.faceX * (PLAYER_RADIUS + 5), p.y + p.faceY * (PLAYER_RADIUS + 5));
  ctx.stroke();
}

function drawBall(ctx, ball, now) {
  const speed = Math.hypot(ball.vx, ball.vy);
  // Motion ghosts when it flies.
  if (speed > 420) {
    const nx = ball.vx / speed;
    const ny = ball.vy / speed;
    for (let i = 2; i >= 1; i -= 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.16 * (3 - i)})`;
      ctx.beginPath();
      ctx.arc(ball.x - nx * i * 16, ball.y - ny * i * 16, BALL_RADIUS - 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Shadow stays on the grass; the ball rises above it.
  const lift = ball.z * 0.4;
  const shadowScale = Math.max(0.45, 1 - ball.z / 320);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, BALL_RADIUS * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1c2733';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Patches, so the ball still reads at speed.
  ctx.fillStyle = '#1c2733';
  const spin = now * 0.004;
  for (let i = 0; i < 3; i += 1) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(a) * 4.5, by + Math.sin(a) * 4.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawScoreboard(ctx, world) {
  const w = 460;
  const h = 74;
  const x = (CANVAS_W - w) / 2;
  const y = 12;
  ctx.fillStyle = COLOURS.board;
  ctx.strokeStyle = COLOURS.boardEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.muted;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('KAMPUNG KICKOFF  ·  STREET SOCCER', CANVAS_W / 2, y + 14);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.colour;
  ctx.fillText('MERAPI', x + 92, y + 44);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${world.score.home}  —  ${world.score.away}`, CANVAS_W / 2, y + 44);
  ctx.fillStyle = TEAMS.away.colour;
  ctx.fillText('SAMUDRA', x + w - 92, y + 44);
  // Clock sits under the score, small.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(formatClock(world.clock), CANVAS_W / 2, y + 62);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAim(ctx, world, controlledIndex, mouse) {
  if (controlledIndex < 0) return;
  const p = world.players[controlledIndex];
  if (!p) return;
  const near = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
  if (near > 46 || world.ball.z > 20) return;
  ctx.strokeStyle = 'rgba(255,210,63,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(world.ball.x, world.ball.y);
  ctx.lineTo(mouse.x, mouse.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouse.x - 15, mouse.y);
  ctx.lineTo(mouse.x - 5, mouse.y);
  ctx.moveTo(mouse.x + 5, mouse.y);
  ctx.lineTo(mouse.x + 15, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 15);
  ctx.lineTo(mouse.x, mouse.y - 5);
  ctx.moveTo(mouse.x, mouse.y + 5);
  ctx.lineTo(mouse.x, mouse.y + 15);
  ctx.stroke();
}

function drawStamina(ctx, world, controlledIndex) {
  if (controlledIndex < 0) return;
  const p = world.players[controlledIndex];
  if (!p) return;
  const x = 24;
  const y = CANVAS_H - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x - 8, y - 18, 220, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STAMINA', x, y - 8);
  ctx.fillStyle = '#222f3a';
  roundRect(ctx, x + 62, y - 13, 130, 10, 5);
  ctx.fill();
  const ratio = p.stamina / 100;
  ctx.fillStyle = ratio > 0.35 ? '#3ddc84' : '#ffb020';
  roundRect(ctx, x + 62, y - 13, Math.max(8, 130 * ratio), 10, 5);
  ctx.fill();
}

function drawHints(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move  ·  SHIFT sprint  ·  X pass  ·  SPACE / CLICK shoot  ·  P pause  ·  M mute', CANVAS_W - 20, CANVAS_H - 28);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(8,18,12,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('KAMPUNG KICKOFF', CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Street soccer under the floodlights — Merapi Reds vs Samudra Blues', CANVAS_W / 2, 352);
  ctx.fillStyle = TEAMS.home.colour;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('MERAPI', CANVAS_W / 2 - 190, 420);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('vs', CANVAS_W / 2, 420);
  ctx.fillStyle = TEAMS.away.colour;
  ctx.fillText('SAMUDRA', CANVAS_W / 2 + 190, 420);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move  ·  SHIFT to sprint  ·  X to pass  ·  SPACE or CLICK to shoot at the mouse', CANVAS_W / 2, 490);
  ctx.fillText('First to the final whistle wins — two minutes, no extra time.', CANVAS_W / 2, 522);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to kick off', CANVAS_W / 2, 590);
}

function drawGoalBanner(ctx, world) {
  if (world.goalBanner <= 0 || !world.lastScorer) return;
  const team = TEAMS[world.lastScorer];
  const alpha = Math.min(1, world.goalBanner);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = team.colour;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('GOOOL!', CANVAS_W / 2, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${team.name} scores!   ${world.score.home} — ${world.score.away}`, CANVAS_W / 2, 392);
  ctx.restore();
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(8,18,12,0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('FULL TIME', CANVAS_W / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(`${world.score.home}  —  ${world.score.away}`, CANVAS_W / 2, 392);
  const winner = world.score.home > world.score.away
    ? 'MERAPI take the kampung crown!'
    : world.score.away > world.score.home
      ? 'SAMUDRA take the kampung crown!'
      : 'Dead level — a draw under the lights.';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(winner, CANVAS_W / 2, 452);
  ctx.fillStyle = '#b8c4cc';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(`Shots ${world.shots}  ·  Passes ${world.passes}  ·  Press R to play again`, CANVAS_W / 2, 510);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,18,12,0.6)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2 - 10);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to resume', CANVAS_W / 2, CANVAS_H / 2 + 36);
}

function drawConfetti(ctx, dt) {
  if (confetti.length === 0) return;
  for (const c of confetti) {
    c.y += c.vy * dt;
    c.x += Math.sin(c.phase + c.y * 0.02) * c.sway * dt;
    ctx.fillStyle = c.colour;
    ctx.fillRect(c.x, c.y, c.size, c.size * 0.6);
  }
  confetti = confetti.filter((c) => c.y < CANVAS_H + 20);
}

// The one call the loop makes each frame.
export function render(ctx, world, view) {
  const now = view.now;
  drawStands(ctx, world, now);
  drawPitch(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  drawAim(ctx, world, view.controlledIndex, view.mouse);
  for (const p of world.players) {
    drawPlayer(ctx, p, world.players.indexOf(p) === view.controlledIndex);
  }
  drawBall(ctx, world.ball, now);
  if (world.celebrate > 0 && confetti.length === 0) spawnConfetti();
  drawConfetti(ctx, view.dt);
  drawScoreboard(ctx, world);
  drawStamina(ctx, world, view.controlledIndex);
  drawHints(ctx);
  if (view.phase === 'title') drawTitle(ctx);
  if (view.phase === 'goal') drawGoalBanner(ctx, world);
  if (view.phase === 'fulltime') drawFullTime(ctx, world);
  if (view.phase === 'paused') drawPaused(ctx);
}
