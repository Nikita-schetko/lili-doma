// Ryzhik has pictures of his own on every button and bubble: those of Winter in Ryzhik's colours.
// `redIcons(all)` makes them from the finished drawings, so a new picture with Winter's face gets
// its twin by itself: RED-… for every symbol that shows him. Where both cats are in the picture
// already it stays as it is. The face is drawn like `red` in antic-icons.js.
const ginger='#f2a450',rust='#c4622a';
const mask=/<path (?=[^>]*#8b7b77)[^>]*d="M-21-21[^"]*"[^>]*\/>/g;
const marks=`<path d="M0-15V-8M-9-13-7-7M9-13 7-7" fill="none" stroke="${rust}" stroke-width="4"/><ellipse cx="0" cy="13" rx="11" ry="7" fill="#fff6e8" stroke="none"/>`;
const swap={'#f3e4cf':ginger,'#8b7b77':rust,'#83def9':'#c6e05a','#493639':'#a34a45'};
export const redId=id=>'red-'+id;
export function redIcons(all){
  return all.split('</symbol>').filter(s=>/#8b7b77/.test(s)&&!/#c4622a/.test(s)).map(s=>
    s.slice(s.indexOf('<symbol')).replace(/ id="([^"]+)"/,(m,id)=>` id="${redId(id)}"`).replace(mask,marks).replace(/#f3e4cf|#8b7b77|#83def9|#493639/g,c=>swap[c])+'</symbol>').join('')
}
