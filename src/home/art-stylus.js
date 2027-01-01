import {isIPad} from '../ipad.js';

const key='lili.3d.art.stylus';
let seen=false;
// An iPad is a reason to offer the pen, not evidence of a connected stylus.
// Only bindPaper changes input mode, on a real pen event.
export function stylusHint(){
  let el,timer;
  function hide(){
    if(!el)return;
    clearTimeout(timer);el.remove();el=null
  }
  function show(paper){
    if(seen||!isIPad(navigator))return;
    seen=true;
    try{if(localStorage.getItem(key))return;localStorage.setItem(key,'1')}catch(e){}
    el=document.createElement('div');el.id='art-stylus';el.setAttribute('role','status');
    el.innerHTML=`<svg viewBox="0 -34 204 132" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
      <g stroke-width="2.6" stroke="#9c5635">
        <path fill="#ff9389" d="M39 54l5 10 12 2-9 8 2 11-10-5-10 5 2-11-9-8 12-2Z"/>
        <path fill="#ffcf49" d="M87 31l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2Z"/>
        <path fill="#72d6c4" stroke="#286e70" d="M135 54l5 10 12 2-9 8 2 11-10-5-10 5 2-11-9-8 12-2Z"/>
      </g>
      <g class="art-pen-nib" stroke="#74433c" stroke-width="2.6">
        <path fill="#fff" d="M2-3 8-19 47-58Q56-63 60-52L19-8Z"/>
        <path fill="#dfedf3" d="M2-3 8-19 19-8Z"/><path fill="#ffb658" d="M39-50 45-56 56-45 50-39Z"/>
        <path d="M2-3 6-6" stroke-width="4"/>
      </g></svg><span>Попробуй рисовать стилусом!</span>`;
    paper.appendChild(el);timer=setTimeout(hide,5700)
  }
  return {show,hide}
}
