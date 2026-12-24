// Pictures of the dirty paws, see mud.js and src/home-mud.js: a brown paw print and a big drop of
// water that is on its way to it. Drawn like antic-icons.js, one big shape first.
const ink='#5f3a30',mud='#8a5a34',rim='#a9774a',wet='#6d4425',sky='#4fb9f2',pale='#c5ecff';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const toe=(x,y,a,c,rx=5.6,ry=7.4)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="${c}"/>`;
const paw=(main,shade)=>toe(11,30,-28,main)+toe(21,17,-10,main)+toe(35,16,10,main)+toe(45,28,28,main)+
  `<path fill="${main}" d="M28 29C36 29 38 36 43 41 49 48 43 57 35 54 30 52 26 52 21 54 13 57 7 48 13 41 18 36 20 29 28 29Z"/>`+
  `<path fill="none" stroke="${shade}" d="M17 47Q18 42 23 38M20 13.5 20 16M34 12.5 34.5 15.5"/>`;
const drop=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-width="${3/k}"><path fill="${sky}" d="M0-15C6-6 11 0 11 6A11 11 0 0 1-11 6C-11 0-6-6 0-15Z"/><path fill="none" stroke="${pale}" stroke-width="${3.4/k}" d="M-5.5 6Q-5 10.5-1 11.5"/></g>`;
export const mudIcons=[
  // Splashes round it, or it would be the print of a clean dog.
  icon('mud',`<g stroke="none" fill="${wet}"><circle cx="5" cy="17" r="2.8"/><circle cx="7" cy="57" r="2.6"/><circle cx="51" cy="13" r="2.3"/></g>`+paw(mud,rim)+drop(50,45,1.06)),
  // On the button at home: the same paw, clean and under the water.
  icon('mud-clean',paw('#f7cfa0','#fff1da')+drop(50,45,1.06)+`<path fill="#ffd23f" stroke-width="2" d="M55 8 57 14 63 16 57 18 55 24 53 18 47 16 53 14Z"/>`)
].join('');
