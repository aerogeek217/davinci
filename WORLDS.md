# Building a world

Each world is one file in `js/rooms/`. It brings its own shapes, light, colours, music, words and rules. This is what it has to do, and what we've learned the hard way.

## What we're after

- **A drawing you can go inside.** Everything is printed: ink, hatching or dots or lines, and five flat colours. That holds for every world, even the ones that have nothing to do with Leonardo. Never plain 3D with a filter on it.
- **Its place in the history of printing.** An old woodcut is only one way to print a picture. Two worlds side by side should look as if different people made them in different centuries. See "A different hand" below.
- **Judge it as a picture first.** Stop it at any moment and it should be worth framing. If it isn't stunning, redraw it. There's no limit on redraws.
- **One thing to look at.** A clear subject, quiet space round it, strong light and dark. People are only human: one surprise at a time, slow camera, nothing cluttered.
- **Break a rule the brain relies on.** Each world has one impossible idea. It should come from how the world behaves, not from a caption explaining it.
- **Unhinged in what happens, strict in how it looks, sincere throughout.** No winking.
- **No rough geometry.** Real detail in the shapes, real texture in the surfaces, edges that hold up close. Lean on the drawing style where detail would be wasted.
- **It makes sense with no instructions.** Something nice happens if you do nothing, and something better happens when you touch it.

## Words

Hardly any. Two or three short lines in a whole visit, and none that explain the idea.

- They have to sound like a person, never like a machine wrote them. No grand abstract statements, no "not this but that", no lists of three, no poetic summing up, no dashes. Plain, specific, a bit odd, sometimes funny.
- Leonardo's worlds sound like an old translation of his notebooks in modern spelling. Real quotes are best, and must be real. The other worlds are plain modern English.
- If a line has to be read twice, cut it.

## The file

This one works as it stands:

```js
// A candle on a table that turns when you push the pointer about.
import { Build, V } from '../build.js';
import { candle, flameProfile } from '../kit.js';
export const info = { lights: 1 };
export const print = [0x101418, 0x33475a, 0x7d8f98, 0xd6cfb8, 0xfbf6e6];
export const band = { bpm: 60, beats: 6, wet: .6, cast: { pluck: 'harp' }, players: ['cello'], tune(S, t, e, bar, s) { if (e === 0) S.play('cello', 50, t, s * 5, .3); } };
export const says = [["Somebody has left a candle burning."], ["Still here."]];
export const surf = { 190: `float r=length(vP.xz);alb=.8-.3*smoothstep(4.,30.,r);ink=line(abs(fract(r*.4)-.5),.05)*.4;hp=vP;sp=6.;hs=.7;` };
export function geo(art, Q) { // runs in a worker: no page, no textures, just shapes
  const G = {}, t = new Build(); t.as(190).lathe([[0, 0], [30, 0], [30, -2], [0, -2]], 64); G.table = t.done();
  const c = new Build(); candle(c, null, 0, 0, 0, 5, 1, { seg: 40, rows: 30 }); G.candle = c.done(); const f = new Build(); f.lathe(flameProfile, 18, null, 12); G.flame = f.done(); return G; }
export function make(C, R, G) {
  R.add(G.table, { kinds: [190] }); R.add(G.candle, { kinds: [5, 7] }); const fl = R.add(G.flame, { kinds: [12], noShadow: 1 }); fl.position.y = 5.2; let a = 0;
  return { own: true, press: 'blow', show: 40,
    enter() { a = 0; C.U.uAmb.value = .1; C.u.uSky.value.set(.1, .5, 0); },
    step(dt, hero, t, s) { a += dt * (s.auto ? .3 : s.x * 1.5); fl.scale.setScalar(s.held ? .4 : 1); R.light(0, V(0, 8, 0), [1, .7, .4], s.held ? .5 : 2.5, 24); if (s.tap && t > 60) C.go(); },
    view(cam) { cam.position.set(Math.sin(a) * 26, 14, Math.cos(a) * 26); cam.up.set(0, 1, 0); cam.fov = 50; cam.lookAt(0, 4, 0); },
    shadow: () => ({ at: V(0, 0, 0), fov: 120, near: 1, far: 80 }) };
}
```

Add one line for it to `js/rooms/index.js` and it's in. Worlds are only fetched when somebody's on the way there. Then give it a name, a line or two about the place, how to get about in it and a few hints in `js/guide.js`, and a square picture, 640 pixels across, at `art/glimpse/NAME.jpg`. The picture goes on the sheet of worlds and shows through the doorway. Hints point at something and stop there; they don't say what happens.

What a module can export:

- `info`: `{ lights: 1 to 5, warp, sun, hole }`. Set `lights` to what you really use. `warp` bends space; see `WARP` in `js/ink.js`.
- `print`: five colours, darkest to lightest: line, shadow, middle, light, paper white.
- `band`: how the music plays here. See `BAND` in `js/sound.js`. `G.sound` also has `tone`, `hiss`, `spark`, `pop`, `bells` for your own sounds. Guard them: `G.sound.c` is null until the person clicks. Bring your own tune: `band.tune(S, t, e, bar, s)` is called for every eighth note and plays it with `S.pluck`, `S.tone`, `S.organ`, `S.pipe`, `S.drum` or `S.hiss` at time `t`. `beats` sets how many eighths to a bar.
  There's a whole orchestra to hire; see "The players" below. **No plucked metal strings.** For a while every world had the same one, on every click, and people heard a harpsichord everywhere they went.
- `says`: the line on a first visit, and on a second.
- `surf`: your own materials, by number, in your world's range. Each is a bit of GLSL that sets `alb` (how light), `ink` (drawn detail), `pig` and `pa` (colour and how much), `emis` (glows), `hs`, `sp`, `hp`, `hd` (hatching strength, spacing, position, direction). Read the ones in `js/surfaces.js`. `cut` holds the `discard` lines for the shadow pass.
- `bend`: a string of GLSL with `vec3 warp(vec3 p)` and `vec3 unwarp(vec3 p)`, if space is bent here and nothing in `WARP` will do. Put your world's name in `info.warp` to use it.
- `geo(art, Q)`: makes shapes with `Build` (`js/build.js`, `js/kit.js`, `js/props.js`). Runs in a worker, so no page, no textures, no `three` renderer. Respect `Q.low` and `Q.tri` for weak machines.
- `make(G, R, shapes)`: puts it together. `R.add`, `R.many` (instances), `R.light`. May be async; `G.tex(url)` loads a picture.

What `make` returns decides how you get about:

- **You fly.** Leave `own` out and copy the shape of `js/rooms/stair.js` or `sea.js`: `path`, `surface`, `up`, `cam`, `cruise` and so on. `surface(p)` is how far a point is from anything solid; the machine slides along it and never crashes. The way out is looked after for you: after a while the person's shadow stands up ahead of them with the next room showing through it (`js/door.js`). `reach` is how far from the middle it may stand, `seat(p)` nudges it somewhere sensible, and `maw(p)`, if you want one, is the distance to something you can fall into.
- **Anything else.** `own: true`. The machines are put away and the world is all yours: walk, sink, get carried, sit still. You get `step(dt, hero, t, steer)` and `view(cam, dt, t, snap)`, which must set the camera's position, up, fov and direction. `steer` has:
  - `x`, `y`: mouse from the middle, finger drag, or arrow keys, -1 to 1. Up on the mouse or arrows gives a **negative** `y`.
  - `px`, `py`: where the pointer is, -1 to 1, up is positive. `held`: pressing. `tap`: true for one step after a short press.
  - `auto`: 0 to 1. At 1 nobody is touching it, so the world should run itself beautifully.
  - `press: 'word'` puts a button with that word on phones, which counts as `held`. Leave it out for no button.
  - `show`: seconds before moving on when nobody's there. 45 if you don't say. Somebody who's been playing gets a minute of sitting still first.
- Every world needs a way out that belongs to it. Call `G.go()`, or `G.go(null, { x, y })` to say where on the screen the ink starts to spread. People who find nothing must still get out in a minute or two. `G.go(null, { x, y, picture: true })` floods the page with a picture of the next room instead of black.
- Every world needs a picture for that, 640 by 640, in `art/glimpse/NAME.jpg`: no machine, no words, the best thing in the middle. `tools/glimpse.sh "room=NAME&t=9"` takes one.
- `enter(first)` must put everything back to the start. People come back. `defaults()` in `main.js` lists the settings that get reset for you.
- `shadow(hero)`: where the main shadow looks: `{ at, fov, near, far }`. Light 0 casts it. Shadows are drawn from layer 0 (seen and casts) and 2 (casts only); layer 1 is seen only.

## A different hand

`info.hand` changes how a world is printed without rewriting the drawing pass. `js/hands.js` has some to start from (comic-book dots, the swelling lines on a banknote, a clean poster margin, no margin at all) and says what each slot can do. Put a few together with `hand('name', dots(), margin())`, or write a new one. If you need to change everything, `info.draw` replaces the whole pass (see `word.js`), and `info.lens` bends the picture before it's drawn (see `missing.js`). For a picture that's worked out by the graphics card (waves, orbits, a crowd) make your target and pass the way `colour.js` and `firstlight.js` do, and put them in the bin when you leave.

Your colours matter just as much. Look at the other `print` lines first and pick five that nobody else has.

## The players

`js/players.js` plays real instruments, recorded a note at a time, and a drum kit. Each world should have a sound nobody else has, and it should come from the place: a brass band on a river bank, a double bass at two in the morning.

```js
export const band = { bpm: 72, beats: 6, wet: .5,
  cast: { pluck: 'felt', pipe: 'flute', organ: 'strings', hand: 'vibes' }, // who answers S.pluck, S.pipe and S.organ, and what a finger on the picture sounds like. hand: null for nothing
  players: ['cello', 'mute', 'kit'],  // anybody else you'll call for, so they've arrived in time
  scale: [60, 62, 64, 67, 69, 72],    // the notes a finger may play, low to high. They have to fit your tune
  tune(S, t, e, bar, s) { if (e === 0) S.play('cello', 43, t, s * 5.5, .4, { attack: .2 }); if (e % 3 === 0) S.hit('ride2', t, .12); } };
```

- `S.play(who, note, when, howLong, howLoud, { pan, bright, attack, release, from, slide, bend, vib, swell, rate, to })`. The options are explained in the file. It gives back something with `.stop()`, or `null` if the player isn't here yet.
- `S.hit(what, when, howLoud, { rate, pan, len })` for the kit.
- Keys: `piano` (a Steinway), `felt` (a soft upright), `upright` (a brighter one), `epiano`, `organ` (a small old one), `church`. Plucked: `harp`, `folkharp` (a brighter one), `strum`, `tranh`, `kalimba`, `bass` (double bass), `pizz`. Bowed: `violin`, `cello`, `strings`, `trem`, `contra`, `psaltery`. Blown: `flute`, `clarinet`, `oboe`, `bassoon`, `recorder`, `ocarina`, `sax`, `mute` (a muted trumpet), `trumpet`, `horn`, `trombone`, `tuba`, `harmonica`. Struck: `marimba`, `xylo`, `vibes`, `bowvibes`, `glock`, `tubular`, `chimes`, `glasses`.
- Kit: `node -e "import('./js/notes.js').then(m => console.log(Object.keys(m.KIT).join(' ')))"`.
- Every note's been made about as loud as every other, so .3 is quiet and .8 is a solo. Three to six players is plenty. Leave gaps. Most good tunes have somebody playing nothing.
- Vary it: how loud, how long, a hair early or late. The same note twice at the same strength is what makes it sound like a machine.
- A tune has to go somewhere. Give it a shape over sixteen bars or more, a middle that's different, and a few places where it nearly stops. It should answer what people do: thicker when they run, thinner when they stand still, somebody new when they find something.
- Don't half remember a famous tune. If you aren't sure of every note, write one.
- `js/score.js` lets you write tunes down as words, `line('d5 . . f5 . e5 | d5 . . . - -', 6)`, and play them back with `sing`. Most worlds use it, so there are plenty to look at.
- `node tools/score.mjs NAME` reads your tune on paper: who plays how much, anybody asked for a note they haven't got, and every semitone that rubs. Then `node tools/hear.mjs NAME 4 16` for the real thing. `band.level` turns the whole band up or down.

## Getting about

If people walk (or row, or ride) in your world, return `feet: { word: 'Walk', look: 'Drag to look' }` from `make`. That puts a ring for the thumb on phones and a small drawing of the keys everywhere else, which goes away once they've got the idea. `word` is what it says under the keys. Leave `look` out if dragging does something else.

Then `steer` also has `go` (`x` right, `y` forward, `run`), `look` (how far they've dragged since last time), `zoom` (wheel or pinch), `turn` (Q and E) and `jump` (space). `js/feet.js` explains them, and has a `Walker` that does speed, turning, walls, posts, steps and a camera at head height, and follows a path when nobody's there.

- Moving has to feel good in the first second. It starts at once, has a little weight, and stops without skidding.
- There's always something further on worth going to, and you can see a bit of it from here.
- People get lost and stuck. No dead ends, no corners that hold on to you. The world turns you round or joins up with itself.
- A person who only clicks still gets the best of it, and so does one who does nothing at all.
- Drags look around and presses still click. A press that moves less than 16 pixels is a click, so don't act on `held` straight away.
- Try it with `manual&gx=0&gy=1` in the address to walk forward (`&run` to run), and on a phone's shape.

`js/roam.js` has the rest, when eyes on a flat floor aren't enough. They all take the same `steer`, collide, follow a `path` when nobody's there, and set the camera for you:

- `Climber`: a `Walker` who can jump (space) and goes up and down on whatever `floor(x, z, y)` says is there. Steps, roofs, tables, a pile of furniture. `thud` says how hard they came down.
- `Figure`: a `Climber` you see from behind. Keys go the way the camera's looking, and the body turns to follow (`body` is the way they face, `face` is the camera). `behind(cam, dt, { snap, clear })`.
- `Wings`: up, down and along. Fly, swim or float, forward is wherever you're looking. `drift(p, t)` is a current, `hard(p)` how far from anything solid, `sink` how fast they drop. `eyes` or `behind`.
- `Round`: somebody on a ball, who can walk right round it. `n` is which way up is for them, `rise(n)` the bumps, `stand()` a matrix for the drawing. `eyes` or `behind`.
- A boat is `new Walker({ tank: true, accel: 1.2 })`, with a bit of roll and a wake drawn by you.

If there's a body to see, it's the first thing anybody looks at. It has to have weight, a walk with real footfalls (`gone` and `stride` give you the phase), and something to do when it's standing still.

## Opening up an older world

Some of the older worlds were made to be looked at from one spot, or to carry you through in a line. When you turn one into somewhere people can go, this is what it needs on top of everything above. `twice.js` (a cat on roofs), `hold.js` (a mouse in a house), `scope.js` (riding) and `cafe.js` (on foot) are good ones to learn from.

- **How you move comes from the idea of the world.** Walking added on top isn't enough.
- **At least five spots worth getting to,** each with something to find, and from each you can see a bit of the next. Somebody should still be finding new things after five minutes.
- **It's seen from every side now.** Model the backs and draw the far side. Find the ugliest view a person can get to, and fix it.
- **The opening still works.** If it begins with something that needs a still camera, keep it. Once they press a key, they're moving within three or four seconds.
- **At least a dozen things answer,** and four or more are new surprises. Let some of them work together: carry this over there, or come back later and it's different.
- **Keep the tune.** Make it follow the person: other players in other parts of the world, thinner when they stand still, somebody new when they find something. `tools/hear.mjs` should say between about -32 and -22 dB, with nothing clipping.
- **What worked before still works,** or there's something better in its place. That goes for the old clicks, the surprises and the second visit.
- **The first thing in front of them** can be reached in about five seconds.
- **On a phone, keep what matters above the thumb ring and the caption.** Held upright, the ring takes up the bottom 200 pixels or so. The caption starts at 222 and grows upwards: one line ends near 245, and three lines with somebody's name end near 310. On a phone with a bar along the bottom, both sit a little higher.
- **Click everything you said can be clicked,** with `tools/poke.mjs`. Two things with the same name in one object once hid each other, and nobody noticed.
- Write its card in `js/guide.js` again, and take a new picture for `art/glimpse/` if it looks different now.

Change only that world's file, its card and its pictures. Then several people can work on several worlds at once.

## Touching things

People click. Whatever they click ought to notice. A short press (or a tap, or Enter) goes to `js/touch.js`, which works out what was under it and asks your world. Return any of these from `make`:

- `touch`: a list, or a function that returns one, of things that answer: `{ p, r, f, last, quiet }`. `p` is where it is and `r` how big (both can be functions). `f(hit)` is what happens. `last: 1` means only if nothing smaller was there. `quiet: 1` skips the rings.
- `poke(hit)`: for everything else, like ground, water or sky. Return `true` if you dealt with it. `hit` has `o` and `d` (the line from the eye), `p` (the first drawn thing it met), `z` (how far), `sky` (nothing there), `x`, `y` (where on screen, -1 to 1).
- `puff`: what flies out if nobody answers: `'bird'`, `'bubble'`, `'star'`, or your own `{ g, o, life, step(b, dt, i, M, G) }`.
- `smoke`: which ribbon surface to draw smoke with. 35 is pale, 29 is dark for pale rooms.

A room with `own: true` gets none of this until it returns `touch` or `poke`, so an old one that reads `steer.tap` for itself still works. The pointer turns into a hand over anything in `touch`. If `poke` answers nearly everywhere, give the room `hand: () => true` and it stays a hand.

`G.touch.ring(p, R)` draws rings running out from a spot over whatever's there. `ring(p, R, 1)` leaves a blot of ink as well. `G.touch.puff(p, hit, n)` and `G.touch.smoke(p, size)` do what they say. `Wicks` looks after candles that can be pinched out and relit, and `Heads` after statues that turn to look.

What makes a good answer:

- **It starts at once.** Under a tenth of a second, or they'll think they missed.
- **It belongs to the thing.** A candle goes out. A bell rings. A statue minds. Not the same sparkle on everything.
- **It's bigger than they expected, and then it settles.** Everything goes back by itself, or can be put back with another click.
- **It can't break anything.** Clicking twenty times, or on everything at once, or while something else is going on, has to be fine. It never throws anyone out of the world.
- **One or two in each world are a real surprise.** Those can have a line. One line, once.
- Holding and dragging keep their old jobs. A press that turns into a drag isn't a click.

## Things that will bite you

- `//` in the middle of a long line eats the rest of the line. It's happened twice. Put comments on their own line.
- Use `G.rng()` for anything random, so test shots come out the same.
- Allocate nothing big per frame. Reuse vectors.
- `G.calm` means the person asked for less motion. Slow the camera, drop the spinning, keep the idea.
- Phones are tall and narrow. Check 390 by 780 as well as 960 by 600.
- Captions are small plain letters at the bottom middle, sitting straight on the picture. They pick dark or light by themselves. Don't put the subject there, and don't have two things talking at once.
- For a line that comes later, use `G.soon(seconds, f)`. It's dropped if they've left by then. `G.later` isn't.
- Aim for under a million triangles, half that with `low`, and fewer than 40 draw calls. Prefer instances and shader motion (`vobj`) to rebuilding shapes.
- It has to load in about a second. New pictures: only ones long out of copyright, under 500 KB each, as `art/<world>/name.jpg`.

## Trying it

There's no graphics card on the build machine, so shots take a few seconds each and wait their turn. From the repo's top folder:

```bash
node tools/shot.mjs "room=NAME&t=4@one;room=NAME&t=12@two" 960 600
```

```bash
python3 tools/sheet.py 2 one two
```

That writes `prev/one.jpg`, `prev/two.jpg` and `prev/sheet.jpg`. Useful extras in the address: `manual&sx=.5&sy=0&flap` holds the controls, `do=JS&t2=3` runs some code (`G` is there) then waits three more seconds, `low` is the weak-machine version, `calm` is less motion, `seed=5` changes the luck.

```bash
tools/crash.sh NAME
```

runs it alone for a minute and shows any errors.

```bash
node tools/poke.mjs NAME 9 640 400 "#0,.6" ".5,-.4,1"
```

waits nine seconds, presses the nearest thing that answers, waits, takes a picture, then presses at .5, -.4 and takes another. The top of the file has the rest. `tools/live.mjs` drives the real page with a script. Add `#NAME` to the address to go straight to a world.

```bash
node tools/push.mjs NAME 0 1 40
```

leans on one key for forty seconds (here, forward) and makes a sheet of eight pictures, `prev/push.jpg`. People do this. If the last four are the same wall, they're stuck.

```bash
node tools/visit.mjs NAME
```

is a real visitor in the real page: keys, a drag, six clicks, the wheel. `phone` on the end does it with a thumb. Pictures go to `prev/v_NAME_*.jpg`, and it lists anything that went wrong.

```bash
node tools/hear.mjs NAME 9 20
```

plays it for twenty seconds without speakers, starting nine seconds in. It says how loud and how shrill each half second was and which notes were sounding, and draws the lot to `prev/hear_NAME.png`. Good for finding out that a tune isn't there, or is there twice. `"3:JS"` on the end runs some code three seconds in.

Use 480 by 300 while you're finding your way, and only go bigger to judge a picture. Four shots a go at most.

`ROOM=NAME Q="test&noworker&px=.4&room=NAME&t=.1&low" node tools/live.mjs ./tools/again.mjs 480x300` goes into a world, off to another, and back in again, walking about each time. Nothing should turn up in the log but the two visits. Do it once more with `phone calm` on the end.

## Clearing up

A room is thrown away when you leave it and built again if you come back, so:

- Anything made with `R.add` or `R.many` is cleared up for you, and so are the pictures in its materials.
- Anything else that lives on the graphics card (render targets, `I.pass` materials, geometry in a scene of your own) goes in the bin: `R.bin.push(target)`, or `R.bin.push(() => target?.dispose())` if it gets replaced as you go.
- Stop your own workers and take off your own listeners.
- `visits_` counts the visits for you, even though the room is new each time.

Leonardo's rooms and the others take turns, unseen ones first. The list of his is `HIS` in `js/main.js`.
