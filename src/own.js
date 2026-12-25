// The child's name, the numbers and words on the signs belong to one family. build.mjs hands them over
// from .env.family; without that file, and in the tests of Node, the made-up ones of the code stand.
const own=typeof FAMILY==='undefined'?{}:FAMILY,numbers=own.houses||{};
export const child=own.child||'';
// From the number of a house in the code to the one that is painted. A letter stays: '5А'.
export const number=id=>{const n=parseInt(id,10);return (numbers[n]||n)+id.slice(String(n).length)};
export const title=child?'Лили дома · '+child+' и Лили 3D':'Лили дома · 3D-игра';
export const hooray=child?'Ура, '+child+'!':'Ура!';
export const tell=text=>child?child+', '+text.charAt(0).toLowerCase()+text.slice(1):text;
// The invented street, three lines of its address plate and the sign of the bus stop. At the edge of the
// Kadjar's number plate stands a paw, or stripes [colour, how high] over letters.
export const address=own.address||['улица','ВЕСЁЛЫХ','ЛАПОК'];
export const stopName=own.stop||'Улица Весёлых Лапок';
export const badge=own.badge||null;
// Tunes of the toy speaker that a family has of its own, see docs-parts/tunes.md. They come before the ten of the game.
export const songs=own.songs||[];
