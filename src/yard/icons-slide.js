// Pictures for «Вжух!», see slide.js, drawn like those in antic-icons.js.
const ink='#5f3a30',teal='#57bdb2',milk='#f3e4cf',mask='#8b7b77',slate='#6f7a92',snow='#f4f9ff',shade='#bcd6f2',skin='#ffdcc3',hair='#94724d',jacket='#ff8fb4';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const flat=(d,fill)=>shape(d,fill,'stroke="none"');
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const catFace='M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z';
const tom=(x,y,k,eyes,turn)=>put(x,y,k,shape(catFace,milk)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+(eyes||`<g fill="#83def9" stroke-width="${Math.round(17/k)/10}"><circle cx="-10" cy="1" r="7.5"/><circle cx="10" cy="1" r="7.5"/></g>`)+flat('M-5 9H5L0 15Z','#493639'),turn);
export const slideIcons=
  // A roof with snow on it, a cat on top, and an arrow that goes there.
  icon('roof',shape('M10 60V45L32 27 54 45V60Z','#a8683f')+shape('M4 46 32 25 60 46 56 51 32 33 8 51Z',slate)+shape('M7 43C10 38 28 24 32 22 36 24 54 38 57 43 50 44 48 37 43 39 38 41 37 32 32 33 27 32 26 41 21 39 16 37 14 44 7 43Z',snow)+
    tom(32,17,.55)+line('M26 60V52Q32 45 38 52V60',2.6))+
  // Head first down the slope, ears back, and a drift that waits.
  icon('slide',shape('M2 14 44 50H2Z',slate)+shape('M2 7 46 46Q47 52 41 51L2 20Z',snow)+
    shape('M8 6Q2-1 9 1 17 3 18 12Z',mask)+put(24,20,1,shape('M-14-9C-7-17 9-10 16 0 18 8 8 12 0 7L-15-2Q-18-6-14-9Z',milk)+line('M8 9 14 14M-6 4-1 10',5,mask),12)+tom(40,29,.56,'',28)+
    shape('M34 62C33 50 43 51 46 46 50 40 58 43 58 49 65 51 62 62 60 62Z',snow)+flat('M39 60Q50 52 60 59L58 61H40Z',shade)+line('M28 4 34 8M37 3 43 8M50 10 54 15',3,teal))+
  // Two arms wide open.
  icon('catch',put(32,37,1,shape('M-9 6C-17 2-22-6-26-15L-18-19C-14-10-9-7-4-5H4C9-7 14-10 18-19L26-15C22-6 17 2 9 6L13 25H-13Z',jacket)+shape('M-26-15-29-21Q-28-26-24-24L-18-19ZM26-15 29-21Q28-26 24-24L18-19Z',skin))+
    put(32,21,.56,shape('M-23 22C-27 6-26-25 0-25S27 6 23 22Q16 26 11 21H-11Q-16 26-23 22Z',hair)+shape('M-17 0C-17-14-9-18 0-18S17-14 17 0C17 13 8 22 0 22S-17 13-17 0Z',skin)+shape('M-19 4C-20-12-12-21 2-21-4-15-12-11-19 4ZM19 5C20-10 14-20 1-21 7-14 15-10 19 5Z',hair)+'<circle cx="-7" cy="2" r="3.6" fill="#5a4326" stroke="none"/><circle cx="7" cy="2" r="3.6" fill="#5a4326" stroke="none"/>'+shape('M-7 10Q0 19 7 10Z','#e8717a'))+
    line('M10 5V11M7 8H13M54 5V11M51 8H57',3,teal));
