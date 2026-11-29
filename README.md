[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/baburousaburo-a11y/ember-clash-fighting-v2/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/baburousaburo-a11y/ember-clash-fighting-v2/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — KIRA vs VOLT

A complete two-player fighting game in the Ember Arena. KIRA, the Ember Dancer, faces VOLT, the Storm Runner, in a best-of-3 match: 60-second rounds, health bars, round pips, a meter that charges into a special move, and a winner at the end of every round.

Play it: serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — no build step, no network requests, everything is local files.

Bounty: https://make.fun/bounty/best-two-player-fighting-game-20261129-1200

## How to play

Two players share one keyboard (or click the FIGHT button with the mouse to start).

| | Player 1 — KIRA | Player 2 — VOLT |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab — fast, short reach | F | , |
| Heavy — slow, long reach | G | . |
| Special — full meter, big damage | H | / |

Also: `Enter` starts, `R` restarts the match, `M` mutes the sound.

## The moves

- **Jab** comes out in 4 frames, reaches a short distance, deals 6 damage — your poke and your punish.
- **Heavy** takes 11 frames to start but reaches far and hits for 13 with big knockback — whiff it and you are open for 20 frames.
- **Special** costs a full meter bar (built by landing and taking hits), has a long reach and deals 20 damage with a burst of sparks. It has a cooldown, so spend it wisely.
- **Block** stops most damage (only 2 chip damage leaks through) but you cannot move while holding it, and blocking builds your opponent's meter.
- Clean hits freeze the action for a few frames (hit-stop), sparks fly, and damage numbers pop. A round ends by KO or by timeout (higher health wins); first to 2 round wins takes the match.

## Original work

Everything is original: the fighters, the Ember Arena stage, the procedural canvas art, and the synthesized WebAudio sounds (no audio files, no copied sprites or music). The game is vanilla JavaScript on canvas, split into one file per job: `config.js` (tuning + move table), `fighter.js` (fighter state machine), `particles.js` (sparks, embers, floating text), `stage.js` (the arena), `render.js` (fighters, HUD, menus), `audio.js` (synthesized sound), `input.js` (keyboard + mouse), `main.js` (match flow and game loop).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`. Verify locally with:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
