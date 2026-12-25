# SPANWRIGHT — no bridge exists until you build it

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/junod1908/spanwright/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/junod1908/spanwright/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world game about twelve floating islands with **no roads between
them**. Every bridge in this sky is one you planned, paid for segment by
segment, and laid plank by plank — and once finished it stays: a permanent
route of your choosing, on the map and under your boots.

**12 sky islands · 72 landmarks · 66 bridge routes you may build · 216 jobs**

## The hook

There is no bridge until you build it. From any island you may plan a span
to any other — all 66 island pairs are buildable. A short sheltered hop is
cheap; a long direct span is an expensive shortcut that rewires the whole
map. You choose which eleven-plus edges become the network. The half-built
deck behind you is walkable at once; the gap ahead is not. Finish a span
and it carries boots and a fast bridge cart forever.

## The world

- **12 named islands**, each with its own biome, palette and skyline anchor:
  Helioquay's sundial quay, Mosswick's root arch, Thunderloom's lightning
  mast, Nightbloom's glowing beacon, Cloudforge's anvil arch…
- **72 landmarks** — six per island (anchor, sky dock, part vault,
  spanwright hall, vista, shrine), all named, all places you work.
- **66 possible bridge routes** — every island pair, costed by real span
  and wind (wild-wind spans eat double rope per segment). The chart (M) shows your finished bridges in gold, your plan
  dashed, and every route you could build from where you stand.
- **216 jobs, six kinds × 36**, each a different mechanic: Anchor Pin
  (stop the needle in the green), Cable Weave (touch 3 wind nodes in
  order), Load Trial (carry a crate across the island), Scaffold Sprint
  (5 bolts against the clock), Sky Ferry (deliver a parcel to another
  island by your own route), Vista Survey (hold the ring).
- **A raft you assemble yourself** — fit a patchwork sail, kite wing,
  cargo bed, storm lantern and reinforced hull at part vaults, one part
  at a time, each changing how it flies. Wind charge drains over the void
  and refills over land and your bridges, so long spans still need a
  bridge: bridges never run out.
- **Three ways across** — boots on islands and your decks, the raft for
  short hops, and the bridge cart, fast only on bridges you finished.

Win by joining all 12 skies into one bridged network before the storm
season clock ends. Fall off an edge and the wind drops you home, poorer
by 15 seconds — never soft-locked: gathering at landmarks always refills
timber and rope.

## How to play

Open `game/index.html` in a desktop browser (no build, no network, no
library — plain canvas). Press Enter.

- **WASD / arrows** move, **Shift** run
- **E** work: take a job at a landmark, gather timber & rope
- **B / Tab** plan a bridge route, **F** build the next segment
  (3 timber + 1 rope)
- **V** board / leave raft or bridge cart
- **G** fit the chosen raft part at a Part Vault, **H** choose which part
- **M** chart, **Q** job log, **X** cancel job, **N** sound, **R** rebuild
  after the season ends

## Layout

- `game/index.html` + `game/src/*.js` — the game, one job per file
  (`world-data`, `bridges`, `tasks`, `player`, `render-world`, `sky-map`,
  `hud`, `input`, `audio`, `main`)
- `screenshots/` — four real renders (`?shot=cover|map|vehicle|build`)
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in program;
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier

MIT licensed. Original art, names and music, drawn and sounded in code.
