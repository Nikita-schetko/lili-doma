// Everything the yard adds to the interface lives here, so the page itself and
// its other games stay untouched.
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
// Small faces of the two friends for the pictures below: the outline stays as
// thick as that of everything else, whatever their size.
const tom=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-width="${Math.round(28/k)/10}"><path fill="#f3e4cf" d="M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z"/><path fill="#8b7b77" stroke="none" d="M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z"/><g fill="#83def9" stroke-width="${Math.round(17/k)/10}"><circle cx="-10" cy="1" r="6.500"/><circle cx="10" cy="1" r="6.500"/></g><path fill="#493639" stroke="none" d="M-5 8H5L0 14Z"/></g>`;
const lili=(x,y,k,eyes)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-width="${Math.round(28/k)/10}"><path fill="#6a5c69" d="M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z"/><path fill="#d3c9cd" d="M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z"/><ellipse fill="#f6e9db" stroke="none" cx="0" cy="10" rx="12" ry="9"/>${eyes}<ellipse cx="0" cy="6" rx="5" ry="3.500" fill="#342630" stroke="none"/></g>`;
const squint='<path d="M-13-7-6-3-13 1M13-7 6-3 13 1" fill="none"/>',
  branch='<path fill="#46a464" d="M4 3H60L55 12 48 7 41 13 34 7 27 13 20 7 13 12Z"/>';
import {anticIcons} from './antic-icons.js';
import {seasonCSS,seasonSwitch} from '../season.js';
import {gameIcons} from './game-icons.js';
import {redIcons,redId} from './icons-red.js';
const icons='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+
  icon('hand','<path fill="#ffdcc3" d="M21 34V15q0-5 4-5t4 5v13-19q0-5 4.500-5t4.500 5v19-16q0-5 4-5t4 5v18-10q0-4 4-4t4 4v18q0 18-17 18-12 0-18-12L10 37q-2-4 1-6t6 1Z"/><path d="M55 8q5 4 5 10M49 4" fill="none"/><path d="M10 12Q5 16 5 22" fill="none"/>')+
  icon('bush','<path fill="#7cc35a" d="M9 50C-2 40 6 27 16 28 15 13 34 8 40 18 53 13 62 27 55 35 65 45 54 54 48 51 40 58 30 53 28 51 21 56 12 55 9 50Z"/><path d="M20 38q4-5 9-1M36 30q5-3 9 2M34 44q5-4 9 0" fill="none" stroke="#3f7f3e"/>')+
  icon('drop','<path fill="#6fd0f2" d="M32 5C44 23 52 32 52 42A20 19 0 0 1 12 42C12 32 20 23 32 5Z"/><path d="M21 42q1 9 10 11" fill="none" stroke="#fff" stroke-width="4"/>')+
  icon('spruce','<path fill="#d59460" d="M27 50h10v10H27z"/><path fill="#46a464" d="M32 6 45 24h-6l11 14h-7l11 14H10l11-14h-7l11-14h-6Z"/><g stroke-width="2"><circle cx="27" cy="29" r="3.4" fill="#ff5d56"/><circle cx="38" cy="34" r="3.4" fill="#ffd04a"/><circle cx="25" cy="45" r="3.4" fill="#5cb8ee"/><circle cx="40" cy="46" r="3.4" fill="#ff5d56"/></g><path fill="#ffd23f" stroke-width="2" d="m32 1 2.6 5.4 6 .7-4.4 4 1.1 5.9L32 14l-5.300 3 1.100-5.900-4.400-4 6-.7Z"/>')+
  icon('ball','<circle cx="32" cy="32" r="25" fill="#cfea4b"/><path d="M13 16q15 15 1 33M51 16q-15 15-1 33" fill="none" stroke="#fffdf0" stroke-width="5"/>')+
  icon('snow','<circle cx="32" cy="33" r="24" fill="#f4fbff"/><path d="M18 38q3 10 13 12M22 24q4-6 11-6" fill="none" stroke="#a9cfe6" stroke-width="4"/>')+
  icon('bird','<path fill="#a9b6cc" d="M8 34C8 20 22 14 32 21 35 9 53 9 53 23L61 27 53 31C52 47 36 55 24 51L10 58 13 47C9 44 8 39 8 34Z"/><path fill="#8393b0" d="M18 33q12-7 23 1-7 13-21 9Z"/><circle cx="45" cy="22" r="2.400" fill="#3b2a2e" stroke="none"/><path d="M40 30q6 4 12 0" stroke="#6fb59b" stroke-width="4" fill="none"/>')+
  icon('lock','<path fill="none" stroke-width="6" d="M20 30V20q0-12 12-12t12 12v10"/><path fill="#ffcf4d" d="M13 29q0-3 3-3h32q3 0 3 3v23q0 5-5 5H18q-5 0-5-5Z"/><path fill="#5f3a30" stroke="none" d="M32 34a5 5 0 0 1 3 9l1.500 8h-9l1.500-8a5 5 0 0 1 3-9Z"/>')+
  icon('home','<path fill="#fff1cf" d="M12 30h40v27H12z"/><path fill="#5cbccb" d="M5 32 32 8 59 32 53 37 32 18 11 37Z"/><path fill="#ff8a6b" d="M26 57V42q0-6 6-6t6 6v15Z"/>')+
  icon('bag','<path fill="#6ecbf0" d="M17 25h30l5 27q0 7-7 7H19q-7 0-7-7Z"/><path fill="#a9e4fa" d="M32 25C15 24 12 5 24 7 31 8 32 17 32 25 32 17 33 8 40 7 52 5 49 24 32 25Z"/><g fill="#fffbe6" stroke="none"><ellipse cx="32" cy="46" rx="6" ry="5"/><circle cx="24.500" cy="40" r="2.700"/><circle cx="29.500" cy="36.500" r="2.700"/><circle cx="35" cy="36.500" r="2.700"/><circle cx="40" cy="40" r="2.700"/></g>')+
  icon('bin','<path fill="#b4764a" d="M14 23h36l-4 35H18Z"/><path fill="#8b95a3" d="M9 15h46v8H9ZM26 8h12v7H26Z"/><path d="M25 31v19M32 31v19M39 31v19" fill="none"/>')+
  icon('heart','<path fill="#ff6f7d" d="M32 56C2 36 7 10 22 10q7 0 10 8 3-8 10-8c15 0 20 26-10 46Z"/><path d="M15 26q1-7 7-8" fill="none" stroke="#ffd9dc" stroke-width="4"/>')+
  icon('leash','<path d="M39 37C30 14 8 10 9 27s23 8 22-6" fill="none" stroke="#5f3a30" stroke-width="10"/><path d="M39 37C30 14 8 10 9 27s23 8 22-6" fill="none" stroke="#ff6a2b" stroke-width="5.500"/><circle cx="46" cy="46" r="12.500" fill="#4a3f47"/><circle cx="46" cy="46" r="5" fill="#fff5dc"/><g fill="#e9eef2" stroke="none"><circle cx="46" cy="37" r="1.800"/><circle cx="55" cy="46" r="1.800"/><circle cx="46" cy="55" r="1.800"/><circle cx="37" cy="46" r="1.800"/></g>')+
  icon('girl','<path fill="#94724d" d="M9 58C5 40 6 5 32 5s27 35 23 53q-7 4-12-1H21q-5 5-12 1Z"/><path fill="#ffdcc3" d="M15 32C15 18 23 14 32 14s17 4 17 18c0 13-9 22-17 22S15 45 15 32Z"/><path fill="#94724d" d="M13 36C12 20 20 11 34 11 28 17 20 21 13 36ZM51 37C52 22 46 12 33 11 39 18 47 22 51 37Z"/><g stroke="none"><ellipse cx="25" cy="34" rx="3.600" ry="4" fill="#5a4326"/><ellipse cx="39" cy="34" rx="3.600" ry="4" fill="#5a4326"/><circle cx="26.200" cy="32.500" r="1.300" fill="#fff"/><circle cx="40.200" cy="32.500" r="1.300" fill="#fff"/><circle cx="20" cy="41" r="3" fill="#ffb0a3"/><circle cx="44" cy="41" r="3" fill="#ffb0a3"/></g><path d="M26 43q6 6 12 0Z" fill="#e8717a" stroke-width="2"/>')+
  icon('feather','<path fill="#a9bbdb" d="M17 48C10 40 11 27 21 17 32 6 49 3 59 5 61 17 57 33 46 43L41 40 40 47C33 52 24 53 17 48Z"/><path fill="#4d5a7d" stroke="none" d="M36 9.500C45 5 53 4.500 58 6 60 15 57.500 25 53 33 51 22 46 14 36 9.500Z"/><path fill="#fffdf6" stroke="none" d="M18 46.500C13 41 13 34 16 28L26 41 32 48C27 50 22 49.500 18 46.500Z"/><path d="M6 59Q22 38 45 19" fill="none"/>')+
  // What Winter can do out here.
  icon('ride','<path d="M13 40Q4 38 7 28" fill="none" stroke-width="9"/><path d="M13 40Q4 38 7 28" fill="none" stroke="#a89da6" stroke-width="3.500"/><circle cx="7" cy="25" r="5" fill="#6a5c69"/><path fill="#b5abb2" d="M11 43Q11 35 19 35H40Q47 35 47 42V60H38V51H21V60H11Z"/><path fill="#d3c9cd" d="M41 27Q38 18 46 18 51 13 56 19 61 21 58 27 63 29 62 34 60 39 53 39 43 40 41 27Z"/><path fill="#6a5c69" d="M43 25Q36 31 38 41 43 46 47 39 49 31 47 26Z"/><circle cx="53" cy="27.500" r="2.400" fill="#342630" stroke="none"/><circle cx="61" cy="30.500" r="2.600" fill="#342630" stroke="none"/><path fill="#f3e4cf" d="M13 38Q11 24 24 24T35 38Z"/>'+tom(24,17,.53))+
  icon('den','<path fill="#d59460" d="M27 53h10v8H27z"/><path fill="#46a464" d="M32 2 47 20h-6l15 17h-6l11 18H3l11-18H8l15-17h-6Z"/>'+tom(32,36,.52)+'<path fill="#5fbf78" d="M5 55 14 44Q19 50 25 46 32 52 39 46 45 50 50 44L59 55Z"/>')+
  icon('plop',lili(32,46,.62,squint)+'<path fill="#f7fcff" d="M19 24Q17 13 32 13T45 24Q51 24 49 30 45 36 40 32 37 38 32 34 27 38 24 32 18 36 15 30 14 24 19 24Z"/><path d="M25 22q2-4 7-4" fill="none" stroke="#a9cfe6"/><path d="M8 17V25M56 17V25M5 32V37M59 32V37" fill="none" stroke="#57bdb2" stroke-width="3.600"/>'+branch)+
  icon('cones','<path d="M16 37 7 34M20 30 12 23M48 37 57 34M44 30 52 23" fill="none" stroke-width="7"/><path d="M16 37 7 34M20 30 12 23M48 37 57 34M44 30 52 23" fill="none" stroke="#5fbf78" stroke-width="3"/>'+lili(32,46,.62,squint)+'<g transform="rotate(16 32 24)"><path fill="#cf8a4b" d="M32 11C41 11 43 19 41 27 39 33 36 36 32 36S25 33 23 27C21 19 23 11 32 11Z"/><path d="M23 18q4.500 5 9 0 4.500 5 9 0M23 25q4.500 5 9 0 4.500 5 9 0M27.500 21V23M36.500 21V23" fill="none" stroke-width="2.200"/></g>'+branch)+
  icon('bench','<path d="M12 51V61M52 51V61" fill="none" stroke-width="6"/><path fill="#e39a5c" d="M3 43H61V52H3Z"/>'+tom(42,28,.6)+'<path fill="#ff9a3d" d="M8 38V23H2L13 9 24 23H18V38Z"/>')+
  icon('down',tom(32,18,.62)+'<path fill="#ff9a3d" d="M27 36H37V46H45L32 60 19 46H27Z"/>')+
  '</defs></svg>';

const css=`
#break>.season{display:flex;width:-moz-max-content;width:max-content;margin:.55em auto .35em}#break>.season[hidden]{display:none}
#go-out,#yard-act{position:absolute;right:4.4%;bottom:calc(6% + 2.28 * var(--b));padding:.1em .85em .1em .4em;font-size:calc(.385 * var(--b));white-space:nowrap;min-height:50px;pointer-events:auto;
 color:#69372a;background:linear-gradient(#ffeb89,#ffc34e)}
#go-out{color:#1f4a24;background:linear-gradient(#d3f7a6,#8fd763);border-color:#3b7a35;box-shadow:inset 0 -3px #6fbe4d,0 3px #35702f,0 6px 12px #5a241d33}
#go-out svg,#yard-act svg{width:1.85em;height:1.85em;margin-right:.3em}
#yard-act{animation:yardPop .28s ease-out}
/* The way home is no game: cream like the signs, not yellow like everything one can play. */
#hud #yard-act.way{color:#69372a;background:linear-gradient(#fffdf6,#f4e8d3);border-color:#b98a6a;box-shadow:inset 0 -3px #e6d3b5,0 3px #a37456,0 6px 12px #5a241d2b}
/* A prank with the friend next to me: over the stick, where no other button is. */
#yard-prank{position:absolute;left:calc(4.4% + .55 * var(--b));bottom:calc(6% + 2.78 * var(--b));width:calc(var(--b)*1.38);height:calc(var(--b)*1.38);min-width:58px;min-height:58px;pointer-events:auto;
 background:linear-gradient(#ffd0e2,#ff9dc2);border-color:#a13a68;box-shadow:inset 0 -4px #f47fab,0 4px #86305a,0 7px 13px #5a241d33;animation:yardPop .28s ease-out}
#yard-prank svg{width:90%;height:90%}
#yard-prank small{position:absolute;left:50%;bottom:-12px;transform:translateX(-50%);white-space:nowrap;font-size:14px;line-height:20px;padding:0 9px;border-radius:10px;background:#a13a68;color:#fff;pointer-events:none}
#yard-prank.answer{animation:yardCall .62s ease-in-out infinite}
@keyframes yardCall{0%,100%{transform:scale(1)}50%{transform:scale(1.13)}}
#yard-flash{position:fixed;left:0;top:0;width:100%;height:100%;background:#fffdf2;opacity:0;pointer-events:none;z-index:4}
#yard-flash.on{animation:yardFlash .5s ease-out}
@keyframes yardFlash{0%{opacity:0}18%{opacity:.72}100%{opacity:0}}
/* What a wet dog throws at the lens. Below the buttons, and no finger ever feels it. */
#yard-glass{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
#yard-glass *{position:absolute;pointer-events:none}
#yard-glass canvas{animation:yardSplat .3s ease-out backwards}
#yard-glass i{border-radius:0 0 50% 50%;transform:scaleY(0);transform-origin:50% 0;background:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.34))}
@keyframes yardSplat{0%{transform:scale(.25);opacity:0}35%{transform:scale(1.22,.98);opacity:1}65%{transform:scale(.94,1.05)}100%{transform:scale(1)}}
/* On the hunt the button cannot wait: the nearer the birds, the higher it jumps. */
#hud.yard #woof.calls{animation:yardHop .9s ease-in-out infinite}#hud #yard-act.hop1{animation:yardHop 1.15s ease-in-out infinite}#hud #yard-act.hop2{animation:yardHop .78s ease-in-out infinite}#hud #yard-act.hop3{animation:yardLeap .56s ease-in-out infinite}
@keyframes yardHop{0%,55%,100%{transform:translateY(0)}28%{transform:translateY(-6px)}}
@keyframes yardLeap{0%,100%{transform:translateY(0) scale(1)}15%{transform:translateY(3px) scale(1.07,.92)}50%{transform:translateY(-13px) scale(1.05,1.08) rotate(-2deg)}}
#yard-peep{position:absolute;left:0;top:0;width:2em;height:2em;margin:-2em 0 0 -1em;border-radius:50%;background:#fffdf2;border:3px solid #a4603d;color:#a4603d;font-size:calc(var(--b)*.36);line-height:1.72em;text-align:center;font-weight:bold;box-shadow:0 3px 7px #4a1e1a40;pointer-events:none;will-change:transform}
#yard-peep:after{content:"";position:absolute;left:50%;margin-left:-7px;bottom:-11px;border:7px solid transparent;border-top-color:#a4603d;border-bottom:0}
#yard-peep.seen{background:#ffb84a;color:#7a2f16}
#yard-plumes[hidden]{display:none}
#yard-plumes{position:absolute;left:0;right:0;top:15%;width:calc(var(--b)*3.1 + 72px);min-width:226px;box-sizing:border-box;margin:0 auto;display:flex;align-items:center;justify-content:center;pointer-events:none;padding:6px 10px;border-radius:26px;background:#fff5dcf2;border:3px solid #a4603d;box-shadow:0 5px 12px #4a1e1a40;animation:yardPop .3s ease-out}
#yard-plumes svg{width:calc(var(--b)*.86);height:calc(var(--b)*.86);min-width:44px;min-height:44px;flex:none}
#yard-plumes svg.no{opacity:.2}#yard-plumes b{margin-left:.35em;padding-left:.45em;border-left:3px dotted #d9a878;font-size:calc(var(--b)*.46);color:#7a4328}
@keyframes yardPop{0%{transform:scale(.7)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
#hud.yard #counter,#hud.yard #fetch,#hud.yard #throw,#hud.yard #toss,#hud.yard #tags,#hud.yard #play-object,#hud.yard #power,#hud.yard #watch,#hud.yard #go-out,#hud.yard #viewer,#hud.yard #hide-places,#hud.yard #tricks,#hud.yard #wash-join,#hud.yard #wash-panel,#hud.yard #race-banner{display:none}
#hud:not(.yard) #chores,#hud.car-ride #yard-prank,#hud.done #yard-prank,#hud:not(.yard) #yard-act,#hud:not(.yard) #yard-swap,#hud:not(.yard) #yard-cat,#hud:not(.yard) #yard-red,#hud:not(.yard) #wish,#hud.car-ride #yard-cat,#hud.car-ride #yard-red,#hud:not(.yard) #crew-tags,#hud.done #crew-tags{display:none}
#chores{padding:0 .7em 0 .4em}
#chores svg{width:1.55em;height:1.55em;margin-right:.24em}
#chores i{display:inline-block;width:.62em;height:.62em;margin-left:.2em;border-radius:50%;border:2px solid #b27349;background:#fff9e8}
#chores i.done{background:#ffbf2e;border-color:#a7551c;box-shadow:inset 0 2px #ffe99a}
#chores i.now{border-color:#1a9c8e;box-shadow:0 0 0 2px #9fe9dc}
/* The portraits of the two others: whoever is led now is not among them. */
#yard-swap,#yard-cat,#yard-red{position:absolute;right:var(--x);top:calc(var(--y) + 2.36 * var(--b));width:calc(var(--b)*.98);height:calc(var(--b)*.98);min-width:43px;min-height:43px;pointer-events:auto}
#yard-cat{top:calc(var(--y) + 3.48 * var(--b))}#yard-red{top:calc(var(--y) + 4.6 * var(--b))}
#yard-swap svg,#yard-cat svg,#yard-red svg{width:88%;height:88%}
/* Somebody plays him: a green ring and the name. */
#hud button.taken{background:#d9f1ea;border-color:#2f8f80;box-shadow:inset 0 -3px #a5dccd,0 3px 0 #1f6f63,0 6px 12px #5a241d33}
#hud button.taken small{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);max-width:calc(var(--b)*1.5);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.500px;line-height:17px;padding:0 7px;border-radius:9px;background:#2f8f80;color:#fff;pointer-events:none}
/* Somebody was quicker: the portrait shakes its head and has a lock, and the free ones glow. */
#hud button.shut>svg{animation:yardNo .62s ease-in-out}
#hud button.shut em{position:absolute;right:-7px;top:-8px;width:54%;height:54%;border-radius:50%;background:#fffdf2;border:2px solid #a4603d;box-shadow:0 2px 5px #4a1e1a40;animation:yardPop .3s ease-out}#hud button.shut em svg{display:block;width:76%;height:76%;margin:10% auto 0}
#hud button.offered:after{content:"";position:absolute;left:-7px;right:-7px;top:-7px;bottom:-7px;border-radius:50%;border:4px solid #ffd54a;box-shadow:0 0 11px 3px #ffe48acc,inset 0 0 7px #fff3b8;pointer-events:none;animation:yardGlow .8s ease-in-out infinite alternate}
@keyframes yardNo{0%,100%{transform:none}14%,56%{transform:translateX(-6px) rotate(-13deg)}35%,77%{transform:translateX(6px) rotate(13deg)}}
@keyframes yardGlow{0%{opacity:.35;transform:scale(.94)}100%{opacity:1;transform:scale(1.05)}}
/* It is a friend's turn: his face in a ring that breathes. A press calls him. */
#hud #yard-act.waits{background:linear-gradient(#fffaf0,#f7e8cf);border-color:#fff;padding:.28em .9em .28em .42em}
#hud #yard-act.waits svg{width:2.15em;height:2.15em;margin-right:.42em;border-radius:50%;background:#d9f1ea;box-shadow:0 0 0 3px #2f8f80;animation:yardWait 1.5s ease-in-out infinite}
@keyframes yardWait{0%,100%{box-shadow:0 0 0 3px #2f8f80,0 0 0 3px #7fd3c288}50%{box-shadow:0 0 0 3px #2f8f80,0 0 0 10px #7fd3c200}}
#hud button.inside>svg{opacity:.45}#yard-swap i,#yard-cat i,#yard-red i{position:absolute;right:-5px;top:-7px;width:46%;height:46%}#yard-swap i svg,#yard-cat i svg,#yard-red i svg{width:100%;height:100%}
#crew-tags{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
#crew-tags b{position:absolute;left:0;top:0;white-space:nowrap;font-size:16px;line-height:24px;padding:0 11px;border-radius:13px;background:#2f8f80;color:#fff;border:2px solid #eafff8;box-shadow:0 2px 6px #17332c55;will-change:transform}
#wish{position:absolute;left:0;top:0;width:calc(var(--b)*1.06);height:calc(var(--b)*1.06);margin:calc(var(--b)*-1.3) 0 0 calc(var(--b)*.2);border-radius:50%;background:#fffdf2;border:3px solid #a4603d;box-shadow:0 4px 9px #4a1e1a40;pointer-events:auto;will-change:transform}
#wish svg{width:72%;height:72%}
#wish:before,#wish:after{content:"";position:absolute;border-radius:50%;background:#fffdf2;border:3px solid #a4603d}
#wish:before{width:26%;height:26%;left:-9%;bottom:-13%}#wish:after{width:14%;height:14%;left:-23%;bottom:-31%}
#wish.left{margin-left:calc(var(--b)*-1.26)}#wish.left:before{left:auto;right:-9%}#wish.left:after{left:auto;right:-23%}
#yard-fade{position:absolute;inset:0;top:0;left:0;width:100%;height:100%;z-index:4;background:#fff0ce;opacity:0;pointer-events:none;transition:opacity .3s;display:flex;align-items:center;justify-content:center;flex-direction:column;font-size:27px;text-align:center}
#yard-fade.on{opacity:1;pointer-events:auto}
#yard-fade svg{width:84px;height:84px;margin-bottom:14px;animation:nod .66s ease-in-out alternate infinite}
#yard-over{position:absolute;top:0;left:0;width:100%;height:100%;z-index:3;display:flex;align-items:center;justify-content:center;background:#36223452;padding:15px}
#yard-over.end{justify-content:flex-end;background:none;padding:15px 3.4vw}
#yard-over.end #yard-card{width:42vw;width:min(430px,44vw)}
#hud.done>*:not(#wish),#hud.done #score{display:none}
#yard-card{border-radius:30px;text-align:center;background:#fff5dc;padding:1.2em 1.4em;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;border:3px solid #944b30;width:520px;max-width:94vw;max-height:94vh;overflow:auto;touch-action:pan-y}
#yard-card *{touch-action:pan-y}
#yard-card h2{margin:0 0 .35em;font-size:1.5em;color:#b8363e}#yard-card p{margin:.5em 0;font-size:.92em}
#yard-card .row{display:flex;justify-content:center;align-items:center;flex-wrap:wrap}
#yard-card .row>*{margin:.25em}
#yard-card .stars svg{width:46px;height:46px}
#yard-card .cta{margin:.7em .5em .4em;font-size:1.05em;padding:.5em 1.1em}
#yard-card .plain{background:transparent;color:#096c6b;font-size:21px;min-height:46px;padding:0 .7em}
#yard-card .deeds{display:grid;grid-template-columns:auto 1fr;grid-gap:.3em .7em;text-align:left;font-size:.86em;align-items:center;margin:.6em auto;max-width:21em}
#yard-card .deeds svg{width:36px;height:36px}
#hud.yard~#overlay #break .small{min-height:44px;margin-top:.35em;padding:0 1em}
/* Alone it is the way to the others, and looks like the button of the first screen. */
#hud~#overlay #break #yard-crew.join{min-height:50px;margin:.6em auto .3em;padding:0 1em 0 .6em;border:2.5px solid #984925;border-radius:99px;background:linear-gradient(#ffe774,#ffb21a);box-shadow:0 3px #bf5824;color:#63362c}
#yard-crew svg{display:none;width:60px;height:36px;margin-right:8px;flex-shrink:0}#yard-crew.join svg{display:block}
@media(max-width:374px),(max-height:580px) and (min-aspect-ratio:1/1){#hud~#overlay #break #yard-crew.join{min-height:46px;padding:0 .8em 0 .5em;font-size:18px;white-space:nowrap}#yard-crew svg{width:47px;height:28px;margin-right:6px}#hud:not(.yard)~#overlay #break .small{margin-top:.45em}}
@media(max-aspect-ratio:1/1){
 #yard-over.end{align-items:flex-end;justify-content:center;padding-bottom:26px}#yard-over.end #yard-card{width:520px}
}
@media(max-width:540px) and (orientation:portrait){
 #hud #go-out{right:4%;bottom:calc(7% + 4.55 * var(--b));font-size:18px}
 #hud #yard-act{right:4%;bottom:calc(6% + 2.6 * var(--b));font-size:18px}
 /* At home the list of the old pranks lies over the stick. */
 #hud:not(.yard) #yard-prank{bottom:calc(6% + 4.2 * var(--b))}
 #hud.yard #room{top:calc(1.4 * var(--b));font-size:16px;height:33px}
 #hud.yard.chatting #tip{top:calc(1.4 * var(--b) + 40px)}
 #yard-card{font-size:18px;padding:1em}
 #yard-card .stars{flex-wrap:nowrap}#yard-card .stars svg{width:38px;height:38px;margin:0 2px}
 #yard-over.end #yard-card .cta{margin-top:.3em}
}
@media(max-height:580px) and (min-aspect-ratio:1/1){#hud button.taken small{max-width:calc(var(--b)*1.1);padding:0 4px;font-size:11px}}
/* A phone has room for what one needs just now: the name of the place comes and goes, the neighbours have their button
   where they live, the lens turns by itself. On a tablet all of it stays. */
@media(max-width:540px) and (orientation:portrait),(max-height:580px) and (min-aspect-ratio:1/1){
 #hud.yard #room{opacity:0;transition:opacity .4s;pointer-events:none}#hud.yard.where #room{opacity:1}
 #hud.yard:not(.street) #friends,#hud.yard #center{display:none}
}
@media(max-width:540px) and (orientation:portrait){
 #hud.yard #play-open{top:calc(var(--y) + 1.24*var(--b))}#hud.yard #friends{top:calc(1.4*var(--b) + 1.08*var(--b))}
 #hud.yard #yard-swap{top:calc(var(--y) + 1.24*var(--b))}#hud.yard #yard-cat{top:calc(var(--y) + 2.36*var(--b))}#hud.yard #yard-red{top:calc(var(--y) + 3.48*var(--b))}
 #chores{padding:0 .55em 0 .3em;font-size:calc(.36*var(--b))}
}
@media(max-height:350px) and (min-aspect-ratio:1/1){#hud.yard #yard-prank{left:calc(4.4% + 1.75*var(--b))}}
@media(max-width:360px) and (orientation:portrait){#hud.yard #room{font-size:14px;padding:0 .85em}}
@media(max-height:580px) and (min-aspect-ratio:1/1){
 #hud.yard~#overlay #panel.map{max-width:100vh}
 #hud.yard~#overlay #break:not([hidden]){display:grid;grid-template-columns:1fr 1fr;align-items:center}
 #hud.yard~#overlay #break h2,#hud.yard~#overlay #break .cta,#hud.yard~#overlay #break #home{grid-column:1/-1;margin-bottom:0}
 #hud.yard~#overlay #break .cta{margin:.35em auto .3em}#hud.yard~#overlay #break .small{padding:0 .5em}
 #hud.yard #tip{top:auto;bottom:18px;max-width:46%}
 #hud.yard~#overlay #break>.season{grid-column:1/-1;margin:.1em auto .2em}#hud.yard~#overlay #break>.season>button{height:36px}
 #hud.yard~#overlay #break #yard-crew[hidden]~#home{grid-column:auto}
 #yard-card{font-size:16px;padding:.7em 1em;width:640px}
 /* A low screen has no room for a column: the portraits stand in a row with the camera. */
 #yard-swap,#yard-cat,#yard-red{top:calc(var(--y) + 1.235 * var(--b));right:calc(var(--x) + 1.14 * var(--b))}#yard-cat{right:calc(var(--x) + 2.28 * var(--b))}#yard-red{right:calc(var(--x) + 3.42 * var(--b))}
 /* Out here there is no button for the camera. */
 #hud.yard #yard-swap{right:var(--x)}#hud.yard #yard-cat{right:calc(var(--x) + 1.14 * var(--b))}#hud.yard #yard-red{right:calc(var(--x) + 2.28 * var(--b))}
 #hud.yard #play-open{top:calc(var(--y) + 1.24*var(--b))}#hud.yard #friends{top:calc(2.44*var(--b))}
 #yard-card .stars svg{width:30px;height:30px}#yard-card .cta{margin-top:.35em}
 #yard-card .deeds{max-width:42em;margin:.2em auto;grid-row-gap:.2em}#yard-card .deeds svg{width:26px;height:26px}
}
/* The switch stands in every pause now: the lowest phones give the headline away for it. */
@media(max-height:380px) and (min-aspect-ratio:1/1){#hud.yard~#overlay #break h2{display:none}#hud.yard~#overlay #panel:not(.map){padding-top:.5em;padding-bottom:.5em}}
@media(max-width:600px) and (max-height:580px) and (min-aspect-ratio:1/1){#hud.yard #room.pill{left:auto;right:calc(var(--x) + 2.36 * var(--b));transform:none;font-size:15px;padding:0 .8em}#hud.yard #tip{max-width:40%}}
@media(max-height:360px) and (min-aspect-ratio:1/1){#yard-card{padding:.4em 1em}#yard-card .deeds{grid-row-gap:0}#yard-card .deeds svg{width:22px;height:22px}}
@media(max-width:540px) and (orientation:portrait){#yard-plumes{top:29%}}
@media(prefers-reduced-motion:reduce){#hud.yard #woof.calls,#hud #yard-act.hop1,#hud #yard-act.hop2,#hud #yard-act.hop3,#yard-plumes,#yard-act,#yard-prank,#yard-flash,#yard-glass canvas,#yard-fade svg,#hud button.shut>svg,#hud button.offered:after,#hud #yard-act.waits svg{animation:none!important}}`;

// ---- Drops on the glass. Each one is painted once, by hand and never twice the same; then
// the browser lets it slide by itself, so an old iPad has nothing to do in a frame.
const {PI,sin,cos,min,max,random}=Math,any=(a,b)=>a+(b-a)*random();
function blot(c,r,wild,low=1,p=any(0,6),q=any(0,6)){
  // Heavier below: `low` pulls the belly down and makes the shoulders narrow.
  const n=26,at=i=>{const a=i/n*2*PI,u=sin(a),k=r*(1+wild*(sin(2*a+p)+.7*sin(3*a+q)+.35*sin(5*a+p*2)));return [cos(a)*k*(u<0?1+u*(low-1)*1.5:1),u*k*low]};
  c.beginPath();for(let i=0;i<=n;i++){const a=at(i%n),b=at((i+1)%n),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(i)c.quadraticCurveTo(a[0],a[1],x,y);else c.moveTo(x,y)}c.closePath()
}
const shade=(g,stops)=>{stops.forEach(([k,c])=>g.addColorStop(k,c));return g};
// Water shows the yard upside down: the dark ground above, the bright sky below.
function bead(c,x,y,r,wild=.08,low=1.16){
  const p=any(0,6),q=any(0,6),all=h=>{c.fillStyle=h;c.fillRect(-2*r,-2*r,4*r,4*r)};
  c.save();c.translate(x,y+r*.06);blot(c,r*1.05,wild,low,p,q);c.fillStyle='rgba(12,30,46,.16)';c.fill();c.translate(0,-r*.06);
  blot(c,r,wild,low,p,q);c.save();c.clip();
  all(shade(c.createLinearGradient(0,-r,0,r*1.15),[[0,'rgba(22,66,86,.5)'],[.28,'rgba(92,146,166,.26)'],[.6,'rgba(214,238,246,.2)'],[.82,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,.9)']]));
  // The edge bends the light most: a thin dark line, thicker on the side of the lamp.
  c.lineWidth=r*.2;c.strokeStyle='rgba(8,36,54,.2)';blot(c,r,wild,low,p,q);c.stroke();c.lineWidth=r*.07;c.strokeStyle='rgba(8,36,54,.42)';c.stroke();
  all(shade(c.createRadialGradient(r*.24,r*.62,0,r*.24,r*.62,r*.62),[[0,'rgba(255,255,255,.62)'],[1,'rgba(255,255,255,0)']]));c.restore();
  // The window of light, and its little brother.
  c.fillStyle='rgba(255,255,255,.95)';c.save();c.translate(-.34*r,-.42*r);c.rotate(-.7);c.scale(1,.46);c.beginPath();c.arc(0,0,.25*r,0,2*PI);c.fill();c.restore();
  c.beginPath();c.arc(.02*r,-.66*r,.05*r,0,2*PI);c.fill();c.restore()
}
// A wet handful of snow: slush round it, blue shade below, crystals at the edge.
function clump(c,x,y,r){
  c.save();c.translate(x,y);
  blot(c,r*1.12,.07);c.fillStyle='rgba(214,234,250,.55)';c.fill();
  const lumps=Array.from({length:9},(_,i)=>[cos(i*2.4)*r*(i?.5:0)*any(.8,1.2),sin(i*2.4)*r*(i?.46:0)*any(.8,1.2),r*any(.36,.52)]);
  for(const [dx,dy,col] of [[.05,.12,'#9fc2e6'],[.02,.05,'#d4e6f8'],[-.03,-.03,'#ffffff']]){c.fillStyle=col;for(const [a,b,q] of lumps){c.beginPath();c.arc(a+dx*r,b+dy*r,q*(dy>.1?1.02:dy>0?.98:.86),0,2*PI);c.fill()}}
  for(let i=0;i<34;i++){const a=any(0,2*PI),d=r*any(.72,1.12);c.fillStyle=i%3?'#ffffff':'#c3dcf5';c.beginPath();c.arc(cos(a)*d,sin(a)*d,r*any(.02,.065),0,2*PI);c.fill()}
  for(let i=0;i<9;i++){c.fillStyle='rgba(158,193,230,.5)';c.beginPath();c.arc(any(-.5,.5)*r,any(-.45,.5)*r,r*any(.03,.07),0,2*PI);c.fill()}
  c.restore()
}
export function makeGlass(){
  const pane=document.createElement('div');pane.id='yard-glass';pane.setAttribute('aria-hidden','true');
  let timers=[];
  const sheet=(box,size,paint)=>{
    const c=document.createElement('canvas'),k=min(2,window.devicePixelRatio||1);c.width=c.height=Math.ceil(size*k);c.style.cssText='width:'+size+'px;height:'+size+'px;left:'+-size/2+'px;top:'+-size/2+'px';
    const g=c.getContext('2d');if(g){g.scale(k,k);g.translate(size/2,size/2);paint(g)}box.appendChild(c);return c
  };
  const box=(x,y,on=pane)=>{const b=document.createElement('div');b.style.left=x+'px';b.style.top=y+'px';return on.appendChild(b)};
  // Safari keeps the memory of a canvas until it is made small.
  const drop=b=>{for(const c of Array.from(b.querySelectorAll('canvas')))c.width=c.height=0;b.remove()};
  function clear(){timers.forEach(clearTimeout);timers=[];Array.from(pane.children).forEach(drop)}
  // left −1: from the left edge of the picture, 1: from the right one.
  function splat(kind,gain=1,left=0){
    const w=window.innerWidth,h=window.innerHeight,unit=min(w,h),snow=kind==='snow',n=min(9,Math.round(3+4.5*max(0,gain))),all=[],taken=[];
    if(!(gain>0)||pane.children.length>40)return;
    for(let i=0;i<n;i++){
      // The rim of the picture, more of it on the side it came from. The middle stays free.
      const side=random()<.5+.42*left?1:-1,high=i%4===3;
      const r=unit*(i<2?any(.048,.062):any(.016,.04));let x,y,tries=9;
      do{x=w*(high?.5+side*any(.05,.32):.5+side*any(.27,.48));y=h*(high?any(.05,.16):any(.1,.64))}while(--tries&&taken.some(q=>Math.hypot(q[0]-x,q[1]-y)<(q[2]+r)*1.7));
      taken.push([x,y,r]);const late=any(0,.16)+i*.02,slide=h*(.05+r/unit*2.6)*any(.7,1.3),time=any(1.35,1.9);
      const still=box(x,y),way=box(x,y),run=box(x,y);all.push(still,way,run);
      // Splinters stay where they are, the big one goes.
      sheet(still,r*5.2,g=>{for(let j=0,m=3+Math.round(any(0,4));j<m;j++){const a=any(0,2*PI),d=r*any(1.25,2.3),q=r*any(.09,.24);snow?clump(g,cos(a)*d,sin(a)*d,q*1.2):bead(g,cos(a)*d,sin(a)*d,q,.04,1.05)}});
      const water=sheet(run,r*2.6,g=>bead(g,0,0,r*(snow?.6:1),.07,1.15)),ice=snow&&box(0,0,run);if(ice)sheet(ice,r*3,g=>clump(g,0,0,r));
      const wet=document.createElement('i');wet.style.cssText='left:'+-r*.42+'px;top:0;width:'+r*.84+'px;height:'+slide+'px';way.appendChild(wet);
      for(const c of [still.firstChild,water,ice&&ice.firstChild])if(c)c.style.animationDelay=late+'s';
      still.style.transition='opacity .7s '+(late+1)+'s';
      const go='transform '+time+'s cubic-bezier(.55,.02,.5,1) '+(late+.3)+'s',end=late+.3+time-.45;
      run.style.transition=go+',opacity .5s '+end+'s';wet.style.transition=go;way.style.transition='opacity .6s '+(end-.15)+'s';
      if(ice)ice.style.transition='opacity .7s '+(late+.85)+'s,transform 1s ease-in '+(late+.55)+'s';
      // The start has to be seen once, or nothing would move.
      void run.offsetWidth;
      run.style.transform='translate(0,'+slide+'px)';wet.style.transform='scaleY(1)';still.style.opacity=run.style.opacity=way.style.opacity=0;if(ice){ice.style.opacity=0;ice.style.transform='scale(.62)'}
    }
    timers.push(setTimeout(()=>all.forEach(drop),2700))
  }
  return {pane,splat,clear}
}

const use=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${id}" xlink:href="#${id}"/></svg>`;
// Safari up to 12.0 knows only the old name of the link.
const point=(el,id)=>{el.setAttribute('href','#'+id);el.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href','#'+id)};
export const iconId=name=>name+'-icon';
// Ryzhik sees himself where Winter sees Winter, see icons-red.js.
let ginger=false;
const own=id=>ginger&&document.getElementById(redId(id))?redId(id):id;
export const ownIcon=name=>own(iconId(name)).replace(/-icon$/,'');
// No snow on the spruce in summer: cones and needles come down instead.
const seasonal=(name,winter)=>name==='plop'&&!winter?'cones':name;
function button(id,label,html,cls){
  const b=document.createElement('button');
  b.id=id;b.className=cls;b.innerHTML=html;b.setAttribute('aria-label',label);b.title=label;b.hidden=true;return b
}
// The yard on its card in «Играть одному»: Lili on the leash of the girl, by summer or by winter.
// Which of the two is lit the window decides, see lobby.js.
const scene=`<svg class="scene" viewBox="0 0 160 100" aria-hidden="true"><path fill="#a9dff5" d="M0 0H160V100H0Z"/>
<g class="warm"><use href="#sun-icon" xlink:href="#sun-icon" x="119" y="2" width="38" height="38"/><path fill="#8fcd62" d="M0 66Q42 48 84 62T160 58V100H0Z"/><path fill="#b9e58c" d="M0 84Q60 70 160 82V100H0Z"/><g stroke="#5f3a30" stroke-width="2.600" stroke-linejoin="round"><path fill="#b4764a" d="M76 45H84V66H76Z"/><path fill="#6dbb4f" d="M63 40C54 31 61 20 68 21 69 9 88 7 91 19 101 19 105 32 97 39 93 49 69 49 63 40Z"/></g><use href="#daisy-icon" xlink:href="#daisy-icon" x="74" y="69" width="15" height="15"/><use href="#daisy-icon" xlink:href="#daisy-icon" x="142" y="80" width="13" height="13"/></g>
<g class="cold"><path fill="#cfe6f7" d="M0 66Q42 48 84 62T160 58V100H0Z"/><path fill="#fff" d="M0 84Q60 70 160 82V100H0Z"/><use href="#spruce-icon" xlink:href="#spruce-icon" x="54" y="5" width="60" height="62"/><use href="#snowflake-icon" xlink:href="#snowflake-icon" x="124" y="5" width="27" height="27"/><g fill="#fff"><circle cx="12" cy="12" r="3"/><circle cx="30" cy="5" r="2.200"/><circle cx="55" cy="22" r="2.600"/><circle cx="113" cy="14" r="2.600"/><circle cx="153" cy="46" r="2.600"/><circle cx="5" cy="42" r="2.200"/></g></g>
<path d="M50 87Q72 103 104 86" fill="none" stroke="#5f3a30" stroke-width="7" stroke-linecap="round"/><path d="M50 87Q72 103 104 86" fill="none" stroke="#ff6a2b" stroke-width="3.500" stroke-linecap="round"/><use href="#girl-icon" xlink:href="#girl-icon" x="6" y="24" width="68" height="68"/><use href="#lili-icon" xlink:href="#lili-icon" x="87" y="34" width="62" height="62"/></svg>`;
export function makeYardUI(click,pickSeason){
  const $=id=>document.getElementById(id),hud=$('hud');
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css+seasonCSS}));
  document.body.insertAdjacentHTML('afterbegin',icons.replace('</svg>',()=>anticIcons+gameIcons+redIcons(icons+anticIcons+gameIcons)+'</svg>'));
  // The card of the walk alone, the first of the three. What it does and where it stands: lobby.js.
  const start=button('yard-start','Гулять во дворе',scene+'<b>Гулять во дворе</b>',''),solo=$('solo');
  start.removeAttribute('title');start.hidden=false;solo.insertBefore(start,solo.firstChild);
  const pauseSky=seasonSwitch({id:'yard-season',words:true,pick:pickSeason}),season=pauseSky.root;
  const door=button('go-out','Выйти во двор',use('outdoors-icon')+'<span>Гулять!</span>','pill');
  const act=button('yard-act','Действие',use('heart-icon')+'<span></span>','pill');
  const prank=button('yard-prank','Пошалить',use('antic-sniff')+'<small></small>','round'),flash=document.createElement('div');
  flash.id='yard-flash';flash.setAttribute('aria-hidden','true');document.body.appendChild(flash);
  const glass=makeGlass();hud.parentNode.insertBefore(glass.pane,hud);
  const swap=button('yard-swap','Играть за Лили',use('lili-icon'),'round'),other=button('yard-cat','Играть за Винтера',use('winter-icon'),'round'),third=button('yard-red','Играть за Рыжика',use('cat-ryzhik'),'round');
  const tags=document.createElement('div');tags.id='crew-tags';tags.setAttribute('aria-hidden','true');
  const wish=button('wish','Чего хочет Лили',use('nose-icon'),'');
  const chores=button('chores','Дела на прогулке','','pill');
  hud.append(tags,wish,door,act,prank,swap,other,third);$('counter').parentNode.insertBefore(chores,$('counter'));
  act.hidden=prank.hidden=wish.hidden=door.hidden=true;swap.hidden=other.hidden=chores.hidden=false;
  const peep=document.createElement('b'),plumes=document.createElement('div');let plumed=0;
  peep.id='yard-peep';plumes.id='yard-plumes';peep.hidden=plumes.hidden=true;peep.setAttribute('aria-hidden','true');plumes.setAttribute('aria-hidden','true');hud.append(peep,plumes);
  const small=(id,text)=>{const b=button(id,text,text,'small');b.removeAttribute('title');return b};
  const leave=small('yard-leave','Вернуться домой');
  const crewed=small('yard-crew','Кто играет?');crewed.hidden=true;
  crewed.innerHTML='<svg viewBox="0 0 107 64" aria-hidden="true"><use href="#lili-icon" xlink:href="#lili-icon" width="64" height="64"/><use href="#winter-icon" xlink:href="#winter-icon" x="43" width="64" height="64"/></svg><span></span>';
  $('break').insertBefore(crewed,$('resume').nextSibling);$('break').insertBefore(season,crewed);$('break').insertBefore(leave,$('home'));
  const fade=document.createElement('div');fade.id='yard-fade';fade.setAttribute('aria-hidden','true');
  fade.innerHTML=use('leash-icon')+'<span></span>';document.body.appendChild(fade);
  const over=document.createElement('div');over.id='yard-over';over.hidden=true;
  over.innerHTML='<section id="yard-card" role="dialog" aria-modal="true" aria-label="Прогулка"></section>';
  document.body.appendChild(over);
  for(const b of [door,act,prank,swap,other,third,crewed,wish,chores,leave])b.onclick=()=>click(b.id);
  // Some games want the finger to stay on the yellow button and to let go at the right moment, see
  // `hold` in games.js. The pink one does so for a snowball. Such a press makes no click of its own.
  let gripped=null,grip='',grippedAt=-1e4,touchedAt=-1e4;const clock=()=>performance.now();
  const grab=(id,e,b)=>{if(gripped===null&&click(b.id+'-down')){gripped=id;grip=b.id;grippedAt=clock();if(e&&e.cancelable&&id==='mouse')e.preventDefault()}},drop=id=>{if(gripped===id){gripped=null;grippedAt=clock();click(grip+'-up')}};
  for(const b of [act,prank]){
    b.onclick=()=>{if(gripped===null&&clock()-grippedAt>420)click(b.id)};
    b.addEventListener('touchstart',e=>{touchedAt=clock();grab(e.changedTouches[0].identifier,e,b)},{passive:true});
    b.addEventListener('mousedown',e=>{if(clock()-touchedAt>900)grab('mouse',e,b)})
  }
  for(const name of ['touchend','touchcancel'])window.addEventListener(name,e=>{touchedAt=clock();for(const t of Array.from(e.changedTouches))drop(t.identifier)},{capture:true,passive:true});
  window.addEventListener('mouseup',()=>drop('mouse'));window.addEventListener('blur',()=>{if(gripped!==null)drop(gripped)});
  // While a thumb holds the stick the browser makes no click for the other hand,
  // so out in the yard the buttons listen to the fingers themselves.
  const held={};let fingers=0;
  const pressed=e=>e.target.closest&&(hud.classList.contains('yard')?e.target.closest('#hud button'):hud.classList.contains('flat-play')&&e.target.closest('#yard-act,#flat-more button'));
  window.addEventListener('touchstart',e=>{
    fingers=e.touches.length;
    const b=pressed(e);
    for(const t of Array.from(e.changedTouches))if(b&&!b.disabled)held[t.identifier]={b,second:false};
    if(fingers>1)for(const id in held)held[id].second=true
  },{capture:true,passive:true});
  const lift=e=>{for(const t of Array.from(e.changedTouches)){
    const h=held[t.identifier];delete held[t.identifier];
    if(!h||!h.second||e.type==='touchcancel')continue;
    const at=document.elementFromPoint(t.clientX,t.clientY);
    // No second click from the browser, should it make one after all.
    if(e.cancelable)e.preventDefault();
    if(at&&h.b.contains(at))h.b.click()
  }};
  for(const name of ['touchend','touchcancel'])window.addEventListener(name,lift,{capture:true,passive:false});
  // The big round button barks or meows, as in the game for two (duo-ui.js). Only
  // what was changed here is put back: that game may have a cat of its own.
  const woof=$('woof'),bark=woof.querySelector('svg'),barkIcon=bark.innerHTML,barkLabel=woof.getAttribute('aria-label');
  let speaks='dog',lent='',snowy=true,corner=null;
  window.addEventListener('resize',()=>{corner=null});
  // The girl waves when Lili has a voice of her own.
  const voices={cat:['winter-icon','Мяукнуть'],red:['cat-ryzhik','Мяукнуть'],girl:['hand-icon','Помахать'],call:['cmd-call-icon','Позвать Лили']};
  function voice(who){
    if(who===speaks)return;
    speaks=who;if(lent)return;const v=voices[who];hud.classList.toggle('cat',who==='cat'||who==='red');woof.setAttribute('aria-label',v?v[1]:barkLabel);
    bark.innerHTML=v?`<use href="#${v[0]}" xlink:href="#${v[0]}" width="48" height="48" stroke="none"/>`:barkIcon
  }
  // A game has a voice of its own for this button, say the bell of a bicycle: {icon,label}, or null.
  function speech(q){
    const id=q?q.icon:'';if(id===lent)return;lent=id;
    if(q){bark.innerHTML=`<use href="#${id}-icon" xlink:href="#${id}-icon" width="48" height="48" stroke="none"/>`;woof.setAttribute('aria-label',q.label)}else{const who=speaks;speaks='';voice(who)}
  }
  const heroes={girl:['girl-icon','Вести Лили на поводке'],dog:['lili-icon','Играть за Лили'],cat:['winter-icon','Играть за Винтера'],red:['cat-ryzhik','Играть за Рыжика']};
  const cases={girl:'Девочке',dog:'Лили',cat:'Винтеру',red:'Рыжику'};
  // `shut`: the hero whom somebody else has just got, for a moment.
  let faces=[],shut='',shutBy=0;
  function locks(){[swap,other,third].forEach((b,i)=>{
    const q=faces[i],no=!!q&&q.hero===shut;b.classList.toggle('shut',no);b.classList.toggle('offered',!!shut&&!!q&&!no&&!q.taken);
    const e=b.querySelector('em');if(no&&!e)b.insertAdjacentHTML('beforeend','<em>'+use('lock-icon')+'</em>');else if(!no&&e)e.remove()
  })}
  const portray=(b,who)=>{const [id,name]=heroes[who];b.innerHTML=use(id);b.setAttribute('aria-label',name);b.title=name};
  let last={},told='',box=null;
  const set=(key,value,fn)=>{if(last[key]!==value){last[key]=value;fn(value)}};
  return {
    open(on){ginger=false;pauseSky.rest(false);hud.classList.toggle('yard',on);hud.classList.remove('done');season.hidden=leave.hidden=!on;if(!on){act.hidden=prank.hidden=wish.hidden=third.hidden=crewed.hidden=peep.hidden=plumes.hidden=true;act.classList.remove('hop1','hop2','hop3');tags.textContent='';for(const b of [swap,other])b.classList.remove('taken');last={};speech(null);voice('dog');glass.clear()}},
    door:show=>set('door',show,v=>{door.hidden=!v}),
    season:winter=>{snowy=!!winter;last={};pauseSky.show(winter?'winter':'summer')},
    act:a=>set('act',a?a.id+a.label+(a.face||a.icon)+ginger:'',()=>{
      act.hidden=!a;if(!a)return;
      act.classList.toggle('waits',a.id==='snow-wait');
      point(act.querySelector('use'),own(a.face||iconId(seasonal(a.icon,snowy))));
      act.classList.toggle('way',a.id==='leave'||a.icon==='lock');act.querySelector('span').textContent=a.label;act.setAttribute('aria-label',a.label);act.title=a.label+' (X)';
      act.style.animation='none';void act.offsetWidth;act.style.animation=''
    }),
    // What we can do together with the friend next to me, see antics.js.
    prank:(a,answer)=>set('prank',a?a.id+a.to+a.icon+(answer?'!':'')+ginger:'',()=>{
      prank.hidden=!a;if(!a)return;
      // A picture of its own for this round button, or the one a game has for its card.
      const own1='antic-'+a.icon;point(prank.querySelector('use'),own(document.getElementById(own1)?own1:iconId(a.icon)));prank.querySelector('small').textContent=a.label;
      prank.setAttribute('aria-label',a.label);prank.title=a.label+' (Z)';prank.classList.toggle('answer',!!answer);
      prank.style.animation='none';void prank.offsetWidth;prank.style.animation=''
    }),
    // Snow or drops on the lens of whoever stands near: kind 'snow' or 'drops', left −1…1 the
    // side of the picture they come from. Gone by itself in 2.7 s.
    glass:glass.splat,
    flash(){flash.classList.remove('on');void flash.offsetWidth;flash.classList.add('on')},
    // The girl's voice is wanted: the round button hops.
    // The name of the place, for a moment after it has changed: `on`. `street`: before the house, where the neighbours are.
    where(on,street){set('where',on,v=>hud.classList.toggle('where',v));set('street',street,v=>hud.classList.toggle('street',v))},
    calls:on=>set('calls',on,()=>woof.classList.toggle('calls',on)),
    hop:n=>set('hop',n||0,v=>{act.classList.remove('hop1','hop2','hop3');if(v)act.classList.add('hop'+v)}),
    // What a pigeon thinks that has lifted its head: «?» or, when he moves, «!».
    peep(g,at){
      const show=!!g&&!!at&&at.front;
      if(peep.hidden===show)peep.hidden=!show;
      if(!show)return;
      // `quiet`: nobody looks, but they are still thinking of him. `fill`: how full their alarm is.
      set('peep',g.quiet?'…':g.seen?'!':'?',v=>{peep.textContent=v;peep.classList.toggle('seen',v==='!')});
      set('peepFill',Math.round((g.fill||0)*20)*5,v=>{peep.style.backgroundImage=v?'linear-gradient(to top,#ff9d4a '+v+'%,rgba(255,157,74,0) '+v+'%)':''});
      const k=Math.min(1,g.age*6);
      peep.style.transform='translate('+Math.round(Math.max(26,Math.min(innerWidth-26,at.x)))+'px,'+Math.round(Math.max(60,at.y))+'px) scale('+(k*(g.seen?1.2:1)).toFixed(2)+')'
    },
    // So many feathers this time, and all of them together.
    plumes(n,all){
      clearTimeout(plumed);
      plumes.innerHTML=[1,2,3].map(i=>use('feather-icon').replace('<svg','<svg class="'+(i>n?'no':'')+'"')).join('')+'<b>'+(+all)+'</b>';
      plumes.hidden=false;plumes.style.animation='none';void plumes.offsetWidth;plumes.style.animation='';
      plumed=setTimeout(()=>{plumes.hidden=true},2600)
    },
    speech,
    // Two buttons, and always the two whom nobody leads at the moment.
    swap:who=>set('swap',who,()=>{
      if(who!=='cat')ginger=false;
      const cat=who==='cat',name='Чего хочет '+(cat?'Винтер':who==='girl'?'Девочка':'Лили');
      portray(swap,who==='dog'?'girl':'dog');portray(other,cat?'girl':'cat');
      voice(cat?'cat':who==='girl'?'call':'dog');wish.setAttribute('aria-label',name);wish.title=name
    }),
    // Several players: the three other heroes, free or with a name. `list` is
    // [{hero,name,taken}], `me` the hero of this screen, `voice` what the big button does.
    crew(list,me,speech){
      ginger=me==='red';
      set('crew',me+speech+JSON.stringify(list),()=>{
        [swap,other,third].forEach((b,i)=>{
          const q=list[i];b.hidden=!q;if(!q)return;
          portray(b,q.hero);b.classList.toggle('taken',q.taken);b.classList.toggle('inside',!!(q.inside||q.outdoors));
          if(q.taken){
            const n=document.createElement('small');n.textContent=q.name||'Друг';b.appendChild(n);
            // From the yard one sees who is at home, and from home who is out in the yard.
            if(q.inside||q.outdoors)b.insertAdjacentHTML('beforeend','<i>'+use(q.inside?'home-icon':'leash-icon')+'</i>');
            const text=q.inside?(q.name||'Друг')+' дома':q.outdoors?(q.name||'Друг')+' во дворе':'Бежать к '+(q.name?'игроку '+q.name:cases[q.hero]);b.setAttribute('aria-label',text);b.title=text
          }
        });
        faces=list;locks();
        crewed.hidden=false;voice(speech);corner=null;
        const name='Чего хочет '+{girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'}[me];wish.setAttribute('aria-label',name);wish.title=name
      })
    },
    // This one is taken: it says so itself, and shows who is free.
    no(hero){clearTimeout(shutBy);shut='';locks();void swap.offsetWidth;shut=hero;locks();shutBy=setTimeout(()=>{shut='';locks()},2400)},
    // `resting`: they have only just voted on the season, see season-vote.js.
    pause(resting,lodger){pauseSky.rest(resting);leave.hidden=!lodger},
    crewButton(alone){
      const words=alone?'Играть вместе':'Кто играет?';if(crewed.lastChild.textContent===words)return;
      crewed.lastChild.textContent=words;crewed.setAttribute('aria-label',words);crewed.classList.toggle('join',alone)
    },
    // In the flat of the common yard: the list of the players is in the pause here too.
    inside:on=>set('inside',on,()=>{crewed.hidden=!on}),
    // Names over the heads of the other players: [{id,name,x,y,front}].
    tags(list){
      // The portraits in the corner have names of their own: no second name on top of them.
      if(list.length&&!corner)corner=[swap,other,third].map(b=>b.getBoundingClientRect()).filter(q=>q.width);
      const covered=q=>corner.some(r=>q.x>r.left-34&&q.x<r.right+34&&q.y>r.top-6&&q.y<r.bottom+34);
      while(tags.children.length>list.length)tags.removeChild(tags.lastChild);
      list.forEach((q,i)=>{
        let b=tags.children[i];if(!b)b=tags.appendChild(document.createElement('b'));
        if(b.textContent!==q.name)b.textContent=q.name;
        const show=q.front&&q.name&&q.x>-40&&q.x<innerWidth+40&&q.y>28&&q.y<innerHeight&&!covered(q);
        b.style.visibility=show?'visible':'hidden';
        if(show)b.style.transform='translate('+Math.round(q.x)+'px,'+Math.round(q.y)+'px) translate(-50%,-100%) scale('+q.scale.toFixed(2)+')'
      })
    },
    // `cat`: these are the pranks of Winter, not the errands of Lili.
    chores:(tasks,now,cat)=>set('chores',(cat?cat+':':'')+tasks.map(t=>t.have).join()+now,()=>{
      chores.innerHTML=use(cat==='red'?'cat-ryzhik':cat?'winter-icon':'leash-icon')+tasks.map(t=>`<i class="${t.done?'done':t.id===now?'now':''}"></i>`).join('');
      chores.title=cat==='red'?'Шалости Рыжика':cat?'Шалости Винтера':'Дела на прогулке';
      chores.setAttribute('aria-label',chores.title+': '+tasks.filter(t=>t.done).length+' из '+tasks.length+'. Показать дорогу')
    }),
    // The bubble keeps clear of the girl: `mate` is where she stands on the screen.
    wish(w,at,mate){
      const show=!!w&&at&&at.front;
      if(wish.hidden===show)wish.hidden=!show;
      if(!show)return;
      set('wish',w.icon+ginger,()=>point(wish.querySelector('use'),own(iconId(seasonal(w.icon,snowy)))));
      const left=mate>at.x+(wish.classList.contains('left')?-14:38);
      wish.classList.toggle('left',left);
      const pad=wish.offsetWidth||60,x=Math.max(pad*(left?1.35:.2),Math.min(innerWidth-pad*1.5,at.x)),y=Math.max(pad*2.7,Math.min(innerHeight-pad,at.y));
      wish.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
      // Words first, then the picture: on a phone both have their place over her head.
      const tip=$('tip');if(tip.textContent!==told){told=tip.textContent;box=told?tip.getBoundingClientRect():null}
      const l=x+(left?-1.2:.19)*pad,t=y-1.23*pad,over=!!box&&l<box.right+4&&l+pad>box.left-4&&t<box.bottom+4&&t+pad*1.25>box.top-4;
      set('muffled',over,v=>{wish.style.visibility=v?'hidden':''})
    },
    fade(on,text,icon){if(text)fade.querySelector('span').textContent=text;if(on)point(fade.querySelector('use'),icon||iconId('leash'));fade.classList.toggle('on',on)},
    card(html,cls,buttons){
      over.hidden=!html;over.className=cls||'';
      if(!html)return;
      const card=over.firstChild;card.innerHTML=html+'<div class="row"></div>';
      const row=card.lastChild;
      buttons.forEach(([label,fn,plain])=>{
        const b=document.createElement('button');b.className=plain?'plain':'cta';b.textContent=label;b.onclick=fn;row.appendChild(b)
      });
      row.firstChild.focus({preventScroll:true})
    },
    showing:()=>!over.hidden,
    done:on=>hud.classList.toggle('done',on),
    use
  }
}
