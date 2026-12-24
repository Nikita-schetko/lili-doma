// Pictures for paws.js: Lili with both paws over her eyes, the girl peeping round a bush,
// and «Ку-ку!», her laughing face with a hand at the mouth.
const ink='#5f3a30',grey='#d3c9cd',dark='#6a5c69',cream='#f6e9db';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const paw=`<path fill="${grey}" d="M-10 34V8Q-15 2-12-6-11-13-5-12-3-18 2-17 7-17 8-11 14-10 13-3 13 4 10 8V34Z"/><g fill="#f29aa8" stroke="none"><ellipse cx="0" cy="3" rx="6" ry="4.600"/><ellipse cx="-7.500" cy="-4" rx="2.300" ry="3"/><ellipse cx="-2.500" cy="-9" rx="2.300" ry="3"/><ellipse cx="3.500" cy="-9" rx="2.300" ry="3"/><ellipse cx="8.500" cy="-3.500" rx="2.300" ry="3"/></g>`;
const face=(eyes,mouth)=>`<path fill="#94724d" d="M-23 26C-27 8-26-27 0-27s27 35 23 53q-7 4-12-1H-11q-5 5-12 1Z"/><path fill="#ffdcc3" d="M-17 0C-17-14-9-18 0-18s17 4 17 18c0 13-9 22-17 22S-17 13-17 0Z"/><path fill="#94724d" d="M-19 4C-20-12-12-21 2-21-4-15-12-11-19 4ZM19 5C20-10 14-20 1-21 7-14 15-10 19 5Z"/>${eyes}<g stroke="none" fill="#ffb0a3"><circle cx="-12" cy="9" r="3"/><circle cx="12" cy="9" r="3"/></g>${mouth}`;
const open='<g stroke="none"><ellipse cx="-7" cy="2" rx="3.600" ry="4" fill="#5a4326"/><ellipse cx="7" cy="2" rx="3.600" ry="4" fill="#5a4326"/><circle cx="-5.800" cy=".5" r="1.300" fill="#fff"/><circle cx="8.200" cy=".5" r="1.300" fill="#fff"/></g>';
const merry='<path d="M-11 3Q-7-3-3 3M3 3Q7-3 11 3" fill="none"/>',laugh='<path d="M-6 11q6 8 12 0Z" fill="#e8717a" stroke-width="2"/>';
export const liliIcons=
  icon('shut',`<path fill="${dark}" d="M14 21C-3 20-2 54 14 47L22 38H42L50 47C66 54 67 20 50 21Z"/><path fill="${grey}" d="M11 26Q3 13 17 12 21 2 32 7 43 2 47 12 61 13 53 26 54 55 32 55T11 26Z"/><ellipse fill="${cream}" stroke="none" cx="32" cy="45" rx="13" ry="9"/><ellipse cx="32" cy="40" rx="5.200" ry="3.700" fill="#342630" stroke="none"/><path d="M25 47Q29 51 32 47 35 51 39 47" fill="none" stroke-width="2.400"/>`+
    put(19,31,.86,paw,14)+put(45,31,.86,paw,-14))+
  // Only a pair of eyes and a shock of hair over the leaves.
  icon('seek',put(35,24,.80,face(open,laugh),8)+'<path fill="#7cc35a" d="M4 58C-1 47 5 38 13 40 13 31 25 29 29 36 35 29 46 31 47 38 57 36 64 45 60 58Z"/><path d="M13 49q4-5 9-1M36 48q5-5 10 0" fill="none" stroke="#c4e89a"/>'+
    '<path d="M6 25 2 20M9 16 7 9M18 9 19 3" fill="none" stroke="#ff8fb5" stroke-width="3.600"/>')+
  icon('cuckoo',put(32,31,.94,face(merry,laugh))+'<path fill="#ffdcc3" d="M44 58V49Q38 47 40 41L43 34Q46 32 48 35L49 38Q53 36 55 40 60 42 58 47L56 58Z"/><path d="M5 22 1 17M11 11 8 5M59 22 63 17M53 11 56 5" fill="none" stroke="#ff8fb5" stroke-width="3.600"/>');
