# The great bird

Leonardo's flying machine gets up off the page and leaves. You fly it (or his corkscrew, or his linen parachute) through rooms drawn in ink as you watch. Everything is in the old manner except the shadows, which have got ahead of themselves.

Some of the worlds have nothing to do with Leonardo. In those there's no machine; each one works in its own way. Add a name to the address to go straight to one:

| Address ends in | World |
|---|---|
| `#colour` | The Colour That Isn't There |
| `#deluge` | The Deluge (this one is half his) |
| `#body` | The Body |
| `#forest` | Under the Forest |
| `#firstlight` | First Light |
| `#orchard` | The Orchard |
| `#laststar` | The Last Star |
| `#missing` | The Missing Thing |
| `#everyone` | Everyone Alive |
| `#asleep` | Falling Asleep |
| `#teacup` | Storm in a Teacup |
| `#slowtime` | Slow Time |

Leonardo's own are `#page`, `#city`, `#nave`, `#hall`, `#sea`, `#stair`, `#orrery`, `#flock` and `#word`.

It runs in a browser with WebGL 2. There's nothing to install or build.

## Run it

Any plain web server will do:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Fly it

- Steer with the mouse, a finger or the arrow keys. Push up to dive, pull down to climb.
- Press and hold (or hold the space bar) to flap.
- 1, 2 and 3 swap machines. The icons are in the bottom left corner, the sound and the "What is this?" page in the top right. Both hide while you fly; point at the corner or tap to bring them back.
- After a while your shadow gets up and stands in front of you with the next room showing through it. Fly into it to go there, or turn away and it'll come back later. Flying low calls it sooner. You can't crash.

## Find your way round

- `js/main.js` runs everything: loading, flight, the camera, changing rooms.
- `js/ink.js` is the drawing. The scene is rendered once for shape and distance, then drawn over with pen lines, hatching and five colours a room.
- `js/surfaces.js` says what things are made of.
- `js/rooms/` has one file for each room.
- `WORLDS.md` explains how to build a new one. Add `#city` (or any room's file name) to the address to go straight there.
- `js/visits.js` and `js/mate.js` are the surprises.
- `js/words.js` is what people say, `js/sound.js` is the music, all made up on the spot.
- `tools/` takes test shots and flies the machines about to look for crashes. The scripts in `tools/art/` made the files in `art/`; they're kept for reference and expect the original scans and pictures beside them.
- `sketches/` has the first concept drawings.

## Whose work this is

- Pictures by Leonardo, Raphael, Botticelli, Michelangelo and Dürer. The dead man holding up his heart is Ligier Richier's.
- Statues and rhinoceros scanned by Oliver Laric for [Three D Scans](https://threedscans.com).
- The night earth in "everyone": coastlines, towns, lakes and rivers from [Natural Earth](https://www.naturalearthdata.com), night lights from NASA, population from the United Nations (World Population Prospects 2024) by way of [Our World in Data](https://ourworldindata.org).
- Letters: Igino Marini's Fell Types and Vernon Adams's Meddon, from Google Fonts.
- Drawn with [three.js](https://threejs.org) (MIT licence), which is included in `js/lib/`.

## One file to keep

`npm i --no-save esbuild && node tools/onefile.mjs the-great-bird.html` packs everything, pictures and lettering too, into one HTML file that plays with a double-click and no internet.
