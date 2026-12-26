// «Кто играет?»: one window for the whole family. It shows who sits in which yard
// and reports what was tapped; the connection itself lives in yard-link.js.
// Only the cross (or Escape) hides the window by itself. After onPlay, onFlat and
// onAlone the game decides and calls close().
import qrcode from 'qrcode-generator';
import {cleanName} from './yard-link.js';
import {seasonSwitch} from './season.js';
import {pointIcon} from './icon.js';
import {lobbyLine,waitCSS} from './lobby-wait.js';

// The number of a hero goes over the network, the order on the screen is another one.
const heroes=[
  {h:1,name:'Лили',face:'lili-icon'},{h:2,name:'Винтер',face:'winter-icon'},
  {h:0,name:'Девочка',face:'girl-icon'},{h:3,name:'Рыжик',face:'cat-ryzhik'}
];
const nameKey='lili.family.name',laterKey='lili.family.later';
const read=(store,key)=>{try{return window[store].getItem(key)||''}catch{return ''}};
const write=(store,key,value)=>{try{window[store].setItem(key,value)}catch{}};
const crowd=['','','двое','трое','четверо'];

const face=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${id}" xlink:href="#${id}"/></svg>`;
const draw=body=>`<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#74402e" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const pencil=draw('<path fill="#ffc83d" d="M12 41 41 12 52 23 23 52 9 55Z"/><path fill="#ff8a7a" d="M41 12 46 7Q49 4 52 7L57 12Q60 15 57 18L52 23Z"/><path fill="#fff1d6" d="M12 41 23 52 9 55Z"/>');
const letter=draw('<path fill="#fffdf2" d="M6 14H58V50H6Z"/><path fill="none" d="M6 15 32 36 58 15"/><path fill="#ff6f7d" d="M32 56C18 47 20 34 27 34q4 0 5 4 1-4 5-4c7 0 9 13-5 22Z"/>');
const plane=draw('<path fill="#fffdf2" d="M5 30 59 7 46 56 30 42Z"/><path fill="#a9e4fa" d="M59 7 23 39 24 55 33 45Z"/>');

// The four in one row, as small as in the line of a full yard: `q` says when.
const row=q=>`#lobby section${q} #lobby-seats{flex-wrap:nowrap}#lobby section${q} .lobby-seat{width:23.8%;margin-bottom:0;padding:6px 4px 7px;border-radius:18px}#lobby section${q} .lobby-seat svg{width:50px;height:50px}
 #lobby section${q} .lobby-seat b{font-size:14.500px;line-height:18px}#lobby section${q} .lobby-seat span{height:30px;padding:0 3px;font-size:14px;line-height:30px}#lobby section${q} .lobby-seat span.long{font-size:11px}
 #lobby section${q} .lobby-seat[data-state=free] span,#lobby section${q} .lobby-seat[data-state=me] span,#lobby section${q} .lobby-seat[data-state=go] span{padding:0;line-height:25px}#lobby section${q} #lobby-more{margin-top:12px}`;
const css=`
#lobby{position:fixed;top:0;left:0;right:0;bottom:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:10px 10px 17px;background:#5a2f2a66;color:#63362c;font:900 20px/1.15 Nunito,'Arial Rounded MT Bold',system-ui,sans-serif;text-align:center;pointer-events:auto}
@supports(padding:max(1px,2px)){#lobby{padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(17px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left))}}
#lobby section{position:relative;width:800px;max-width:100%;max-height:100%;overflow:auto;-webkit-overflow-scrolling:touch;padding:18px 26px 16px;background:#fff5dc;border:3px solid #944b30;border-radius:30px;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;outline:none;animation:lobbyIn .24s ease-out}
@keyframes lobbyIn{0%{transform:scale(.93);opacity:0}100%{transform:scale(1);opacity:1}}
#lobby section,#lobby section *{touch-action:pan-y}
#lobby h2{margin:0;font-size:32px;line-height:44px;color:#c23a48}
#lobby-news{margin:0 0 14px;min-height:26px;font-size:18px;line-height:26px;color:#7b4a38}
#lobby-news i{display:inline-block;width:12px;height:12px;margin-right:8px;border-radius:50%;background:#35b36b}
#lobby-news.wait i{background:#f0a02c;animation:lobbyBeat .7s ease-in-out alternate infinite}
#lobby-news.told{color:#c23a48}
#lobby-news:not(.on):not(.wait) i{display:none}
/* Beside the news: the season of the yard that is shown. Nobody there: whoever comes may choose. */
#lobby-line{display:flex;align-items:center;justify-content:center;margin:0 0 10px;min-height:46px}
#lobby-line.told{min-height:26px;margin-bottom:14px}
#lobby #lobby-line #lobby-news{margin:0}
#lobby-line .season{margin-left:12px}#lobby-line .season>button{min-height:0}
@keyframes lobbyBeat{0%{transform:scale(.6);opacity:.5}100%{transform:scale(1.1);opacity:1}}
#lobby-close,#lobby-back{position:absolute;top:14px;right:14px;z-index:1;width:48px;height:48px;padding-bottom:5px;font-size:34px;line-height:1}
#lobby-back{right:auto;left:14px;padding:0 3px 0 0}#lobby-back svg{width:24px;height:24px}
#lobby-me{position:absolute;top:14px;left:14px;z-index:1;height:48px;max-width:262px;padding:0 13px 0 17px;border-radius:99px;border:2.5px solid #dcab7c;background:#fffaf0;font-size:18px;white-space:nowrap}
#lobby-me span{overflow:hidden;text-overflow:ellipsis;line-height:1.3}
#lobby-me svg{width:24px;height:24px;margin-left:8px;flex-shrink:0}
#lobby-ask{display:flex;align-items:center;margin:0 0 14px;padding:8px 8px 8px 20px;border:3px solid #5aa899;border-radius:34px;background:#eefaf5}
#lobby-ask label{font-size:21px;white-space:nowrap}
#lobby-ask input{flex:1 1 0;width:0;min-width:0;height:48px;margin:0 10px 0 14px;padding:0 16px;border:2.5px solid #b9774f;border-radius:99px;background:#fff;color:#63362c;font:900 20px/1.2 Nunito,'Arial Rounded MT Bold',system-ui,sans-serif;-webkit-appearance:none;appearance:none;-webkit-user-select:text;user-select:text;-webkit-touch-callout:default;touch-action:manipulation;touch-action:pan-y}
#lobby-ask input:focus{outline:3px solid #21bcd0;outline-offset:1px}
.lobby-yellow{border-radius:99px;border:2.5px solid #984925;background:linear-gradient(#ffe774,#ffb21a);box-shadow:0 3px #bf5824}
/* The name can wait: what is yellow here are the heroes. */
#lobby-ask .lobby-yellow{height:48px;padding:0 20px;font-size:20px;border-color:#3f8f80;background:#d9f1ea;box-shadow:0 3px #3f8f80;color:#0b5f56}
.lobby-quiet{min-height:48px;padding:0 18px;border-radius:99px;background:transparent;color:#096c6b;font-size:19px}
#lobby-tabs{display:flex;justify-content:center;margin:0 -4px 12px}
#lobby-tabs button{height:50px;margin:0 4px;padding:0 13px;border-radius:99px;border:2.5px solid #dcab7c;background:#fbe6c0;color:#8a5a43;font-size:18px;white-space:nowrap}
#lobby-tabs button[aria-pressed=true]{border-color:#975139;background:#fff;color:#63362c;box-shadow:0 3px #a95835}
#lobby-tabs i{display:flex;margin-left:5px;font-style:normal}
#lobby-tabs svg{width:27px;height:27px;margin-left:4px}
/* The sun or the snowflake of a yard where somebody plays, at its corner. */
#lobby #lobby-tabs u{position:absolute;right:-7px;top:-10px;width:26px;height:26px;text-decoration:none;border-radius:50%;background:#fff6d6;box-shadow:0 0 0 2px #e0a33c;pointer-events:none}#lobby #lobby-tabs u.winter{background:#e6f6ff;box-shadow:0 0 0 2px #5fa9d0}#lobby #lobby-tabs u svg{width:22px!important;height:22px!important;margin:2px!important}
#lobby-tabs em{margin-left:7px;font-style:normal;font-size:15px;color:#096c6b}
#lobby-tabs.many button{flex:1 1 0;flex-direction:column;min-width:0;height:54px;padding:0 2px 2px;border-radius:20px;font-size:16px;line-height:20px}
#lobby-tabs.many i,#lobby-tabs.many em{margin:0}#lobby-tabs.many svg{width:25px;height:25px;margin:0 1px}#lobby-tabs.many em{line-height:25px}
#lobby-seats{display:flex;justify-content:space-between}
.lobby-seat{flex-direction:column;justify-content:flex-start;width:23.3%;padding:12px 8px;border-radius:24px;border:3px solid #b9774f;background:#fff}
.lobby-seat svg{width:96px;height:96px;margin-bottom:4px}
.lobby-seat b{display:block;font-size:21px;line-height:25px}
.lobby-seat span{display:block;width:100%;height:46px;margin-top:8px;padding:0 9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:99px;font-size:20px;line-height:46px}
.lobby-seat span.long{padding:0 4px;font-size:17px}
.lobby-seat[data-state=free]{background:#fff0b8;border-color:#e39a2b;box-shadow:0 5px #d68a2a}
.lobby-seat[data-state=free] span,.lobby-seat[data-state=me] span,.lobby-seat[data-state=go] span{border:2.5px solid #984925;line-height:41px;background:linear-gradient(#ffe774,#ffb21a);box-shadow:0 3px #bf5824}
.lobby-seat[data-state=taken],.lobby-seat[data-state=me]{background:#d9f1ea;border-color:#5aa899}
.lobby-seat[data-state=taken] span{background:#2f8f80;color:#fff}
.lobby-seat[data-state=taken] svg{opacity:.78}
.lobby-seat[data-state=taken]:active{transform:none}
.lobby-seat[data-state=me]{box-shadow:0 5px #3f8f80}
.lobby-seat[data-state=go]{background:#fff0b8;border-color:#e39a2b;box-shadow:0 0 0 4px #ffd45a}
.lobby-seat[data-state=go] svg{animation:lobbyHop .36s ease-in-out alternate infinite}
.lobby-seat[data-state=soon]{background:#fffaf0;border-color:#ecd2ac}
.lobby-seat[data-state=soon] svg{opacity:.45}.lobby-seat[data-state=soon] b{opacity:.6}
.lobby-seat[data-state=soon] span{background:#f7e6c8;color:#b98d6c}
.lobby-seat.shy{animation:lobbyShy .34s ease-in-out}
@keyframes lobbyHop{0%{transform:translateY(3px)}100%{transform:translateY(-6px)}}
@keyframes lobbyShy{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#lobby-more{display:flex;margin:18px -6px 0}
#lobby-more button{flex:1 1 auto;height:58px;margin:0 6px;padding:0 14px;border-radius:99px;border:2.5px solid #975139;background:#fff6de;box-shadow:0 3px #a95835;font-size:19px;white-space:nowrap}
#lobby-more svg{width:36px;height:36px;margin-right:8px}
#lobby-more em{margin:-3px 9px 0 0;font-style:normal;font-size:32px;line-height:1;color:#2f8f80}
/* Somebody is in the games for two. It lies over the words and is as large as they are, so nothing moves. */
#lobby-flat>i{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-style:normal;text-align:left}
#lobby-flat b,#lobby-flat small{display:block;line-height:1.12}#lobby-flat b{font-size:1.1em}#lobby-flat small{font-size:.7em;color:#7b3f20}#lobby-flat i svg{width:38px;height:38px}#lobby-flat i svg+svg{margin-left:-2px}
#lobby-flat:not([data-who=""])>svg,#lobby-flat:not([data-who=""])>span{visibility:hidden}
#lobby-flat[data-who=dog] i svg:first-child,#lobby-flat[data-who=cat] i svg+svg,#lobby-flat[data-who=near] i svg+svg{display:none}
/* One way in: the heroes. The games for two and a yard of one's own are as quiet as «Играть одному»: only when
   somebody waits there does the button come forward, in the same place. */
#lobby-more #lobby-flat[data-who=""],#lobby-more #lobby-own{border-color:transparent;background:none;box-shadow:none;color:#096c6b}#lobby-more #lobby-flat[data-who=""] svg{opacity:.75}
#lobby-flat[data-who=near],#lobby-flat[data-who=both]{border-color:#5aa899;background:#d9f1ea;box-shadow:0 3px #3f8f80}
#lobby-flat[data-who=cat],#lobby-flat[data-who=dog]{border-color:#984925;background:linear-gradient(#ffe774,#ffb21a);box-shadow:0 3px #bf5824}
#lobby-flat[data-who=cat] i svg,#lobby-flat[data-who=dog] i svg{animation:lobbyNod .9s ease-in-out alternate infinite}
@keyframes lobbyNod{0%{transform:translateY(2px)}100%{transform:translateY(-2px)}}
#lobby-alone{margin:9px auto 0}
#lobby section.busy button,#lobby section.busy form{pointer-events:none}
#lobby section.busy .lobby-seat:not([data-state=go]),#lobby section.busy #lobby-more,#lobby section.busy #lobby-tabs,#lobby section.busy #lobby-alone,#lobby section.busy #lobby-me,#lobby section.busy #lobby-close,#lobby section.busy #lobby-ask{opacity:.5}
#lobby section.fresh button{pointer-events:none}
/* Three games for one: the picture says it, the words are for those who read. */
#solo{display:flex;justify-content:space-between;margin:2px 0 14px}
#solo button{flex-direction:column;justify-content:flex-start;width:32%;padding:9px 9px 12px;border-radius:26px;border:3px solid #e39a2b;background:#fff0b8;box-shadow:0 5px #d68a2a}
#solo #yard-start{border-color:#6ba643;background:#e2f5c8;box-shadow:0 5px #5b9338}#solo #free{border-color:#d98468;background:#ffe3d6;box-shadow:0 5px #c4704f}
#solo .scene{width:100%;height:142px;border-radius:17px;overflow:hidden}
#solo b{margin-top:9px;font-size:21px;line-height:25px}
#solo small{margin-top:5px;padding:0 13px;border-radius:99px;background:#fffbe6;box-shadow:inset 0 0 0 2px #e9bd62;color:#8a4f1d;font-size:16px;line-height:26px;white-space:nowrap}
#solo.cold .warm,#solo.warm .cold{display:none}
#lobby section.off #lobby-news{white-space:pre-line}
/* Somebody waits in the games for two, and in this yard there is nobody: then only that button is yellow. */
#lobby section.called .lobby-seat[data-state=free]{background:#fffaf0;border-color:#e2bd92;box-shadow:0 5px #d9b388}
#lobby section.called .lobby-seat[data-state=free] span{background:#fff6de;border-color:#c5895c;box-shadow:0 3px #d9a77c}
#lobby-send{min-height:64px;margin:0 auto;padding:0 34px;border-width:3px;font-size:25px;box-shadow:0 0 0 4px #fff8dc,0 5px 0 4px #bf5824,0 10px 17px 3px #65211138,inset 0 3px 1px #fff5b6}
#lobby-invite{display:flex;align-items:center;justify-content:center;padding:14px 0 12px}
#lobby-qr{flex-shrink:0;display:flex;align-items:center;justify-content:center;width:248px;height:248px;padding:9px;border:3px solid #e4bd93;border-radius:26px;background:#fff}
#lobby-qr canvas{display:block;width:100%;height:100%}
#lobby-qr svg{width:92px;height:92px;opacity:.6}
#lobby-qr.wait svg{animation:lobbyHop .5s ease-in-out alternate infinite}
#lobby-words{width:380px;margin-left:34px}
#lobby-send{white-space:nowrap}#lobby-send svg{width:38px;height:38px;margin-right:10px}
#lobby-send:disabled{opacity:.65}
#lobby-words p{margin:22px 0 0;font-size:20px;line-height:1.3}
#lobby-words #lobby-until{min-height:22px;margin-top:8px;font-size:16px;color:#87553b}
#lobby-words #lobby-until.bad{color:#c23a48}
#lobby-words input{width:100%;height:46px;margin-top:10px;padding:0 12px;border:2px solid #e4bd93;border-radius:14px;background:#fff;color:#63362c;font:16px system-ui,sans-serif;-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
/* Selected by the program for old browsers, but not for eyes: hidden text cannot be copied. */
#lobby-words input.sly{position:absolute;left:0;top:0;width:1px;height:1px;margin:0;padding:0;border:0;opacity:0;pointer-events:none}
/* Android shrinks the page for its keyboard: a narrow window stays an upright phone. */
@media(max-width:700px) and (max-aspect-ratio:1/1),(max-width:479px){
 #lobby section{width:440px;padding:12px 14px 5px;border-radius:28px}
 #lobby h2{margin-top:50px;font-size:27px;line-height:32px}
 #lobby section.asking h2,#lobby section.off h2,#lobby section.sheet h2{margin:7px 50px 2px;line-height:38px}
 #solo{display:block;margin-bottom:9px}#solo button{flex-direction:row;flex-wrap:wrap;align-content:center;width:100%;min-height:104px;margin-bottom:13px;padding:7px 6px 7px 150px;border-radius:24px}
 #solo .scene{position:absolute;left:7px;top:7px;width:138px;height:calc(100% - 14px);border-radius:16px}
 #solo b{width:100%;margin:0;font-size:18px;line-height:22px}
 #lobby-close{top:10px;right:10px}#lobby-me,#lobby-back{top:10px;left:10px}
 #lobby-news{margin-bottom:10px;font-size:16px;line-height:22px;min-height:22px}
 #lobby-ask{flex-wrap:wrap;margin-bottom:9px;padding:0 8px 7px 14px;border-radius:26px}
 #lobby-ask label{flex:1 1 auto;text-align:left;font-size:19px}
 #lobby-ask .lobby-quiet{padding:0 10px;font-size:17px}
 #lobby-ask input{order:3;flex:1 1 56%;margin:0 8px 0 -5px;font-size:18px}
 #lobby-ask .lobby-yellow{order:4;padding:0 15px;font-size:18px}
 #lobby-tabs{margin:0 -3px 9px}
 #lobby #lobby-tabs button{flex:1 1 0;flex-direction:column;height:52px;min-width:0;margin:0 3px;padding:0 2px 2px;border-radius:18px;font-size:15px;line-height:19px}
 #lobby-tabs i{margin:0}#lobby #lobby-tabs svg{width:22px;height:22px;margin:0 1px}#lobby #lobby-tabs em{margin:0;font-size:14px;line-height:22px}#lobby #lobby-tabs.many svg{width:17px;height:17px;margin:2px 0}
 #lobby-seats{flex-wrap:wrap}
 .lobby-seat{width:48.4%;margin-bottom:13px;padding:8px 8px 10px}
 .lobby-seat svg{width:76px;height:76px;margin-bottom:2px}
 .lobby-seat b{font-size:19px;line-height:22px}
 .lobby-seat span{height:40px;margin-top:6px;font-size:18px;line-height:40px}
 .lobby-seat span.long{font-size:15px}
 .lobby-seat[data-state=free] span,.lobby-seat[data-state=me] span,.lobby-seat[data-state=go] span{line-height:35px}
 #lobby-more{flex-wrap:wrap;margin:0 -4px}
 #lobby-more button{flex:1 1 40%;height:50px;margin:5px 4px 4px;padding:0 8px;font-size:17px}
 #lobby-more svg{width:31px;height:31px;margin-right:7px}#lobby-more em{font-size:28px}
 #lobby-more #lobby-flat{order:3;flex-basis:80%}
 #lobby-alone{margin-top:2px;font-size:17px}
 #lobby-invite{display:block;padding:12px 0 8px}
 #lobby-qr{width:236px;height:236px;margin:0 auto 20px}
 #lobby-words{width:auto;margin:0}#lobby-words p{margin-top:18px;font-size:18px}#lobby-send{padding:0 24px;font-size:22px}
}
/* Safari on a phone takes a good part of the height for itself. */
@media(max-width:700px) and (max-aspect-ratio:1/1) and (max-height:760px),(max-width:479px) and (max-height:760px){
 #lobby section{padding-top:9px;padding-bottom:1px}
 #lobby h2{margin-top:46px}#lobby-close,#lobby-me,#lobby-back{top:7px}
 /* The question for the name needs the room more than the switch does. */
 #lobby-line{min-height:38px;margin-bottom:6px}#lobby-line.told,#lobby section.asking #lobby-line{min-height:22px;margin-bottom:6px}#lobby-line .season>button{height:34px}#lobby section.asking .season:not(.still){display:none}
 #lobby-news{margin-bottom:6px}#lobby-ask{padding-bottom:5px;margin-bottom:7px}#lobby-tabs{margin-bottom:7px}
 #lobby-more button{height:48px;margin:4px 4px 3px}#lobby-alone{margin-top:0}
 .lobby-seat{margin-bottom:9px;padding:4px 7px 7px}
 .lobby-seat svg{width:54px;height:54px;margin-bottom:0}
 .lobby-seat span{height:36px;margin-top:4px;line-height:36px}
 .lobby-seat[data-state=free] span,.lobby-seat[data-state=me] span,.lobby-seat[data-state=go] span{line-height:31px}
 #lobby-qr{width:200px;height:200px;margin-bottom:16px}
}
/* So the title of a sheet stays in one line between the arrow and the cross. */
@media(max-width:374px){#lobby section.off h2,#lobby section.sheet h2{font-size:21px}}
@media(max-width:350px){
 #lobby section{padding-left:10px;padding-right:10px}
 #lobby-me{font-size:16px;max-width:200px}
 #lobby-ask label{font-size:17px}
 #lobby #lobby-tabs.many svg{width:14px;height:14px;margin:4px 0}#lobby #lobby-tabs button{font-size:14px}
 #lobby-news{font-size:14.5px}
 #solo button{padding-left:130px}#solo .scene{width:116px}#solo b{font-size:17px}#solo small{padding:0 9px;font-size:14px}
 #lobby-more button{font-size:16px}
 #lobby-send{padding:0 12px;font-size:19px}#lobby-send svg{width:30px;height:30px}
}
/* A small phone, or Safari with all of its bars: then the last line, the way to play alone, is still seen. */
@media(max-width:700px) and (max-aspect-ratio:1/1) and (max-height:600px),(max-width:479px) and (max-height:600px){
 ${row('')}
}
@media(max-width:700px) and (max-aspect-ratio:1/1) and (max-height:670px),(max-width:479px) and (max-height:670px){
 ${row('.asking')}
}
@media(max-width:350px) and (max-height:670px){#lobby section .lobby-seat b{font-size:13px}#lobby section .lobby-seat span,#lobby section.asking .lobby-seat span,#lobby section .lobby-seat span.long{padding:0;font-size:12px}}
@media(max-width:350px) and (max-height:500px){#lobby h2{margin-top:44px;line-height:27px}#lobby-more button{height:43px;margin:3px 3px 2px}#lobby-line{margin-bottom:3px}#lobby-alone{min-height:40px}}
/* A phone on its side: everything in rows, the name and the cross beside the title. */
@media(max-height:560px) and (min-width:480px) and (min-aspect-ratio:1/1){
 #lobby{padding-top:6px;padding-bottom:13px}
 #lobby section{width:780px;padding:9px 16px 6px;border-radius:26px}
 #lobby h2{font-size:23px;line-height:26px}
 #lobby-line{min-height:38px;margin-bottom:6px}#lobby-line.told{min-height:22px;margin-bottom:7px}#lobby-line .season>button{height:34px}#lobby-line .season.still>button{height:22px}
 #lobby-news{margin-bottom:7px;min-height:20px;font-size:15px;line-height:20px}
 #lobby-close,#lobby-back,#lobby-me{top:7px}#lobby-close{right:9px}#lobby-back,#lobby-me{left:9px}
 #lobby-me{max-width:236px;font-size:16px}
 #lobby-ask{margin-bottom:7px;padding:2px 2px 2px 16px;border-width:2.5px}
 #lobby-ask label{font-size:18px}#lobby-ask input{font-size:18px}#lobby-ask .lobby-yellow{font-size:18px}#lobby-ask .lobby-quiet{font-size:17px;padding:0 14px}
 #lobby-tabs{margin-bottom:7px}#lobby #lobby-tabs button{height:48px;font-size:16px}#lobby-tabs svg{width:24px;height:24px;margin-left:3px}#lobby #lobby-tabs.many button{font-size:14px;line-height:18px}
 .lobby-seat{padding:6px 7px 8px;border-radius:20px}
 .lobby-seat svg{width:74px;height:74px;margin-bottom:0}
 .lobby-seat b{font-size:18px;line-height:21px}
 .lobby-seat span{height:36px;margin-top:4px;font-size:18px;line-height:36px}.lobby-seat span.long{font-size:13.5px}
 .lobby-seat[data-state=free] span,.lobby-seat[data-state=me] span,.lobby-seat[data-state=go] span{line-height:31px}
 #lobby-foot{display:flex;align-items:center;margin-top:13px}
 #lobby-more{flex:1 1 auto;margin:0 6px 0 -4px}#lobby section.off #lobby-more{margin-right:-4px}
 #lobby-more button{height:48px;margin:0 4px;padding:0 9px;font-size:16px}
 #lobby-more svg{width:28px;height:28px;margin-right:5px}#lobby-more em{margin-right:6px;font-size:26px}
 #lobby-alone{margin:0;padding:0 8px;font-size:16px}
 #solo{margin-bottom:9px}#solo button{padding:6px 6px 8px;border-radius:22px}#solo .scene{height:128px;border-radius:15px}#solo b{margin-top:5px;font-size:19px;line-height:23px}#solo small{margin-top:3px;font-size:14px;line-height:22px}
 #lobby-send{min-height:54px;font-size:21px}
 #lobby-invite{padding:4px 0 8px 36px}#lobby-qr{width:212px;height:212px}#lobby-words{width:310px;margin-left:22px}#lobby-words p{margin-top:16px;font-size:18px}
}
/* The question and the tabs together leave no height: the faces move to the left of the names. */
@media(max-height:560px) and (min-width:480px) and (min-aspect-ratio:1/1){
 #lobby section.asking .lobby-seat{height:88px;padding:8px 7px 0 66px}
 #lobby section.asking .lobby-seat svg{position:absolute;left:6px;top:50%;width:58px;height:58px;margin-top:-29px}
 #lobby section.asking .lobby-seat b{font-size:16px}#lobby section.asking .lobby-seat span{padding:0 3px;font-size:16px}#lobby section.asking .lobby-seat span.long{font-size:12px}
}
@media(max-height:560px) and (max-width:740px) and (min-width:480px) and (min-aspect-ratio:1/1){#lobby-me{max-width:176px}#lobby-more button{margin:0 3px;padding:0 6px;font-size:15px}#lobby-more svg{width:25px;height:25px}#lobby-alone{padding:0 4px;font-size:15px}
 #lobby section.asking .lobby-seat{padding:8px 4px 0 57px}#lobby section.asking .lobby-seat svg{left:4px;width:51px;height:51px;margin-top:-26px}#lobby section.asking .lobby-seat b{font-size:15px}#lobby section.asking .lobby-seat span{padding:0;font-size:15px}#lobby section.asking .lobby-seat span.long{font-size:10.5px}}
@media(max-height:560px) and (max-width:600px) and (min-width:480px) and (min-aspect-ratio:1/1){
 #lobby-me{top:6px;height:40px;max-width:134px;padding:0 9px 0 12px;font-size:15px}#lobby-me svg{width:21px;height:21px;margin-left:6px}
 #lobby section.asking .lobby-seat{padding-left:46px}#lobby section.asking .lobby-seat svg{left:3px;width:42px;height:42px;margin-top:-21px}#lobby section.asking .lobby-seat b,#lobby section.asking .lobby-seat span{font-size:14px}
 #lobby-invite{padding-left:30px}#lobby-qr{width:178px;height:178px}#lobby-words{width:268px;margin-left:18px}#lobby-send{padding:0 14px;font-size:18px}#lobby-send svg{width:30px;height:30px}
}
@media(max-height:350px) and (min-width:480px) and (min-aspect-ratio:1/1){#solo .scene{height:104px}.lobby-seat svg{width:54px;height:54px}#lobby-more svg{display:none}#lobby-more button,#lobby-alone{font-size:14px;padding:0 6px}}
@media(prefers-reduced-motion:reduce){#lobby *,#lobby section{animation:none!important}}`;

// Drawn here: the link must never travel to a QR service.
function drawQR(url,canvas){
  const qr=qrcode(0,'M'),scale=8,pad=2;
  qr.addData(url,'Byte');qr.make();
  const size=qr.getModuleCount(),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=(size+pad*2)*scale;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#231d29';
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(qr.isDark(y,x))ctx.fillRect((x+pad)*scale,(y+pad)*scale,scale,scale)
}
async function requestTicket(target){
  let timer;
  const request=fetch('/api/family',{
    method:'POST',credentials:'same-origin',mode:'same-origin',referrerPolicy:'origin',
    headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',
    body:JSON.stringify({invite:target})
  }).then(async response=>{
    if(!response.ok)throw Error(String(response.status));
    return (await response.json()).ticket
  });
  try{
    return await Promise.race([request,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),8000)})])
  }finally{clearTimeout(timer)}
}
const until=time=>new Date(time).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});

// `onName` is not obligatory: the name was changed while the window is open.
// `wait`: the line before a full yard, see lobby-wait.js; without it nothing of that is offered.
// `hunt`: how many bones a hunt that waits for the child has found, 0 without one.
export function makeLobby({sound,home,season,hunt,onPlay,onFlat,onAlone,onClose,onName,wait}){
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css+waitCSS}));
  const root=document.createElement('div');
  root.id='lobby';root.hidden=true;
  root.innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="lobby-title" tabindex="-1">
<button id="lobby-me" type="button"><span></span>${pencil}</button>
<button id="lobby-back" class="round" type="button" aria-label="Назад" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg></button>
<button id="lobby-close" class="round" type="button" aria-label="Закрыть">×</button>
<h2 id="lobby-title">Кто играет?</h2>
<div id="lobby-line"><p id="lobby-news" role="status" aria-live="polite"><i></i><span></span></p></div>
<form id="lobby-ask" hidden><label for="lobby-name">Как тебя зовут?</label>
<input id="lobby-name" type="text" maxlength="12" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">
<button class="lobby-yellow" type="submit">Готово</button><button id="lobby-later" class="lobby-quiet" type="button">Потом</button></form>
<div id="lobby-tabs" role="group" aria-label="Дворы" hidden></div>
<div id="lobby-seats"></div>
<div id="lobby-foot"><div id="lobby-more"><button id="lobby-flat" type="button" data-who="">${face('box-icon')}<span>Догонялки и прятки</span><i hidden>${face('winter-icon')}${face('lili-icon')}<span><b></b><small>Догонялки и прятки</small></span></i></button><button id="lobby-call" type="button">${letter}Позвать</button><button id="lobby-own" type="button"><em aria-hidden="true">+</em>Свой двор</button></div>
<button id="lobby-alone" class="lobby-quiet" type="button">Играть одному</button></div>
<div id="lobby-invite" hidden><div id="lobby-qr"><canvas width="1" height="1" role="img" aria-label="QR-код со ссылкой" hidden></canvas>${face('paw')}</div>
<div id="lobby-words"><button id="lobby-send" class="lobby-yellow" type="button">${plane}<span>Отправить ссылку</span></button>
<p>Ссылка одна на всех. Кто откроет, сразу увидит двор.</p><p id="lobby-until" role="status"></p>
<input class="sly" type="text" readonly tabindex="-1" aria-label="Ссылка" autocomplete="off"></div></div>
</section>`;
  document.body.appendChild(root);
  const $=id=>root.querySelector('#lobby-'+id),card=root.firstChild,news=$('news'),field=$('name'),url=root.querySelector('#lobby-words input');
  // «Играть одному»: the cards themselves stand in the page and in yard-ui.js.
  const solo=document.getElementById('solo'),bones=solo.querySelector('#hunt');card.insertBefore(solo,$('foot'));

  let list=null,mood='wait',rests=false,slow=false,my=null,shown=1,touched=false,own=false,pressing=false,busyNow=false,chosen=null;
  let notice='',asking=false,sheet='',direct=false,fresh=false,drift=0,back=null,noticeTimer,slowTimer,pressTimer,copyTimer,freshTimer;
  // `sheet`: '' the four heroes, 'call' the link for friends, 'solo' what one can play alone.
  // My turn in the line of a yard, {y,n}, see yard-link.js.
  let turn=null;
  let called=cleanName(read('localStorage',nameKey)),later=!!read('sessionStorage',laterKey);
  const seen=[false,false,false,false]; // tabs that were on show since the window opened

  // Only what differs is written: a button under a finger is never made anew.
  const text=(el,t)=>{if(el.textContent!==t)el.textContent=t};
  const label=(el,t)=>{if(el.getAttribute('aria-label')!==t)el.setAttribute('aria-label',t)};
  const hide=(el,on)=>{if(el.hidden!==on)el.hidden=on};

  // The answer to a tap is drawn at once, see `down` below.
  function act(fn){
    sound.unlock();clearTimeout(pressTimer);pressing=false;
    if(!busyNow){sound.play('tap');fn()}
  }
  const press=(el,fn)=>{el.onclick=()=>act(fn)};
  // In an empty yard it is a switch, elsewhere a picture: so it is there now.
  const sky=seasonSwitch({id:'lobby-season',pick(s,fresh){const ok=!busyNow&&season.pick(s,fresh);render(true);return ok}});$('line').appendChild(sky.root);
  const skyOf=y=>guests(y).length&&list?list[y-1].s?'winter':'summer':season.mine();
  const seats=heroes.map(hero=>{
    const b=document.createElement('button');
    b.type='button';b.className='lobby-seat';b.innerHTML=face(hero.face)+'<b></b><span></span>';
    b.children[1].textContent=hero.name;$('seats').appendChild(b);
    press(b,()=>choose(hero,b));
    b.addEventListener('animationend',e=>{if(e.target===b)b.classList.remove('shy')});
    return b
  });
  const tabs=[1,2,3,4].map(y=>{
    const b=document.createElement('button');
    b.type='button';b.innerHTML='<span>Двор '+y+'</span><i>'+heroes.map(hero=>face(hero.face)).join('')+'</i><em>пусто</em><u hidden>'+face('sun-icon')+'</u>';
    $('tabs').appendChild(b);press(b,()=>{shown=y;render()});return b
  });

  const queue=lobbyLine({card,seat:h=>seats[heroes.findIndex(q=>q.h===h)],press,breath:wait?wait.breath:0,
    join(){if(asking){keepName(field.value);skipAsking();field.blur();asking=false}notice='';wait.join(shown);render(true)},
    talk:n=>{sound.unlock();const ok=wait.talk(n);if(ok)sound.play('pop',n);return ok},home:()=>wait.home(),alone:()=>onAlone(),leave:()=>wait.leave()});
  card.insertBefore(queue.root,solo);
  // Who waits for this yard; nothing at all where one cannot wait.
  const lineOf=y=>(list&&list[y-1].w||[]).map(q=>({w:q[0],name:q[1],h:q[2]})),mayWait=y=>!!wait&&!!list&&!!list[y-1].w;
  const waits=y=>!!turn&&turn.y===y;
  // This hero is kept for me.
  const kept=(y,h)=>waits(y)&&lineOf(y).some(q=>q.w===turn.n&&q.h===h);
  function lineState(y){
    if(waits(y))return 'in';
    // Whoever plays there sees who waits, or a picture of theirs would have no face.
    if(my&&my.y===y)return lineOf(y).length?'see':'';
    if(!mayWait(y)||guests(y).length<4)return '';
    return lineOf(y).length<8?'offer':'full'
  }

  // Who sits there: null for a free place, otherwise a name, perhaps an empty one.
  // The list may lag behind my own place.
  const isMe=(y,h)=>!!my&&my.y===y&&my.h===h;
  const guest=(y,h)=>isMe(y,h)?called:list?list[y-1].h[h]:null;
  const guests=y=>heroes.filter(hero=>guest(y,hero.h)!==null);
  const yards=[1,2,3,4],emptyYard=()=>yards.find(y=>!guests(y).length)||0;
  // Where to play together at once; otherwise a yard without anybody.
  function best(){
    if(my)return my.y;
    if(turn)return turn.y;
    let y=0,most=0;
    for(const i of yards){const n=guests(i).length;if(n>most&&n<4){y=i;most=n}}
    if(y)return y;
    // All of them are full: not into an empty yard, but to the friends, where the fewest wait.
    const lines=yards.filter(i=>lineState(i)==='offer').sort((a,b)=>lineOf(a).length-lineOf(b).length||a-b);
    return lines[0]||emptyYard()||1
  }

  function seatState(h){
    if(busyNow&&chosen&&chosen.y===shown&&chosen.h===h)return 'go';
    if(isMe(shown,h))return 'me';
    if(kept(shown,h))return 'free';
    // While I wait here, a hero without a name is only not back yet.
    if(waits(shown)&&guest(shown,h)===null)return 'soon';
    return !list?'soon':guest(shown,h)===null?'free':'taken'
  }
  // Who is in the games for two, see peep.js. What is drawn counts for a tap.
  let there='';
  function drawFlat(){
    const b=$('flat'),words={cat:'Винтер ждёт!',dog:'Лили ждёт!',near:'Винтер уже тут!',both:'Уже играют!'}[there];
    if(b.dataset.who===there)return;
    b.dataset.who=there;hide(b.lastChild,!there);if(there)text(b.querySelector('b'),words);
    label(b,'Догонялки и прятки'+(there?'. '+words:''))
  }
  // He waits for me, and nobody else is in this yard: that comes before the four heroes.
  const awaited=()=>!!list&&(there==='cat'||there==='dog')&&guests(shown).every(q=>isMe(shown,q.h));
  function headline(){
    if(sheet==='solo')return ['Во что поиграем?',''];
    if(mood==='off')return [(rests?'':'Двор не отвечает.\n')+'Поиграй пока тут!',''];
    if(notice)return [notice,'told'];
    if(mood==='wait'&&slow)return ['Ищу связь…','wait'];
    if(!list)return ['',''];
    const here=guests(shown);
    if(waits(shown))return [lineOf(shown).findIndex(q=>q.w===turn.n)?'Подождём вместе!':'Дальше твоя очередь!','on'];
    if(awaited())return [there==='cat'?'Винтер ждёт тебя!':'Лили ждёт тебя!','on'];
    if(!here.length)return ['Выбери, за кого играть',''];
    if(here.length>1)return ['Сейчас играют '+crowd[here.length],'on'];
    if(isMe(shown,here[0].h)){
      // The friends may be in a yard of their own, and their tab is small.
      const y=yards.find(i=>i!==shown&&guests(i).length),pal=y&&guest(y,guests(y)[0].h);
      return [y?guests(y).length>1?'Друзья во дворе '+y:(pal||'Кто-то')+' во дворе '+y:'Пока здесь только ты','on']
    }
    const name=guest(shown,here[0].h);
    return [name?'Сейчас играет '+name:'Сейчас кто-то играет','on']
  }
  function drawTabs(){
    const full=yards.filter(y=>guests(y).length);
    // Without the last reason a yard elsewhere could not be reached from here.
    const show=full.length>1||own||full.some(y=>y!==shown);
    hide($('tabs'),!show);
    let count=0;
    tabs.forEach((b,i)=>{
      const y=i+1,here=guests(y);
      if(show&&(here.length||y===shown))seen[i]=true;
      hide(b,!seen[i]);if(seen[i])count++;
      b.setAttribute('aria-pressed',String(y===shown));
      const [,faces,none,air]=Array.from(b.children),cold=skyOf(y)==='winter';
      label(b,'Двор '+y+(here.length>1?', играют '+crowd[here.length]:here.length?', кто-то играет':', пусто')+(here.length?cold?', зима':', лето':''));
      hide(air,!here.length);if(air.className!==(cold?'winter':'')){air.className=cold?'winter':'';pointIcon(air.querySelector('use'),cold?'snowflake-icon':'sun-icon')}
      heroes.forEach((hero,n)=>{faces.children[n].style.display=here.indexOf(hero)<0?'none':''});
      hide(faces,!here.length);hide(none,!!here.length)
    });
    $('tabs').className=count>2?'many':''
  }
  function paint(){
    const off=mood==='off'&&!sheet,cards=!off&&!sheet,alone=off||sheet==='solo',row=cards?lineState(shown):'';
    card.className=(fresh?'fresh ':'')+(off?'off ':'')+(row?'queue ':'')+(cards&&awaited()?'called ':'')+(sheet?'sheet ':'')+(busyNow?'busy ':'')+(cards&&asking?'asking':'');
    text($('title'),sheet==='call'?'Позвать в игру':sheet?'Играть одному':off?rests?'Двор отдыхает':'Пока нет связи':'Кто играет?');
    hide($('me'),!cards||asking);hide($('back'),!sheet);hide($('line'),sheet==='call');hide($('ask'),!cards||!asking);
    // Alone it is the season I like myself, and it may always be chosen.
    const air=alone?season.mine():skyOf(shown),others=!alone&&!!guests(shown).length;
    hide(sky.root,!alone&&!list);sky.show(air);sky.still(others);$('line').className=others||!alone&&!list?'told':'';
    hide($('seats'),!cards);hide($('foot'),!!sheet||row==='in');hide($('invite'),sheet!=='call');
    hide(solo,!alone);
    if(alone){
      const n=hunt?hunt():0;hide(bones,!n);text(bones,n?'Найдено '+n+' из 5':'');
      if(solo.className!==(air==='winter'?'cold':'warm'))solo.className=air==='winter'?'cold':'warm'
    }
    text($('me').firstChild,called?'Ты: '+called:'Твоё имя');
    label($('me'),called?'Ты: '+called+'. Поменять имя':'Написать своё имя');
    if(cards)drawTabs();else hide($('tabs'),true);
    queue.paint(row,lineOf(shown),waits(shown)?turn.n:0);
    const [line,kind]=headline();
    if(news.className!==kind)news.className=kind;
    text(news.lastChild,line);
    heroes.forEach((hero,i)=>{
      const b=seats[i],state=seatState(hero.h),name=guest(shown,hero.h),pill=b.lastChild;
      const words={go:'Идём…',me:'Это ты',soon:'…',free:kept(shown,hero.h)?'Идём!':'Играть',taken:name||'Занято'}[state];
      if(b.dataset.state!==state)b.dataset.state=state;
      text(pill,words);pill.className=words.length>8?'long':'';
      b.setAttribute('aria-disabled',String(state==='taken'||state==='soon'||busyNow));
      label(b,hero.name+{go:', идём',me:', это ты, вернуться в игру',soon:', сейчас узнаем',free:', свободно, играть',
        taken:name?', играет '+name:', занято'}[state])
    });
    hide($('own'),off||!list||!guests(shown).length||!emptyYard());
    hide($('call'),off);hide($('alone'),off);drawFlat()
  }
  // Somebody came or left while a child was aiming: what appears above the faces
  // grows upwards, the faces stay where they are.
  function render(steady){
    if(root.hidden||pressing)return;
    // Not getBoundingClientRect(): the window may still be growing in.
    const top=()=>card.offsetTop+$('seats').offsetTop-card.scrollTop,before=steady&&!$('seats').hidden?top():NaN;
    paint();
    if(!(before>=0)||$('seats').hidden)return;
    const moved=top()-before;
    if(!moved)return;
    const up=6-card.offsetTop,down=root.clientHeight-13-card.offsetTop-card.offsetHeight;
    const shift=up>down?0:Math.max(up,Math.min(down,-moved));
    drift+=shift;card.style.top=drift+'px';
    // No room left on a small phone: the rest is scrolled away.
    if(moved+shift)card.scrollTop+=moved+shift
  }
  function center(){drift=0;card.style.top=''}

  function tell(words,time){
    notice=words;clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{notice='';render(true)},time||3000);render(true)
  }
  function choose(hero,b){
    const state=seatState(hero.h);
    if(state==='soon')return;
    if(state==='taken'){
      b.classList.add('shy');
      if(waits(shown)){tell('Подожди немножко, тебя позовут!');return}
      tell(guests(shown).length<4?'Тут уже играют. Выбери жёлтую!':lineState(shown)==='offer'?'Тут все места заняты. Нажми «Подождать»!':emptyYard()?'Тут все места заняты. Нажми «Свой двор»!':'Все места заняты. Подожди немножко!');
      return
    }
    // A name typed but not confirmed counts, and nobody is asked twice.
    if(asking){keepName(field.value);skipAsking();field.blur()}
    chosen={y:shown,h:hero.h};notice='';busy(true);
    onPlay({y:shown,h:hero.h,s:skyOf(shown)==='winter'?1:0})
  }

  function keepName(value){
    const next=cleanName(value);
    if(!next||next===called)return;
    called=next;write('localStorage',nameKey,next);if(onName)onName(next)
  }
  function skipAsking(){later=true;write('sessionStorage',laterKey,'1')}
  function ask(on){
    asking=on;field.value=on?called:'';center();render();
    // The keyboard of an iPad comes only if the field gets the focus inside the tap.
    if(on)field.focus({preventScroll:true});else field.blur()
  }
  // iOS shifts the whole page for its keyboard and forgets to put it back.
  field.addEventListener('blur',()=>window.scrollTo(0,0));
  $('ask').addEventListener('submit',e=>{
    e.preventDefault();act(()=>{keepName(field.value);skipAsking();ask(false)})
  });

  // The link is ready before the tap: Safari shares only right inside a tap.
  let link='',expires=0,serial=0,making=false;
  function linkState(words,bad){text($('until'),words);$('until').className=bad?'bad':''}
  function sendState(words){text($('send').lastChild,words);$('send').disabled=making}
  function showQR(){
    const canvas=$('qr').firstChild;
    let done=false;
    if(link)try{drawQR(link,canvas);done=true}catch{}
    hide(canvas,!done);$('qr').lastChild.style.display=done?'none':'';$('qr').className=making?'wait':''
  }
  async function makeLink(){
    if(link&&expires>Date.now()+60000||making)return;
    const id=++serial,target='yard='+home;
    clearTimeout(copyTimer);link='';making=true;linkState('');sendState('Готовлю ссылку…');showQR();
    try{
      let ticket=target;
      expires=Infinity;
      if(location.protocol==='https:'){
        const signed=location.hash.slice(1);
        ticket=/^yard=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(signed)&&signed.split('.')[0]===target?signed:await requestTicket(target);
        if(id!==serial)return;
        const parts=String(ticket).split('.');
        if(parts[0]!==target||parts.length<2||parts.length>3||!/^[a-f0-9]{32}$/.test(parts[parts.length-1]))throw Error('invite');
        if(parts.length===3){
          expires=Number(parts[1])*1000;
          if(!(expires>Date.now()))throw Error('invite')
        }
      }
      making=false;link=location.origin+'/#'+ticket;
      deadline();sendState('Отправить ссылку')
    }catch(error){
      if(id!==serial)return;
      making=false;
      linkState(error.message==='401'?'Открой игру ещё раз по семейной ссылке.':'Ссылка не получилась. Проверь связь!',true);
      sendState('Попробовать снова')
    }
    showQR()
  }
  const deadline=()=>linkState(expires<Infinity?'Работает до '+until(expires):'');
  function said(words,note){
    sendState(words);linkState(note);clearTimeout(copyTimer);
    copyTimer=setTimeout(()=>{if(link){sendState('Отправить ссылку');deadline()}},4000)
  }
  async function send(){
    if(making)return;
    if(!link||expires<Date.now()+5000){makeLink();return}
    if(navigator.share)try{await navigator.share({title:'Лили дома',url:link});return}catch(error){
      // Closed without choosing anybody: not a mistake.
      if(error&&error.name==='AbortError')return
    }
    let done=false;
    try{await navigator.clipboard.writeText(link);done=true}catch{
      url.value=link;url.focus({preventScroll:true});url.setSelectionRange(0,link.length);
      try{done=document.execCommand('copy')}catch{}
    }
    url.className=done?'sly':'';url.tabIndex=done?-1:0;
    if(done)said('Скопировано!','Теперь вставь её в сообщение.');else said('Попробовать снова','Не скопировалось. Возьми её отсюда:');
    if(done)url.blur();else{url.focus({preventScroll:true});url.setSelectionRange(0,link.length)}
  }
  // Children tap twice: what a finger has opened does not answer its second tap. Whoever comes down
  // in this moment presses nothing, however late he is lifted, see `down` below.
  // A finger that drums on starts the moment anew: so it does not get through the window into a game.
  function calm(){fresh=true;clearTimeout(freshTimer);freshTimer=setTimeout(()=>{fresh=false;render(true)},340)}
  function turnTo(next){
    sheet=next;calm();center();render();
    if(next==='call'){url.className='sly';makeLink()}
    card.scrollTop=0;card.focus({preventScroll:true})
  }

  // Most gaps are shorter than a glance.
  function searching(){
    clearTimeout(slowTimer);slow=false;
    if(mood==='wait')slowTimer=setTimeout(()=>{slow=true;render(true)},700)
  }
  function busy(on){busyNow=!!on;if(!on)chosen=null;render(true)}
  function open(options){
    const straight=!!(options&&options.invite);
    if(root.hidden)back=document.activeElement;
    root.hidden=false;pressing=touched=own=busyNow=false;chosen=null;notice='';clearTimeout(noticeTimer);
    searching();seen.fill(false);shown=best();direct=straight;sheet=straight?'call':'';asking=!called&&!later;field.value='';
    calm();center();render();card.scrollTop=0;card.focus({preventScroll:true});
    if(sheet){url.className='sly';makeLink()}
  }
  function close(){
    if(root.hidden)return;
    field.blur();root.hidden=true;queue.hush();busyNow=pressing=false;chosen=null;clearTimeout(noticeTimer);notice='';
    if(back&&back.focus)back.focus({preventScroll:true});
    back=null
  }
  function leave(){close();if(onClose)onClose()}

  press($('close'),leave);
  press($('back'),()=>{if(direct)leave();else turnTo('')});
  press($('me'),()=>ask(true));
  press($('later'),()=>{skipAsking();ask(false)});
  press($('own'),()=>{const y=emptyYard();if(y){shown=y;own=true}render(true);card.scrollTop=0});
  press($('flat'),()=>onFlat($('flat').dataset.who));press($('call'),()=>turnTo('call'));
  // The two other cards belong to main.js.
  press($('alone'),()=>turnTo('solo'));press(solo.querySelector('#yard-start'),()=>onAlone());
  press($('send'),send);

  // Nothing moves and nobody is swapped between touching a face and letting it go.
  const down=()=>{if(fresh)calm();touched=pressing=true;clearTimeout(pressTimer);pressTimer=setTimeout(lift,3000)};
  // The click comes a moment after the finger is lifted.
  const lift=()=>{clearTimeout(pressTimer);pressTimer=setTimeout(()=>{pressing=false;render(true)},80)};
  for(const name of ['touchstart','mousedown'])root.addEventListener(name,down,{passive:true});
  for(const name of ['touchend','touchcancel','mouseup'])window.addEventListener(name,()=>{if(pressing)lift()},{passive:true});
  window.addEventListener('resize',()=>{if(!root.hidden)center()});
  // The keys belong to this window while it is open, the game behind it must not walk.
  window.addEventListener('keydown',e=>{
    if(root.hidden)return;
    e.stopPropagation();
    if(e.key==='Escape'){
      if(busyNow||e.isComposing)return;
      if(sheet&&!direct)turnTo('');else if(asking&&called)ask(false);else leave()
    }else if(e.key==='Tab'){
      const all=Array.from(card.querySelectorAll('button,input')).filter(el=>el.offsetParent&&!el.disabled&&el.tabIndex>=0);
      // Safari itself skips buttons and would leave the window.
      const at=all.indexOf(document.activeElement);
      e.preventDefault();
      if(all.length)all[at<0?0:(at+(e.shiftKey?all.length-1:1))%all.length].focus()
    }else touched=true
  },true);

  return {
    open,close,busy,showing:()=>!root.hidden,name:()=>called,
    yards(fresh){
      const first=!list,was=guests(shown).length;
      list=fresh;
      // An empty yard gives way to a yard with people, but not once somebody is choosing.
      if(first||!touched&&!was&&!guests(shown).length)shown=best();
      render(!first)
    },
    // `why`: 'rest', the common yard has no strength left for a while. Nothing is broken, and nobody waits.
    state(next,why){
      if(next===mood&&rests===(why==='rest'))return;
      // The cards for one and the four heroes lie in the same place, and one gives way to the other by itself.
      if((next==='off')!==(mood==='off'))calm();
      rests=why==='rest';mood=next;searching();
      if(next==='off'){busyNow=false;chosen=null}
      render(true)
    },
    // Somebody is in the games for two: 'cat', 'dog', 'near', 'both', or '' for nobody.
    flat(who){there=who;render(true)},
    mine(place){my=place?{y:place.y,h:place.h}:null;if(my&&!touched)shown=my.y;render(true)},
    // My turn in a line, or null, and why: 'missed', 'full', 'lost', 'rest', or nothing to be said.
    line(next,why){
      turn=next;if(turn&&!touched)shown=turn.y;
      // 'rest': then the whole window says it, see state().
      if(why&&why!=='rest')tell(why==='missed'?'Ты ещё хочешь к друзьям?':why==='full'?'Тут уже много ждут. Есть «Свой двор»!':'Связь пропала. Попробуй ещё раз!',5000);else render(true)
    },
    // It comes from the yard where I play or wait, perhaps another one is on show.
    say(m){const at=my||turn;if(at&&at.y===shown)queue.hear(m)},
    // Somebody was quicker: that face shakes its head.
    no(p){busyNow=false;chosen=null;const i=p?heroes.findIndex(q=>q.h===p.h):-1;if(i>=0)seats[i].classList.add('shy');tell(mood==='open'?'Место уже заняли. Выбери другое!':'Связь пропала. Попробуй ещё раз!')}
  }
}
