// Ember Clash — one fighter: movement, attacks, blocking, damage.
// A fighter is a small state machine: idle, walk, jump, attack
// (startup / active / recovery), block, hit-stun, KO. The attack
// table in config.js decides reach and damage; this file decides
// when each phase starts and ends.

import { ARENA, FIGHTER_DEFS, MOVES, BLOCK_CHIP, BLOCK_KNOCKBACK, MAX_METER, SPECIAL_COST } from './config.js';
import { playSwing, playHit, playHeavyHit, playBlock, playJump, playSpecial } from './audio.js';

export function makeFighter(defId, x, facing) {
  const def = FIGHTER_DEFS[defId];
  return {
    def,
    x, y: ARENA.floorY,
    vx: 0, vy: 0,
    facing, // 1 = faces right, -1 = faces left
    health: 100,
    meter: 0,
    cooldown: 0,
    state: 'idle',
    stateTime: 0,
    attack: null,      // 'jab' | 'heavy' | 'special'
    attackPhase: null, // 'startup' | 'active' | 'recovery'
    attackTime: 0,
    attackHasHit: false,
    blocking: false,
    onGround: true,
    roundsWon: 0,
    flash: 0,          // white flash frames after taking a hit
    walkCycle: 0,
  };
}

export function fighterCenter(f) {
  return { x: f.x, y: f.y - f.def.height / 2 };
}

function startAttack(f, kind) {
  if (kind === 'special' && (f.meter < SPECIAL_COST || f.cooldown > 0)) return false;
  f.attack = kind;
  f.attackPhase = 'startup';
  f.attackTime = 0;
  f.attackHasHit = false;
  f.state = 'attack';
  f.stateTime = 0;
  if (kind === 'special') {
    f.meter = 0;
    f.cooldown = MOVES.special.cooldown;
    playSpecial();
  } else {
    playSwing();
  }
  return true;
}

// Does the attacker's active hitbox overlap the defender right now?
export function attackHits(attacker, defender) {
  if (attacker.attackPhase !== 'active') return false;
  const move = MOVES[attacker.attack];
  const reach = move.reach;
  const front = attacker.x + attacker.facing * (attacker.def.width / 2);
  const hitX = front + attacker.facing * (reach / 2);
  const half = reach / 2 + defender.def.width / 2;
  const verticalOverlap = Math.abs((attacker.y - attacker.def.height / 2) - (defender.y - defender.def.height / 2)) < 110;
  return Math.abs(hitX - defender.x) < half && verticalOverlap;
}

function resolveHit(attacker, defender) {
  const move = MOVES[attacker.attack];
  const blocked = defender.blocking && defender.onGround && defender.facing !== attacker.facing;
  if (blocked) {
    defender.health = Math.max(0, defender.health - BLOCK_CHIP);
    defender.x += attacker.facing * BLOCK_KNOCKBACK;
    defender.meter = Math.min(MAX_METER, defender.meter + 4);
    playBlock();
    return { blocked: true, damage: BLOCK_CHIP, knockback: BLOCK_KNOCKBACK, hitStop: 3 };
  }
  defender.health = Math.max(0, defender.health - move.damage);
  defender.state = defender.health <= 0 ? 'ko' : 'hit';
  defender.stateTime = 0;
  defender.flash = 6;
  defender.x += attacker.facing * move.knockback;
  defender.vx = attacker.facing * move.knockback * 0.6;
  defender.meter = Math.min(MAX_METER, defender.meter + move.meter / 2);
  if (attacker.attack === 'heavy') playHeavyHit(); else playHit();
  return { blocked: false, damage: move.damage, knockback: move.knockback, hitStop: move.hitStop };
}

// One tick of fighter logic. Returns a hit event (or null) for the
// match to turn into sparks, hit-stop and floating damage numbers.
export function updateFighter(f, foe, input) {
  f.stateTime++;
  if (f.flash > 0) f.flash--;
  if (f.cooldown > 0) f.cooldown--;
  if (f.state === 'ko') return null;

  // Hit-stun freezes the fighter briefly.
  if (f.state === 'hit') {
    if (f.stateTime >= 12) { f.state = 'idle'; f.stateTime = 0; }
    applyPhysics(f);
    return null;
  }

  // Attack phases advance on their own clock.
  if (f.state === 'attack') {
    const move = MOVES[f.attack];
    f.attackTime++;
    if (f.attackPhase === 'startup' && f.attackTime >= move.startup) {
      f.attackPhase = 'active'; f.attackTime = 0;
    } else if (f.attackPhase === 'active' && f.attackTime >= move.active) {
      f.attackPhase = 'recovery'; f.attackTime = 0;
    } else if (f.attackPhase === 'recovery' && f.attackTime >= move.recovery) {
      f.attack = null; f.attackPhase = null; f.state = 'idle'; f.stateTime = 0;
    }
    if (f.attackPhase === 'active' && !f.attackHasHit && attackHits(f, foe)) {
      f.attackHasHit = true;
      f.meter = Math.min(MAX_METER, f.meter + move.meter);
      return resolveHit(f, foe);
    }
    applyPhysics(f);
    return null;
  }

  // Face the opponent, always.
  f.facing = foe.x >= f.x ? 1 : -1;

  f.blocking = input.block && f.onGround;
  if (f.blocking) {
    f.state = 'block';
    f.vx = 0;
  } else if (!f.onGround) {
    f.state = 'jump';
  } else if (input.left || input.right) {
    f.state = 'walk';
    f.walkCycle += 0.25;
    const dir = input.left ? -1 : 1;
    f.x += dir * f.def.speed;
  } else {
    f.state = 'idle';
  }

  if (input.jump && f.onGround && !f.blocking) {
    f.vy = f.def.jump;
    f.onGround = false;
    f.state = 'jump';
    playJump();
  }
  if (input.jab) startAttack(f, 'jab');
  else if (input.heavy) startAttack(f, 'heavy');
  else if (input.special) startAttack(f, 'special');

  applyPhysics(f);
  return null;
}

function applyPhysics(f) {
  f.vy += ARENA.gravity;
  f.y += f.vy;
  f.x += f.vx;
  f.vx *= 0.82;
  if (f.y >= ARENA.floorY) { f.y = ARENA.floorY; f.vy = 0; f.onGround = true; }
  else f.onGround = false;
  f.x = Math.max(ARENA.leftWall, Math.min(ARENA.rightWall, f.x));
}

export function resetFighterForRound(f, x, facing) {
  f.x = x; f.y = ARENA.floorY; f.vx = 0; f.vy = 0;
  f.facing = facing;
  f.health = 100; f.meter = 0; f.cooldown = 0;
  f.state = 'idle'; f.stateTime = 0;
  f.attack = null; f.attackPhase = null; f.attackHasHit = false;
  f.blocking = false; f.onGround = true; f.flash = 0;
}
