// Safari enlarges the page on two quick taps, although the page forbids it: while a frame is being drawn the word
// `touch-action` comes too late for it (WebKit bug 218015). It ignores user-scalable=no altogether, no script can
// bring the size back, and it stays even after a reload. So Safari never gets the quick second tap: its click is
// made here. If the page has grown all the same, the fingers are free to pinch it back.
// And a slow thumb: Safari makes no click at all when a button was held for longer than a second, or for .7 s right
// after another tap. The child has pressed and nothing happens. That click is made here as well.
const quick=500,near=60,still=14,slow=700,far=(a,b,d)=>Math.hypot(a.x-b.x,a.y-b.y)>d;
const own='button,a,label,input,textarea,[role="button"]',press='button,[role="button"]';

// Returns a function that says whether the page is enlarged just now.
export function holdSize(win=window){
  // Only Safari on a touch screen has both. The others keep to what the page forbids.
  if(!('ongesturestart' in win)||!('ontouchstart' in win))return ()=>false;
  const doc=win.document,root=doc.documentElement,view=win.visualViewport,on=(name,fn,passive)=>doc.addEventListener(name,fn,{capture:true,passive:!!passive});
  let finger=null,last=null;
  const enlarged=()=>root.clientWidth/(view?view.width:win.innerWidth)>1.03;
  const mark=()=>{const is=enlarged();if(is!==root.classList.contains('enlarged'))root.classList.toggle('enlarged',is)};
  if(view)view.addEventListener('resize',mark);
  on('touchstart',e=>{
    mark();const t=e.changedTouches[0];
    finger=e.touches.length===1?{id:t.identifier,x:t.clientX,y:t.clientY,at:e.timeStamp}:null
  },true);
  on('touchend',e=>{
    const f=finger,t=e.changedTouches[0],p={x:t.clientX,y:t.clientY,at:e.timeStamp},before=last;finger=last=null;
    if(!f||t.identifier!==f.id||far(p,f,still)||enlarged())return;
    const long=p.at-f.at>slow;if(long&&!(e.target.closest&&e.target.closest(press)))return;
    last=p;
    if(!long&&(!before||f.at-before.at>quick||far(p,before,near))||!e.cancelable||e.defaultPrevented)return;
    e.preventDefault();
    // What was tapped may be gone by now, and what lies beneath it was not meant.
    const from=e.target.closest&&e.target.closest(own)||e.target,at=doc.elementFromPoint(p.x,p.y);
    if(!at||!from.contains(at)||from.disabled)return;
    if(/^(INPUT|TEXTAREA)$/.test(from.tagName))from.focus();
    at.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:win,detail:1,clientX:p.x,clientY:p.y}))
  });
  const hold=e=>{if(e.cancelable&&!enlarged())e.preventDefault()};
  on('gesturestart',hold);on('gesturechange',hold);
  // Safari before 13 knows no `touch-action:none`.
  if(!(win.CSS&&win.CSS.supports&&win.CSS.supports('touch-action','none')))on('touchmove',e=>{if(e.touches.length>1)hold(e)});
  mark();return enlarged
}
