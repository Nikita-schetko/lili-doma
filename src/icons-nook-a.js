// Pictures for the nooks of the living room, the hall and the balcony, see nooks-a.js. Drawn like
// those in icons-nook.js: one big shape first, the joke second.
const ink='#5f3a30',teal='#57bdb2',grey='#d3c9cd',dark='#6a5c69',card='#eeb56c',cardLow='#cf8f4a',skin='#ffdcc3',cream='#ffeacb';
const icon=(id,body)=>`<symbol id="${id}" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const tail=(x,y,k,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke-width="${Math.round(28/k)/10}">`+shape('M-5 0Q-8-10-3-16-14-20-13-31-12-44 1-44 15-43 14-29 13-19 5-15 3-8 6 0Z',grey)+shape('M-13-31Q-12-44 1-44 15-43 14-29 9-33 5-28 0-34-4-28-9-33-13-31Z',dark,'stroke="none"')+'</g>';
const eyes=(x,y,r,gap)=>[-1,1].map(s=>oval(x+s*gap,y,r,r*1.05,'#fff')+oval(x+s*gap+1,y+.5,r*.52,r*.6,'#2b1d26')).join('');
const paw=(x,y)=>shape(`M${x-5} ${y-9}V${y-1}Q${x-6} ${y+3} ${x} ${y+3} ${x+6} ${y+3} ${x+5} ${y-1}V${y-9}Z`,grey);
export const nookIconsA=
  // A carton with eyes, paws and a tail.
  icon('antic-nook-carton','<g transform="translate(0 3) scale(.92)">'+tail(51,36,.52,38)+paw(17,55)+paw(30,57)+paw(45,55)+shape('M5 20 14 11H56L50 20Z','#f7cd8f')+shape('M5 20H50V50H5Z',card)+shape('M50 20 56 11V42L50 50Z',cardLow)+shape('M23 20 28 11H36L32 20V27H23Z','#fbe6bd','stroke-width="2"')+shape('M11 30H44V42H11Z','#4a2c26')+eyes(27.500,36,4.800,8)+'</g>')+
  // A striped roll, a head at one end and a tail at the other.
  icon('antic-nook-rug','<g transform="translate(-1 4) scale(.86)">'+tail(50,38,.56,48)+shape('M16 24H46Q55 25 55 38 55 51 46 52H16Z','#fff0d2')+shape('M24 24H30V52H24Z','#f07f7f','stroke="none"')+shape('M34 24H40V52H34Z',teal,'stroke="none"')+shape('M44 24H49Q51 25 52 27V49Q51 51 49 52H44Z','#f6bf55','stroke="none"')+line('M16 24H46Q55 25 55 38 55 51 46 52H16',3)+shape('M16 24Q24 26 24 38 24 50 16 52 8 50 8 38 8 26 16 24Z','#f3cfa4')+
    shape('M8 34Q1 34 2 44 3 51 9 49ZM23 34Q30 34 29 44 28 51 22 49Z',dark)+shape('M15.500 26Q25 26 25 37 25 50 15.500 50 6 50 6 37 6 26 15.500 26Z',grey)+oval(15.500,27,8,5.500,'#fffaf2','stroke-width="2.600"')+oval(11.800,37.500,1.900,2.300,ink)+oval(19.200,37.500,1.900,2.300,ink)+oval(15.500,43,2.800,2,ink)+'</g>'+line('M6 59Q11 62 17 61M52 13Q46 9 40 11',3,teal))+
  // A curtain with a belly, and two paws below.
  icon('antic-nook-curtain',line('M5 8H59',4.500)+paw(24,57)+paw(41,57)+shape('M10 9H52V17Q58 30 55 50 53 53 50 50 45 54 40 50 35 54 30 50 25 54 20 50 15 53 9 50 14 28 10 17Z','#ffe3c4')+line('M22 13Q26 30 22 45M33 13V46M43 13Q50 30 46 45',2.400,'#eebf95')+tail(49,47,.36,50)+line('M46 4H46M30 4H30',5))+
  // A pram, two ears and a dummy.
  icon('antic-nook-pram',line('M50 30 59 17',4.500,'#e2486a')+oval(17,53,6.500,6.500,cream,'stroke-width="3"')+oval(43,53,6.500,6.500,cream,'stroke-width="3"')+shape('M22 17 26 6 33 14ZM41 14 48 6 52 17Z',dark)+oval(37,23,15.500,13,'#fff5e6','stroke-width="3"')+shape('M27 20Q32 15 36 21M38 21Q43 15 48 20','none')+oval(37,28.500,5.500,3.800,'#ff7fa4','stroke-width="2.400"')+shape('M5 32A19 20 0 0 1 24 12Q26 22 24 32Z','#ff929e')+line('M14 16Q16 24 14.500 31',3,'#fff0d8')+shape('M4 32H56Q55 47 42 47H18Q6 47 4 32Z','#ffb5ae')+line('M18 34V45M30 34V45M42 34V45',3,'#fff0d8')+line('M4 32H56',4,cream)+line('M4 32H56Q55 47 42 47H18Q6 47 4 32Z',3))+
  // An open wardrobe, a round bottom and a tail.
  icon('antic-nook-closet',shape('M14 4H60V57H14Z','#e8c9a4')+shape('M20 9H56V52H20Z','#7a5a4d')+shape('M24 9H31L33 34H22Z','#f07f7f','stroke-width="2"')+shape('M44 9H51L54 32H43Z','#6b9ad0','stroke-width="2"')+shape('M24 52Q19 33 38 33 57 33 52 52Z',grey)+tail(38,42,.60,-24)+paw(31,57)+paw(45,57)+shape('M20 9 5 4V60L20 52Z','#fff2dc')+oval(16,31,1.800,1.800,ink)+line('M58 57H62',3));
