// Kampung Kickoff — the match itself: players, the ball, goals, stamina and
// the clock. Rendering and decisions live elsewhere; this file only moves
// things and reports what happened, as an event list the caller can hear.

import {
  BALL,
  CENTER,
  FORMATIONS,
  GOAL_DEPTH,
  GOAL_MOUTH,
  MATCH_SECONDS,
  PITCH,
  PLAYER,
  PLAYER_RADIUS,
  BALL_RADIUS,
  TEAMS,
  TEAM_SIZE,
} from './config.js';
import { makeRng } from './random.js';

export function goalMouthTop() {
  return CENTER.y - GOAL_MOUTH / 2;
}

export function goalMouthBottom() {
  return CENTER.y + GOAL_MOUTH / 2;
}

function inMouth(y) {
  return y >= goalMouthTop() && y <= goalMouthBottom();
}

// The x of the goal a team attacks: home shoots right, away shoots left.
export function attackGoalX(teamKey) {
  return TEAMS[teamKey].attacksRight ? PITCH.x + PITCH.w : PITCH.x;
}

// The x of the goal a team defends.
export function defendGoalX(teamKey) {
  return TEAMS[teamKey].attacksRight ? PITCH.x : PITCH.x + PITCH.w;
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const players = [];
  for (const teamKey of ['home', 'away']) {
    for (let i = 0; i < TEAM_SIZE; i += 1) {
      const spot = FORMATIONS[teamKey][i];
      players.push({
        team: teamKey,
        index: i,
        number: i === 0 ? 1 : i + 1,
        isKeeper: i === 0,
        x: PITCH.x + spot.x * PITCH.w,
        y: PITCH.y + spot.y * PITCH.h,
        homeX: PITCH.x + spot.x * PITCH.w,
        homeY: PITCH.y + spot.y * PITCH.h,
        vx: 0,
        vy: 0,
        stamina: PLAYER.staminaMax,
        kickCooldown: 0,
        gainedAt: 0,
        lastShotAt: -10,
        faceX: TEAMS[teamKey].attacksRight ? 1 : -1,
        faceY: 0,
      });
    }
  }
  return {
    rng,
    players,
    ball: { x: CENTER.x, y: CENTER.y, z: 0, vz: 0, vx: 0, vy: 0 },
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    goalBanner: 0,
    lastScorer: null,
    lastOwner: null,
    time: 0,
    celebrate: 0,
    kicks: 0,
    passes: 0,
    shots: 0,
  };
}

// Put everyone back on their formation spots for a kickoff. The team that
// just conceded gets the ball at the centre spot.
export function resetKickoff(world, concedingTeam) {
  for (const p of world.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.kickCooldown = 0;
    p.faceX = TEAMS[p.team].attacksRight ? 1 : -1;
    p.faceY = 0;
  }
  world.ball.x = CENTER.x;
  world.ball.y = CENTER.y;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  // Nudge the ball gently toward the conceding team's half so play restarts.
  world.ball.vx = concedingTeam === 'home' ? -40 : 40;
}

export function nearestPlayer(world, teamKey, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of world.players) {
    if (p.team !== teamKey) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return { player: best, distance: bestDist };
}

// Which team, if any, has a player close enough to a slow ball to own it.
// The previous owner keeps the ball through light contact: a challenger only
// takes it by stepping clearly onto the ball, closer than the owner by a
// margin, so a dribble is not stolen by a brush of a shoulder.
export function ballOwner(world) {
  const b = world.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > BALL.minControlSpeed || b.z > 26) {
    world.lastOwner = null;
    return null;
  }
  let best = null;
  let bestDist = Infinity;
  for (const p of world.players) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best || bestDist >= BALL.dribbleDistance + 8) {
    world.lastOwner = null;
    return null;
  }
  const prev = world.lastOwner;
  if (prev && prev !== best) {
    const prevDist = Math.hypot(prev.x - b.x, prev.y - b.y);
    if (prevDist < BALL.dribbleDistance + 8 && (bestDist > 16 || bestDist > prevDist - 4)) {
      return prev;
    }
  }
  if (best !== world.lastOwner) best.gainedAt = world.time;
  world.lastOwner = best;
  return best;
}

export function kickBall(world, player, targetX, targetY, speed, lift = 0) {
  const dx = targetX - world.ball.x;
  const dy = targetY - world.ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  world.ball.vx = (dx / dist) * speed;
  world.ball.vy = (dy / dist) * speed;
  world.ball.vz = lift;
  world.ball.z = Math.max(world.ball.z, 2);
  player.kickCooldown = PLAYER.kickCooldown;
  player.faceX = dx / dist;
  player.faceY = dy / dist;
  world.kicks += 1;
  return { type: 'kick', power: Math.min(1, speed / BALL.shootSpeed) };
}

function movePlayer(world, p, dt, intent) {
  const wantSprint = intent.sprint && p.stamina > 1 && (intent.mx !== 0 || intent.my !== 0);
  const topSpeed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  if (wantSprint) {
    p.stamina = Math.max(0, p.stamina - PLAYER.staminaSprintDrain * dt);
  } else {
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  }
  p.vx += intent.mx * PLAYER.acceleration * dt;
  p.vy += intent.my * PLAYER.acceleration * dt;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > topSpeed) {
    p.vx = (p.vx / speed) * topSpeed;
    p.vy = (p.vy / speed) * topSpeed;
  }
  // Friction pulls a player to a stop when no input pushes them.
  const drag = Math.exp(-PLAYER.friction * dt);
  if (intent.mx === 0 && intent.my === 0) {
    p.vx *= drag;
    p.vy *= drag;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  if (intent.mx !== 0 || intent.my !== 0) {
    const len = Math.hypot(intent.mx, intent.my) || 1;
    p.faceX = intent.mx / len;
    p.faceY = intent.my / len;
  }
  // Players stay on the pitch, keepers allowed a step into their own net.
  const margin = PLAYER_RADIUS;
  const minX = PITCH.x + margin - (p.isKeeper ? GOAL_DEPTH : 0);
  const maxX = PITCH.x + PITCH.w - margin + (p.isKeeper ? GOAL_DEPTH : 0);
  p.x = Math.max(minX, Math.min(maxX, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
}

function separatePlayers(world) {
  const list = world.players;
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = PLAYER_RADIUS * 2 - 2;
      if (dist > 0 && dist < min) {
        const push = (min - dist) / 2;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

function stepBall(world, dt, events) {
  const b = world.ball;
  const friction = b.z > 4 ? BALL.airFriction : BALL.rollFriction;
  const drag = Math.exp(-friction * dt);
  b.vx *= drag;
  b.vy *= drag;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Height: a shot rises, gravity brings it back down.
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 620 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.45 : 0;
    }
  }
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > BALL.maxSpeed) {
    b.vx = (b.vx / speed) * BALL.maxSpeed;
    b.vy = (b.vy / speed) * BALL.maxSpeed;
  }
  const r = BALL_RADIUS;
  // Top and bottom boards: the ball always bounces back in.
  if (b.y < PITCH.y + r) {
    b.y = PITCH.y + r;
    b.vy = Math.abs(b.vy) * BALL.bounce;
  }
  if (b.y > PITCH.y + PITCH.h - r) {
    b.y = PITCH.y + PITCH.h - r;
    b.vy = -Math.abs(b.vy) * BALL.bounce;
  }
  // Goal lines: a crossing inside the mouth, coming from inside the pitch,
  // is a goal, and the ball then rests in the net so the event fires once.
  // Inside the mouth there are no boards: the ball is in the goal channel.
  // Outside the mouth the boards send the ball back.
  const prevX = b.x - b.vx * dt;
  if (inMouth(b.y)) {
    if (prevX >= PITCH.x && b.x < PITCH.x) {
      b.x = PITCH.x - 8;
      b.vx = 0;
      b.vy *= 0.2;
      events.push({ type: 'goal', team: 'away' });
      return;
    }
    if (prevX <= PITCH.x + PITCH.w && b.x > PITCH.x + PITCH.w) {
      b.x = PITCH.x + PITCH.w + 8;
      b.vx = 0;
      b.vy *= 0.2;
      events.push({ type: 'goal', team: 'home' });
      return;
    }
    if (b.x < PITCH.x || b.x > PITCH.x + PITCH.w) {
      b.vx *= 0.5;
      b.vy *= 0.5;
    }
    return;
  }
  if (b.x < PITCH.x + r) {
    b.x = PITCH.x + r;
    b.vx = Math.abs(b.vx) * BALL.bounce;
  }
  if (b.x > PITCH.x + PITCH.w - r) {
    b.x = PITCH.x + PITCH.w - r;
    b.vx = -Math.abs(b.vx) * BALL.bounce;
  }
}

// A dribble: when the ball's owner runs, the ball sticks to their feet and
// travels with them instead of rolling away.
function dribble(world, dt) {
  const owner = ballOwner(world);
  if (!owner) return;
  const b = world.ball;
  const playerSpeed = Math.hypot(owner.vx, owner.vy);
  if (playerSpeed < 30) return;
  const nx = owner.vx / playerSpeed;
  const ny = owner.vy / playerSpeed;
  b.x = owner.x + nx * (PLAYER_RADIUS + BALL_RADIUS - 2);
  b.y = owner.y + ny * (PLAYER_RADIUS + BALL_RADIUS - 2);
  b.vx = owner.vx * 1.02;
  b.vy = owner.vy * 1.02;
}

// An interception: a fast ball on the ground that runs into a player is
// parried away from its path, so defenders can cut a pass and a keeper can
// save a shot instead of watching it fly past. A ball in the air sails over.
// A keeper only parries a ball coming at their own goal, never their own
// distribution upfield.
function interceptBall(world, events) {
  const b = world.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed < 300 || b.z > 30) return;
  for (const p of world.players) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    const radius = p.isKeeper ? 52 : PLAYER_RADIUS + 4;
    if (d >= radius) continue;
    if (p.isKeeper) {
      const comingAtGoal = p.team === 'home' ? b.vx < -50 : b.vx > 50;
      if (!comingAtGoal) continue;
    }
    const dir = Math.atan2(b.vy, b.vx);
    const turn = (world.rng.next() > 0.5 ? 1 : -1) * (Math.PI / 2 + world.rng.next() * 0.5);
    const newSpeed = speed * 0.5;
    b.vx = Math.cos(dir + turn) * newSpeed;
    b.vy = Math.sin(dir + turn) * newSpeed;
    b.vz = Math.max(b.vz, 90);
    world.lastOwner = null;
    events.push({ type: p.isKeeper ? 'save' : 'block', power: 0.4 });
    return;
  }
}

// One simulation tick. `intents` maps each player to {mx, my, sprint} plus an
// optional kick {kind, tx, ty, power, lift}. Returns the events of the tick.
export function stepWorld(world, dt, intents, tickClock = true) {
  const events = [];
  for (let i = 0; i < world.players.length; i += 1) {
    const p = world.players[i];
    const intent = intents[i] || { mx: 0, my: 0, sprint: false };
    movePlayer(world, p, dt, intent);
    if (intent.kick && p.kickCooldown <= 0) {
      const near = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
      if (near < BALL.dribbleDistance + 14) {
        const kick = intent.kick;
        const speed = kick.kind === 'shoot'
          ? BALL.shootSpeed * (0.7 + 0.3 * kick.power)
          : BALL.passSpeed;
        events.push(kickBall(world, p, kick.tx, kick.ty, speed, kick.lift || 0));
        if (kick.kind === 'shoot') {
          world.shots += 1;
          p.lastShotAt = world.time;
        }
        if (kick.kind === 'pass') world.passes += 1;
        p.stamina = Math.max(0, p.stamina - (kick.kind === 'shoot' ? PLAYER.staminaShootCost : PLAYER.staminaPassCost));
      }
    }
  }
  separatePlayers(world);
  dribble(world, dt);
  stepBall(world, dt, events);
  interceptBall(world, events);
  world.time += dt;
  if (tickClock && world.clock > 0) {
    world.clock = Math.max(0, world.clock - dt);
    if (world.clock === 0) events.push({ type: 'fulltime' });
  }
  if (world.goalBanner > 0) world.goalBanner -= dt;
  if (world.celebrate > 0) world.celebrate -= dt;
  return events;
}

// Called when a goal event lands: update the score and start the banner.
export function applyGoal(world, teamKey) {
  world.score[teamKey] += 1;
  world.lastScorer = teamKey;
  world.goalBanner = 2.6;
  world.celebrate = 3.2;
}
