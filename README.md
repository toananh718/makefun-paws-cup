# Paws Cup — Dogs vs Cats Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/toananh718/makefun-paws-cup/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/toananh718/makefun-paws-cup/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A 2D top-down soccer game in the style of 1998 PlayStation football games: flat colours, big chunky shapes, no fuss. Five-a-side, dogs against cats — the Dogs field four dogs and a lion in goal, the Cats field four cats and a crocodile in goal. Two-minute matches, a scoreboard and clock that never leave the screen, passing, shooting, sprinting with stamina, and a crowd that jumps when a goal goes in.

Entry for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).

## Play it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
node serve.ts
```

then open http://localhost:8080. No network needed — every file the game loads lives under `game/`.

## Controls

- Arrows / WASD — run
- Space — shoot at the other goal
- X — pass to the nearest team-mate
- Shift — sprint (drains stamina; it comes back when you stop)
- Click the pitch — pass toward that spot
- R — play again after full time

You control one dog (gold ring); control switches to the dog nearest the ball when the Cats have it. The other animals are driven by the same simple AI: chase the ball, support the carrier, shoot when close.

## Shots and self-test

- `?shot=start` — kickoff formation, 0–0, clock at 2:00
- `?shot=play` — mid-match, the ball rolling
- `?shot=goal` — frozen inside the GOAL! banner after a real goal
- `?shot=end` — the full-time screen with the final score
- `?test=match` — both teams AI-driven through a whole match; the result is written into `#status` and the page title

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning numbers, colours, formations
- `game/src/input.js` — keyboard and pointer input
- `game/src/animals.js` — the dogs, cats, lion and crocodile, drawn from flat shapes
- `game/src/physics.js` — the ball: rolling, bouncing, goals, kicks, tackles
- `game/src/ai.js` — pressing, attacking, the keeper, and who the human controls
- `game/src/world.js` — the match: kickoff, clock, goals, full time
- `game/src/render.js` — stands, crowd, pitch, goals, scoreboard, overlays
- `game/src/audio.js` — whistles and cheers from the Web Audio API, no files
- `game/src/shots.js` — the screenshot scenes
- `game/src/main.js` — boot, game loop, query modes, self-test
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=yjzjyctk&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
