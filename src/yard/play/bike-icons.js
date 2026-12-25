// Pictures for the bicycle, see bike.js, drawn like those in antic-icons.js: one big shape, a story second.
const ink='#5f3a30',red='#ee4d68',sun='#ffc62e',teal='#19b5c4',tyre='#4a5266',wicker='#e3b473',milk='#f8efe0',grey='#77727f',leaf='#8cc152',skin='#ffdcc3',hair='#a5815a',shirt='#8fd0c4';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width=3,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,r,fill,more='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const wheel=(x,y,r=11)=>dot(x,y,r,'#fff',`stroke="${tyre}" stroke-width="5"`)+dot(x,y,2.5,sun,'stroke-width="2"');
// The bicycle looks to the right: thick tyres on red rims, a low red frame, a white fork, a high white bar.
const tyred=(x,y)=>dot(x,y,11,'#fff',`stroke="${tyre}" stroke-width="6"`)+dot(x,y,6.5,'#fff',`stroke="${red}" stroke-width="3"`)+dot(x,y,1.8,tyre,'stroke="none"');
const cycle=()=>tyred(15,48)+tyred(49,48)+line('M15 48 26 40M42 24 49 48',7.5)+line('M42 24 49 48',4,'#fff')+line('M15 48 27 45',7)+line('M15 48 27 45',3.500,red)+line('M41 25Q34 40 25 40V32',9.500)+line('M41 25Q34 40 25 40V32',5.500,red)+shape('M14 28Q21 23 33 27 29 33 16 32Z',tyre)+line('M42 24 40 11 31 8',7)+line('M42 24 40 11 33 8.700',3.500,'#fff')+line('M34 9 29 7.500',5.500,red)+line('M27 45 32 50',4,tyre)+line('M29 51H36',4,red);
const star=(x,y,q)=>{const p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,l=i%2?q*.5:q;p.push((x+Math.cos(a)*l).toFixed(1)+' '+(y+Math.sin(a)*l).toFixed(1))}return shape('M'+p.join('L')+'Z',sun)+dot(x-q*.19,y,1.8,ink,'stroke="none"')+dot(x+q*.19,y,1.8,ink,'stroke="none"')+line(`M${x-q*.18} ${y+q*.22}Q${x} ${y+q*.42} ${x+q*.18} ${y+q*.22}`,2)};
const pad=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke-width="4">`+shape('M-11 8Q-10-3 0-3T11 8Q9 15 0 12-9 15-11 8Z','#ff9a3d')+dot(-13,-6,4.500,'#ff9a3d')+dot(-5,-13,4.500,'#ff9a3d')+dot(5,-13,4.500,'#ff9a3d')+dot(13,-6,4.500,'#ff9a3d')+'</g>';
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
  // Head down and off: a sprint.
  icon('bike-fast','<g transform="translate(11 3) rotate(-6 32 32) scale(.86)">'+cycle()+'</g>'+line('M3 18H19M2 28H14M4 38H11',4,teal))+
  // Round and round past all the stars.
  icon('bike-lap',line('M32 6A26 26 0 1 1 9 20',5,teal)+shape('M4 9 7 25 20 16Z',teal)+star(32,33,17))+
  icon('bike-pro',star(32,20,17)+pad(13,48,.52)+pad(32,53,.52)+pad(51,48,.52));
