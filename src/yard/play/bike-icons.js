// Pictures for the bicycle, see bike.js, drawn like those in antic-icons.js: one big shape, a story second.
const ink='#5f3a30',red='#ee4d68',sun='#ffc62e',teal='#19b5c4',tyre='#4a5266',wicker='#e3b473',milk='#f8efe0',grey='#77727f',leaf='#8cc152',skin='#ffdcc3',hair='#a5815a',shirt='#8fd0c4';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width=3,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,r,fill,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const wheel=(x,y,r=11)=>dot(x,y,r,'#fff',`stroke="${tyre}" stroke-width="5"`)+dot(x,y,2.5,sun,'stroke-width="2"');
// The bicycle looks to the right: two wheels, a bow, and a basket with a face.
const smile=shape('M39 14H60L57 30H42Z',wicker)+dot(45.5,20.5,3,'#fff','stroke-width="1.5"')+dot(53.5,20.5,3,'#fff','stroke-width="1.5"')+dot(46.2,21,1.3,ink,'stroke="none"')+dot(54.2,21,1.3,ink,'stroke="none"')+line('M46.500 25.500Q49.500 28 52.500 25.500',2);
const cycle=(basket=smile)=>wheel(15,48)+wheel(49,48)+line('M15 48 26 47Q38 44 38 24M15 48 21 30M26 47 21 32M38 24 49 48',5.5,ink)+line('M15 48 26 47Q38 44 38 24M15 48 21 30M26 47 21 32M38 24 49 48',3,red)+shape('M13 27Q20 23 29 27 25 32 15 31Z',ink)+line('M38 24V13L31 11',3.5)+basket;
const cat=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">`+shape('M-10-3-10-15-3-10H3L10-15 10-3Q11 8 0 8T-10-3Z',milk)+shape('M-10-7V-15L-4-10ZM10-7V-15L4-10Z',grey)+shape('M-6-3Q0-7 6-3 6 5 0 6-6 5-6-3Z','#a7a2ad','stroke="none"')+dot(-4,-2,2,'#58a9f0','stroke-width="1.5"')+dot(4,-2,2,'#58a9f0','stroke-width="1.5"')+line('M-2 3Q0 5 2 3',1.8)+'</g>';
const wind=line('M3 12H15M6 20H13',3,teal);
const note=(x,y,c=ink)=>line(`M${x} ${y}V${y-14}L${x+8} ${y-16}V${y-3}`,2.6,c)+`<ellipse cx="${x-2.500}" cy="${y}" rx="3.400" ry="2.600" fill="${c}" stroke="none"/><ellipse cx="${x+5.500}" cy="${y-3}" rx="3.400" ry="2.600" fill="${c}" stroke="none"/>`;
const ball=(x,y,r)=>dot(x,y,r,'#d6f3ff',`stroke="${teal}" stroke-width="2.600"`)+line(`M${x-r*.55} ${y-r*.1}Q${x-r*.5} ${y-r*.55} ${x-r*.05} ${y-r*.6}`,2.400,'#ff9ac2');
export const bikeIcons=
  icon('bike',cycle())+
  // «Дзынь!»
  icon('bike-bell',shape('M12 42Q12 17 32 17T52 42Z','#e9eef5')+shape('M8 42H56V49H8Z',sun)+dot(32,14,4.500,sun)+line('M19 37Q20 25 29 23',3.500,'#fff')+line('M25 55Q32 60 39 55',4)+line('M5 27Q2 19 7 12M59 27Q62 19 57 12M14 14Q15 8 20 6M50 14Q49 8 44 6',3,teal))+
  // Up with the front wheel.
  icon('bike-wheel','<g transform="rotate(-38 16 48) translate(1 1)">'+cycle()+'</g>'+line('M56 58Q62 46 58 34M52 38 58 33 62 40',3.500,teal))+
  // A foot on the ground.
  icon('bike-off','<g transform="translate(-3 -5) scale(.86)">'+cycle()+'</g>'+shape('M40 34H53V45L62 50V59H40Z',teal)+line('M40 54H62',2.500,'#0f8794')+line('M30 58H36',3))+
  // Over the ramp, and nothing below but air.
  icon('bike-ramp',shape('M2 62 27 47V62Z',wicker)+line('M9 62V58M18 62V53',2.500,'#a8743a')+'<g transform="translate(8 -5) rotate(-17 32 32) scale(.86)">'+cycle()+'</g>'+line('M36 60 46 54M50 62 58 56',3,teal))+
  // A row of bubbles, and a tune comes out of it.
  icon('bike-tune',ball(14,46,11)+ball(34,34,9)+ball(51,23,7)+note(16,20)+note(47,53,red))+
  // A cat on the best seat.
  icon('bike-basket',cat(32,24,1.500)+shape('M9 33H55L50 58H14Z',wicker)+line('M12 42H52M13 50H51',2.200,'#b98046')+shape('M19 30Q19 26 23 26T27 30V36H19ZM37 30Q37 26 41 26T45 30V36H37Z',grey)+line('M6 14H14M4 22H11',3,teal))+
  icon('bike-out',shape('M4 40H34L30 60H8Z',wicker)+line('M7 48H32M8 54H31',2.200,'#b98046')+cat(41,22,1.250)+line('M22 34Q24 22 28 18',3,teal)+line('M50 40Q56 46 54 55M48 51 54 56 59 50',3.500,teal));
