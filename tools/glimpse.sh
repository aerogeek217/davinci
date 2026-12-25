#!/bin/bash
# What you see of a room through the shadow before you get there. tools/glimpse.sh "room=city&t=9&sx=.2" ...  writes prev/glimpse_city.jpg; keep the good ones in art/glimpse/
cd "$(dirname "$0")/.."; HIDE='const r=G.cur();if(r.machine)r.machine.visible=false;if(r.trail)r.trail.visible=false;G.u.uHs.value.w=0;G.u.uEdgeFade.value=0;for(const i of ["say","corner","fleet","birds"])document.getElementById(i).style.display="none";'
L=""; for a in "$@"; do r=$(echo "$a" | sed 's/.*room=\([a-z]*\).*/\1/'); n=${NAME:-glimpse}_$r; [ -n "$L" ] && L="$L;"; L="$L$a&do=$(python3 -c 'import sys,urllib.parse as u;print(u.quote(sys.argv[1],safe=""))' "$HIDE$EXTRA")@$n"; done
timeout 600 node tools/shot.mjs "$L" ${S:-640} ${S:-640}
