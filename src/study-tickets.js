// How a ticket looks when it comes and goes: a present floats down under a small umbrella, an earned one
// flies in, a spent one is bitten through by Lili. Small, at the side, and gone after two seconds.
// tickets.js says what has happened: {why:'gift'|'earned'|'spent'|'free',more,count,trials}.
const css=`
#ticket-fly{position:fixed;left:14px;top:33%;z-index:5;width:310px;height:0;pointer-events:none;text-align:center;font-weight:bold;color:#5f3a30}
#ticket-fly div{position:absolute;left:0;right:0;display:flex;align-items:center;animation:ticketIn 2.6s ease-out both}
#ticket-fly svg{width:88px;height:88px;flex:none}#ticket-fly b{margin-left:4px;padding:8px 15px;border-radius:20px;background:#fff5dc;border:3px solid #a4603d;box-shadow:0 4px 0 #a4603d;font-size:18px;line-height:1.15;text-align:left}
@keyframes ticketIn{0%{transform:translateY(-60px) scale(.5);opacity:0}16%{transform:none;opacity:1}84%{transform:none;opacity:1}100%{transform:translateY(-26px) scale(.9);opacity:0}}
#ticket-fly .gift{animation:ticketFall 3.4s ease-in-out both}@keyframes ticketFall{0%{transform:translate(-40px,-190px) rotate(12deg);opacity:0}15%{opacity:1}35%{transform:translate(24px,-90px) rotate(-11deg)}58%{transform:none;opacity:1}88%{transform:none;opacity:1}100%{transform:translateY(-20px);opacity:0}}
#ticket-fly .l{animation:ticketL .5s 1s ease-in both}#ticket-fly .r{animation:ticketR .5s 1s ease-in both}@keyframes ticketL{100%{transform:translate(-9px,7px) rotate(-15deg)}}@keyframes ticketR{100%{transform:translate(11px,10px) rotate(17deg)}}
@media(max-width:540px){#ticket-fly{top:48%;left:6px}#ticket-fly svg{width:68px;height:68px}#ticket-fly b{font-size:16px;padding:6px 11px}}`;
const half='<path d="M6 18h52v9a5 5 0 0 0 0 10v9H6v-9a5 5 0 0 0 0-10z" fill="#ff9d8a"/>',heart='<path d="M24 40c-6-4-8-7-6.500-10 1.500-2.500 5-2 6.500.800 1.500-2.800 5-3.300 6.500-.800 1.500 3-.500 6-6.500 10z" fill="#fff6cf" stroke-width="2"/>',ink='stroke="#7a3a28" stroke-width="3" stroke-linejoin="round"';
const torn=`<svg viewBox="0 0 64 64" aria-hidden="true"><defs><clipPath id="ticket-a"><path d="M0 0H36L40 22 34 28 41 33 35 40 39 64H0Z"/></clipPath><clipPath id="ticket-b"><path d="M64 0H36L40 22 34 28 41 33 35 40 39 64H64Z"/></clipPath></defs><g ${ink}><g class="l"><g clip-path="url(#ticket-a)">${half+heart}</g></g><g class="r"><g clip-path="url(#ticket-b)">${half}</g></g></g></svg>`;
const parachute=`<svg viewBox="0 0 64 64" aria-hidden="true"><g ${ink}><path d="M6 24C8 2 56 2 58 24Q51 18 45 24 38 18 32 24 26 18 19 24 13 18 6 24Z" fill="#8fd763"/><path d="M8 24 26 44M56 24 38 44M32 24V44" fill="none" stroke-width="2"/><g transform="translate(14 38) scale(.56)">${half+heart}</g></g></svg>`;
export function drawTickets({hud,tickets,use,sound,say=()=>{}}){
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  const root=document.createElement('div');root.id='ticket-fly';root.setAttribute('aria-hidden','true');document.body.appendChild(root);
  const queue=[];let busy=0;
  function next(){
    const q=queue.shift();if(!q){busy=0;root.innerHTML='';return}
    const e=document.createElement('div');e.className=q.why;e.innerHTML=(q.why==='spent'?torn:q.why==='gift'?parachute:use('ticket-icon'))+'<b></b>';e.lastChild.textContent=q.text;root.innerHTML='';root.appendChild(e);
    sound.play(q.why==='spent'?'paper':'found',2,.6);busy=setTimeout(next,q.why==='gift'?3400:2600)
  }
  const put=(why,text)=>{if(queue.length<3)queue.push({why,text});if(!busy)next()};
  const word=n=>n===1?'билетик':n>1&&n<5?'билетика':'билетиков';
  tickets.show=d=>{
    if(d.why==='gift')put('gift',d.more>1?'Подарок: '+d.more+' '+word(d.more)+'!':'Билетик в подарок!');
    else if(d.why==='earned'&&!d.quiet)put('earned','Плюс '+d.more+' '+word(d.more)+'!');
    else if(d.why==='spent')put('spent',d.count?'Осталось: '+d.count:'Последний билетик!');
    // The free goes are not counted out loud, only the last one is.
    else if(d.why==='free'&&!d.trials)say('Дальше играем по билетикам!',2.6)
  };
  // The present comes by itself, not only when somebody looks into the window.
  setInterval(()=>{if(tickets.ready&&tickets.known()&&!document.hidden&&!hud.hidden&&hud.offsetWidth)tickets.drip()},45000);
  return {put}
}
