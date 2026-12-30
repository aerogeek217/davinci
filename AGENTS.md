# The great bird

Forty-seven small worlds, drawn in ink, that run in a browser. Plain JavaScript and three.js, with nothing to install or build. `README.md` says what's where, and `WORLDS.md` says how a world is made.

This is a small project in Project Hub. All its work is tracked there, with what's been decided, so don't keep plans or to-do lists in this folder.

## Checking your work

- `tools/crash.sh NAME` for every world you touched. After a change to code outside `js/rooms/`, run it on all of them. Read what it prints, because it ends with exit code 0 even when a run failed.
- `node tools/visit.mjs NAME`, and again with `phone` on the end. "No thumb ring" is a fault in every world where you go where you like (`README.md` lists them), and in one you're opening up. In the others it's fine.
- Look at pictures from `tools/shot.mjs`. See "Trying it" in `WORLDS.md`.
- The tools need Playwright. If they can't find it, set `NODE_PATH` to the folder it's in.
- No agent can hear the music or tell how fast it runs on a real phone. Say so in your hand-in.

## Never here

- Add a picture, sound or font that isn't free to use. Anything new goes in the credits in `README.md`, with its maker's name.
- Commit videos, or a private person's name or email. The repository is public.
- Take pushing to GitHub for a release. The live page and the download are updated separately.
