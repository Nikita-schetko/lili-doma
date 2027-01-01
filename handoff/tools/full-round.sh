#!/bin/bash
# full-round.sh [FOLDER]    all tests of the game, half an hour or so on this MacBook: the Node tests beside four rows of browser tests.
# QUICK=1 full-round.sh     one short test for each row, about a minute, to see that the round itself works.
# It works on two copies of its own, so the folder may be changed meanwhile. Ports 4175 and 4423 have to be free.
# It stops only its own two servers, by number. SECOND = passed when repeated, FAIL = failed twice,
# NOT THERE = this branch has no such test (alone and meet belong to the new menu). projector.cjs is left out: broken for long.
HERE=$(cd "$(dirname "$0")" && pwd); SRC=$(cd "${1:-$HERE/../..}" && pwd); R=${ROOM:-${TMPDIR:-/tmp}/lili-round}; R=${R%/}; export LIMIT=480000
for p in 4175 4423; do if lsof -nP -iTCP:$p -sTCP:LISTEN >/dev/null 2>&1; then echo "port $p is taken, by somebody else's server perhaps: not started"; exit 1; fi; done
[ -d "$SRC/node_modules/playwright" ] || { echo "no Playwright: npm install --no-save playwright@1.58.2 && npx playwright install chromium webkit"; exit 1; }
mkdir -p "$R/log"; for c in normal debug; do mkdir -p "$R/$c/preview"; rsync -a --delete --exclude node_modules --exclude .git --exclude /preview --exclude /previous --exclude /handoff --exclude /private/notes --exclude /private/HOME.md "$SRC/" "$R/$c/"; ln -sfn "$SRC/node_modules" "$R/$c/node_modules"; done
(cd "$R/normal" && npm run build >/dev/null 2>&1) && (cd "$R/debug" && npm run debug >/dev/null 2>&1) || { echo "the build failed"; exit 1; }
(cd "$R/normal" && HOST=127.0.0.1 PORT=4175 exec node server.mjs) > "$R/log/4175.txt" 2>&1 & P1=$!
(cd "$R/debug" && HOST=127.0.0.1 PORT=4423 exec node server.mjs) > "$R/log/4423.txt" 2>&1 & P2=$!
trap 'kill $P1 $P2 2>/dev/null' EXIT; sleep 1
A="yard-wait.cjs yard-leave.cjs home-nooks.cjs yard-lens.cjs yard.cjs yard-front.cjs yard-winter.cjs yard-taps.cjs yard-bells.cjs yard-climb.cjs yard-hoop.cjs yard-kids.cjs yard-party.cjs yard-spin.cjs yard-gym.cjs hardship.cjs"
B="home-guest.cjs yard-grand-all.cjs home-nooks-b.cjs yard-grand-sweets.cjs boxes.cjs yard-snow.cjs yard-return.cjs yard-kadjar.cjs yard-seek.cjs yard-sleigh.cjs yard-slip.cjs yard-swing.cjs yard-worm.cjs yard-storm.cjs"
C="alone.cjs gifts.cjs calendar.cjs yard-crew.cjs home-four.cjs yard-season.cjs yard-paws.cjs yard-play.cjs yard-mud.cjs yard-touch.cjs yard-door.cjs yard-antics.cjs yard-roles.cjs yard-girl.cjs season.cjs street-view.cjs home-games.cjs home-bunk.cjs home-cinema.cjs home-shelf.cjs home-strings.cjs home-tunes.cjs home-dance.cjs home-tower.cjs pads.cjs lessons.cjs lessons-together.cjs art-studio.cjs art-together.cjs home-pancakes.cjs home-den.cjs home-spa.cjs home-paint.cjs"
D="home-day.cjs home-together.cjs meet.cjs free.cjs fetch.cjs dance.cjs visit.cjs tablet.cjs child-tabs.cjs family-room.cjs walk-together.cjs invite.cjs wifi.cjs duo.cjs powers.cjs furniture.cjs guitar-duo.cjs wash-duo.cjs tricks-duo.cjs tricks-practice.cjs family-duo.cjs cross-duo.cjs spectator.cjs voice.cjs paw-audio.cjs guitar-practice.cjs parent.cjs art-archive.cjs art-magic.cjs"
E="dog.cjs rooms.cjs walk.cjs follow.cjs rounds.cjs views.cjs plan.cjs"
F="yard.cjs yard-play.cjs yard-front.cjs yard-kadjar.cjs yard-winter.cjs yard-crew.cjs yard-antics.cjs yard-taps.cjs"
ONLY=; if [ -n "$QUICK" ]; then A=yard-leave.cjs; B=yard-return.cjs; C=season.cjs; D=visit.cjs; E=; F=; ONLY="yard-link leap"; fi
( cd "$R/normal" && LANES=2 node scripts/check.mjs $ONLY > "$R/log/node.txt" 2>&1 ) & W1=$!
bash "$HERE/lanes.sh" "$R/debug" 4423 "$R/log/a" $A & W2=$!
bash "$HERE/lanes.sh" "$R/debug" 4423 "$R/log/b" $B & W3=$!
bash "$HERE/lanes.sh" "$R/debug" 4423 "$R/log/c" $C & W4=$!
( bash "$HERE/lanes.sh" "$R/normal" 4175 "$R/log/d" $D; (cd "$R/normal" && npm run debug >/dev/null 2>&1)
  bash "$HERE/lanes.sh" "$R/normal" 4175 "$R/log/e" $E; SEASON=winter bash "$HERE/lanes.sh" "$R/normal" 4175 "$R/log/f" $F ) & W5=$!
wait $W1 $W2 $W3 $W4 $W5
tail -n 1 "$R/log/node.txt"; cat "$R"/log/[a-f] | grep -v '^ok'; echo "browser tests that passed at once: $(cat "$R"/log/[a-f] | grep -c '^ok'); what each one said: $R/log"
