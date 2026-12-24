// Pictures for the hiding places at home, see nooks.js, drawn like those in yard/antic-icons.js:
// one big shape first, the joke second. `antic-…` stand on the pink button, the two last ones
// over the head of a friend who is looking for somebody.
const ink='#5f3a30',teal='#57bdb2',grey='#d3c9cd',dark='#6a5c69',mint='#8fd9c6',mintLow='#6fc2ae',skin='#ffdcc3';
const icon=(id,body)=>`<symbol id="${id}" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
// A tail like Lili's: thin at the root, a brush at the end.
const tail=(x,y,k,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke-width="${Math.round(28/k)/10}">`+shape('M-5 0Q-8-10-3-16-14-20-13-31-12-44 1-44 15-43 14-29 13-19 5-15 3-8 6 0Z',grey)+shape('M-13-31Q-12-44 1-44 15-43 14-29 9-33 5-28 0-34-4-28-9-33-13-31Z',dark,'stroke="none"')+'</g>';
const foot=(x,y,turn)=>`<g transform="translate(${x} ${y}) rotate(${turn})">`+shape('M-8 14V1Q-9-14 0-15 9-14 8 1V14Q0 19-8 14Z',skin)+[[-5.2,2.6],[-1,2],[2.4,1.8],[5.4,1.6]].map(([v,r])=>oval(turn<0?-v:v,-12.5,r,r*1.15,'#ff9f8c')).join('')+'</g>';
const sofa=shape('M5 12Q5 6 11 6H53Q59 6 59 12V28H5Z',mint)+line('M7 16.500H57M7 22H57',2,mintLow)+shape('M2 27Q2 23 7 23H57Q62 23 62 27V39H2Z',mint)+line('M4 33H60',2,mintLow);
const cloud=(hue,body)=>shape('M24 51.500A25 25 0 1 1 40 51.500L32 62Z',hue)+body;
export const nookIcons=
  icon('antic-nook-sofa',line('M9 32V44M55 32V44',4.5)+tail(19,38,.92,103)+`<g transform="translate(3.5 -2) scale(.9)">`+sofa+'</g>'+line('M9 52Q12 57 18 58',3,teal))+
  icon('antic-nook-bed',shape('M4 20H9V58H4ZM55 30H60V58H55Z','#fffdf6')+shape('M9 40Q8 26 20 27 27 15 38 19 46 21 47 33 57 34 56 44V52H9Z','#a08f8b')+line('M20 30Q24 34 23 42M38 23Q35 30 37 40',2.4,'#7d6d69')+
    shape('M9 48H56V54H9Z','#f3aa90')+tail(39,45,.6,40)+line('M20 14 17 9M30 11V5M40 12 43 7',3,teal))+
  icon('antic-nook-out',shape('M4 54Q4 10 32 10 60 10 60 54Z','#b79be0')+shape('M17 54Q17 25 32 25 47 25 47 54Z','#4a3550')+shape('M27 34H37V46H46L32 61 18 46H27Z','#ff7a5c')+line('M10 14 6 9M54 14 58 9M32 5V2',3,teal))+
  icon('antic-nook-tail',tail(18,58,.98,14)+shape('M61 34Q50 28 42 31 35 33 38 37L33 38Q29 41 34 44L32 46Q31 50 36 49L39 52Q50 55 61 50Z',skin)+shape('M58 30H64V54H58Z','#6f93dc')+line('M36 10Q43 12 46 18M50 10Q55 13 56 19',3,teal))+
  icon('antic-nook-toes',foot(19,44,-8)+foot(43,44,8)+line('M6 14Q11 9 16 14T26 14M36 14Q41 9 46 14T56 14',3,teal))+
  icon('nook-why',cloud('#fffaf0',line('M23 21Q23 12 32 12 41 12 41 20 41 26 32 29V33',6.5,'#e8717a')+oval(32,41.500,4,4,'#e8717a')))+
  icon('nook-found',cloud('#ffd23f',line('M32 11V31',7.5,'#e0503f')+oval(32,41.500,4.300,4.300,'#e0503f')));
