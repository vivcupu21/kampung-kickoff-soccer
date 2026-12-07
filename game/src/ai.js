// Kampung Kickoff — the brains of every player the human does not control:
// chase the ball, hold a shape, pick a pass, or take the shot. The human's
// player is skipped: main.js writes that intent itself.

import { AI, BALL, CENTER, PITCH } from './config.js';
import { attackGoalX, ballOwner, defendGoalX, nearestPlayer } from './world.js';

function toward(x, y, tx, ty) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  return { mx: dx / len, my: dy / len };
}

function stop() {
  return { mx: 0, my: 0, sprint: false };
}

// Pick the teammate best placed to receive a pass: ahead of the carrier, in
// space, and roughly toward the goal the team attacks.
export function choosePassTarget(world, carrier) {
  const goalX = attackGoalX(carrier.team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== carrier.team || mate === carrier) continue;
    const forward = (mate.x - carrier.x) * (goalX > carrier.x ? 1 : -1);
    let space = Infinity;
    for (const foe of world.players) {
      if (foe.team === carrier.team) continue;
      space = Math.min(space, Math.hypot(foe.x - mate.x, foe.y - mate.y));
    }
    const score = forward * 0.9 + Math.min(space, 320) * 0.8 + (mate.isKeeper ? -400 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

// Where an outfield player should stand when their team does not have the
// ball: their formation spot, dragged toward the ball so the shape shifts
// with play instead of standing still.
export function supportSpot(world, player) {
  const ballBias = AI.supportSpread;
  const x = player.homeX + (world.ball.x - player.homeX) * ballBias * 0.45;
  const y = player.homeY + (world.ball.y - player.homeY) * ballBias * 0.45;
  return { x, y };
}

function keeperIntent(world, keeper) {
  const goalX = defendGoalX(keeper.team);
  const lineX = keeper.team === 'home'
    ? goalX + AI.keeperLine
    : goalX - AI.keeperLine;
  const ball = world.ball;
  // The keeper has the ball: distribute it upfield to a teammate in space.
  if (ballOwner(world) === keeper && keeper.kickCooldown <= 0) {
    const target = choosePassTarget(world, keeper);
    if (target) {
      return {
        mx: 0, my: 0, sprint: false,
        kick: { kind: 'pass', tx: target.x + target.vx * 0.15, ty: target.y + target.vy * 0.15, power: 1, lift: 0 },
      };
    }
  }
  const ballSpeed = Math.hypot(ball.vx, ball.vy);
  const closing = keeper.team === 'home' ? ball.vx < -120 : ball.vx > 120;
  const inRange = Math.hypot(ball.x - keeper.x, ball.y - keeper.y) < AI.keeperDiveRange;
  if (closing && inRange && ballSpeed > 200) {
    // Dive at the ball: sprint straight for it.
    const move = toward(keeper.x, keeper.y, ball.x, ball.y);
    return { mx: move.mx, my: move.my, sprint: true };
  }
  // Otherwise hold the line, shuffling with the ball's height on the pitch.
  const targetY = CENTER.y + (ball.y - CENTER.y) * 0.7;
  const dy = targetY - keeper.y;
  const dx = lineX - keeper.x;
  if (Math.hypot(dx, dy) < 6) return stop();
  const move = toward(keeper.x, keeper.y, lineX, targetY);
  return { mx: move.mx, my: move.my, sprint: false };
}

function outfieldIntent(world, player, dt) {
  const owner = ballOwner(world);
  const myTeamHasIt = owner && owner.team === player.team;
  const goalX = attackGoalX(player.team);
  const goalY = CENTER.y;

  if (player.isKeeper) return keeperIntent(world, player);

  if (myTeamHasIt && owner === player) {
    // I have the ball: drive at goal, shoot in range, pass when pressed.
    const distToGoal = Math.hypot(goalX - player.x, goalY - player.y);
    const nearestFoe = nearestPlayer(world, player.team === 'home' ? 'away' : 'home', player.x, player.y);
    const pressed = nearestFoe.distance < AI.passPressure;
    const inRange = distToGoal < AI.shootRange;
    const tapIn = distToGoal < AI.tapInRange;
    const shotReady = world.time - player.lastShotAt > 5.0;
    if (inRange && shotReady && (tapIn || world.rng.next() < AI.shootChancePerSecond * dt)) {
      const aimY = goalY + world.rng.range(-85, 85);
      return {
        mx: 0, my: 0, sprint: false,
        kick: { kind: 'shoot', tx: goalX, ty: aimY, power: 0.8 + world.rng.next() * 0.2, lift: 120 + world.rng.next() * 120 },
      };
    }
    // A fresh first touch is not passed away at once: the carrier gets a
    // moment to turn and run before the press forces a decision.
    const settled = world.time - player.gainedAt > 0.35;
    if (pressed && settled) {
      const target = choosePassTarget(world, player);
      if (target) {
        return {
          mx: 0, my: 0, sprint: false,
          kick: { kind: 'pass', tx: target.x + target.vx * 0.12, ty: target.y + target.vy * 0.12, power: 1, lift: 0 },
        };
      }
    }
    const move = toward(player.x, player.y, goalX, goalY + (player.y - goalY) * 0.2);
    return { mx: move.mx, my: move.my, sprint: player.stamina > 15 };
  }

  if (myTeamHasIt) {
    // A teammate has it: push up into space ahead of the ball.
    const ahead = goalX > player.x ? 1 : -1;
    const spot = {
      x: player.homeX + ahead * 220 + (world.ball.x - player.homeX) * 0.55,
      y: player.homeY + (world.ball.y - player.homeY) * 0.3,
    };
    const dist = Math.hypot(spot.x - player.x, spot.y - player.y);
    if (dist < 12) return stop();
    const move = toward(player.x, player.y, spot.x, spot.y);
    return { mx: move.mx, my: move.my, sprint: dist > 260 };
  }

  // Defending: the closest outfield player chases, the rest hold a shape.
  const chaser = nearestPlayer(world, player.team, world.ball.x, world.ball.y);
  const ballSpeed = Math.hypot(world.ball.vx, world.ball.vy);
  if (chaser.player === player && ballSpeed < 620) {
    const move = toward(player.x, player.y, world.ball.x, world.ball.y);
    const dist = Math.hypot(world.ball.x - player.x, world.ball.y - player.y);
    return { mx: move.mx, my: move.my, sprint: dist > 130 };
  }
  const spot = supportSpot(world, player);
  const dist = Math.hypot(spot.x - player.x, spot.y - player.y);
  if (dist < 10) return stop();
  const move = toward(player.x, player.y, spot.x, spot.y);
  return { mx: move.mx, my: move.my, sprint: dist > 300 };
}

// Fill one intent per player. `controlledIndex` is the human's player, or -1
// when the AI runs both sides (screenshot scenes, attract mode).
export function computeIntents(world, dt, controlledIndex = -1) {
  const intents = [];
  for (let i = 0; i < world.players.length; i += 1) {
    const player = world.players[i];
    if (i === controlledIndex) {
      intents.push(null); // main.js fills the human's intent in.
      continue;
    }
    intents.push(outfieldIntent(world, player, dt));
  }
  return intents;
}
