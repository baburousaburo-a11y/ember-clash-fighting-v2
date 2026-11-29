// Ember Clash — game loop and match state.
// States: menu → intro ("ROUND 1 — FIGHT!") → fight → roundEnd →
// (next round or matchEnd). Hit-stop freezes the action for a few
// frames on every clean hit; the timer, best-of-3 rounds and KO /
// timeout endings all live here. ?shot=... forces a posed scene
// for screenshots: start, fight, special or ko.

import { ARENA, MOVES } from './config.js';
import { makeFighter, updateFighter, resetFighterForRound, fighterCenter } from './fighter.js';
import { makeParticles, spawnHitSpark, spawnSpecialBurst, spawnFloatText, updateParticles, drawParticles } from './particles.js';
import { drawStage } from './stage.js';
import { drawFighter, drawHud, drawCenterBanner, drawMenu, drawMatchEnd } from './render.js';
import {
  installInput, readPlayerInput, mouseClick, mousePos, endFrameInput,
  P1_KEYS, P2_KEYS, shotMode, wasPressed,
} from './input.js';
import { ensureAudio, playKo, playRoundStart, playSelect, startMusic, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;
}
fitCanvas();

const particles = makeParticles();
let time = 0;
let state = 'menu'; // menu | intro | fight | roundEnd | matchEnd
let stateTime = 0;
let round = 1;
let timer = ARENA.roundSeconds;
let timerAcc = 0;
let hitStop = 0;
let banner = null; // { text, sub, color, until }
let winner = null;
let startButton = null;
let frozenShot = false;

const p1 = makeFighter('kira', 420, 1);
const p2 = makeFighter('volt', 860, -1);

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function showBanner(text, sub, color, frames) {
  banner = { text, sub, color, until: time + frames };
}

function startRound() {
  resetFighterForRound(p1, 420, 1);
  resetFighterForRound(p2, 860, -1);
  timer = ARENA.roundSeconds;
  timerAcc = 0;
  state = 'intro';
  stateTime = 0;
  showBanner('ROUND ' + round, 'KIRA vs VOLT', '#ffd23d', 70);
  playRoundStart();
  announce('Round ' + round + '. Fight!');
}

function startMatch() {
  p1.roundsWon = 0;
  p2.roundsWon = 0;
  round = 1;
  winner = null;
  startRound();
}

function endRound(winnerFighter, reason) {
  const loser = winnerFighter === p1 ? p2 : p1;
  winnerFighter.roundsWon++;
  loser.state = 'ko';
  state = 'roundEnd';
  stateTime = 0;
  if (reason === 'KO') playKo();
  showBanner(reason === 'KO' ? 'K.O.!' : 'TIME!', winnerFighter.def.name + ' takes Round ' + round, winnerFighter.def.accent, 9999);
  announce(winnerFighter.def.name + ' wins round ' + round + ' by ' + reason);
}

function endMatch() {
  state = 'matchEnd';
  stateTime = 0;
  winner = p1.roundsWon > p2.roundsWon ? p1 : p2;
  announce(winner.def.name + ' wins the match!');
}

function applyHitEvent(attacker, defender, ev) {
  const c = fighterCenter(defender);
  if (ev.blocked) {
    spawnHitSpark(particles, c.x - attacker.facing * 20, c.y - 20, '#9fd8ff', false);
    spawnFloatText(particles, c.x, c.y - 90, 'BLOCK', '#9fd8ff');
  } else {
    const big = attacker.attack === 'heavy' || attacker.attack === 'special';
    spawnHitSpark(particles, c.x, c.y - 10, attacker.def.accent, big);
    if (attacker.attack === 'special') spawnSpecialBurst(particles, c.x, c.y - 10, attacker.def.glow);
    spawnFloatText(particles, c.x, c.y - 100, '-' + ev.damage, big ? '#ff5544' : '#ffffff');
    hitStop = ev.hitStop;
  }
}

function stepFight() {
  timerAcc++;
  if (timerAcc >= 60) { timerAcc = 0; timer--; }
  if (timer <= 0) {
    timer = 0;
    const w = p1.health === p2.health ? (p1.x < p2.x ? p1 : p2) : (p1.health > p2.health ? p1 : p2);
    endRound(w, 'TIME');
    return;
  }
  const ev1 = updateFighter(p1, p2, readPlayerInput(P1_KEYS));
  const ev2 = updateFighter(p2, p1, readPlayerInput(P2_KEYS));
  if (ev1) applyHitEvent(p1, p2, ev1);
  if (ev2) applyHitEvent(p2, p1, ev2);
  if (p1.health <= 0 && p2.health <= 0) endRound(p1.x < p2.x ? p1 : p2, 'KO');
  else if (p1.health <= 0) endRound(p2, 'KO');
  else if (p2.health <= 0) endRound(p1, 'KO');
}

function step() {
  time++;
  stateTime++;
  updateParticles(particles, ARENA.width);
  if (banner && time > banner.until) banner = null;

  if (wasPressed('KeyM')) toggleMute();
  if (wasPressed('KeyR') && state !== 'menu') startMatch();

  const click = mouseClick();
  if (state === 'menu') {
    if (click && startButton && click.x >= startButton.x && click.x <= startButton.x + startButton.w
      && click.y >= startButton.y && click.y <= startButton.y + startButton.h) {
      ensureAudio(); startMusic(); playSelect(); startMatch();
    } else if (wasPressed('Enter') || wasPressed('Space')) {
      ensureAudio(); startMusic(); playSelect(); startMatch();
    }
  } else if (state === 'intro') {
    if (stateTime > 75) { state = 'fight'; stateTime = 0; showBanner('FIGHT!', '', '#ffffff', 35); }
  } else if (state === 'fight') {
    if (hitStop > 0) { hitStop--; }
    else stepFight();
  } else if (state === 'roundEnd') {
    if (stateTime > 150) {
      const champ = p1.roundsWon >= ARENA.roundsToWin ? p1 : p2.roundsWon >= ARENA.roundsToWin ? p2 : null;
      if (champ) endMatch();
      else { round++; startRound(); }
    }
  } else if (state === 'matchEnd') {
    if (click || wasPressed('Enter') || wasPressed('Space')) startMatch();
  }
}

function render() {
  drawStage(ctx, time);
  drawParticles(ctx, particles);
  if (state === 'menu') {
    // Menu overlay first, fighters on top of it so both stay bright
    // and readable, clear of the cards and the FIGHT button.
    startButton = drawMenu(ctx, time, mousePos());
    drawFighter(ctx, p1, time);
    drawFighter(ctx, p2, time);
  } else {
    drawFighter(ctx, p1, time);
    drawFighter(ctx, p2, time);
    drawHud(ctx, { p1, p2, timer, round });
    if (banner) drawCenterBanner(ctx, banner.text, banner.sub, banner.color);
    if (state === 'matchEnd' && winner) {
      drawMatchEnd(ctx, winner.def.name, winner.def.accent, winner === p1 ? p2.def.name : p1.def.name);
    }
  }
}

// ---- Screenshot poses (?shot=...) ----
// Each pose arranges a real game state, then freezes the simulation
// so the frame stays identical while the screenshot is taken.
function applyShot(shot) {
  frozenShot = true;
  p1.roundsWon = shot === 'ko' ? 2 : 1;
  p2.roundsWon = shot === 'ko' ? 1 : 0;
  if (shot === 'start') {
    state = 'menu';
    p1.x = 400; p2.x = 880;
    p1.state = 'idle'; p2.state = 'idle';
    return;
  }
  startMatchSilent();
  if (shot === 'fight') {
    state = 'fight';
    p1.x = 520; p2.x = 740;
    p1.health = 72; p2.health = 58;
    p1.meter = 64; p2.meter = 40;
    p1.state = 'attack'; p1.attack = 'jab'; p1.attackPhase = 'active'; p1.attackTime = 0;
    p2.state = 'hit'; p2.stateTime = 2; p2.flash = 5;
    timer = 47;
    const c = fighterCenter(p2);
    spawnHitSpark(particles, c.x - 20, c.y - 10, '#ffd23d', true);
    spawnFloatText(particles, c.x, c.y - 100, '-6', '#ffffff');
  } else if (shot === 'special') {
    state = 'fight';
    p1.x = 500; p2.x = 730;
    p1.health = 81; p2.health = 63;
    p1.meter = 0; p2.meter = 100;
    p1.state = 'attack'; p1.attack = 'special'; p1.attackPhase = 'active'; p1.attackTime = 0;
    p2.state = 'hit'; p2.stateTime = 3; p2.flash = 5;
    timer = 38;
    const c = fighterCenter(p2);
    spawnSpecialBurst(particles, c.x - 10, c.y - 10, '#59b7ff');
    spawnHitSpark(particles, c.x, c.y - 10, '#ffe94d', true);
    spawnFloatText(particles, c.x, c.y - 110, '-20', '#ff5544');
    showBanner('', '', '#ffffff', 0);
  } else if (shot === 'ko') {
    state = 'matchEnd';
    round = 3;
    p1.roundsWon = 2; p2.roundsWon = 1;
    p2.health = 0; p2.state = 'ko';
    p1.health = 34; p1.meter = 88;
    winner = p1;
    timer = 0;
  }
}

function startMatchSilent() {
  p1.roundsWon = 0; p2.roundsWon = 0; round = 1; winner = null;
  resetFighterForRound(p1, 420, 1);
  resetFighterForRound(p2, 860, -1);
  timer = ARENA.roundSeconds;
}

installInput(canvas, () => ensureAudio());

const shot = shotMode();
if (shot) {
  applyShot(shot);
  render();
} else {
  const loop = () => {
    step();
    render();
    endFrameInput();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Keep the loop alive in shot mode too, but frozen: re-render the
// same frame so fonts and particles settle before the screenshot.
if (shot) {
  const frozenLoop = () => {
    render();
    requestAnimationFrame(frozenLoop);
  };
  requestAnimationFrame(frozenLoop);
}

// Test hooks: the play-test harness drives the game through these.
window.__ember = {
  state: () => state,
  health: () => ({ p1: p1.health, p2: p2.health }),
  rounds: () => ({ p1: p1.roundsWon, p2: p2.roundsWon }),
  start: () => { ensureAudio(); startMatch(); },
};
