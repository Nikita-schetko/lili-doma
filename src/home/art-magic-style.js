// The artwork is the centre of the stage. The large pictures on the tabs stay on a phone.
const symbols={
  watch:'<path fill="#fffcea" d="M2 18Q18-3 34 18Q18 39 2 18Z"/><circle cx="18" cy="18" r="9" fill="#60c2d9"/><circle cx="18" cy="18" r="4" fill="#754956"/><circle cx="21" cy="14" r="2.5" stroke="none" fill="white"/><path d="M18 2v2m-9 1 1 2m17-2-1 2"/>',
  secret:'<path fill="#ffe48d" stroke="none" d="M18 8 29 1l7 6-8 12Z"/><path fill="#82cedb" d="m19 6 11 11-7 5-3-1L8 33l-5-5 12-12-1-3Z"/><path fill="#ffc546" d="M18 6q2-4 5-1l8 8q3 3-1 5Z"/><circle cx="15" cy="21" r="2.3" fill="#fc705f"/>',
  puppet:'<path d="M18 23v10" stroke="#c18b58" stroke-width="5"/><path d="M18 25C-10 6 13-2 18 15 23-2 46 6 18 25" fill="#fb7a92"/><path d="M18 20Q1 11 5 24q6 9 13-1 7 10 13 1Q35 11 18 20" fill="#ffca54"/><path d="m13 5q5 1 5 12 0-11 5-12" fill="none"/><ellipse cx="18" cy="19" rx="3" ry="8" fill="#ffe6ae"/>',
  book:'<path fill="#58b4b9" d="M2 8h32v23H2Z"/><path fill="#fffced" d="M5 5q7-3 13 3 6-6 13-3v21q-7-2-13 3-6-5-13-3Z"/><path d="M18 9v19M9 12l5 1M9 17l5 1M9 22l5 1"/><path fill="#fc8679" d="M25 20q-8-6-4-8 2-1 4 2 3-4 4-1 1 2-4 7Z" stroke-width="1.5"/>',
  gift:'<path d="M18 12C-1-3 2 16 18 12 36-3 34 16 18 12" fill="#fe8088"/><path fill="#f6ad47" d="M5 14h26v17H5Z"/><rect fill="#ffdd66" x="3" y="12" width="30" height="7" rx="2"/><path fill="#f17686" d="M15 12h6v19h-6Z"/>',
  close:'<path d="M11 11l14 14M25 11 11 25" stroke-width="5"/>',
  pause:'<path d="M12 8v20m12-20v20" stroke-width="7"/>',
  go:'<path d="M10 6q1-2 4 0l17 11q1 1 0 2L14 30q-4 3-4-1Z" fill="#60b483"/>',
  next:'<path d="m14 8 10 10-10 10" stroke-width="5" fill="none"/>',
  back:'<path d="M22 8 12 18l10 10" stroke-width="5" fill="none"/>',
  rewind:'<path d="M7 14C11 1 33 4 30 20 29 30 14 35 7 24M6 7v9h9" stroke-width="3.5" fill="none"/>',
  zoom:'<circle cx="15" cy="15" r="11" fill="#a8e6ff"/><path d="m24 24 7 7" stroke-width="5"/><path d="M10 15h10m-5-5v10"/>',
  less:'<circle cx="15" cy="15" r="11" fill="#a8e6ff"/><path d="m24 24 7 7" stroke-width="5"/><path d="M10 15h10"/>',
  add:'<path fill="#fff" d="M4 3h16l6 7v22H4Z"/><circle cx="24" cy="22" r="10" fill="#8cdb9e"/><path d="M19 22h10m-5-5v10"/>',
  project:'<rect x="4" y="5" width="28" height="19" rx="4" fill="#92d8d9"/><path d="M14 24 9 31M22 24l5 7M8 12h5M8 17h5" fill="none" stroke-width="3"/><circle cx="24" cy="15" r="8" fill="#f8bc52"/><circle cx="24" cy="15" r="4" fill="#fff9d7" stroke="none"/>',
  download:'<path d="M10 3h11l6 7v12H10Z" fill="#fffced"/><path d="M21 3v7h6" fill="#fee295"/><path d="M4 21v10h28V21h-7v4H11v-4Z" fill="#58beba"/><path d="M15 10h6v7h4l-7 7-7-7h4Z" fill="#ffc645"/>',
  take:'<path fill="#fff" d="M4 3h16l6 7v22H4Z"/><circle cx="24" cy="22" r="10" fill="#ff938d"/><path d="M19 22h10"/>',
  film:'<rect x="3" y="11" width="30" height="20" rx="3" fill="#756490"/><path fill="#fff7d6" d="m2 8 30-6 1 5-30 6Z"/><path d="M7 8l3 3m5-5 3 3m5-5 3 3"/><path fill="#ffdf7f" stroke="none" d="M15 16v11l9-6Z"/>'
};
export function sign(key){
  return '<svg width="36" height="36" viewBox="0 0 36 36" stroke="#643e38" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+symbols[key]+'</svg>'
}

export const magicStyle=`
#art-magic{--size:58px;--edge:#6c4036;--ink:#623830;position:fixed;top:0;left:0;width:100%;height:100%;z-index:100020;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;overflow:hidden;color:var(--ink);background-color:#286d75;background-image:radial-gradient(circle,#ffffff20 1.4px,transparent 2px),radial-gradient(ellipse at center,#6fcab4,#216170);background-size:23px 23px,100% 100%;padding:12px;padding:var(--y,12px) var(--x,12px)}
#art-magic button{display:flex;align-items:center;justify-content:center;border:3px solid var(--edge);border-radius:20px;background:#fff5d7;box-shadow:inset 0 -4px #68392922,0 3px var(--edge),0 6px 7px #1b343452;padding:5px 8px 7px;height:var(--size);min-width:var(--size);font-size:17px;white-space:nowrap;color:var(--ink);line-height:1;touch-action:none}
#art-magic button:active{box-shadow:inset 0 3px #633b3530,0 1px var(--edge)}
#art-magic button:disabled{opacity:.55;cursor:default}
#art-magic button[data-magic=close]{border-radius:50%;background:#ffccb5;padding:5px;margin-left:18px}
#art-magic button[aria-pressed=true],#art-magic .gold{background:#ffdb58;box-shadow:inset 0 -5px #ed9e38,0 3px var(--edge),0 5px 7px #1b343452}
#art-magic button[aria-pressed=true]{border-color:#7b411f;outline:3px solid #fffcdb;outline-offset:2px}
#art-magic button svg{display:block;flex:none;width:36px;height:36px}
#art-magic button span{margin:0 6px}
#art-magic nav,#art-magic footer{display:flex;align-items:center;justify-content:center;flex:none;max-width:100%;margin:4px 0 7px}
#art-magic nav button+button,#art-magic footer>*+*{margin-left:10px}
#art-magic .theatre{width:100%;min-height:0;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center}
#art-magic .scene{width:100%;display:flex;position:relative;align-items:center;justify-content:center;flex:1;min-height:0;margin:15px 0 21px}
#art-magic .sheet{position:relative;box-shadow:0 3px #eddac1,0 6px #fff9e7,0 8px #cf9873,0 14px 18px #213d5066;border-radius:9px;overflow:hidden;background:#fffdf6;touch-action:none}
#art-magic .sheet>canvas{display:block;width:100%;height:100%}
#art-magic[data-mode="secret"] canvas,#art-magic[data-mode="puppet"] canvas,#art-magic[data-mode="gift"] canvas{cursor:pointer}
#art-magic .caption{padding:6px 14px;margin-top:9px;line-height:1.15;color:#fff9df;text-shadow:0 2px 0 #14354275;text-align:center;font-size:22px;flex:none}
#art-magic .magic-number{font-size:21px;min-width:51px;text-align:center;color:#fffce1;text-shadow:0 2px #235050}
#art-magic footer{width:100%}
#art-magic input[type=range]{width:160px;flex:0 1 310px;min-width:0;height:48px;margin-top:0;margin-bottom:0;accent-color:#ffdd66;cursor:pointer}
#art-magic .patches{position:absolute;left:0;top:0;bottom:0;right:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:4px;background:#ffedcc}
#art-magic .patches button{margin:4px;min-width:0;min-height:0;width:auto;height:auto;padding:0;overflow:hidden;border-radius:12px}
#art-magic .patches button canvas{height:100%;width:100%;display:block;pointer-events:none}
#art-magic .flip{animation:artMagicFlip .28s ease-out}
@keyframes artMagicFlip{0%{transform:perspective(640px) rotateY(-32deg);opacity:.6}100%{transform:perspective(640px) rotateY(0);opacity:1}}
@media (max-width:856px){#art-magic nav button span{display:none}}
@media (max-width:600px),(max-height:515px){
 #art-magic{--size:46px;padding:8px}
 #art-magic .caption{margin-top:4px;font-size:18px;padding:4px}
 #art-magic .scene{margin:8px 0 15px}
 #art-magic nav button+button,#art-magic footer>*+*{margin-left:7px}
 #art-magic nav button span{display:none}
 #art-magic button{padding:4px;font-size:15px;border-radius:16px}
 #art-magic button svg{width:30px;height:30px}
 #art-magic button[data-magic=close]{margin-left:11px}
 #art-magic .magic-number{font-size:17px;min-width:44px}
 #art-magic .patches button{margin:2px;border-width:2px}
}
@media (max-width:378px){#art-magic{--size:44px}#art-magic nav button+button,#art-magic footer>*+*,#art-magic button[data-magic=close]{margin-left:4px}}
@media (max-height:410px){
 #art-magic{padding:4px 7px}
 #art-magic .caption{display:none}
 #art-magic nav,#art-magic footer{margin:0 0 5px}
}
@media (max-width:560px){#art-magic .many button span{display:none}}
#art-magic .lights{display:none}
#art-magic .magic-heading{display:flex;align-items:center;justify-content:center;max-width:100%;flex:none}
#art-magic [data-magic=project]{margin:8px 0 0 10px}
#art-magic.projecting{background:transparent;justify-content:flex-end}
#art-magic.projecting:after{display:none}
#art-magic.projecting>*:not([data-magic=return]),#art-magic:not(.projecting) [data-magic=return]{display:none}
#art-magic [data-magic=return]{margin-bottom:8px}
@media (max-width:420px),(max-height:410px){#art-magic [data-magic=project] span{display:none}}
@media (max-width:365px){
 #art-magic .many{position:relative;margin-top:27px}
 #art-magic .many .magic-number{position:absolute;top:-25px;left:0;width:100%;margin:0}
}
@media (max-aspect-ratio:2/3) and (min-height:620px){
 #art-magic .lights{display:block;position:absolute;top:0;left:0;width:100%;height:11%}
 #art-magic .theatre{flex:0 1 auto;height:calc(75vw + 91px)}
 #art-magic .caption{margin:18px 0 9px}
 #art-magic footer{margin-top:14px}
 #art-magic:after{content:"";pointer-events:none;position:absolute;bottom:0;left:0;width:100%;height:10%;background:radial-gradient(ellipse at 90% 140%,#7ec9ac 0%,#7ec9ac 58%,transparent 59%),radial-gradient(ellipse at 10% 180%,#5fae99 0%,#5fae99 62%,transparent 63%)}
}
@media (prefers-reduced-motion:reduce){#art-magic .flip{animation:none}}
`;
