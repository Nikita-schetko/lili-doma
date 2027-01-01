// The two rings of buttons stay outside the sheet, so the stylus can run past an edge.
export const artStyle=`
#art-studio{position:fixed;left:0;top:0;right:0;bottom:0;z-index:73;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(#29142d14,#3b223847);color:#63372c;font-size:17px;--cell:54px;--edge:#286e70;--gold:#ffce53;padding:var(--y) var(--x);pointer-events:auto}
#art-studio [hidden],#art-studio[hidden]{display:none!important}
#art-studio button{font:inherit;color:#61352b;line-height:1.06;min-width:44px;min-height:44px;border:2.5px solid #a36141;border-radius:19px;background:linear-gradient(#fffef8,#fff2d5);box-shadow:0 3px 0 #965538,0 5px 9px #442b3024;padding:3px 8px;margin:3px 4px 5px}
#art-studio button:active{box-shadow:0 1px 0 #965538}
#art-studio button:disabled{opacity:.48;transform:none}
#art-studio button svg,#art-studio .art-head svg{height:36px;width:36px;flex-shrink:0;display:block}
#art-studio button span{margin:0 4px}
#art-studio .gold{background:linear-gradient(#ffec9d,var(--gold))}
#art-studio .mint,#art-studio button[aria-pressed=true]{background:#c6f8e9;border-color:var(--edge);box-shadow:0 3px 0 var(--edge)}
#art-studio .art-head,#art-studio .art-line,#art-studio .art-pens,#art-studio .art-side,#art-studio .crew{display:flex;align-items:center;justify-content:center}
#art-studio .art-head{width:100%;max-width:1020px;position:relative;flex-shrink:0;justify-content:space-between}
#art-studio .art-head .crew{flex:1;justify-content:flex-start}
#art-studio .art-head .crew:empty{display:none}
#art-studio .art-head .who{display:flex;align-items:center;justify-content:center;background:#f0fffb;color:#175a63;border:3px solid var(--edge);border-radius:26px;padding:2px 12px 2px 6px;margin-right:6px}
#art-studio .art-head .who span{max-width:175px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin-left:4px}
#art-studio .art-head button.circle{padding:2px;border-radius:50%;width:46px;height:46px}
#art-studio .art-head .crew button{border-radius:24px;padding:2px 6px}
#art-studio .crew button svg+svg{width:24px;margin-left:-5px;transform:translateY(6px)}
#art-studio .art-line{margin:9px auto;flex-shrink:0}
#art-studio .art-side{flex-direction:column;margin-right:10px;border:3px solid var(--edge);background:#fff0c9;border-radius:24px;padding:6px 4px;box-shadow:0 5px 0 #29515587}
#art-studio .art-side button{height:var(--cell);width:var(--cell);padding:2px;flex-shrink:0}
#art-studio .art-side [aria-pressed=true]{background:#ffe47d;transform:rotate(-5deg)}
#art-studio .art-pad{position:relative;background:#fffdf6;border-radius:15px;box-shadow:0 0 0 3px var(--edge),0 6px 0 2px #71babb,0 10px 20px #62283055;overflow:visible}
#art-studio .art-pad:before{content:'';position:absolute;pointer-events:none;background:radial-gradient(ellipse 4px 9px at center,#f9b659 0 50%,#79422e 65% 90%,transparent 100%) 0 0/8.333% 100%;top:-11px;left:4%;width:92%;height:19px;z-index:1}
#art-studio .art-pad canvas{display:block;width:100%;height:100%;border-radius:14px;touch-action:none;cursor:crosshair}
#art-studio .art-pens{position:relative;background:#ffefce;border:3px solid #985537;border-radius:21px;box-shadow:0 4px 0 #a76343;margin-top:10px;padding:0 7px;flex-shrink:0;max-width:100%;flex-wrap:wrap}
#art-studio .art-pens button{height:54px;width:54px;padding:0;margin:0;background:none;box-shadow:none;border:none}
#art-studio .art-pens svg{width:48px;height:58px;margin-top:-7px}
#art-studio .art-pens button[aria-pressed=true] svg{transform:translateY(-6px) scale(1.15)}
#art-studio .art-pens button[aria-pressed=true]:after{position:absolute;bottom:2px;right:0;content:'';background:#f7ffff;border:3px solid #276266;border-radius:50%;height:14px;width:14px}
#art-studio .art-pens button[aria-pressed=true]:before{content:'';position:absolute;z-index:2;bottom:8px;right:7px;width:4px;height:8px;border:solid #276266;border-width:0 3px 3px 0;transform:rotate(45deg)}
#art-studio .art-tip{position:absolute;transform:translate(-25%,-20%);pointer-events:none;filter:drop-shadow(0 2px 2px #5a312c73);z-index:3}
#art-studio .art-tip svg{width:50px;height:50px}
#art-stylus{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:94%;display:flex;flex-direction:column;align-items:center;pointer-events:none;text-align:center;color:#276c70;font-size:20px;line-height:1.15}
#art-stylus svg{width:190px;max-width:54%;margin-bottom:7px}
#art-stylus .art-pen-nib{transform:translate(136px,51px)}
@media(max-width:590px),(max-height:490px){#art-stylus{font-size:15px}}
@media(prefers-reduced-motion:no-preference){
 #art-stylus{animation:art-gently 5.7s ease both}
 #art-stylus .art-pen-nib{animation:art-taps 1.7s ease-in-out both}
 #art-stylus svg>g:first-child path{animation:art-twinkle .25s .35s ease both}
 #art-stylus svg>g:first-child path:nth-child(2){animation-delay:.85s}
 #art-stylus svg>g:first-child path:nth-child(3){animation-delay:1.35s}
}
@keyframes art-gently{0%,100%{opacity:0}7%,90%{opacity:1}}
@keyframes art-twinkle{from{opacity:0}to{opacity:1}}
@keyframes art-taps{
 0%{transform:translate(39px,47px)}21%{transform:translate(39px,70px)}
 38%{transform:translate(87px,32px)}50%{transform:translate(87px,53px)}
 68%{transform:translate(135px,47px)}80%{transform:translate(135px,70px)}
 100%{transform:translate(136px,51px)}
}
#art-studio .art-tip svg+svg{width:30px;height:30px;margin-left:-19px}
#art-studio .art-toast{position:absolute;bottom:16%;max-width:90%;z-index:6;border:2px solid #a36141;padding:10px 18px;border-radius:24px;box-shadow:0 5px 10px #57352d45;background:#fff6dc;text-align:center;pointer-events:none}
#art-studio .art-toast:empty{display:none}
#art-studio .art-shade{position:absolute;top:0;right:0;bottom:0;left:0;z-index:4;background:#38222666;display:flex;align-items:center;justify-content:center}
#art-studio .art-card{background:#fff3da;border:4px solid var(--edge);border-radius:25px;width:94%;max-width:790px;max-height:92%;overflow-y:auto;box-shadow:0 6px 0 #62afb0,0 12px 28px #47292166;padding:14px;touch-action:pan-y;-webkit-overflow-scrolling:touch}
#art-studio .art-card *{touch-action:pan-y}
#art-studio .art-row{display:flex;align-items:center;justify-content:center;flex-wrap:wrap}
#art-studio .art-title{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
#art-studio .art-title strong{font-size:23px;line-height:1.1;display:block}
#art-studio .art-title small{display:block;color:#326861;font-size:14px}
#art-studio .art-card .hero{display:flex;align-items:center;justify-content:space-evenly;margin:5px auto 12px}
#art-studio .art-card .hero canvas{width:48%;max-width:345px;border:5px solid #d8a367;border-radius:15px;box-shadow:0 3px 0 #a86d45;background:#fffdf6}
#art-studio .art-card .stack{display:flex;flex-direction:column;width:46%}
#art-studio .art-card .stack button{margin-bottom:8px;justify-content:flex-start}
#art-studio .art-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));grid-gap:7px}
#art-studio .art-grid button{padding:6px;min-width:0;flex-direction:column;white-space:normal;margin:4px;position:relative}
#art-studio .art-grid button canvas{width:100%;border-radius:10px;pointer-events:none}
#art-studio .art-grid button svg{width:52px;height:52px}
#art-studio .art-grid .secret{position:absolute;top:4px;right:5px;width:29px;height:29px}
#art-studio .art-row .name{flex:1;margin:5px;display:flex;align-items:center}
#art-studio .art-row .name svg{width:42px;height:42px}
#art-studio .art-row .name span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:12em}
#art-studio .art-size{display:block;border-radius:50%;background:currentColor}
#art-studio .art-card a{color:#17606c;padding:12px;text-decoration:underline;display:block}
#art-studio .art-grid .secret svg{height:28px;width:28px}
#art-studio .art-head.crowd button span{display:none}
@media(max-width:870px),(max-height:590px){
 #art-studio{--cell:44px;font-size:15px}
 #art-studio .art-pens button{width:44px;height:44px}
 #art-studio .art-pens svg{width:42px;height:48px}
 #art-studio .art-side button{margin:1px 1px 4px}
 #art-studio .art-side svg,#art-studio .art-head svg,#art-studio button svg{width:30px;height:30px}
 #art-studio .art-head button{margin-left:2px;margin-right:2px;padding:2px 5px}
 #art-studio .art-head button span,#art-studio .who span{display:none}
 #art-studio .art-side{padding:3px}
}
@media(max-height:490px) and (orientation:landscape){
 #art-studio{padding:4px 12px}
 #art-studio .art-side{flex-direction:row;flex-wrap:wrap;width:108px;padding:2px}
 #art-studio .art-line{margin:6px auto}
 #art-studio .art-pens{margin-top:6px;padding:0 2px}
 #art-studio .art-head.crowd .who{display:none}
 #art-studio .art-head.crowd .crew button{padding:1px 3px}
 #art-studio .art-head.crowd .crew button svg+svg{position:absolute;right:-6px;bottom:4px}
}
@media(max-width:590px) and (orientation:portrait){
 #art-studio .art-line{flex-direction:column-reverse;margin-bottom:0}
 #art-studio .art-side{flex-direction:row;margin:12px 0 0;max-width:100%;flex-wrap:wrap}
 #art-studio .art-pens{width:292px;margin-top:15px;padding:3px}
 #art-studio .art-pens svg{height:40px;margin:0}
 #art-studio .art-pens button[aria-pressed=true] svg{transform:translateY(-3px) scale(1.15)}
 #art-studio .art-head{flex-wrap:wrap;justify-content:center}
 #art-studio .art-head .crew{flex-basis:100%;justify-content:center}
 #art-studio .art-head .crew:not(:empty)~button{margin-left:1px;margin-right:1px}
 #art-studio .art-head .who{margin-right:0}
 #art-studio .art-title strong{font-size:19px}
 #art-studio .art-card{padding:9px}
 #art-studio .art-card .hero{flex-direction:column}
 #art-studio .art-card .hero canvas{width:78%;max-width:230px}
 #art-studio .art-card .stack{width:100%;margin-top:10px;flex-direction:row;flex-wrap:wrap;justify-content:center}
 #art-studio .art-card .stack button{font-size:14px}
 #art-studio .art-card .art-row .name{flex-basis:100%;justify-content:center}
}
`;
