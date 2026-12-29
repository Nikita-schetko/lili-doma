import {pupil,games} from './study-rules.js';
import {itemOf,studyIcons,cookies,two,clock,ruler,figure,sticker,stickers} from './study-art.js';
import {drawTickets} from './study-tickets.js';
// The exercise book: five sums, Lili beside them, tickets for it. It lies over the picture wherever one is,
// in the yard and in the flat. `open({why,done,seat,on})`: `done(true)` when tickets have been earned, once.
// `seat`: one sits at the desk, the book stays low and leaves the room above it to be seen, `on(what)` tells
// the desk how it goes ('ask','right','wrong','again','end','close'). No clock and no «wrong»: after a slip
// Lili lays the sum out in cookies and there is another one like it. What comes next decides study-rules.js,
// the tasks are made in study-topics.js, the pictures in study-art.js, the tickets fly in study-tickets.js.
//
// For the page of the grown up: apply(settings) and history(), see study-rules.js for what is in them.
const css=`
#study{position:fixed;left:0;top:0;width:100%;height:100%;z-index:4;display:flex;align-items:center;justify-content:center;background:#36223466;padding:10px;box-sizing:border-box;color:#5f3a30;-webkit-user-select:none;user-select:none;touch-action:manipulation;touch-action:pan-x pan-y}
#study[hidden]{display:none}
body.at-desk #tools{visibility:hidden}#study.seat{align-items:flex-end;background:none}#hud.studying>*:not(#play-medal){visibility:hidden}
#study button{font-family:inherit;color:inherit;cursor:pointer;touch-action:manipulation;touch-action:pan-x pan-y}
#study-book{position:relative;box-sizing:border-box;width:740px;max-width:100%;max-height:100%;margin-top:64px;padding:16px 22px 20px 50px;border-radius:14px 26px 26px 14px;border:3px solid #944b30;background-color:#fffdf4;background-image:linear-gradient(#a9d4ee55 1px,transparent 1px),linear-gradient(90deg,#a9d4ee55 1px,transparent 1px);background-size:24px 24px;box-shadow:0 7px #b66639,0 12px 37px #42211e66;text-align:center}
#study-book:before{content:"";position:absolute;left:36px;top:0;bottom:0;width:2px;background:#f2a0a0}
#study-book:after{content:"";position:absolute;left:-9px;top:20px;bottom:20px;width:20px;background-image:radial-gradient(circle at 10px 11px,#6d4334 0,#6d4334 4px,transparent 5px),linear-gradient(transparent 8px,#c9c3bb 8px,#c9c3bb 14px,transparent 14px);background-size:20px 34px;border-radius:9px}
#study-lili{position:absolute;left:26px;top:-76px;width:108px;height:86px;overflow:hidden;background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
#study-lili>svg{position:absolute;left:0;top:4px;width:108px;height:108px;transform-origin:50% 90%}
#study-lili.hop>svg{animation:studyHop .55s ease-out 2}#study-lili.no>svg{animation:studyTilt 1s ease-in-out}#study-lili.think>svg{animation:studyThink 3.4s ease-in-out infinite}
#study-paws{position:absolute;left:38px;top:-10px;width:84px;height:18px;pointer-events:none;z-index:1}
@keyframes studyHop{0%,100%{transform:none}35%{transform:translateY(-10px) scale(1.04,1.08)}70%{transform:translateY(3px) scale(1.05,.93)}}
@keyframes studyTilt{0%,100%{transform:none}25%,60%{transform:rotate(-16deg)}80%{transform:rotate(9deg)}}
@keyframes studyThink{0%,60%,100%{transform:none}70%,90%{transform:rotate(11deg)}}
#study-say{position:absolute;left:142px;top:-60px;max-width:calc(100% - 270px);padding:9px 16px;border-radius:20px;background:#fff;border:3px solid #a4603d;font-size:19px;line-height:1.15;font-weight:bold;text-align:left}
#study-say:before{content:"";position:absolute;left:-13px;top:14px;border:8px solid transparent;border-right-color:#a4603d;border-left:0}
#study-say:empty{display:none}
#study-close{position:absolute;right:-6px;top:-58px;width:48px;height:48px;font-size:28px;line-height:1;border-radius:50%;background:#fffdf2;border:3px solid #a4603d;color:#7a3a28;padding:0}
#study-purse{position:absolute;right:52px;top:-58px;height:48px;display:flex;align-items:center;padding:0 12px 0 6px;border-radius:24px;background:#fff5dc;border:3px solid #a4603d;box-sizing:border-box;font-size:20px;font-weight:bold}#study-purse svg{width:36px;height:36px;margin-right:4px}
#study-marks{display:flex;justify-content:center;height:40px}#study-marks svg{width:36px;height:36px;margin:0 4px;opacity:.22;filter:grayscale(1)}#study-marks svg.on{opacity:1;filter:none;animation:studyPop .5s ease-out}#study-marks svg.now{opacity:.5;filter:none}
@keyframes studyPop{0%{transform:scale(.2)}60%{transform:scale(1.35)}100%{transform:none}}
#study-ask{min-height:26px;font-size:20px;line-height:1.2;margin:4px 0}#study-ask.words{font-size:22px;font-weight:bold;line-height:1.25}
#study-sum{font-size:56px;line-height:1.15;font-weight:bold;letter-spacing:1px;color:#33507a;margin:4px 0;white-space:nowrap}#study-sum.long{font-size:42px}#study-sum:empty{display:none}
#study-sum i{display:inline-block;font-style:normal;min-width:1.15em;padding:0 .12em;border:3px dashed #e6535a;border-radius:14px;background:#fff3c4;color:#b8363e;line-height:1.05;text-align:center}#study-sum i.set{border-style:solid;border-color:#3b7a35;background:#dff7bd;color:#24491f;animation:studyPop .4s ease-out}
#study-pic{display:flex;justify-content:center;align-items:center;flex-wrap:wrap}#study-pic:empty{display:none}
#study-pic svg.clock{width:196px;height:196px}#study-pic svg.figure{width:300px;height:170px}#study-pic svg.cookies{width:100%;max-width:560px;height:190px}#study-pic svg.ruler{width:100%;max-width:470px;height:130px}
#study-pic div{display:flex;align-items:center;margin:4px 6px;padding:8px 12px;border-radius:20px;background:#eaf6ff;border:3px solid #8fc4e6;font-size:34px;font-weight:bold}#study-pic div svg{width:48px;height:48px;margin:0 2px}#study-pic div span{display:flex;flex-wrap:wrap;max-width:176px;justify-content:center}#study-pic div span svg{width:26px;height:26px;margin:1px}#study-pic div b{margin:0 6px}#study-pic div em{font-style:normal;font-size:26px;color:#b8363e;margin-left:4px}
.blink{animation:studyBlink .7s ease-in-out infinite}@keyframes studyBlink{0%,100%{stroke-width:4}50%{stroke-width:10}}
.come{animation:studyCome .45s cubic-bezier(.2,1.6,.5,1) both}@keyframes studyCome{0%{transform:translateY(-24px);opacity:0}100%{transform:none;opacity:1}}
.gone{animation:studyGone .5s ease-in forwards}@keyframes studyGone{0%{opacity:1}40%{opacity:1;transform:translateY(-3px)}100%{opacity:.1;transform:translateY(8px)}}
#study-lines{font-size:28px;line-height:1.3;font-weight:bold;color:#33507a;min-height:72px}#study-lines:empty{display:none}#study-lines p{margin:0;animation:studyIn .3s ease-out}#study-lines p.last{color:#b8363e;font-size:32px}
@keyframes studyIn{0%{opacity:0;transform:translateX(-20px)}100%{opacity:1;transform:none}}
#study-answers{display:flex;flex-wrap:wrap;justify-content:center;margin:12px -6px 0}
#study-answers button{flex:1 1 0;min-width:118px;height:88px;margin:6px;padding:0 6px;border-radius:26px;border:3px solid #a4603d;box-shadow:0 5px 0 #a4603d;font-size:40px;font-weight:bold;background:#fff3c4;white-space:nowrap}
#study-answers button:nth-child(1){background:#ffd2cb}#study-answers button:nth-child(2){background:#cfe9ff}#study-answers button:nth-child(3){background:#fff0ae}#study-answers button:nth-child(4){background:#d6f3bd}
#study-answers.wide button{font-size:26px}#study-answers button:active{transform:translateY(4px);box-shadow:0 1px 0 #a4603d}
#study-answers button.yes{background:#a5e07c;border-color:#3b7a35;box-shadow:0 5px 0 #3b7a35;animation:studyPop .4s ease-out}#study-answers button.no{background:#e9dccb;border-color:#b9a78f;box-shadow:0 5px 0 #b9a78f;animation:studyNo .4s}#study-answers.set button:not(.yes):not(.no){opacity:.35}
#study-answers button.tip{animation:studyPop .6s ease-in-out 3;border-color:#3b7a35}
#study-answers button.no span{display:inline-block;transform-origin:0 70%;animation:studyHang 1s ease-out .12s both}@keyframes studyHang{0%{transform:none}30%{transform:rotate(68deg)}50%{transform:rotate(30deg)}70%{transform:rotate(58deg)}100%{transform:rotate(46deg)}}
#study-answers button.eaten{position:relative;pointer-events:none;animation:studyBites 1.1s linear both}#study-answers button.eaten svg{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px;animation:jEat .28s ease-in-out infinite}@keyframes studyBites{0%{opacity:1;transform:scale(1.08)}30%{transform:scale(.92,1.05)}60%{opacity:1;transform:scale(.7,.8) rotate(-4deg)}100%{opacity:0;transform:scale(.2)}}
@keyframes studyNo{0%,100%{transform:none}25%,75%{transform:translateX(-7px)}50%{transform:translateX(7px)}}
#study-answers.bark button{flex:0 1 auto;font-size:22px;display:flex;align-items:center;justify-content:center;min-width:0;padding:0 14px}#study-answers.bark .ten svg{width:76px;height:76px}#study-answers.bark .one svg{width:40px;height:40px}#study-answers.bark b{margin-left:4px}#study-answers.bark .undo{background:#fffdf2;min-width:62px;font-size:28px}#study-answers.bark .go{height:88px;min-width:110px}
#study-answers button.go{flex:0 1 auto;min-width:220px;height:70px;font-size:27px;background:linear-gradient(#c9f29b,#8fd763);border-color:#3b7a35;box-shadow:0 5px 0 #3b7a35;color:#24491f}#study-answers button.more{flex:0 1 auto;min-width:180px;height:70px;font-size:24px;background:#fffdf2}
#study-end h2{margin:4px 0 6px;font-size:34px;color:#b8363e}#study-end .won{display:flex;justify-content:center}#study-end .won svg{width:116px;height:116px;margin:0 -8px;animation:studyWin .7s cubic-bezier(.2,1.6,.5,1) both}
@keyframes studyWin{0%{transform:translateY(-140px) rotate(-90deg) scale(.4);opacity:0}100%{transform:none;opacity:1}}
#study-end .won .fresh{width:124px;height:124px;margin:-4px 0 -4px 22px;animation:studySlap .5s 1s cubic-bezier(.3,1.5,.5,1) both}@keyframes studySlap{0%{opacity:0;transform:scale(3) rotate(40deg)}60%{opacity:1;transform:scale(.86) rotate(4deg)}100%{opacity:1;transform:rotate(9deg)}}
#study-album{display:flex;justify-content:center;flex-wrap:wrap;margin:4px 0}#study-album svg{width:46px;height:46px;margin:0 2px}#study-album .wait{opacity:.32;filter:brightness(0)}
#study-end p{font-size:20px;margin:6px 0;font-weight:bold}#study-end .pro{display:flex;justify-content:center;flex-wrap:wrap}#study-end .pro button{margin:5px;padding:8px 14px;border-radius:20px;border:3px solid #b0791b;background:#fff3c4;font-size:18px;font-weight:bold}#study-end .pro svg{width:52px;height:52px;display:block;margin:0 auto 2px}
#study-joke{position:relative;height:104px;overflow:hidden;margin:6px 0;border-radius:20px;background:#dff3ff;border:3px solid #8fc4e6}#study-joke svg{position:absolute;width:84px;height:84px;left:50%;margin-left:-42px;bottom:4px}#study-joke b{position:absolute;right:14px;top:8px;font-size:18px;line-height:1.1;color:#33507a;max-width:38%;text-align:right}
.j-run{animation:jRun 2.4s linear infinite}@keyframes jRun{0%{transform:translateX(-360px)}49%{transform:translateX(360px)}50%{transform:translateX(360px) scaleX(-1)}99%{transform:translateX(-360px) scaleX(-1)}100%{transform:translateX(-360px)}}
.j-late{animation-delay:.38s}.j-roll{animation:jRoll 1.5s ease-in-out infinite}@keyframes jRoll{0%{transform:none}25%{transform:translateX(70px) rotate(180deg)}50%{transform:translateX(140px) rotate(360deg)}75%{transform:translateX(70px) rotate(180deg)}100%{transform:none}}
.j-eat{animation:jEat .5s ease-in-out infinite}@keyframes jEat{0%,100%{transform:none}50%{transform:scale(1.12,.84)}}.j-food{animation:jFood 2.2s ease-in infinite}@keyframes jFood{0%{transform:translate(-230px,-10px) scale(.5)}35%{transform:translate(-60px,-24px) scale(.5)}60%,100%{transform:translate(0,8px) scale(0)}}
.j-hat{animation:jHat 2.4s ease-in-out infinite}@keyframes jHat{0%{transform:translateY(-110px) scale(.6)}30%,80%{transform:translateY(-50px) scale(.62) rotate(-8deg)}90%{transform:translateY(-54px) scale(.62) rotate(14deg)}100%{transform:translateY(-110px) scale(.6)}}
.j-hide{animation:jHide 2.6s ease-in-out infinite}@keyframes jHide{0%,20%,100%{transform:translateY(96px)}45%,70%{transform:none}55%{transform:rotate(-10deg)}62%{transform:rotate(10deg)}}
#study-cat{position:absolute;left:50%;bottom:-6px;width:236px;margin-left:-118px;height:200px;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;animation:studyCat .6s ease-out both;z-index:2}#study-cat svg{width:200px;height:200px}#study-cat b{position:absolute;right:-20px;top:6px;padding:6px 12px;border-radius:18px;background:#fff;border:3px solid #a4603d;font-size:18px;white-space:nowrap}
@keyframes studyCat{0%{transform:translateY(220px)}100%{transform:none}}
#study.seat #study-book{margin-top:0;padding-top:10px;padding-bottom:14px}#study.seat #study-lili,#study.seat #study-paws{display:none}#study.seat #study-say{left:0;max-width:calc(100% - 140px)}#study.seat #study-say:before{display:none}
#study.seat #study-sum{font-size:46px}#study.seat #study-answers button{height:74px}#study.seat #study-pic svg.cookies{height:140px}#study.seat #study-pic svg.clock{width:150px;height:150px}#study.seat #study-pic svg.figure{height:130px}#study.seat #study-marks{height:32px}#study.seat #study-marks svg{width:30px;height:30px}#study.seat.told #study-ask{display:none}#study.seat.told #study-lines{min-height:40px}
@media(max-width:600px){
 #study-book{padding:12px 10px 14px 28px}#study-book:before{left:20px}#study-sum{font-size:40px}#study-sum.long{font-size:28px}#study-ask{font-size:17px}#study-ask.words{font-size:18px}
 #study-say{font-size:15px;left:104px;max-width:calc(100% - 200px);padding:6px 11px;top:-58px}#study-lili{left:2px;width:92px}#study-lili>svg{width:92px;height:92px}#study-paws{left:6px}#study-purse{right:46px;padding-right:8px;font-size:17px;height:42px;top:-54px}#study-purse svg{width:28px;height:28px}#study-close{width:42px;height:42px;top:-54px}
 #study-answers button{flex:1 1 40%;height:74px;font-size:34px}#study-answers.wide button{font-size:21px}#study-answers.bark button{flex:1 1 40%;font-size:18px;padding:0 6px}#study-answers.bark .undo,#study-answers.bark .go{height:58px}#study-answers.bark .ten svg{width:58px;height:58px}#study-lines{font-size:21px}#study-lines p.last{font-size:24px}#study-pic svg.cookies{height:150px}#study-pic svg.clock{width:170px;height:170px}#study-pic div{font-size:26px;padding:6px 8px;margin:3px}#study-pic div svg{width:36px;height:36px}#study-pic div span{max-width:124px}#study-pic div span svg{width:20px;height:20px}
 #study.seat #study-answers button{height:60px;font-size:28px}#study.seat #study-sum{font-size:36px}#study.seat #study-say{max-width:calc(100% - 118px)}#study-end .won svg{width:84px;height:84px}#study-end .won .fresh{width:104px;height:104px;margin-left:12px}#study-album svg{width:33px;height:33px;margin:0 1px}
}
@media(max-width:600px) and (max-height:640px){
 #study-book{margin-top:46px;padding-top:6px;padding-bottom:8px}#study-end h2{font-size:24px;margin:0}#study-end .won svg{width:58px;height:58px}#study-end .won .fresh{width:74px;height:74px}#study-end p{font-size:16px;margin:2px 0}#study-album{margin:0}#study-album svg{width:26px;height:26px}#study-joke{height:70px;margin:3px 0}#study-joke svg{width:58px;height:58px;margin-left:-29px}#study-joke b{font-size:14px}
 #study-end{margin:0}#study-answers{margin-top:4px}#study-answers button.go,#study-answers button.more{flex:1 1 40%;min-width:0;height:54px;font-size:19px}
}
@media(max-height:520px) and (min-aspect-ratio:1/1){
 #study{padding:4px}#study-book{display:flex;flex-wrap:wrap;width:820px;margin-top:50px;padding:6px 12px 8px 46px;align-items:center}#study-marks{width:100%;height:28px}#study-marks svg{width:26px;height:26px}#study-task{flex:1 1 52%;min-width:0}#study-answers{flex:1 1 40%;margin:0}#study-answers button{flex:1 1 40%;min-width:90px;height:66px;margin:4px;font-size:32px}#study-answers.wide button{font-size:20px}
 #study-sum{font-size:38px}#study-sum.long{font-size:26px}#study-ask{font-size:16px}#study-ask.words{font-size:17px}#study-pic svg.clock,#study.seat #study-pic svg.clock{width:138px;height:138px}#study-pic svg.cookies{height:112px}#study-pic svg.figure{height:120px;width:220px}#study-pic svg.ruler{height:90px}#study-pic div{font-size:22px;padding:4px 7px;margin:2px}#study-pic div svg{width:32px;height:32px}#study-pic div span{max-width:100px}#study-pic div span svg{width:16px;height:16px}
 #study-lines{font-size:19px;min-height:0}#study-lines p.last{font-size:21px}#study-lili{top:-54px;height:62px;width:78px}#study-lili>svg{width:78px;height:78px}#study-paws{left:26px;top:-9px}#study-say{top:-46px;font-size:15px;padding:6px 12px;left:118px}#study-close{top:-46px;width:42px;height:42px;right:0}#study-purse{top:-46px;height:42px}#study-end{width:100%}#study-end h2{font-size:22px;margin:0}#study-end .won svg{width:60px;height:60px}#study-end p{font-size:15px;margin:2px}#study-joke{height:72px;margin:2px 0}#study-joke svg{width:60px;height:60px;margin-left:-30px}#study-end+#study-answers{flex-basis:100%}#study-end+#study-answers button{height:46px;font-size:19px}#study-end .won .fresh{width:72px;height:72px;margin-left:12px}#study-album{margin:0}#study-album svg{width:22px;height:22px;margin:0 1px}
 /* At the desk the book lies on the right, whoever learns is seen on the left. */
 #study.seat{justify-content:flex-end}#study.seat #study-book{width:58%;max-width:520px;padding:4px 10px 8px 40px;margin-top:46px}#study.seat #study-task,#study.seat #study-answers{flex:1 1 100%}#study.seat #study-answers button{flex:1 1 20%;min-width:0;height:60px;font-size:27px}#study.seat #study-answers.wide button{flex:1 1 40%;height:46px;font-size:18px}#study.seat #study-answers.bark button{padding:0 6px;font-size:16px}#study.seat #study-answers.bark svg{width:40px;height:40px}#study.seat #study-answers button.go,#study.seat #study-answers button.more{height:48px;min-width:140px;flex:0 1 auto;font-size:19px;padding:0 14px}
 #study.seat #study-pic svg.cookies{height:96px}#study.seat #study-pic svg.clock{width:128px;height:128px}#study.seat.told #study-lines{min-height:26px}#study.seat #study-say{max-width:calc(100% - 128px)}
}
/* Looking over a friend's shoulder. The violet paw is a suggestion, never a mark. */
#study-progress{display:flex;align-items:center;justify-content:center;width:100%}
#study-marks{align-items:center}#study-marks b{font-size:18px;color:#33507a}
#study-readers{display:flex;align-items:center;border:2px solid #83c9c6;border-radius:20px;background:#e1faf6;margin-right:10px;padding:0 4px}
#study-readers:empty{display:none}#study-readers svg{width:29px;height:29px}#study-readers svg:first-child{width:22px;margin-right:4px}
#study.looking #study-book{border-color:#387d83;box-shadow:0 7px #509b9b,0 12px 37px #42211e66}
#study.looking #study-say,#study-hint{display:flex;align-items:center;box-sizing:border-box;top:-58px;height:48px;padding:0 14px 0 8px;font-weight:bold;border-radius:24px;white-space:nowrap}
#study.looking #study-say{border-color:#387d83;color:#255a65;background:#edfffc;max-width:calc(100% - 230px)}
#study.looking #study-say span{overflow:hidden;text-overflow:ellipsis}
#study.looking #study-say svg{flex-shrink:0;width:36px;height:36px;margin-right:6px}
#study #study-hint{position:absolute;right:52px;background:#f4ebff;color:#583691;border:3px solid #7450a8;font-size:18px}
#study-hint svg{width:26px;height:26px;margin-right:7px}
#study #study-hint[aria-pressed=true]{color:white;background:#7450a8}
#study #study-hint[hidden]{display:none}
#study.looking #study-answers button:disabled{color:inherit;-webkit-text-fill-color:currentColor;cursor:default;pointer-events:none}
#study.looking #study-answers button:not(:disabled){border-color:#7450a8;box-shadow:0 5px #7450a8}
#study-answers button.point{position:relative;border-color:#7450a8;box-shadow:0 5px #7450a8}
#study-answers button.point .pointer{position:absolute;right:-8px;top:-18px;padding:5px;width:29px!important;height:29px!important;border-radius:50%;background:#7450a8;color:#fff;box-shadow:0 2px 0 #4c277d;transform:rotate(18deg);animation:studyPop .35s ease-out;pointer-events:none}
@media(max-width:600px),(max-height:520px){
 #study.looking #study-say,#study #study-hint{height:42px;top:-52px;font-size:15px;padding:0 10px 0 6px}
 #study.looking #study-say{max-width:calc(100% - 186px)}#study.looking #study-say svg{width:28px;height:28px;margin-right:4px}#study #study-hint{right:46px}#study-hint svg{width:20px;margin-right:4px}
 #study-readers svg{width:24px;height:24px}
}
@media(max-width:365px){#study.looking #study-say{max-width:calc(100% - 102px)}#study #study-hint span{display:none}#study #study-hint{padding:0 10px}#study-hint svg{margin:0}}
@media(max-width:600px){
 #study.seat #study-sum{font-size:8.2vw}#study.seat #study-sum.long{font-size:5.6vw}
 #study.seat #study-answers.wide button{font-size:19px}
}
@media(max-height:520px) and (min-aspect-ratio:1/1){
 #study.looking #study-say,#study #study-hint{top:-46px}#study-progress #study-marks{width:auto}
 #study.seat #study-sum{font-size:3.9vw}#study.seat #study-sum.long{font-size:2.7vw}
 #study.seat #study-pic svg.figure{height:110px}
 #study.seat #study-answers.bark button.undo,#study.seat #study-answers.bark button.go{flex:0 0 54px;min-width:0;padding:0 2px;height:60px;font-size:16px}
}
@media(max-height:520px) and (min-aspect-ratio:1/1) and (max-width:650px){
 #study.seat #study-book{width:70%}
 #study.seat #study-ask,#study.seat #study-ask.words{font-size:14px;min-height:0}
 #study.seat #study-pic svg.clock,#study.seat #study-pic svg.cookies,#study.seat #study-pic svg.figure{height:80px}
 #study.seat #study-lines,#study.seat #study-lines p.last{font-size:16px}
 #study.seat #study-answers button,#study.seat #study-answers.bark button.undo,#study.seat #study-answers.bark button.go{height:48px}
 #study.seat #study-answers.bark button{padding:0 2px}
}
@media(prefers-reduced-motion:reduce){#study *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}`;

const praise=['Точно!','Гав! Верно!','Ух ты!','Молодец!','Есть!','Так и есть!','Супер!'],oops=['Почти! Разложу печенье…','Ой! Смотри, как я считаю.','Давай вместе посчитаем!'],start=['Поехали!','Я помогу!','Гав! Считаем?'];
// What Lili and the cats do after a lesson. Each is a few pictures that run about by themselves.
const jokes=[
  {text:'Догони тетрадку!',sound:'bark',parts:[['study-icon','j-run'],['lili-icon','j-run j-late']]},
  {text:'Ням! Лишнее печенье.',sound:'chew',parts:[['lili-icon','j-eat'],['study-cookie','j-food']]},
  {text:'Шляпа из тетрадки!',sound:'hint',parts:[['lili-icon',''],['study-icon','j-hat']]},
  {text:'Ку-ку! Я решил быстрее.',sound:'meow',parts:[['winter-icon','j-hide']]},
  {text:'Кувырок!',sound:'spring',parts:[['lili-icon','j-roll']]}
];
let api=null;
// The book of this page, for the desk and the round in the yard, or null in Node.
export const studying=()=>api;

export function makeStudy({hud,sound,noises,medals,tickets,say=()=>{}}={}){
  if(typeof document==='undefined')return {ready:false,open:()=>false,showing:()=>false,close(){}};
  const child=pupil(),root=document.createElement('div'),$=id=>document.getElementById(id);
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+studyIcons+'</defs></svg>');
  root.id='study';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Уроки');document.body.appendChild(root);
  const use=(id,cls='')=>`<svg viewBox="0 0 64 64" aria-hidden="true"${cls?` class="${cls}"`:''}><use href="#${id}" xlink:href="#${id}"/></svg>`,faces={dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik',girl:'girl-icon'};
  let list=null,at=0,retry=null,task=null,slips=0,redo=false,locked=false,earned=0,opt={},timers=[],lines=null,joke=-1,serial=0,finished=false,catAt=-1,barkAt=-1,barks=-1,row=0;
  const flying=drawTickets({hud,tickets,use,sound,say});
  const wait=(f,ms)=>timers.push(setTimeout(f,ms)),calm=()=>{timers.forEach(clearTimeout);timers=[];lines=null};
  const play=(name,v,g)=>{sound.unlock&&sound.unlock();sound.play(name,v,g)};
  const speak=t=>{const e=$('study-say');if(e)e.textContent=t},mood=c=>{const e=$('study-lili');if(!e)return;e.className='';void e.offsetWidth;e.className=c};
  const tell=(what,d)=>{if(opt.on)opt.on(what,d)};
  const purse=()=>{const e=$('study-purse');if(e){e.lastChild.textContent=tickets.count();e.style.display=child.rules.on?'':'none'}};

  // ---- The frame of the book: Lili looks over its edge
  function frame(){
    root.innerHTML=`<div id="study-book"><button id="study-lili" class="think" aria-label="Лили">${use('lili-icon')}</button><svg id="study-paws" viewBox="0 0 84 18" aria-hidden="true"><g fill="#c4b9bd" stroke="#58444d" stroke-width="3"><rect x="4" y="2" width="26" height="14" rx="7"/><rect x="54" y="2" width="26" height="14" rx="7"/></g><path d="M13 9v6M21 9v6M63 9v6M71 9v6" stroke="#58444d" stroke-width="2.500"/></svg><div id="study-say"></div><div id="study-purse">${use('ticket-icon')}<span></span></div><button id="study-close" aria-label="Закрыть">×</button><div id="study-progress"><div id="study-readers"></div><div id="study-marks"></div></div><div id="study-task"><div id="study-ask"></div><div id="study-pic"></div><div id="study-sum"></div><div id="study-lines"></div></div><div id="study-answers"></div></div>`;
    $('study-close').onclick=()=>{play('tap');close()};$('study-lili').onclick=()=>{play('bark',serial++,.7);mood('hop')};purse();
    if(opt.page)readers(pals)
  }
  function marks(n=list.length,done=at){
    $('study-marks').innerHTML=n>7?use('study-cookie')+'<b>'+done+' / '+n+'</b>':Array.from({length:n},(_,i)=>use('study-cookie',i<done?'on':i===done?'now':'')).join('')
  }
  const written=(t,n)=>String(t).replace('□',n===undefined?'<i>?</i>':'<i class="set">'+n+'</i>');
  function picture(t){
    const p=t.pic;if(!p)return '';if(p.clock)return clock(p.clock);if(p.sides)return figure(p.sides);
    return p.rows.map(r=>'<div>'+(r.sign?'<b>'+r.sign+'</b>':'')+(r.who?use(faces[r.who]):'')+(typeof r.n==='number'&&r.n<=10?'<span>'+Array.from({length:r.n},()=>use(itemOf[r.item])).join('')+'</span><b>'+r.n+'</b>':'<b>'+r.n+'</b>'+use(itemOf[r.item]))+(r.note?'<em>'+r.note+'</em>':'')+'</div>').join('')
  }
  let eaten=0,choice=-1;
  function share(stage=0){
    if(opt.page)opt.page({code:task?task.code:0,total:list?list.length:at,at:task?at:at-1,stage,choice,barks,eaten,redo})
  }
  function question(t){
    const ask=$('study-ask'),sum=$('study-sum'),box=$('study-answers');ask.className=t.words?'words':'';ask.textContent=t.words||t.ask;$('study-pic').innerHTML=picture(t);$('study-lines').innerHTML='';
    sum.innerHTML=written(t.text);sum.className=t.text.length>14?'long':'';box.className=t.options.some(o=>o.length>5)?'wide':'';box.innerHTML='';
    root.classList.remove('told')
  }
  function options(t,select){
    const box=$('study-answers');
    t.options.forEach((o,i)=>{const b=document.createElement('button');b.innerHTML='<span></span>';b.firstChild.textContent=o;if(select)b.onclick=()=>select(i);box.appendChild(b)})
  }
  function show(t,again){
    calm();task=t;retry=again?t:null;redo=!!again;locked=false;marks();eaten=0;choice=-1;question(t);
    barks=-1;if(at===barkAt&&!again){barkAt=-1;bark(t);return}
    options(t,answer);share();speak(again?'Теперь похожий!':at?'':start[serial++%start.length]);mood('think');tell('ask',{text:t.text});if(row>1&&t.options.length>2)wait(munch,900);
    // Once in a lesson a cat lies down on the page.
    if(at===catAt&&!again){catAt=-1;wait(cat,1500)}
  }
  // Two slips one after the other: the next time Lili eats up wrong answers until two are left. Funny, and easier.
  function munch(){
    if(locked||!task||barks>=0)return;const bad=task.options.map((o,i)=>i).filter(i=>task.options[i]!==task.answer);
    while(bad.length>1)eat(bad.splice(Math.floor(Math.random()*bad.length),1)[0],bad.length);speak('Ням! Эти лишние!')
  }
  function eat(i,k){const b=$('study-answers').children[i];if(b)wait(()=>{if(locked)return;eaten|=1<<i;share();b.disabled=true;b.className='eaten';b.insertAdjacentHTML('beforeend',use('lili-icon'));play('block',0,.6);wait(()=>play('block',1,.5),300);wait(()=>play('block',2,.4),600);mood('hop')},k*500-500)}
  // Once in a lesson the answer is barked: a big «ГАВ» is a ten, a small one is a one. The cookies are laid out with it.
  function drawBarks(t,n){
    $('study-pic').innerHTML=cookies({from:n},innerWidth<600);$('study-sum').innerHTML=t.text.replace('□','<i class="'+(n?'set':'')+'">'+(n||'?')+'</i>')
  }
  function barkKeys(actions){
    const box=$('study-answers');$('study-ask').textContent='Гавкни ответ! Большой «ГАВ» — это десять.';box.className='bark';box.innerHTML='';
    const add=(cls,html)=>{const b=document.createElement('button');b.className=cls;b.innerHTML=html;box.appendChild(b)};
    add('ten',use('lili-icon')+'<b>ГАВ! 10</b>');add('one',use('lili-icon')+'<b>гав 1</b>');add('undo','←');add('go','Вот!');
    if(actions)actions.forEach((f,i)=>{const b=box.children[i];b.onclick=()=>{if(!locked)f(b)}})
  }
  function bark(t){
    barks=0;const draw=()=>{drawBarks(t,barks);share()};
    const more=n=>()=>{if(barks+n>99)return;barks+=n;play('bark',n>1?0:2,n>1?1:.45);mood('hop');draw()};
    barkKeys([more(10),more(1),()=>{play('tap');barks=0;draw()},
      b=>{if(!barks){speak('Сначала гавкни!');return}locked=true;settle(barks===+t.answer,barks,b)}]);
    draw();speak('Гавкаем вместе!');mood('think');tell('ask',{text:t.text})
  }
  function answer(i){
    if(locked||!task||barks>=0)return;const b=$('study-answers').children[i];if(!b||b.disabled)return;choice=i;locked=true;settle(task.options[i]===task.answer,task.options[i],b)
  }
  function settle(ok,said,b){
    const old=$('study-cat');if(old)old.remove();
    unpoint();share(1);const news=child.note(task,ok,said);$('study-answers').classList.add('set');
    if(news.learned)learned=news;
    if(ok){
      row=0;b.className='yes';if($('study-cat'))$('study-cat').remove();$('study-sum').innerHTML=written(task.text,task.answer);play('found',at,1);speak(praise[serial++%praise.length]);mood('hop');tell('right');
      at++;marks();wait(()=>at<list.length?show(list[at]):end(),1050);return
    }
    b.className='no';row++;if(!redo)slips++;play('spring',0,.7);speak(oops[serial++%oops.length]);mood('no');tell('wrong');wait(()=>explain(task),950)
  }
  let learned=null;
  // Lili lays it out, line after line. A tap shows the next one at once.
  const example=s=>s.clock?clock(s.clock,s.hand):s.two?two(s.two):s.ruler?ruler(s.ruler):s.from!==undefined?cookies(s,innerWidth<600):'';
  function explain(t){
    calm();root.classList.add('told');const pic=$('study-pic'),box=$('study-answers'),rows=$('study-lines');let i=-1;box.className='';box.innerHTML='';$('study-ask').className='';$('study-ask').textContent=t.words?'':t.ask;$('study-sum').innerHTML=written(t.text);
    const next=()=>{
      clearTimeout(next.t);i++;const s=t.steps[i];if(!s)return;
      share(i+2);pic.innerHTML=example(s)||pic.innerHTML;
      for(const q of Array.from(rows.children))q.className='';
      while(rows.children.length>(innerHeight<700?1:3))rows.removeChild(rows.firstChild);
      const q=document.createElement('p');q.textContent=s.text;q.className='last';rows.appendChild(q);
      if(s.add)for(let k=0;k<Math.min(3,s.add);k++)wait(()=>play('tap'),k*140);else if(s.take){play('block',0,.5);tell('eat')}else play('tap');
      if(i<t.steps.length-1){next.t=setTimeout(next,s.from!==undefined||s.two?2300:1900);timers.push(next.t)}
      else wait(()=>{
        $('study-sum').innerHTML=written(t.text,t.answer);if(!t.text){const q=document.createElement('p');q.className='last';q.textContent=t.answer;rows.appendChild(q)}
        const b=document.createElement('button');b.className='go';b.textContent='Понятно!';b.onclick=()=>{play('tap');lines=null;if(redo){at++;if(at<list.length)show(list[at]);else end()}else{list[at]=child.again(t);show(list[at],true)}};box.innerHTML='';box.appendChild(b);b.focus({preventScroll:true});lines=null;share(-1);tell('again')
      },1100)
    };
    lines=()=>{if(i<t.steps.length-1)next()};speak(t.steps.some(s=>s.take)?'Лишнее я съем!':t.steps.some(s=>s.add)?'Раз, два, три…':'Смотри!');next()
  }
  function cat(h){
    if(locked||root.hidden||!task||$('study-cat'))return;const red=typeof h==='string'?h==='red':serial%2,b=document.createElement('button');b.id='study-cat';b.setAttribute('aria-label','Кот');b.innerHTML=use(red?'cat-ryzhik':'winter-icon')+'<b>'+(red?'Я тут полежу.':'Мур-р. Удобно!')+'</b>';
    b.onclick=()=>{play('meow',serial++,.8);b.remove();mood('hop')};$('study-book').appendChild(b);play('meow',serial++,.6);wait(()=>b.remove(),4200)
  }

  // ---- Beside the pupil. The visitor's own list and cursor stay put. Nothing here can
  // advance a lesson, start a timer for an answer, or write to a pupil's book.
  const names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};
  let pals=[];
  function readers(heroes){
    if(!opt.page)return;pals=heroes;
    const e=$('study-readers');e.innerHTML=heroes.length?use('eye-icon')+heroes.map(h=>use(faces[h])).join(''):'';
    e.setAttribute('aria-label',heroes.length?'У тетрадки '+heroes.map(h=>names[h]).join(', '):'')
  }
  function unpoint(){
    const b=root.querySelector('.point');if(!b)return;
    b.classList.remove('point');const tag=b.querySelector('.pointer');if(tag)tag.remove()
  }
  function point(i){
    if(!opt.look&&(!opt.page||locked||!task))return;
    const b=$('study-answers').children[i];if(!b||b.classList.contains('eaten'))return;
    unpoint();b.classList.add('point');b.insertAdjacentHTML('beforeend',use('paw','pointer'));
    const tag=b.lastChild;wait(()=>{if(tag.parentNode===b){b.classList.remove('point');tag.remove()}},1800)
  }
  function caption(text){
    const e=$('study-say');if(e.textContent===text)return;e.innerHTML=use(faces[opt.look])+'<span></span>';e.lastChild.textContent=text
  }
  function looking(){
    root.classList.add('looking');frame();$('study-purse').remove();
    const hint=document.createElement('button');hint.id='study-hint';hint.hidden=true;
    hint.innerHTML=use('paw')+'<span></span>';$('study-book').appendChild(hint);
    $('study-say').setAttribute('aria-live','polite');caption((opt.name||names[opt.look])+' решает');
    $('study-ask').textContent='Открываем тетрадку…'
  }
  function read(p){
    if(!opt.look)return;
    const {task:t,stage,total,at,choice,barks,eaten}=p,box=$('study-answers'),hint=$('study-hint');
    const end=$('study-end');if(end)end.remove();
    hint.hidden=stage!==0;hint.onclick=null;box.innerHTML='';
    if(stage===-2){
      marks(total,total);caption('Переменка!');
      for(const id of ['ask','pic','sum','lines'])$('study-'+id).innerHTML='';
      $('study-task').insertAdjacentHTML('beforeend','<div id="study-end"><h2>Все примеры решены!</h2><div class="won">'+use('study-icon')+'</div></div>');return
    }
    const bark=barks>=0,said=bark?String(barks):t.options[choice],right=stage===1&&said===t.answer;
    marks(total,at+(right?1:0));question(t);
    if(stage===0||stage===1){
      if(bark){barkKeys();drawBarks(t,barks)}else options(t);
      const buttons=Array.from(box.children);
      buttons.forEach((b,i)=>{b.disabled=true;if(eaten&(1<<i))b.style.visibility='hidden'});
      if(stage===1){
        caption('Выбор · '+said);box.classList.add('set');buttons[bark?3:choice].className=right?'yes':'no';
        if(right)$('study-sum').innerHTML=written(t.text,t.answer);
        return
      }
      // Only an explicit tap on the paw enables pointing. The next page disarms it.
      function arm(on){
        hint.setAttribute('aria-pressed',String(on));hint.lastChild.textContent=on?'Отмена':'Подсказать';
        hint.setAttribute('aria-label',hint.lastChild.textContent);
        caption(on?'Куда показать?':p.redo?'Ещё пример':(opt.name||names[opt.look])+' решает');
        buttons.forEach((b,i)=>{
          b.disabled=!on||bark&&i>1||!!(eaten&(1<<i));
          b.onclick=()=>{if(!b.disabled&&opt.point(i)){play('tap');point(i);arm(false)}}
        })
      }
      arm(false);hint.onclick=()=>{play('tap');arm(hint.getAttribute('aria-pressed')!=='true')};
      return
    }
    // Keep the attempted answer visible as long as the explanation, even on a late join.
    caption('Выбор · '+said);root.classList.add('told');
    if(t.words){$('study-ask').className='';$('study-ask').textContent=''}
    const last=stage===-1?t.steps.length-1:stage-2,rows=$('study-lines');
    for(let j=last;j>=0;j--){const pic=example(t.steps[j]);if(pic){$('study-pic').innerHTML=pic;break}}
    const line=(text,final)=>{const e=document.createElement('p');e.textContent=text;if(final)e.className='last';rows.appendChild(e)};
    for(let j=Math.max(0,last-(innerHeight<700?1:3));j<=last;j++)line(t.steps[j].text,j===last);
    if(stage===-1){$('study-sum').innerHTML=written(t.text,t.answer);if(!t.text)line(t.answer,true)}
  }

  // ---- Five are done: tickets, a joke, and a new topic opens «Профи»
  const perfect=[{id:'lessons-five',name:'Пять с плюсом'},{id:'lessons-topic',name:'Знаток'}];
  function end(){
    calm();task=null;finished=true;const n=child.finish(slips),clean=!slips,paid=child.rules.on&&n>0;earned+=1;list=null;
    if(paid)tickets.earn(n,true);play('win');marks(at,at);
    if(clean&&medals)medals.give(perfect[0].id);if(learned&&medals)medals.give(perfect[1].id);
    const what=learned?child.history().topics.filter(t=>t.id===learned.learned)[0]:null,shut=what&&api.pros?api.pros():[];
    $('study-task').innerHTML='<div id="study-end"><h2></h2><div class="won">'+(paid?Array.from({length:n},()=>use('ticket-icon')).join(''):'')+sticker(child.sets,'fresh')+'</div><p></p>'+album()+(what?'<p class="new"></p><div class="pro"></div>':'')+'<div id="study-joke"></div></div>';
    const q=$('study-end');q.querySelector('h2').textContent=clean?'Ни одной ошибки!':'Готово!';q.querySelector('p').textContent=paid?'Плюс '+n+' '+(n===1?'билетик':n<5?'билетика':'билетиков')+'!':'Молодец!';
    Array.from(q.querySelectorAll('.won svg')).forEach((e,i)=>{e.style.animationDelay=i*.18+'s'});
    if(what){q.querySelector('.new').textContent='Тема выучена: '+what.title+(shut.length?'. Выбери «Профи»!':'!');const box=q.querySelector('.pro');
      shut.forEach(g=>{const b=document.createElement('button');b.innerHTML=use('pro-icon');b.appendChild(document.createTextNode(g.title));b.onclick=()=>{play('tap');api.grant(g);box.innerHTML=''};box.appendChild(b)})}
    learned=null;laugh();wait(()=>play('thump',0,1),1250);speak('Переменка! И наклейка!');mood('hop');purse();share(-2);tell('end',{clean});if(api.ended)api.ended();
    const box=$('study-answers');box.className='';box.innerHTML='';const a=document.createElement('button'),b=document.createElement('button');a.className='more';a.textContent='Ещё примеры';b.className='go';b.textContent='Играть!';
    a.onclick=()=>{play('tap');begin()};b.onclick=()=>{play('tap');close()};box.appendChild(a);box.appendChild(b);b.focus({preventScroll:true})
  }
  // All the stickers so far, this round of them, and the shadow of the next one.
  function album(){
    const n=child.sets,k=(n-1)%stickers+1,first=n-k;let out='';for(let i=1;i<=k;i++)out+=sticker(first+i);
    return '<div id="study-album">'+out+(k<stickers?sticker(n+1,'wait'):'')+'</div>'
  }
  function laugh(){joke=(joke+1+(joke<0?Math.floor(Math.random()*jokes.length):0))%jokes.length;const j=jokes[joke],e=$('study-joke');e.innerHTML=j.parts.map(p=>use(p[0],p[1])).join('')+'<b></b>';e.lastChild.textContent=j.text;e.onclick=()=>{play('tap');laugh()};wait(()=>play(j.sound==='chew'?'block':j.sound,serial++,.7),500)}

  function begin(){
    frame();root.classList.remove('told');list=child.deal();at=slips=row=0;finished=false;learned=null;catAt=list.length>3?2+serial%2:-1;
    barkAt=-1;for(let i=1;i<list.length;i++)if(i!==catAt&&list[i].kind==='sum'&&+list[i].answer>10&&+list[i].answer<70){barkAt=i;break}
    show(list[0])
  }
  function open(o={}){
    if(!root.hidden)return false;opt=o;earned=0;root.className=o.seat?'seat':'';root.hidden=false;if(hud)hud.classList.toggle('studying',!!o.seat);document.body.classList.toggle('at-desk',!!o.seat);
    // Whoever has closed it in the middle goes on where he was.
    if(o.look)looking();else if(list&&at<list.length){frame();show(list[at],list[at]===retry)}else begin();
    const f=document.activeElement;if(f&&f.blur)f.blur();return true
  }
  // `quiet`: the walk itself is over, nothing begins after it.
  function close(quiet){
    if(root.hidden)return;calm();pals=[];root.hidden=true;root.innerHTML='';if(hud)hud.classList.remove('studying');document.body.classList.remove('at-desk');if(finished)list=null;task=null;const {done}=opt,ok=earned>0;tell('close',{ok});opt={};if(done&&quiet!==true)done(ok)
  }
  root.addEventListener('click',e=>{if(lines&&!(e.target.closest&&e.target.closest('button')))lines()});
  // While the book is open the keys belong to it: 1…4 are the answers.
  window.addEventListener('keydown',e=>{
    if(root.hidden)return;const n=e.code.match(/^(?:Digit|Numpad)([1-4])$/);
    if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return}
    if(n&&task&&!locked){e.preventDefault();answer(n[1]-1)}
    if(e.code!=='Tab'&&e.code!=='Enter'&&e.code!=='Space')e.preventDefault();e.stopImmediatePropagation()
  },true);
  // The prices of tickets.js follow the settings.
  const priced=()=>{const r=child.rules;tickets.rules({on:r.on,trials:r.trials,hour:r.hour,most:r.most,games:r.games,sums:r.sums,reward:r.reward,perfect:r.perfect})};priced();
  tickets.more=()=>open({why:'more'});
  api={ready:true,open,close,read,readers,point,showing:()=>!root.hidden&&!opt.seat,seated:()=>!root.hidden&&!!opt.seat,
    // At the desk: a cat of another player lies down on the page, somebody whispers which one it is.
    prank:h=>cat(h),whisper(h){const i=task&&!locked&&barks<0?task.options.indexOf(task.answer):-1,b=i>=0&&$('study-answers').children[i];if(b){b.classList.add('tip');speak((h==='dog'?'Лили':'Друг')+' шепчет: вот этот!')}},pupil:child,games,
    // Settings of the grown up (study-rules.js): from the server, or from his page in this browser.
    apply(v){const r=child.apply(v);priced();return r},history:()=>child.history(),
    // Which «Профи» are still shut: [{id,title,icon}] and how one opens. Set by outing.js, see there.
    pros:null,grant(){},
    // After each lesson: parent-link.js tells the page of the grown up. Set by outing.js.
    ended:null,
    get task(){return task},get barking(){return barks>=0},answer};
  return api
}
// Without the open page, for parent.html: the same browser, the same notes.
export const apply=v=>api?api.apply(v):pupil().apply(v),history=()=>pupil().history();
export {defaults,games,states,clean} from './study-rules.js';
