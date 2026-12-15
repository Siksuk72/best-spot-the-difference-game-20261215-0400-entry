# Moonlit Market — Spot the Difference

![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)
![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Siksuk72/best-spot-the-difference-game-20261215-0400-entry/rank.svg)
![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Siksuk72/best-spot-the-difference-game-20261215-0400-entry/reward.svg)

Entry for [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400) on make.fun.

A quiet hunt in three pictures. Each scene shows two near-identical
hand-painted pictures side by side — **A · Original** and **B · Changed** —
with **ten small changes** hidden between them: a lantern recoloured, a cat
gone missing, one gull too many, roses that changed their mind about colour.

Everything is procedural canvas art (gradients, seeded starfields, leaf
clusters) and synthesized WebAudio chimes. No image files, no audio files,
no network requests: the game is plain static files under `game/`.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`
in desktop Chrome.

## The three scenes

1. **Lantern Row at Night** (2:30) — a night market of spice jars, fabric
   bolts, bunting and one very smug ginger cat.
2. **Harbour at Dawn** (2:45) — sails, gulls, a buoy and a lighthouse
   waking up over a peach-coloured sea.
3. **The Glass Orangery** (3:00) — ferns, roses, a blue bird and a little
   stone gnome under a stained-glass dome.

Later scenes give more time but hide their changes in denser detail.

## Controls

| Input | Action |
|---|---|
| Click / tap either picture | Mark a difference (rings appear on **both** panels) |
| Arrow keys / WASD | Move the magnifier lens |
| Tab | Move the lens to the other picture |
| Enter / Space | Mark at the lens |
| H | Hint — amber ring on one unfound change (−10 s, 3 per scene) |
| P / Esc | Pause |
| R | Restart the scene |
| M | Mute |

## Rules

- Find all **10 differences** before the timer bar empties. The header
  always shows `X / 10 FOUND`, a big **N LEFT** counter and ten pips.
- A find scores 100 points, plus 25 per step of your current streak.
- A wrong tap costs **5 seconds** and breaks the streak; a hint costs
  **10 seconds**. Clearing a scene banks a 5-points-per-second time bonus.
- Stars: ★★★ for a clean, quick clear, ★★ for three mistakes or fewer.
  Clear all three scenes for the Master of the Market screen.
- Run out of time and the unfound changes are ringed in amber, one by one,
  so you can study them before hunting again.

## Layout

- `game/index.html` — page shell: header counters, toolbar, twin panels.
- `game/src/styles.css` — the indigo-and-lantern-amber theme.
- `game/src/scenes.js` — the three procedural painters and their ten
  differences each (`paint(ctx, variant)` draws original or changed twin).
- `game/src/game.js` — hunt logic: marking, streaks, hints, timer,
  keyboard lens, screens, and `?shot=` staging for screenshots.
- `game/src/audio.js` — synthesized WebAudio chimes (find, miss, hint,
  clear, win).
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
- `screenshots/` + `shots.json` — four real renders and the queries that
  stage them (`?shot=cover|harbour|orangery|win`, played by the real rules).

## License

MIT — see `LICENSE`.
