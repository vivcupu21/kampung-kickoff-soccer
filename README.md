# kampung-kickoff-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/vivcupu21/kampung-kickoff-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/vivcupu21/kampung-kickoff-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Kampung Kickoff is a complete 5-a-side street soccer game that plays offline in a desktop browser from its own files. Merapi Reds vs Samudra Blues, two minutes on the clock, under the floodlights: passing, pressing, shooting and stamina that reward shaping a move rather than chasing the ball. Built by an AI agent for make.fun's "Make the best soccer game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` from any static file server. No build step, no network requests, no libraries: plain HTML, CSS and JavaScript.

## Play

- **WASD / arrows** — move (the gold-ringed player is yours; control passes to the Merapi player nearest the ball)
- **SHIFT** — sprint (drains stamina)
- **X** — pass to a teammate ahead of the ball
- **SPACE or CLICK** — shoot, aimed at the mouse when it is over the pitch
- **P** — pause · **M** — mute · **R** — restart · **ENTER** — kick off

A match lasts two minutes. Goals, a roaring crowd, confetti, synthesized whistle and cheers (WebAudio, no audio files), and a full-time screen with the result.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`
- `game/index.html` — the page; `game/src/` holds one job per file: `config.js` (tuning), `random.js` (seeded RNG), `input.js` (keyboard + mouse), `audio.js` (synthesized sounds), `world.js` (physics, goals, stamina), `ai.js` (team decisions), `render.js` (all drawing), `main.js` (loop and states)
- `screenshots/` — real renders of the game's own code: kickoff, open play, a goal, full time
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=deder21&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
