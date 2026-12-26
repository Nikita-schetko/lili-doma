// What the later games put on the page, the same in the yard and in the flat: the button «Игры»
// with the window «Во что поиграем?», the banner of a round (rounds.js), the scale for the right
// moment, a medal that flies in. Pictures first, few words. It knows nothing of any game.
import {pointIcon} from './icon.js';
import {sleeps} from './calendar.js';
const css=`
#play-open{position:absolute;left:var(--x);top:calc(var(--y) + 2.42 * var(--b));width:calc(var(--b)*1.06);height:calc(var(--b)*1.06);min-width:46px;min-height:46px;pointer-events:auto;background:linear-gradient(#ffeb89,#ffc34e)}
#play-open svg{width:80%;height:80%}#play-open small{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);font-size:13px;line-height:18px;padding:0 8px;border-radius:9px;background:#a4603d;color:#fff;pointer-events:none}
#play-open.news small{background:#d63c46}#play-open.new{animation:playHop 1.1s ease-in-out 3}
#hud.done #play-open,#hud.car-ride #play-open,#hud.rounding #play-open,#hud.washing #play-open{display:none}
@keyframes playHop{0%,55%,100%{transform:none}28%{transform:translateY(-6px) scale(1.06)}}
#play-round{position:absolute;left:50%;top:var(--y);transform:translateX(-50%);display:flex;align-items:center;pointer-events:none;background:#fff5dc;border:3px solid #a4603d;border-radius:26px;padding:4px 14px 4px 6px;box-shadow:0 4px 0 #a4603d,0 8px 14px #4a1e1a33;color:#5f3a30;white-space:nowrap;max-width:62vw}
#play-round[hidden]{display:none}
#play-round>svg{width:calc(var(--b)*.92);height:calc(var(--b)*.92);min-width:40px;min-height:40px;flex:none;margin-right:8px}
#play-round b{display:block;font-size:calc(var(--b)*.37);line-height:1.15;overflow:hidden;text-overflow:ellipsis}
#play-round span{display:block;font-size:calc(var(--b)*.27);line-height:1.2;overflow:hidden;text-overflow:ellipsis}
#play-round em{font-style:normal;font-weight:bold;font-size:calc(var(--b)*.52);min-width:1.5em;text-align:center;margin-left:10px;color:#b8363e}
#play-round em.soon{animation:playBeat 1s ease-in-out infinite}
#play-round>div{flex:1 1 auto;min-width:0;overflow:hidden}#play-round i{display:flex;flex:none;margin-left:10px}#play-round i svg{width:calc(var(--b)*.5);height:calc(var(--b)*.5);min-width:24px;min-height:24px;margin-left:-3px}
#play-again{position:absolute;left:50%;top:var(--y);margin-left:calc(var(--b)*-2);width:calc(var(--b)*4);height:calc(var(--b)*1.06);display:flex;align-items:center;justify-content:center;pointer-events:auto;border-radius:99px;border:3px solid #3b7a35;background:linear-gradient(#c9f29b,#8fd763);box-shadow:0 4px 0 #35702f,0 8px 14px #4a1e1a33;color:#24491f;font-size:calc(var(--b)*.42);font-weight:bold;white-space:nowrap;padding:0;animation:playHop 1.1s ease-in-out infinite}
#play-again[hidden]{display:none}#play-again svg{width:calc(var(--b)*.86);height:calc(var(--b)*.86);margin-right:.35em}#hud.encore #room{display:none!important}
/* «Играю!» for whoever has something else on the yellow button just now, see round(). */
#play-join{pointer-events:auto;margin:0 -6px 0 10px;padding:0 14px;min-height:44px;border-radius:22px;border:3px solid #a4603d;background:linear-gradient(#ffeb89,#ffc34e);color:#6b2f22;font-size:18px;font-weight:bold;animation:playHop 1.1s ease-in-out infinite}#play-round.ask i{display:none}
#play-quit{pointer-events:auto;width:34px;height:34px;min-width:34px;min-height:34px;margin:0 -8px 0 8px;font-size:22px;line-height:1;border-radius:50%;background:#fffdf2;border:2px solid #a4603d;color:#7a3a28;padding:0}
@keyframes playBeat{0%,100%{transform:none}50%{transform:scale(1.24)}}
#hud.rounding #room,#hud.rounding #chores,#hud.rounding #friends,#hud.rounding #counter,#hud.rounding #fetch,#hud.rounding #tricks{display:none!important}
#play-count{position:absolute;left:0;right:0;top:36%;text-align:center;font-weight:bold;font-size:calc(var(--b)*2.2);line-height:1;color:#fff6cf;-webkit-text-stroke:3px #7a3a28;text-shadow:0 6px 0 #7a3a2866;pointer-events:none;animation:playCount .9s ease-out both}
@keyframes playCount{0%{transform:scale(.3);opacity:0}22%{transform:scale(1.15);opacity:1}70%{transform:none;opacity:1}100%{transform:scale(.86);opacity:0}}
#play-gauge{position:absolute;left:50%;bottom:calc(6% + 1.36 * var(--b));width:46%;max-width:340px;height:calc(var(--b)*.62);min-height:30px;margin-left:-23%;transform:none;pointer-events:none;border:3px solid #a4603d;border-radius:99px;background:#fff5dc;box-shadow:0 4px 0 #a4603d,0 8px 14px #4a1e1a33}
#play-gauge[hidden]{display:none}
#play-gauge p{position:absolute;left:6px;right:6px;top:5px;bottom:5px;margin:0;border-radius:99px;overflow:hidden;background:#ffd9a3}
#play-gauge p u{position:absolute;top:0;bottom:0;background:#7fd06a;border-radius:8px}
#play-gauge p u.warm{background:#ffb347;border-radius:0}#play-gauge p u.hot{background:#ec5a4f;border-radius:0}#play-gauge p u.good{z-index:1}
#play-gauge.warm{border-color:#d9731b}#play-gauge.hot{border-color:#c0322b}#play-gauge.hot i svg{animation:playShake .18s linear infinite}@keyframes playShake{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
#play-gauge p s{position:absolute;top:0;bottom:0;left:0;background:#ff9a3d66}
#play-gauge i{position:absolute;top:50%;left:0;width:calc(var(--b)*.86);height:calc(var(--b)*.86);min-width:42px;min-height:42px;margin:calc(var(--b)*-.43) 0 0 calc(var(--b)*-.43);will-change:transform}
#play-gauge i svg{width:100%;height:100%}
#play-gauge.good i svg{animation:playBeat .5s ease-in-out infinite}
/* Two to four big round buttons in a row, see pads(). They have the place of the scale. */
#play-pads{position:absolute;left:50%;bottom:calc(6% + .16 * var(--b));transform:translateX(-50%);display:flex;pointer-events:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
#play-pads[hidden]{display:none}
#hud #play-pads button{position:relative;pointer-events:auto;flex:none;width:calc(var(--b)*1.7);height:calc(var(--b)*1.7);min-width:0;min-height:0;margin:0 calc(var(--b)*.11);padding:0;border-radius:50%;border:4px solid #a4603d;background:#fff5dc;color:#6b2f22;box-shadow:0 5px 0 #a4603d,0 9px 16px #4a1e1a40;transition:transform .07s linear;touch-action:none}
#hud #play-pads.four button{width:calc(var(--b)*1.42);height:calc(var(--b)*1.42);margin:0 calc(var(--b)*.07)}
#play-pads button svg{position:absolute;left:14%;top:14%;width:72%;height:72%;pointer-events:none}
#play-pads button kbd{display:none}
#hud #play-pads button.lit{transform:scale(1.13);border-color:#ff9d00;box-shadow:0 0 0 5px #ffe27a,0 5px 0 5px #d9821b,0 10px 22px #ff9d0080}
#hud #play-pads button.good{border-color:#4d9a3a;box-shadow:0 0 0 5px #a6e88f,0 5px 0 5px #4d9a3a}#hud #play-pads button.bad{border-color:#c0322b;animation:playShake .12s linear 3}
#hud #play-pads button.dim{opacity:.5}
#hud #play-pads button.down{transform:translateY(4px) scale(.96);box-shadow:0 1px 0 #a4603d}
/* Whoever sits before a computer sees which keys do the same. */
@media(hover:hover) and (pointer:fine){#play-pads button kbd{display:block;position:absolute;left:50%;bottom:-8px;transform:translateX(-50%);min-width:24px;height:22px;padding:0 5px;border-radius:7px;background:#a4603d;color:#fff;font:bold 14px/22px sans-serif}}
#play-medal{position:absolute;left:0;right:0;top:20%;margin:0 auto;width:420px;width:min(420px,84vw);width:-moz-fit-content;width:fit-content;max-width:86vw;display:flex;align-items:center;pointer-events:none;padding:8px 20px 8px 10px;border-radius:32px;background:#fff5dc;border:3px solid #a4603d;box-shadow:0 5px 0 #a4603d,0 10px 20px #4a1e1a40;color:#5f3a30;animation:playIn .45s cubic-bezier(.2,1.6,.5,1) both}
#play-medal[hidden]{display:none}
#play-medal .coin{width:calc(var(--b)*1.5);height:calc(var(--b)*1.5);min-width:66px;min-height:66px;margin-right:12px}
#play-medal b{display:block;font-size:calc(var(--b)*.44);line-height:1.15}#play-medal small{display:block;font-size:calc(var(--b)*.3);opacity:.85}
@keyframes playIn{0%{transform:translateY(-40px) scale(.5);opacity:0}100%{transform:none;opacity:1}}
.coin{position:relative;display:block;flex:none;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6bf,#ffcf4d 45%,#eda425);border:3px solid #a7551c;box-shadow:inset 0 0 0 4px #ffe58a,0 3px 0 #a7551c}
.coin:before,.coin:after{content:"";position:absolute;top:-13%;width:26%;height:34%;background:#e6535a;border:2px solid #8d2c35;z-index:-1}.coin:before{left:14%;transform:rotate(-16deg)}.coin:after{right:14%;transform:rotate(16deg)}
.coin svg{position:absolute;left:15%;top:15%;width:70%;height:70%}
.coin.no{background:#e8dcc6;border-color:#b9a78f;box-shadow:inset 0 0 0 4px #f3ead9}.coin.no svg{opacity:.18}.coin.no:before,.coin.no:after{background:#d3c5ae;border-color:#b9a78f}
#play-medal,#play-medals button{position:relative;z-index:0}#play-medal{position:absolute}
.coin em{position:absolute;right:-10%;bottom:-8%;font-style:normal;font-weight:bold;font-size:14px;line-height:20px;padding:0 6px;border-radius:11px;background:#b8363e;color:#fff;border:2px solid #fff5dc}
#play-window{position:fixed;left:0;top:0;width:100%;height:100%;z-index:3;display:flex;align-items:center;justify-content:center;background:#36223452;padding:12px;box-sizing:border-box}
#play-window[hidden]{display:none}
#play-sheet{position:relative;box-sizing:border-box;width:760px;max-width:96vw;max-height:94vh;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;border-radius:30px;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;padding:16px 18px 18px;text-align:center;color:#5f3a30}
#play-sheet *{touch-action:pan-y}
#play-sheet h2{margin:2px 52px 10px;font-size:28px;line-height:1.1;color:#b8363e}#play-sheet h3{margin:12px 0 6px;font-size:18px;color:#8a5138}
#play-close{position:absolute;right:12px;top:12px;width:44px;height:44px;font-size:26px;line-height:1;border-radius:50%;background:#fffdf2;border:3px solid #a4603d;color:#7a3a28;padding:0;z-index:1}
#play-cards{display:flex;flex-wrap:wrap;justify-content:center;margin:-5px}
#play-cards button{position:relative;-webkit-flex:none;flex:none;box-sizing:border-box;width:132px;min-height:132px;margin:5px;padding:8px 6px 9px;border-radius:22px;border:3px solid #c98a55;background:#fffdf2;box-shadow:0 4px 0 #c98a55;color:#5f3a30;font-size:16px;line-height:1.1;font-weight:bold;white-space:normal;display:block}
#play-cards button.all{border-color:#3b7a35;box-shadow:0 4px 0 #3b7a35;background:#eefbdc}
#play-cards button.off{opacity:.45}
#play-cards h3{width:100%;margin:10px 0 2px;display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1.1;color:#8a5138}#play-cards h3:first-child{margin-top:0}
#play-cards h3 svg{width:32px;height:32px;margin-right:-5px}#play-cards h3 span{margin-left:12px}
/* Somebody plays this just now: his face, in the colour of the friends, and the card calls. */
#play-cards button.mate{border-color:#2f8f80;background:#d9f1ea;box-shadow:0 4px 0 #1f6f63;animation:playHop 1.3s ease-in-out infinite}
#play-cards button u{position:absolute;right:-6px;top:-10px;display:flex;text-decoration:none}#play-cards button u svg{width:40px;height:40px;margin-left:-13px;padding:3px;border-radius:50%;background:#eafff8;border:2.5px solid #2f8f80;box-sizing:border-box}
/* Behind a door of the calendar: grey, with a lock and its day. */
#play-cards button.later{width:112px;min-height:112px;font-size:14px;background:#ece8e2;border-color:#a9a29a;box-shadow:0 4px 0 #a9a29a;color:#6d6660}#play-cards button.later>svg{width:58px;height:58px;filter:grayscale(1);opacity:.55}
#play-cards button.later small{display:block;margin:5px auto 0;padding:2px 4px 3px;border-radius:9px;background:#6d6660;color:#fff;font-size:12px;line-height:15px}#play-cards button.later.next small{background:#b0540a}
#play-cards button.later s{position:absolute;right:-6px;top:-8px;width:34px;height:34px}#play-cards button.later s svg{width:100%;height:100%}#play-cards button.later.no s{animation:playShake .12s linear 4}
#play-cards h3.new{color:#b8363e}#play-cards button.fresh{border-color:#e0607a;box-shadow:0 4px 0 #c0455f;background:#fff0f2}#play-cards button.fresh:after{content:"Новое!";position:absolute;left:-7px;top:-9px;padding:0 8px;border-radius:10px;background:#d63c46;color:#fff;font-size:13px;line-height:21px;transform:rotate(-7deg)}
#play-word{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);max-width:84vw;padding:12px 22px;border-radius:26px;background:#432c32ee;color:#fff9db;font-size:19px;line-height:1.2;text-align:center;pointer-events:none;box-shadow:0 4px 12px #541f2150}#play-word[hidden]{display:none}
/* A «Профи» that is still shut: small, at the very end, with a lock. */
#play-cards button.shut{width:96px;min-height:88px;font-size:13px;opacity:.75;background:#fbf0d2}#play-cards button.shut>svg{width:46px;height:46px;opacity:.6}#play-cards button.shut em{width:30px;height:30px}#play-cards button.shut s{position:absolute;right:-6px;top:-8px;width:32px;height:32px}#play-cards button.shut s svg{width:100%;height:100%}
#play-cards button>svg{display:block;width:76px;height:76px;margin:0 auto 5px}
#play-cards button i{position:absolute;right:-7px;top:-7px;width:38px;height:38px;border-radius:50%;background:#fffdf2;border:2px solid #a4603d}#play-cards button i svg{width:80%;height:80%;margin:10%}
#play-cards button em{position:absolute;left:-7px;top:-7px;width:36px;height:36px}#play-cards button em svg{width:100%;height:100%}#play-cards button em.ticket{top:-10px}#play-cards button em+em.ticket{left:26px}#play-cards button.pro{border-color:#b0791b;box-shadow:0 4px 0 #b0791b;background:#fff3c4}
#play-tickets{position:absolute;left:12px;top:12px;height:44px;padding:0 5px 0 6px;border-radius:22px;border:3px solid #a4603d;background:#fffdf2;display:flex;align-items:center;font-size:20px;font-weight:bold;color:#7a3a28}#play-tickets svg{width:34px;height:34px;margin-right:4px}#play-tickets i{font-style:normal;width:28px;height:28px;line-height:26px;margin-left:7px;border-radius:50%;background:#8fd763;color:#24491f;font-size:22px;text-align:center}
#play-ask{text-align:center;padding:4px 4px 12px}#play-ask>svg{width:112px;height:112px;display:block;margin:0 auto 6px}#play-ask p{font-size:21px;line-height:1.2;margin:4px 0 14px;color:#5f3a30}#play-ask button{display:inline-block;min-height:56px;min-width:150px;margin:5px;padding:0 22px;border-radius:28px;border:3px solid #a4603d;background:#fffdf2;color:#7a3a28;font-size:20px;font-weight:bold}#play-ask button.yes{background:linear-gradient(#c9f29b,#8fd763);border-color:#3b7a35;color:#24491f}
#play-medals{display:flex;flex-wrap:wrap;justify-content:center;margin:-4px}
#play-medals button{width:104px;margin:4px;padding:8px 2px 4px;background:none;border:0;box-shadow:none;color:#5f3a30;font-size:13px;line-height:1.1;white-space:normal;display:block}
#play-medals .coin{width:62px;height:62px;margin:0 auto 6px}
#play-tabs{display:flex;justify-content:center;margin:0 0 10px}#play-tabs button{min-height:44px;padding:0 18px;margin:0 4px;border-radius:22px;border:3px solid #a4603d;background:#fffdf2;color:#7a3a28;font-size:17px;font-weight:bold}#play-tabs button.on{background:linear-gradient(#ffeb89,#ffc34e)}
#play-awards{position:absolute;left:0;right:0;top:calc(var(--y) + 1.25*var(--b));margin:0 auto;width:560px;max-width:92vw;pointer-events:none;display:flex;flex-wrap:wrap;justify-content:center;animation:playIn .5s cubic-bezier(.2,1.6,.5,1) both}
#play-awards[hidden]{display:none}
#play-awards div{width:124px;margin:5px;padding:8px 6px;border-radius:22px;background:#fff5dc;border:3px solid #a4603d;box-shadow:0 4px 0 #a4603d,0 8px 16px #4a1e1a33;color:#5f3a30;text-align:center;font-size:16px;line-height:1.12;font-weight:bold}
#play-awards div.me{background:#fff0b3}#play-awards svg{width:62px;height:62px;display:block;margin:0 auto 4px}#play-awards small{display:block;font-weight:normal;font-size:13px;margin-bottom:2px}
@media(max-width:540px) and (orientation:portrait){
 #play-round{top:calc(var(--y) + 1.24 * var(--b));left:var(--x);right:calc(var(--x) + 1.16 * var(--b));transform:none;max-width:none;padding-right:8px}#play-round span{white-space:normal;font-size:13px;line-height:1.1}#play-round b{font-size:15px;white-space:normal;line-height:1.08}#play-round>svg{width:38px;height:38px;min-width:38px;min-height:38px;margin-right:5px}#play-round em{margin-left:5px;font-size:24px}#play-round i{margin-left:9px}#play-round i svg{min-width:20px;min-height:20px;width:20px;height:20px;margin-left:-5px}#play-quit{margin:0 -4px 0 4px}
 /* Who plays is seen while they gather, and later on the right: then the name of the game needs the room. */
 #play-round.going i{display:none}
 #play-again{top:calc(var(--y) + 1.24*var(--b))}
 #play-gauge{bottom:calc(6% + 4.55 * var(--b));width:56%;margin-left:-28%}
 #play-sheet.paid h2{margin:50px 6px 8px}
 #play-awards{top:25%}#play-medal{top:28.5%}
 /* Three in a row on every phone. */
 #play-cards{margin:-4px}#play-cards button{width:calc(33.33% - 8px);max-width:112px;margin:4px;min-height:108px;font-size:14px}#play-cards button>svg{width:60px;height:60px}#play-cards button.later{width:calc(33.33% - 8px);min-height:100px;font-size:13px}#play-cards button.later>svg{width:46px;height:46px}#play-word{width:84vw;font-size:17px}#play-cards button.shut{width:80px;min-height:78px;font-size:12px}#play-cards button.shut>svg{width:38px;height:38px}#play-cards h3{font-size:16px;margin-top:8px}#play-cards h3 svg{width:27px;height:27px}#play-sheet{padding:14px 8px}#play-sheet h2{font-size:23px}
 #play-medals button{width:86px}#play-awards div{width:104px;font-size:14px}
}
@media(max-width:350px) and (orientation:portrait){#play-cards button{font-size:12.500px;padding-left:2px;padding-right:2px}#play-cards button>svg{width:52px;height:52px}#play-sheet h2{font-size:18px}}
@media(max-height:580px) and (min-aspect-ratio:1/1){
 #play-gauge{bottom:16px;width:34%;margin-left:-17%}
 #play-pads{bottom:14px}
 #play-round{max-width:44vw}#play-round span{white-space:normal;font-size:12px;line-height:1.05;max-height:2.1em}#play-round b{font-size:15px}#play-awards{top:calc(var(--y) + 1.12*var(--b))}#play-awards div{width:112px;margin:3px;padding:4px 6px;font-size:14px}#play-awards svg{width:44px;height:44px;margin-bottom:1px}
 #play-cards button{width:112px;min-height:100px;font-size:14px}#play-cards button>svg{width:52px;height:52px}#play-cards button.later{width:100px;min-height:96px;font-size:13px}#play-cards button.later>svg{width:44px;height:44px}#play-cards button.shut{width:84px;min-height:78px;font-size:12px}#play-cards button.shut>svg{width:38px;height:38px}#play-cards h3{font-size:16px;margin-top:6px}#play-cards h3 svg{width:26px;height:26px}#play-sheet h2{font-size:22px;margin-bottom:6px}
 /* Low and wide: in the middle it would lie right over his face, just when one wants to see it. */
 #play-medal{top:23%;left:calc(var(--x) + .2 * var(--b));right:auto;margin:0;padding:5px 14px 5px 7px}#play-medal .coin{width:50px;height:50px;min-width:50px;min-height:50px;margin-right:9px}
}
/* The words have the place of the buttons, so they go up. */
#hud.padding #tip{bottom:auto!important;top:22%}
/* A narrow screen: above the stick and the arrow, and the yellow button over them all. */
@media(max-width:800px) and (orientation:portrait){#play-pads{bottom:calc(6% + 2.72 * var(--b))}#hud.padding #yard-act,#hud.padding #yard-prank{bottom:calc(6% + 4.62 * var(--b))!important}}
@media(prefers-reduced-motion:reduce){#play-open.new,#play-again,#play-cards button.mate,#play-round em.soon,#play-gauge.good i svg,#play-pads button,#play-medal,#play-awards,#play-count{animation:none!important}}`;
export const playIcons=`<symbol id="pro-icon" viewBox="0 0 64 64"><path d="M32 5l8 17 19 2.500-14 13 3.700 19L32 47.500 15.300 56.500 19 37.500 5 24.500 24 22z" fill="#ffd23f" stroke="#8a4b12" stroke-width="3.500" stroke-linejoin="round"/><path d="M32 14l5 11" stroke="#fff6cf" stroke-width="4" stroke-linecap="round"/></symbol><symbol id="ticket-icon" viewBox="0 0 64 64"><g transform="rotate(-14 32 32)" stroke="#7a3a28" stroke-width="3" stroke-linejoin="round"><path d="M6 18h52v9a5 5 0 0 0 0 10v9H6v-9a5 5 0 0 0 0-10z" fill="#ff9d8a"/><path d="M42 19v26" stroke-dasharray="4 4" fill="none"/><path d="M24 40c-6-4-8-7-6.500-10 1.500-2.500 5-2 6.500.800 1.500-2.800 5-3.300 6.500-.800 1.500 3-.500 6-6.500 10z" fill="#fff6cf" stroke-width="2"/></g></symbol><symbol id="play-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="32" cy="33" r="25" fill="#fff"/><path fill="#ff7a6b" d="M32 33 24 9.300A25 25 0 0 1 40 9.300Z"/><path fill="#58cabb" d="M32 33 52 18A25 25 0 0 1 56.800 36Z"/><path fill="#ffcf4d" d="M32 33 50 50.300A25 25 0 0 1 33 58Z"/><path fill="#8fb6ff" d="M32 33 17 53A25 25 0 0 1 7.500 38Z"/><path fill="#c79bf0" d="M32 33 8 26A25 25 0 0 1 17 13Z"/><circle cx="32" cy="33" r="6.500" fill="#fff5dc"/></g></symbol>`;
const faces={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'},names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};

// The cards in the order of the window: [[head,cards],…]. What a friend plays this very moment comes first: one tap
// and one is with him. With friends the games for everybody follow, alone those one plays by oneself. In each part the
// quick and easy ones stand before the others. What cannot be begun just now goes down, a «Профи» that is still
// shut to the end. The way out (`out`) is the last one.
const easy=['sleigh','bike','swing','spin','bells','hoop','hunt','cats','climb','gym','hunt-crumbs','slip',
  'bunk','shelf','cinema','hall-umbrella','blocks-tower','blocks-robot','hall-bed','strings','tunes','speaker','flat:toys','lessons',
  'round:hide','round:tag','round:seek','round:battle','round:kids','round:worm','round:potato','round:statue','round:marks','round:sums'];
// What the calendar has just opened (`fresh`) stands above all that, what is still shut (`later`) below it, grey,
// also below the way out: that one can be pressed.
export function arrange(cards,company=false,later=[]){
  const at=c=>{const i=easy.indexOf(c.id);return i<0?easy.length:i},put=list=>list.map((c,i)=>({c,i,n:(c.off?1e3:0)+at(c)})).sort((a,b)=>a.n-b.n||a.i-b.i).map(q=>q.c);
  const mates=cards.filter(c=>c.mates&&c.mates.length),fresh=cards.filter(c=>c.fresh&&mates.indexOf(c)<0),rest=cards.filter(c=>mates.indexOf(c)<0&&fresh.indexOf(c)<0&&!c.out),shut=rest.filter(c=>c.pro&&c.off),open=rest.filter(c=>shut.indexOf(c)<0);
  const all=['all',put(open.filter(c=>c.all))],own=['own',put(open.filter(c=>!c.all))];
  return [['mates',mates],['new',put(fresh)]].concat(company?[all,own]:[own,all],[['shut',shut],['out',cards.filter(c=>c.out&&mates.indexOf(c)<0)],['later',later]]).filter(q=>q[1].length)
}
// `hud` is where the buttons live, `tap()` the sound of a finger.
export function makePlayUI({hud,tap=()=>{},open=()=>{}}){
  const $=id=>document.getElementById(id);
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+playIcons+'</defs></svg>');
  const known=id=>document.getElementById(id+'-icon')?id+'-icon':document.getElementById(id)?id:'heart-icon';
  const use=(id,cls)=>`<svg viewBox="0 0 64 64" aria-hidden="true"${cls?' class="'+cls+'"':''}><use href="#${id}" xlink:href="#${id}"/></svg>`;
  const make=(tag,id,html='',at=hud)=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;e.hidden=true;at.appendChild(e);return e};
  const button=make('button','play-open',use('play-icon'));button.insertAdjacentHTML('beforeend','<small>Игры</small>');button.className='round';button.setAttribute('aria-label','Во что поиграем?');button.title='Во что поиграем? (G)';
  const banner=make('div','play-round',use('play-icon')+'<div><b></b><span></span></div><i></i><em></em><button id="play-quit" aria-label="Больше не играть">×</button><button id="play-join">Играю!</button>');
  const gauge=make('div','play-gauge','<p><s></s></p><i>'+use('paw')+'</i>'),pads=make('div','play-pads'),medal=make('div','play-medal'),awards=make('div','play-awards');
  const more=make('button','play-again',use('play-icon')+'<span>Ещё раз!</span>');
  const window_=make('div','play-window','<section id="play-sheet" role="dialog" aria-modal="true" aria-label="Во что поиграем?"></section>',document.body);
  let last={},quit=null,timer=0,queue=[],shown=null,count=null,later=0;
  const set=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};
  // ---- The big round buttons
  const arrows={ArrowLeft:'←',ArrowUp:'↑',ArrowDown:'↓',ArrowRight:'→'},rows={2:['ArrowLeft','ArrowRight'],3:['ArrowLeft','ArrowUp','ArrowRight'],4:['ArrowLeft','ArrowUp','ArrowDown','ArrowRight']},keysOf=n=>(rows[n]||[]).map(c=>[arrows[c],c]);
  let board=null,touched=-1e4;const under={},now=()=>performance.now();
  function strike(i,by){if(!board||!board.list[i]||under[i])return;under[i]={by,at:now()};pads.children[i].classList.add('down');last['pad'+i]=null;board.down(+i)}
  function lift(i){const q=under[i];if(!q)return;delete under[i];if(pads.children[i])pads.children[i].classList.remove('down');last['pad'+i]=null;if(board&&board.up)board.up(+i,(now()-q.at)/1000)}
  function letGo(){for(const i in under)lift(i)}
  const padAt=t=>t&&t.closest?Array.from(pads.children).indexOf(t.closest('#play-pads button')):-1;
  pads.addEventListener('touchstart',e=>{touched=now();for(const t of Array.from(e.changedTouches)){const i=padAt(t.target);if(i>=0)strike(i,'t'+t.identifier)}if(e.cancelable)e.preventDefault()},{passive:false});
  pads.addEventListener('mousedown',e=>{const i=padAt(e.target);if(i>=0&&now()-touched>900){e.preventDefault();strike(i,'mouse')}});
  for(const n of ['touchend','touchcancel'])window.addEventListener(n,e=>{for(const t of Array.from(e.changedTouches))for(const i in under)if(under[i].by==='t'+t.identifier)lift(i)},{capture:true,passive:true});
  window.addEventListener('mouseup',()=>{for(const i in under)if(under[i].by==='mouse')lift(i)});window.addEventListener('blur',letGo);
  let encore=null;more.onclick=()=>{const f=encore;if(f){tap();f()}};
  button.onclick=()=>{tap();open()};
  $('play-quit').onclick=()=>{tap();if(quit)quit()};
  let come=null;$('play-join').onclick=()=>{tap();if(come)come()};$('play-join').style.display='none';
  // Not the second one of two quick taps on «Игры»: it falls beside the window that the first one has opened.
  let since=0;window_.addEventListener('click',e=>{if(e.target===window_&&Date.now()-since>600)hide()});
  function hide(){window_.hidden=true;hush()}
  // A word over the window, for what lies in it and cannot be begun: below, or above if it would lie on that very card.
  const talk=make('div','play-word','',window_);talk.setAttribute('role','status');let silent=0;
  function hush(){clearTimeout(silent);talk.hidden=true}
  function word(text,by){hush();const low=by.getBoundingClientRect().bottom>window.innerHeight*.72;talk.style.top=low?'7%':'';talk.style.bottom=low?'auto':'';talk.textContent=text;talk.hidden=false;silent=setTimeout(hush,3200)}
  // One word at a time, a medal may have to wait for another one.
  function next(){
    clearTimeout(timer);const q=shown=queue.shift()||null;if(!q){medal.hidden=true;return}
    medal.innerHTML='<span class="coin">'+use(known(q.icon))+'</span><div><b></b><small></small></div>';
    medal.querySelector('b').textContent=q.name;medal.querySelector('small').textContent=q.text?q.text:q.first?'Новая медалька!':'Медалька: уже '+q.count;
    medal.hidden=false;medal.style.animation='none';void medal.offsetWidth;medal.style.animation='';timer=setTimeout(next,2700)
  }
  return {
    use:(id)=>use(known(id)),
    button(show){set('button',!!show,v=>{button.hidden=!v})},
    // A game that is new stands behind it.
    news(on){set('news',!!on,v=>{button.classList.toggle('news',v);button.querySelector('small').textContent=v?'Новое!':'Игры';if(v)this.hint()})},
    hint(){button.classList.remove('new');void button.offsetWidth;button.classList.add('new')},
    // {value 0…1, from, to: the green part, icon?, fill?, warm?, hot?}; null: away with it. `warm` orange and
    // `hot` red: [a,b] or a list of such pairs; the green part lies over them.
    gauge(g){
      set('gauge',!!g,v=>{gauge.hidden=!v});if(!g)return;
      const v=Math.max(0,Math.min(1,g.value)),w=gauge.clientWidth||200;
      const parts=[],pairs=q=>!q?[]:Array.isArray(q[0])?q:[q],inside=q=>pairs(q).some(e=>v>=e[0]&&v<=e[1]);
      for(const e of pairs(g.warm))parts.push(['warm',e[0],e[1]]);for(const e of pairs(g.hot))parts.push(['hot',e[0],e[1]]);
      if(g.to>g.from)parts.push(['good',g.from,g.to]);
      set('zone',parts.map(e=>e[0]+e[1].toFixed(3)+' '+e[2].toFixed(3)).join(),()=>{
        // A green part that swims changes all the time: the same strips are only moved.
        const p=gauge.querySelector('p'),old=p.querySelectorAll('u');for(let i=parts.length;i<old.length;i++)p.removeChild(old[i]);
        parts.forEach((e,i)=>{const u=old[i]||p.appendChild(document.createElement('u'));u.className=e[0];u.style.left=e[1]*100+'%';u.style.width=Math.max(0,e[2]-e[1])*100+'%'})
      });
      const good=v>=g.from&&v<=g.to,hot=!good&&inside(g.hot);
      set('hot',hot,on=>gauge.classList.toggle('hot',on));set('warm',!good&&!hot&&inside(g.warm),on=>gauge.classList.toggle('warm',on));
      set('mark',g.icon||'paw',id=>pointIcon(gauge.querySelector('i use'),known(id)));
      set('fill',g.fill?Math.round(v*100):0,n=>{gauge.querySelector('s').style.width=n+'%'});
      gauge.querySelector('i').style.transform='translateX('+Math.round(v*w)+'px)';
      set('good',good,on=>gauge.classList.toggle('good',on))
    },
    // {list:[{id,icon,label,color?,lit?,mark?,dim?}] two to four of them, down(i), up?(i,seconds)}, or null. A finger is heard
    // the moment it comes down, several at once too; so are the keys 1-4 and the arrows. `lit` glows, `mark` is 'good' or 'bad'.
    pads(p){
      const list=p?p.list:[],sign=list.map(q=>q.id+'|'+q.icon+'|'+(q.color||'')).join();
      if(last.pads!==sign){
        last.pads=sign;letGo();pads.hidden=!list.length;hud.classList.toggle('padding',!!list.length);pads.className=list.length>3?'four':'';pads.innerHTML='';
        list.forEach((q,i)=>{const b=document.createElement('button');b.type='button';b.innerHTML=use(known(q.icon))+'<kbd>'+(keysOf(list.length)[i]||[''])[0]+'</kbd>';if(q.color)b.style.background=q.color;b.setAttribute('aria-label',q.label||'');pads.appendChild(b);last['pad'+i]=''})
      }
      board=p||null;
      list.forEach((q,i)=>set('pad'+i,(q.lit?'lit ':'')+(q.mark?q.mark+' ':'')+(q.dim?'dim ':'')+(under[i]?'down':''),c=>{pads.children[i].className=c}))
    },
    // A key goes down or up: true, it was mine.
    padKey(code,down,again){
      const n=board?board.list.length:0,i=n?keysOf(n).findIndex((k,i)=>k[1]===code||code==='Digit'+(i+1)):-1;
      if(!down){for(const j in under)if(under[j]&&under[j].by===code){lift(j);return true}return false}
      if(i<0)return false;if(!again)strike(i,code);return true
    },
    // view() of rounds.js, or null.
    // `onJoin`: there is no other «Играю!» on the page just now, so the banner has one.
    round(v,onQuit,onJoin=null){
      quit=onQuit;come=v&&v.call?onJoin:null;
      set('rounding',!!v&&(v.in||v.call),on=>hud.classList.toggle('rounding',on));
      set('round',v&&(v.in||v.call)?v.id+v.key:'',k=>{banner.hidden=!k;if(k)pointIcon(banner.querySelector('use'),known(v.icon))});
      if(!v||!v.in&&!v.call)return;
      const wait=v.key==='gather',end=v.key==='end';set('going',!wait&&!end,on=>banner.classList.toggle('going',on));
      set('title',v.title,t=>{banner.querySelector('b').textContent=t});
      set('text',end?'Молодцы!':v.text||(wait?v.in?v.words:'Играем вместе?':v.words),t=>{banner.querySelector('span').textContent=t});
      set('crew',v.players.join()+'|'+v.live.join(),()=>{banner.querySelector('i').innerHTML=v.players.map(h=>use(faces[h])).join('')});
      const n=Math.ceil(v.left),e=banner.querySelector('em');
      set('left',end||v.len>900?'':String(n),t=>{e.textContent=t;e.className=n<6&&t?'soon':''});
      set('ask',!!come,on=>{$('play-join').style.display=on?'':'none';banner.classList.toggle('ask',on)});
      set('cross',v.in&&!end,on=>{$('play-quit').style.display=on?'':'none'})
    },
    // Played to its end: once more with one finger, where the banner has been. `card`: that of the round, or null.
    again(card,go){encore=go;set('again',card?card.icon:'',icon=>{more.hidden=!icon;hud.classList.toggle('encore',!!icon);if(icon)pointIcon(more.querySelector('use'),known(icon))})},
    // «3, 2, 1» in the middle of the picture.
    count(text){
      if(count)count.remove();clearTimeout(later);count=null;if(!text)return;
      count=document.createElement('div');count.id='play-count';count.textContent=text;count.setAttribute('aria-hidden','true');hud.appendChild(count);later=setTimeout(()=>{if(count)count.remove();count=null},950)
    },
    awards(list,me){
      clearTimeout(awards.timer);awards.hidden=!list||!list.length;if(awards.hidden){if(queue.length&&medal.hidden)next();return}
      awards.innerHTML=list.map(q=>'<div'+(q.hero===me?' class="me"':'')+'>'+use(faces[q.hero])+'<small>'+names[q.hero]+'</small><span></span></div>').join('');
      list.forEach((q,i)=>{awards.children[i].querySelector('span').textContent=q.title});
      awards.style.animation='none';void awards.offsetWidth;awards.style.animation='';awards.timer=setTimeout(()=>{awards.hidden=true;if(queue.length&&medal.hidden)next()},6200);
      // They share one place: a medal comes after them, also the one that has only just flown in.
      if(!medal.hidden){clearTimeout(timer);medal.hidden=true;if(shown)queue.unshift(shown)}
    },
    medal(m){queue.push(m);if(queue.length>3)queue.shift();if(medal.hidden&&awards.hidden)next()},
    // list: [{id,title,icon,all,off,who,pro,ticket,mates:[{hero,name}]}], pick(id), medals: list() of medals.js,
    // told(hint), tickets: those of tickets.js. `company`: there are other players, `place`: where all this is, `me`: my hero.
    window(list,{pick,medals,told,tickets,later=[],company=false,place='Во дворе',me=''}){
      const sheet=$('play-sheet');
      const page=tab=>{
        sheet.innerHTML='<button id="play-close" aria-label="Закрыть">×</button><h2></h2><div id="play-tabs"><button class="'+(tab?'':'on')+'">Игры</button><button class="'+(tab?'on':'')+'">Медальки</button></div><div id="'+(tab?'play-medals':'play-cards')+'"></div>';
        sheet.scrollTop=0;sheet.querySelector('h2').textContent=tab?'Мои медальки':'Во что поиграем?';$('play-close').onclick=()=>{tap();hide()};
        const [a,b]=Array.from($('play-tabs').children);a.onclick=()=>{tap();page(0)};b.onclick=()=>{tap();page(1)};
        const box=sheet.lastChild,paid=!!(tickets&&tickets.ready&&tickets.rules().on&&(!tickets.known||tickets.known()));sheet.className=paid?'paid':'';
        if(paid){const n=document.createElement('button');n.id='play-tickets';n.onclick=()=>{tap();hide();if(tickets.more)tickets.more()};n.innerHTML=use('ticket-icon')+'<span></span>';n.lastChild.textContent=tickets.count();n.insertAdjacentHTML('beforeend','<i>+</i>');n.setAttribute('aria-label','Билетов: '+tickets.count()+'. Заработать ещё');sheet.appendChild(n)}
        if(tab){
          // What one has got stands first.
          const all=medals(),got=all.filter(m=>m.count),n=got.length;if(n)sheet.querySelector('h2').textContent='Мои медальки: '+n;
          got.concat(all.filter(m=>!m.count)).forEach(m=>{const q=document.createElement('button');q.innerHTML='<span class="coin'+(m.count?'':' no')+'">'+use(known(m.icon))+(m.count>1?'<em>'+m.count+'</em>':'')+'</span><span></span>';q.lastChild.textContent=m.name;q.setAttribute('aria-label',m.name+'. '+m.hint);q.onclick=()=>{tap();told(m)};box.appendChild(q)})
        }else for(const [part,cards] of arrange(list,company,later)){
          const mate=part==='mates',shut=part==='shut',soon=part==='later',pals=mate?cards.reduce((l,c)=>l.concat(c.mates.filter(m=>!l.some(q=>q.hero===m.hero))),[]):[],head=document.createElement('h3');
          head.innerHTML=(mate?pals.map(m=>faces[m.hero]):part==='all'?['girl','dog','cat','red'].map(h=>faces[h]):shut?['pro-icon']:part==='new'?['gift-icon']:soon?['lock-icon']:['paw']).map(id=>use(id)).join('')+'<span></span>';
          head.lastChild.textContent=mate?pals.map(m=>m.name).join(' и ')+(pals.length>1?' играют!':' играет!'):part==='all'?'Все вместе':shut?'Профи: пока закрыто':part==='new'?'Новое!':soon?'Скоро откроется':place;if(part==='new')head.className='new';if(part!=='out')box.appendChild(head);
          if(soon){
            for(const g of cards){
              const q=document.createElement('button');q.className='later'+(g.when==='завтра'?' next':'');q.innerHTML=use(known(g.icon))+'<s>'+use(known('lock'))+'</s><span></span><small></small>';
              q.children[2].textContent=g.title;q.lastChild.textContent=g.when;q.setAttribute('aria-label',g.title+'. Откроется: '+g.when);
              q.onclick=()=>{tap();q.classList.remove('no');void q.offsetWidth;q.classList.add('no');word(sleeps(g.day),q)};box.appendChild(q)
            }
            continue
          }
          for(const g of cards){
            const q=document.createElement('button');q.className=(g.all?'all':'')+(g.pro?' pro':'')+(g.off?' off':'')+(mate?' mate':'')+(shut?' shut':'')+(g.fresh?' fresh':'');
            q.innerHTML=use(known(g.icon))+(mate?'<u>'+g.mates.map(m=>use(faces[m.hero])).join('')+'</u>':g.who&&g.who!==me&&!(g.who==='cat'&&me==='red')?'<i>'+use(faces[g.who])+'</i>':'')+(g.pro?'<em>'+use('pro-icon')+'</em>':'')+(shut?'<s>'+use(known('lock'))+'</s>':'')+(paid&&g.ticket&&tickets.asks(g.ticket)&&!tickets.trials(g.ticket)&&!tickets.left(g.ticket)?'<em class="ticket">'+use('ticket-icon')+'</em>':'')+'<span></span>';
            q.lastChild.textContent=g.title;q.setAttribute('aria-label',g.title+(mate?'. Тут '+g.mates.map(m=>m.name).join(' и '):''));
            q.onclick=()=>{tap();const top=sheet.firstChild;if(pick(g.id)!==false&&sheet.firstChild===top)hide()};box.appendChild(q)
          }
        }
      };
      // Shown first: what is not on the page cannot be scrolled back to its top.
      window_.hidden=false;since=Date.now();page(0);last.window=1;const c=$('play-close');if(c)c.focus({preventScroll:true})
    },
    // A question with one picture: yes or no. No tickets left: «Решим пять примеров?»
    ask({title,text,icon,yes='Давай!',no='Потом',then=()=>{}}){
      const sheet=$('play-sheet');sheet.className='';sheet.innerHTML='<div id="play-ask"><h2></h2>'+use(known(icon))+'<p></p><button class="no"></button><button class="yes"></button></div>';
      sheet.querySelector('h2').textContent=title;sheet.querySelector('p').textContent=text;
      const a=sheet.querySelector('.no'),b=sheet.querySelector('.yes');a.textContent=no;b.textContent=yes;
      a.onclick=()=>{tap();hide()};b.onclick=()=>{tap();hide();then()};window_.hidden=false;sheet.scrollTop=0;b.focus({preventScroll:true})
    },
    hide,showing:()=>!window_.hidden,
    clear(){letGo();board=null;pads.innerHTML='';last={};quit=null;queue=[];shown=null;clearTimeout(timer);clearTimeout(awards.timer);hud.classList.remove('rounding','encore','padding');for(const e of [more,button,banner,gauge,pads,medal,awards,window_])e.hidden=true;this.count('')}
  }
}
