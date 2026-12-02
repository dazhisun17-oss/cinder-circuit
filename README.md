# Cinder Circuit

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/dazhisun17-oss/cinder-circuit/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/dazhisun17-oss/cinder-circuit/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

An original top-down racing game for the make.fun "best racing game" bounty.
Three laps of a circuit with a fast top straight, a tight right-hander and an
S-shaped chicane, against three rivals — Mara, Juno and Pip — each driving
their own line at their own pace. Brake early for the corners, keep it on the
tarmac (the grass is slow), and mind the wall: it pushes back and costs speed.

## How to play

- **Drive:** Arrow keys or WASD (Up/W accelerate, Down/S brake and reverse, Left/Right steer).
- **Start / restart:** Space, Enter, or click. **Restart mid-race:** R.
- **Pause:** P or Esc. **Mute:** M.
- Cross the chequered line after every checkpoint gate to count a lap —
  cutting across the infield cannot skip one.
- The HUD shows the lap (LAP 1/3), the speed in km/h, your position, the
  current lap time and your best lap. The results screen shows your position,
  total time, best lap and every lap time.

## The screen

The whole circuit is always in view: grass with mown bands, gravel runoff,
red-and-white kerbs, a dashed centre line and the chequered start/finish
line, with trees, tyre stacks and a grandstand at the side. Your car is the
amber one with the white ring and the marker above it.

## Sound

Synthesised WebAudio only — an engine hum that rises with speed, a skid
hiss, countdown beeps and a finish fanfare. No audio files, no network.

## Run it

Open `game/index.html` in desktop Chrome from any static server (for
example `python3 -m http.server` in `game/`), or `node serve.ts` if the
starter's server is beside it. No build step, no network requests.
