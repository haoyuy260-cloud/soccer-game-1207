[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/haoyuy260-cloud/soccer-game-1207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/haoyuy260-cloud/soccer-game-1207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Pocket Strikers — Sunday Cup Final

An original arcade soccer game that plays offline in a desktop browser
from static files, with no network requests. 5v5 on a full pitch:
dribble, pass, charge a shot, sprint on stamina, and beat the Crimson
Foxes before the two-minute clock runs out.

- `game/` — the playable game: `index.html` plus one ES module per job
  (config, input, audio, world, physics, AI, rendering, staged shots).
- `screenshots/` — four real renders of the game's own code.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

Play it locally: `node serve.mjs`, then open http://localhost:8080.

Controls: move with WASD / arrow keys, pass with Space, shoot with K
(hold to charge, aim with the mouse), sprint with Shift, switch player
with Q, pause with P, mute with M.
