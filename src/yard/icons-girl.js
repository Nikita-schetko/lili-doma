// Pictures for girl-play.js: Lili is called, gives a paw, spins, waits and jumps; a hand on
// the head of somebody else's dog and of a cat. Skin and mint sleeve are always the girl's.
const ink='#5f3a30',grey='#d3c9cd',dark='#6a5c69',cream='#f6e9db',skin='#f8cda9',mint='#8fcdbf',coral='#ff6f61';
const icon=(id,body)=>`<symbol id="cmd-${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const wide='<g stroke="none" fill="#342630"><circle cx="-8.500" cy="-3" r="4.800"/><circle cx="8.500" cy="-3" r="4.800"/></g><g stroke="none" fill="#fff"><circle cx="-7" cy="-5" r="1.800"/><circle cx="10" cy="-5" r="1.800"/></g>';
const glad='<path d="M-14-1Q-10-8-5-1M5-1Q10-8 14-1" fill="none"/>';
const tongue='<path fill="#ff8f9b" d="M-6 13Q0 27 6 13Z"/>';
const nose='<ellipse cx="0" cy="7" rx="5" ry="3.500" fill="#342630" stroke="none"/>';
const lili=(look,more='')=>`<path fill="${dark}" d="M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z"/><path fill="${grey}" d="M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z"/><ellipse fill="${cream}" stroke="none" cx="0" cy="11" rx="12" ry="9"/>${look}${nose}${more}`;
// Any dog and any cat: not Lili, one sees that at once.
const pup=`<path fill="#a8703f" d="M-14-14C-28-16-30 10-19 13L-8-6ZM14-14C28-16 30 10 19 13L8-6Z"/><path fill="#e6b06f" d="M-17-4Q-16-20 0-20T17-4Q19 22 0 22T-17-4Z"/><ellipse fill="${cream}" stroke="none" cx="0" cy="11" rx="11" ry="9"/>${glad}${nose}${tongue}`;
const puss=`<path fill="#f0a24f" d="M-19-24-7-17Q0-19 7-17L19-24 20-2Q19 20 0 20T-20-2Z"/><path fill="none" d="M-13 0Q-9 5-5 0M5 0Q9 5 13 0M-3 12Q0 9 0 8 0 9 3 12M-31 4-21 6M-30 13-20 11M31 4 21 6M30 13 20 11"/><path fill="#ff8f9b" stroke="none" d="M-3.500 5H3.500L0 9Z"/>`;
// Her hand comes down on it from above, sleeve and all.
const stroke=`<path fill="${mint}" d="M62 1 64 18 51 22 44 9Z"/><path fill="${skin}" d="M46 9Q32 6 22 13 17 17 21 20 26 22 32 19 29 26 34 27 45 28 52 20Z"/>`;
const heart=(x,y,k)=>put(x,y,k,'<path fill="#ff5d6e" d="M0 9C-14-1-9-12 0-5 9-12 14-1 0 9Z"/>');
const around=`<path d="M10 42A25 21 0 1 1 43 55" fill="none" stroke="#fff" stroke-width="10"/><path d="M10 42A25 21 0 1 1 43 55" fill="none" stroke="${coral}" stroke-width="5"/><path fill="${coral}" stroke="${coral}" d="M45 47 32 57 46 62Z"/>`;
export const girlIcons=
  // The call flies over to her in three arcs, and her ears are up already.
  icon('call',put(38,33,.84,lili(wide,tongue),6)+`<g fill="none" stroke="${coral}" stroke-width="4"><path d="M15 28Q19 36 15 44"/><path d="M8 22Q15 36 8 50"/></g>`)+
  // A grey paw in a small open hand.
  icon('paw',`<path fill="${grey}" d="M62 3 47 1 31 20Q24 21 24 28 23 34 29 36 33 41 39 38 45 40 48 34 52 31 50 26L63 16Z"/><path d="M31 30V35M38 31V37" fill="none" stroke-width="2.600"/><path fill="${mint}" d="M1 47 3 63 19 63 18 45Z"/><path fill="${skin}" d="M17 47Q22 38 30 41L40 44 53 39Q61 38 60 44 57 52 45 56L31 60 18 61Z"/>${heart(14,16,1)}`)+
  icon('spin',put(31,31,.74,lili(glad,tongue),-10)+around)+
  // She sits, all eyes, before a flat hand.
  icon('stay',put(43,37,.80,lili(wide))+`<path fill="${mint}" d="M1 63V50H20V63Z"/><path fill="${skin}" d="M3 50V25Q3 21 6 21T9 25V13Q9 9 12 9T15 13V24 11Q15 7 18 7T21 11V25 16Q21 12 24 12T27 16V36L31 31Q35 29 35 34L24 50Z" transform="translate(-1 0)"/>`)+
  // One leap over her arm.
  icon('up',`<path d="M7 44Q12 6 33 8 52 9 56 32" fill="none" stroke="${coral}" stroke-width="4.600"/><path fill="${coral}" stroke="${coral}" d="M49 30 57 40 62 28Z"/>${put(31,27,.62,lili(glad,tongue),-10)}<path fill="${mint}" d="M1 48 2 62 34 60 33 47Z"/><path fill="${skin}" d="M33 47Q42 44 50 48L60 49Q63 52 59 54L46 58 34 60Z"/>`)+
  icon('pet',put(29,40,.86,pup)+stroke+heart(10,13,1))+
  icon('puss',put(29,42,.86,puss)+stroke+heart(10,13,1));
