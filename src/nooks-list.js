import {sofa} from './nook-sofa.js';
import {bed} from './nook-bed.js';
import {nooksA} from './nooks-a.js';
import {more} from './nooks-b.js';

// Hiding places at home: under the sofa, under the blanket. This list and a file for each of
// them are all one needs; nooks.js knows the rules, nook-parts.js draws.
//
// HOW TO ADD ONE. Write an object like those in nook-sofa.js and nook-bed.js in a file of your
// own and put it at the END of the list below: its number goes over the network.
//   id, room      a short name; the id of the room (world.js)
//   label, icon   words and picture of the pink button. The picture is <symbol id="antic-ICON">
//                 in an icons file of your own, one more line in yard/game-icons.js
//   who           the heroes who can do it, all four by default
//   spots         [{x,z,h}] one for each who fits in: where his feet are before and after, `h`
//                 looks into the nook. The real body STAYS there on the ground the whole time,
//                 only the picture goes in: so whatever interrupts, nobody is stuck in anything.
//                 nav.valid(x,z,.252), and .5 m between two spots
//   near          how close to a spot the button comes up, .95 m by default
//   finger        [[x,y,z,r]] a finger within r metres of one of these means this nook too
//   time          {in,out} seconds, or a function of the hero
//   pose(q,o,f)   the film. Everything is seen from the spot: o.f metres into the nook, o.side to
//                 the left, o.y up, o.yaw … as in yard/antics.js; f is `fun` there: face and limbs.
//                 What q tells: h (the hero), girl, dog, cat (both cats), red; phase 'in'|'stay'|
//                 'out', t of T seconds, time (never stands still); slot; two and `mate` (a friend
//                 is inside as well); peek 0…1 (he wants to look out); wig −1…1 and stir 0…1 (the
//                 stick); knock 0…1 (his voice, the arrow: a hop); near 0…1 (a friend is right
//                 there); crowd 0…1 (friends in the room look for him); found 0…1 (it is tugged).
//                 What a film may set as well: q.cats.creep … (the poses of a hunting cat, see
//                 poseFor() in leap.js), q.tail=[x,y,z,share] (turns the tail), q.ground and q.shade (height
//                 and strength of his shadow), q.lift, q.rattle … (numbers for your own prop).
//                 At the start of `in` and the end of `out` all is zero but o.yaw=π at the end:
//                 he stands on his spot and looks out of the nook.
//   grab(q)       [f,side,y] what sticks out, for whoever finds it: also seen from the spot
//   finders       [[f,side]] where the finder may stand, the first free one counts; or a function of
//                 him who is found
//   look          [[x,z]] in the picture of the lens: two places where a friend looks for you in
//                 vain, then one or two where the others stand and look on
//   shot(q,wide)  [x,y,z, tx,ty,tz, fov] the lens while my hero is in here. `wide`: not a phone
//                 held upright. Never in a wall, never through a friend
//   after(q,m)    once he is posed: m.root is the model, joints can be turned. Optional
//   prop(kit)     {update(list,dt,time),reset()} moves the thing itself. `list`: the q of all who
//                 are inside, q.model their models. early:true makes it with the page and not at
//                 the first joke. At rest nothing of yours may be drawn that is not there today.
//                 kit: T (three.js), scene, light, decor(room), find(room,name), loose(room,lo,hi):
//                 a matrix for a piece of the furniture that is baked into its room, without a draw
//                 call: all that lies in the box lo…hi, in the coordinates of the room, obeys it.
//                 Eight boxes a room at most. noise(sound,x,y,z,gain,burst,more): what the thing
//                 itself lets one hear and see, again and again if need be; '' for no sound
//   cues          [[phase,seconds,sound,gain,burst,[f,side,y]]] what one hears and sees, for all heroes,
//                 or a function of the hero. The burst is at what sticks out, or at [f,side,y]
// nook-acts.js has go, bump, hold, way … and a sneeze. The finder's film belongs to all nooks.
// `node tests/home-nooks.mjs` puts every nook of this list through everything.
export const nooks=[sofa,bed,...nooksA,...more];
