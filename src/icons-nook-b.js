// Pictures for the nooks in nooks-b.js, drawn like those in icons-nook.js: one big shape, then the joke.
const ink='#5f3a30',teal='#57bdb2',grey='#d3c9cd',dark='#6a5c69',cream='#fffaf0',red='#ee5a48',sock='#f58377',straw='#e6bd83',cane='#cf9a5b',pink='#f29aa2',rose='#e27d88',wool='#ff8f7d';
const icon=(id,body)=>`<symbol id="antic-nook-${id}" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const dots=(list,r,fill)=>list.map(([x,y])=>oval(x,y,r,r,fill)).join('');
// A cat's face, the middle of it at zero.
const puss=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-width="${3/k}">`+shape('M-14-4L-13-17-5-12Q0-13.500 5-12L13-17 14-4Q16 12 0 12-16 12-14-4Z',cream)+shape('M-9-1Q-8-6 0-6 8-6 9-1 10 9 0 9-10 9-9-1Z','#a08f8b','stroke="none"')+oval(-5,0,2.300,3,'#2f4a7a')+oval(5,0,2.300,3,'#2f4a7a')+oval(0,4,1.800,1.300,'#ff9f9f')+'</g>';
export const nookIconsB=
  // A ghost with ears and a tail.
  icon('table',line('M50 50Q59 50 58 40',5.5,dark)+shape('M12 20 13 6 23 12Q32 9 41 12L51 6 52 20Q56 38 56 55L48 50 40 57 32 51 24 57 16 50 8 55Q8 38 12 20Z',cream)+oval(24,27,4,5.500,ink)+oval(40,27,4,5.500,ink)+line('M27 38Q32 43 37 38',3)+dots([[17,44],[47,43],[32,16]],2.300,'#8fd3bd'))+
  // The colander has slipped over the eyes.
  icon('drawer',shape('M16 34Q14 58 32 58 50 58 48 34Z',grey)+shape('M17 34Q4 36 7 50 10 57 17 52ZM47 34Q60 36 57 50 54 57 47 52Z',dark)+shape('M28 48Q32 45 36 48 35 53 32 53 29 53 28 48Z','#4a3a45','stroke="none"')+line('M32 53Q32 56 37 55',2.500)+shape('M7 36Q8 10 32 10 56 10 57 36 32 43 7 36Z',red)+shape('M25 11Q25 4 32 4 39 4 39 11',"none")+dots([[32,17],[26,21],[38,21],[28.500,28],[35.500,28],[15,27],[49,27],[20,33],[44,33]],2.100,'#fff3e2'))+
  // Out of the washing a tail, and it wears a sock.
  icon('laundry',line('M31 40Q29 27 35 19',8,ink)+line('M31 40Q29 27 35 19',4.500,dark)+`<g transform="rotate(18 38 14)">`+shape('M32 21V6Q32 3 35 3H46Q52 3 52 7 52 11 47 11H43V21Z',cream)+line('M33 17H42M33 11.500H42',3.200,sock)+shape('M46 3Q52 3 52 7 52 11 46 11Z',sock,'stroke="none"')+'</g>'+shape('M13 38Q15 27 25 31 32 26 40 31 51 28 51 38Z','#8cc3dd')+shape('M8 37H56L50 60H14Z',straw)+line('M10 45H54M12 52.500H52',2.200,cane)+line('M20 38 22 59M32 38V59M44 38 42 59',2.200,cane)+shape('M7 34H57V41H7Z',cream))+
  // Boing: the chair, somebody over it, feathers.
  icon('chair',shape('M10 60Q4 40 14 38 16 27 32 27 48 27 50 38 60 40 54 60Z',pink)+shape('M17 50Q17 45 32 45 47 45 47 50V58H17Z','#ffb4bb')+line('M20 38Q26 33 32 33',2,rose)+puss(32,17,.92)+line('M12 30Q8 24 12 18M52 30Q56 24 52 18',3,teal)+shape('M5 13Q8 5 16 6 14 13 5 13Z',cream,'stroke-width="2.200"')+shape('M59 12Q55 5 48 6 51 12 59 12Z',cream,'stroke-width="2.200"'))+
  // A flower on the wall with a dog's face in it.
  icon('picture',`<g transform="rotate(-7 32 32)">`+shape('M8 5H56V59H8Z','#b77b4d')+shape('M13 10H51V54H13Z','#cfeee6','stroke="none"')+[0,51.4,102.9,154.3,205.7,257.1,308.6].map(a=>`<ellipse cx="32" cy="17" rx="6.500" ry="9" fill="#fa8680" stroke-width="2.200" transform="rotate(${a} 32 32)"/>`).join('')+shape('M20 27Q20 18 32 18 44 18 44 27 45 45 32 46 19 45 20 27Z',grey)+shape('M21 24Q12 25 14 36 17 42 22 36ZM43 24Q52 25 50 36 47 42 42 36Z',dark)+oval(27,29,2.200,2.800,ink)+oval(37,29,2.200,2.800,ink)+oval(32,35,3.200,2.400,ink)+shape('M29 39H36V44Q32.500 48 29 44Z','#ff8f9d','stroke-width="2"')+'</g>')+
  // Slowly, slowly to the edge.
  icon('high',shape('M22 38H62V61H22Z','#fff3e2')+shape('M27 44H33V61H27Z','#ee6a75','stroke-width="2.200"')+shape('M33 47H39V61H33Z',teal,'stroke-width="2.200"')+shape('M39 43H46V61H39Z','#ffc95a','stroke-width="2.200"')+shape('M46 48H53V61H46Z','#a98bd6','stroke-width="2.200"')+shape('M34 38Q33 24 45 24 57 24 57 38Z',cream)+line('M57 36Q63 34 60 25',4.500,dark)+puss(44,17,.95)+line('M35 33Q30 31 27 33',5.500,ink)+line('M35 33Q30 31 27 33',2.500,cream)+oval(16,40,9,9,wool,'')+line('M9 37Q16 42 24 37M12 47Q14 40 20 33',2,'#c9574b')+line('M16 53V60M9 52 7 57M23 52 25 57',3,teal));
