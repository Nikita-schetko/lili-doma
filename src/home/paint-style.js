export const style=`
#hud.paint-on>*:not(#paint):not(.ask):not(#play-awards){visibility:hidden!important}
#hud.paint-on #stick,#hud.paint-on~#stick{display:none!important}
#paint{--size:66px;--edge:#613d49;--peach:#fff4d6;--surface:#fffdf6;position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:auto;z-index:3;
background-color:#278580;background-image:radial-gradient(#e7fff125 1.6px,transparent 1.8px),radial-gradient(ellipse at 50% 40%,#71c4b0aa,#13445640);background-size:23px 23px,100% 100%}
#paint button{height:var(--size);width:var(--size);border-radius:50%;background:#fff5d9;border:3px solid var(--edge);box-shadow:inset 0 -4px #dcc0ab,0 3px var(--edge),0 6px 6px #192f4545;padding:6px;touch-action:none}
#paint button svg{width:100%;height:100%;display:block}
#paint button:active{box-shadow:0 1px var(--edge)}
#paint button:disabled{cursor:default;opacity:.52}
#paint button.gold{background:#ffdb55;box-shadow:inset 0 -5px #ec9942,0 3px var(--edge),0 6px 6px #192f4545}
#paint button.mint{background:#c1f897;box-shadow:inset 0 -5px #81c663,0 3px var(--edge),0 6px 6px #192f4545}
#paint-close{background:#ffc2b0!important}
#paint-top,#paint-bottom,#paint-covers{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center}
#paint-top{top:var(--y);height:var(--size);margin:0 var(--x);z-index:3}
#paint-top>button+button{margin-left:10px}
#paint-faces{flex:1 1 auto;display:flex;justify-content:center;align-items:center;margin:0 9px}
#paint-faces i,#paint-pass b{position:relative;display:block;flex:none;margin-left:4px;width:calc(.82*var(--size));height:calc(.82*var(--size));border-radius:100%;background:#ffeac8;border:3px solid #f7ffea;box-shadow:0 3px #47325070;padding:2px}
#paint-faces i.active{border-color:#ffdf5b;background:#fff3b8}
#paint-faces i.me{box-shadow:0 0 0 3px #583849,0 4px 0 2px #58384944}
#paint-faces svg,#paint-pass b svg{width:100%;height:100%}
#paint-faces i svg+svg{position:absolute;right:-22%;bottom:-19%;width:65%;height:65%;filter:drop-shadow(1px 1px 0 #fff)}
#paint-faces i+ i{margin-left:12px}
#paint-top #paint-pass{display:flex;width:auto;min-width:var(--size);border-radius:500px;padding:4px 7px}
#paint-top #paint-pass>svg{width:calc(.67*var(--size))}
#paint-pass b{margin:0 0 2px;border:0;width:calc(.72*var(--size));height:calc(.72*var(--size))}
#paint-bottom{bottom:0;z-index:2;align-items:flex-end;height:calc(1.5*var(--size));overflow:hidden}
#paint-bottom button{margin:0 5px 14px}
#paint-bottom .wax{position:relative;height:100%;width:calc(.97*var(--size));margin:0;background:transparent;border:0;box-shadow:none;border-radius:0;padding:0;overflow:hidden}
#paint-bottom .wax svg{height:140%;width:80%;position:absolute;top:18%;left:10%;transition:top .16s}
#paint-bottom .wax[aria-pressed=true]{filter:drop-shadow(0 0 3px #fffddd)}
#paint-bottom .wax[aria-pressed=true] svg{top:-5%}
#paint-bottom .wax[aria-pressed=true]:after{content:'';position:absolute;top:68%;width:19%;height:19%;background:white;border-radius:100%;box-shadow:0 0 0 3px #5e3745}
#paint-size i{border-radius:50%;display:block;border:1px solid #3c305644}
#paint-covers{top:10%;bottom:10%;padding:10px;z-index:1}
#paint-covers button{width:28vw;max-width:400px;height:26vw;max-height:56vh;margin:0 1.45vw;border-radius:7%;padding:1.5%;border:4px solid var(--edge);box-shadow:0 7px 0 #f1dabb,0 11px 0 var(--edge),0 21px 22px #143d5045;background:var(--surface);transition:transform .2s}
#paint-covers button:before,#paint-paper:before,#paint-paper:after{content:'';position:absolute;top:-6%;width:36%;height:10%;background:repeating-linear-gradient(50deg,#ffde75e6,#ffde75e6 7px,#ffe892e6 7px,#ffe892e6 13px);transform:rotate(-4deg);box-shadow:0 2px 2px #7d473022;pointer-events:none}
#paint-covers button:nth-child(1){transform:rotate(-6deg)}
#paint-covers button:nth-child(2){transform:translateY(-10%)}
#paint-covers button:nth-child(3){transform:rotate(6deg)}
#paint-covers button:nth-child(2):before{background:repeating-linear-gradient(50deg,#ff8ea9e6,#ff8ea9e6 7px,#ffacc1e6 7px,#ffacc1e6 13px);transform:rotate(5deg)}
#paint-covers button:nth-child(3):before{background:repeating-linear-gradient(50deg,#5bd8eae6,#5bd8eae6 7px,#86ecf6e6 7px,#86ecf6e6 13px)}
#paint-covers button:active{transform:translateY(5px) scale(.95)}
#paint-paper{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:var(--surface);box-shadow:0 3px #eddfca,0 6px #fff7db,0 9px #ddbda4,0 13px 21px #213d5075;border-radius:5px}
#paint-paper canvas{display:block;width:100%;height:100%;border-radius:5px;cursor:crosshair}
#paint-paper:before,#paint-paper:after{height:5%;min-height:13px;max-height:28px;width:16%;top:-1.5%;z-index:2}
#paint-paper:before{left:5%;transform:rotate(-7deg)}
#paint-paper:after{right:5%;transform:rotate(7deg)}
#paint-paper.folded{background:repeating-linear-gradient(-45deg,#feda99,#feda99 17px,#ffedc4 17px,#ffedc4 34px)}
#paint-paper.folded canvas{visibility:hidden}
#paint-paper.folded #paint-seal{position:absolute;left:30%;top:12%;width:40%;height:76%;animation:paintBob 1.5s ease-in-out infinite}
#paint-seal svg{width:100%;height:100%}
#paint-paper.pop{animation:paintReveal .62s ease-out}
#paint-step{display:block;width:var(--size);height:var(--size);background:var(--surface);border:3px solid var(--edge);border-radius:22%;padding:4px;margin-left:10px}
#paint-step svg{width:100%;height:100%}
#paint-trace{position:absolute;width:12%;height:23%;left:34%;top:34%;pointer-events:none;animation:paintStart 2.85s ease-in-out infinite;opacity:.48}
#paint-trace svg{width:100%;height:100%}
#paint #paint-wait{position:absolute;left:50%;margin-left:-24px;bottom:-6px;display:flex;justify-content:center}
#paint-wait i{display:block;width:11px;height:11px;border-radius:50%;background:#ffbf35;margin:2px;animation:paintBob .8s infinite}
#paint-wait i+i{animation-delay:.16s}
#paint-wait i+i+i{animation-delay:.32s}
#paint .live{position:absolute;pointer-events:none;transform:translate(-18%,-89%);width:54px;height:54px;transition:opacity .24s;opacity:0;filter:drop-shadow(0 1px 1px #5b394972)}
#paint .live.show{opacity:1}#paint .live svg{width:100%;height:100%}#paint .live svg+svg{position:absolute;width:58%;height:58%;right:-14%;top:-7%;border-radius:100%;background:white;border:2px solid white}
#paint.full #paint-new,#paint.full #paint-lamp{animation:paintBob .7s infinite}
#paint.wall{background:transparent}
#paint.wall #paint-faces{visibility:hidden}
#paint-project{position:absolute;bottom:var(--y);left:var(--x);right:var(--x);display:flex;align-items:center;justify-content:space-between;pointer-events:none}
#paint-project button{pointer-events:auto}
#paint .float{position:absolute;pointer-events:none;bottom:15%;left:52%;height:var(--size);width:var(--size);animation:paintHeart 1.35s ease-out both;z-index:4}
#paint .float svg{position:absolute;width:100%;height:100%}
#paint .float svg+svg{width:58%;height:58%;left:-20%;top:55%}
#paint.taken #paint-lamp{animation:paintBob .5s infinite}
#paint .blocked:after{position:absolute;content:'';width:85%;height:5px;border-radius:3px;transform:rotate(-40deg);background:#e04f54;box-shadow:0 1px 1px #fff}
@keyframes paintHeart{from{opacity:.2;transform:translate(-80%,10%) scale(.3)}20%{opacity:1}70%{opacity:1}to{opacity:0;transform:translate(0,-45vh) rotate(16deg) scale(1.45)}}
@keyframes paintBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7%)}}
@keyframes paintReveal{0%{opacity:.8;transform:translate(-50%,-50%) scaleY(.33)}65%{opacity:1;transform:translate(-50%,-50%) scaleY(1.025)}100%{transform:translate(-50%,-50%) scaleY(1)}}
@keyframes paintStart{0%,100%{opacity:0;transform:translate(0,15%)}20%{opacity:.55}45%{transform:translate(90%,-12%) rotate(-12deg)}70%{transform:translate(170%,25%)}90%{opacity:0}}
@media(max-width:640px),(max-height:510px){#paint{--size:48px}#paint-top{margin:0 8px;top:10px}#paint-top>button+button{margin-left:6px}#paint-bottom button{margin:0 3px 8px}#paint-bottom .wax{width:8.2vw;max-width:48px}#paint button{padding:5px;border-width:2px}
#paint-step{margin-left:6px;border-width:2px}#paint-faces{margin:0 4px}#paint-faces i{width:31px;height:31px;border-width:2px;margin:0}#paint-faces i+ i{margin-left:3px}}
@media(max-width:500px) and (orientation:portrait){#paint-covers{flex-direction:column;top:12%;bottom:3%}#paint-covers button{width:68vw;height:23vh;margin:1.7vh 0;padding:2vw}#paint-covers button:nth-child(1){transform:rotate(-4deg)}#paint-covers button:nth-child(2){transform:translateX(4%)}#paint-covers button:nth-child(3){transform:rotate(4deg)}#paint-covers button:active{transform:scale(.94)}
#paint-bottom{bottom:7%;background:#17606755;border-radius:0 0 26px 26px;overflow:hidden;height:calc(1.95*var(--size))}#paint-bottom button{margin-bottom:14px}}
@media(max-width:435px){#paint-bottom .wax{width:8.35vw}#paint-bottom button:not(.wax){width:11.8vw;height:11.8vw;margin-left:1px;margin-right:1px}#paint-faces i{width:27px;height:27px}#paint-step{width:38px;height:38px}}
@media(max-width:375px){#paint{--size:43px}#paint-top #paint-pass{padding:2px}#paint-faces i{width:21px;height:21px}#paint-faces i+ i{margin-left:1px}}
@media(max-width:500px) and (orientation:portrait) and (min-height:650px){
 #paint-faces.short i{width:39px;height:39px}
 #paint-bottom{bottom:0;height:168px;overflow:visible;background:transparent}
 #paint-bottom button:not(.wax){position:absolute;bottom:114px;width:54px;height:54px}
 #paint-undo{left:9%}#paint-size{right:9%}
 #paint-bottom .wax{width:11.8vw;height:118px}
 #paint-step{width:48px;height:48px}
 #paint .live{width:37px;height:37px}
}
@media(max-width:360px) and (orientation:portrait){#paint-step{width:36px;height:36px}#paint-faces:not(.short) i:not(.active):not(.me){display:none}#paint-faces.short i{width:29px;height:29px}}
@media(prefers-reduced-motion:reduce){#paint *{animation:none!important;transition:none!important}}
`;
