// Pictures for roles.js: Lili begs for water, for the ball or a snowball, and Lili on her back.
const ink='#5f3a30',grey='#d3c9cd',dark='#6a5c69',cream='#f6e9db';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
// The eyes are the whole story: huge, with a light in each, and the brows go up in the middle.
const eyes='<g stroke="none"><circle cx="-9" cy="-3" r="6.200" fill="#342630"/><circle cx="9" cy="-3" r="6.200" fill="#342630"/><circle cx="-7" cy="-5.500" r="2.400" fill="#fff"/><circle cx="11" cy="-5.500" r="2.400" fill="#fff"/></g><path d="M-16-11-7-15M16-11 7-15" fill="none" stroke-width="3.200"/>';
const head=(look,more='')=>`<path fill="${dark}" d="M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z"/><path fill="${grey}" d="M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z"/><ellipse fill="${cream}" stroke="none" cx="0" cy="11" rx="12" ry="9"/>${look}<ellipse cx="0" cy="7" rx="5" ry="3.500" fill="#342630" stroke="none"/>${more}`;
// Her paw is held up next to the thing she wants.
const paw=`<path fill="${grey}" d="M45 62V50Q39 47 41 41 42 36 48 37 53 33 57 38 62 40 60 46 60 49 56 51V62Z"/><path d="M48 42V45M53.500 42V45" fill="none" stroke-width="2.400"/>`;
const beg=(id,thing)=>icon('beg-'+id,put(24,40,.86,head(eyes),-9)+paw+thing);
export const rolesIcons=
  beg('water',put(48,17,.50,'<path fill="#6fd0f2" d="M0-27C12-9 20 0 20 10A20 19 0 0 1-20 10C-20 0-12-9 0-27Z"/><path d="M-11 10q1 9 10 11" fill="none" stroke="#fff" stroke-width="5"/>'))+
  beg('ball',put(48,17,.52,'<circle cx="0" cy="0" r="25" fill="#cfea4b"/><path d="M-19-16q15 15 1 33M19-16q-15 15-1 33" fill="none" stroke="#fffdf0" stroke-width="6"/>'))+
  beg('snow',put(48,17,.52,'<circle cx="0" cy="0" r="25" fill="#f4fbff"/><path d="M-14 5q3 10 13 12M-10-9q4-6 11-6" fill="none" stroke="#a9cfe6" stroke-width="6"/>'))+
  // Seen from above: flat on her back, all four pads to the sky, and she wriggles from side to side.
  icon('roll',`<path fill="#8fd063" d="M4 40 1 33 8 35 9 27 14 33 20 24 44 24 50 33 55 27 56 35 63 33 60 40 63 48 57 48 57 55 50 54 46 61 38 58 32 62 26 58 18 61 14 54 7 55 7 48 1 48Z" stroke="none"/>`+
    `<path d="M22 40 10 32M42 40 54 32M24 52 13 57M40 52 51 57" fill="none" stroke-width="13"/><path d="M22 40 10 32M42 40 54 32M24 52 13 57M40 52 51 57" fill="none" stroke="${grey}" stroke-width="7.400"/>`+
    `<ellipse cx="32" cy="46" rx="14" ry="13.500" fill="${grey}"/><ellipse cx="32" cy="47.500" rx="8.500" ry="8.500" fill="${cream}" stroke="none"/>`+
    '<g fill="#6a5c69" stroke="none"><circle cx="10" cy="32" r="3"/><circle cx="54" cy="32" r="3"/><circle cx="13" cy="57" r="3"/><circle cx="51" cy="57" r="3"/></g>'+
    put(32,20,.7,head('<path d="M-14-1Q-10-8-5-1M5-1Q10-8 14-1" fill="none"/>','<path fill="#ff8f9b" d="M-6 13Q0 26 6 13Z"/>'),-14)+
    '<path d="M6 21Q6 10 14 6M58 21Q58 10 50 6" fill="none" stroke="#57bdb2" stroke-width="3.400"/>');
