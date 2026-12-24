// Pictures for «Горка», see sled.js, drawn like those in antic-icons.js.
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',snow='#f4f9ff',shade='#bcd6f2',grass='#8cc152',box='#d3a266',skin='#ffdcc3',hair='#94724d',slate='#6f7a92',milk='#f3e4cf',red='#ef5148';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
// The ring from the side, lying on the slope.
const ring='<ellipse cx="30" cy="40" rx="23" ry="12.5" fill="#19b5c4"/>'+shape('M18 29.4Q11 38 17 50.4L30 52.5V41.5ZM42 29.4Q49 38 43 50.4L30 52.5V41.5Z',sun)+'<ellipse cx="30" cy="35.5" rx="12" ry="5" fill="#2c4a86"/>';
const sheet=shape('M5 45 41 31 57 41Q61 45 57 47L24 60Q20 61 17 58Z',box)+line('M16 41 30 55M33 34 46 47',2,'#8d5f33');
// A girl and a poodle, very small and very glad.
const girl=(x,y)=>`<g transform="translate(${x} ${y})">`+shape('M-9 14C-10 5-6 1 0 1S10 5 9 14Z','#ff8fb4')+shape('M-9-3C-10-13-5-17 0-17S10-13 9-3C9 3-9 3-9-3Z',hair)+shape('M-6.5-4C-6.5-10-3-11 0-11S6.500-10 6.500-4C6.500 1 3 4 0 4S-6.500 1-6.500-4Z',skin)+line('M-3.200-5V-4M3.200-5V-4',2.6)+shape('M-3-1Q0 3 3-1Z','#e8717a','stroke-width="1.6"')+line('M-8 6-16-3M8 6 16-3',4,'#ff8fb4')+'</g>';
const dog=(x,y)=>`<g transform="translate(${x} ${y})">`+shape('M-10 4Q-14-2-10-7L-7-3ZM10 4Q14-2 10-7L7-3Z',slate)+shape('M-8-5Q-8-13 0-14 8-13 8-5 8 5 0 7-8 5-8-5Z',slate)+`<circle cx="0" cy="-11" r="6" fill="#d7dde6"/><circle cx="-3" cy="-3" r="1.500" fill="${ink}" stroke="none"/><circle cx="3" cy="-3" r="1.500" fill="${ink}" stroke="none"/>`+shape('M-2 1H2L0 3Z',ink)+shape('M-1.500 4Q0 10 1.500 4Z','#f0808a','stroke-width="1.400"')+'</g>';
const wind=line('M50 9H61M54 17H62M50 25H58',3,teal);
export const sledIcons=
  // The ring, and two on it who can hardly wait.
  icon('sled',ring+girl(24,20)+dog(41,25)+wind)+
  // The same on a big piece of cardboard.
  icon('sled-box',sheet+girl(23,27)+dog(41,24)+wind)+
  // Hop! In the air for a moment.
  icon('sled-hop','<g transform="rotate(-10 32 24)"><g transform="translate(7.5 -3) scale(.80)">'+ring+girl(30,22)+'</g></g>'+shape('M2 60Q18 46 32 50 46 46 62 60Z',snow)+line('M14 46Q12 41 14 37M50 45Q53 40 51 35',3,teal))+
  // Up again, on a rope.
  icon('sled-up',shape('M2 60 58 26V60Z',snow)+line('M2 60 58 26',3)+line('M20 40Q31 38 40 20',3,red)+'<ellipse cx="17" cy="42" rx="13" ry="7" fill="#19b5c4" transform="rotate(-31 17 42)"/><ellipse cx="16" cy="39.500" rx="6" ry="2.600" fill="#2c4a86" transform="rotate(-31 16 39.500)"/>'+shape('M46 4 59 17 51 17V27H41V17H33Z',sun))+
  // No ring, no cardboard. All that she needs is a belly.
  icon('sled-belly',shape('M2 30 62 54V62H2Z',snow)+line('M2 30 62 54',3)+`<g transform="rotate(21 32 32)">`+shape('M8 33Q6 21 20 21H38Q46 21 46 31L45 34H10Z',slate)+shape('M9 27Q0 20 3 14 10 14 12 23Z','#d7dde6')+shape('M44 29 57 30Q60 34 55 35H42Z',slate)+`<circle cx="45" cy="19" r="7" fill="#d7dde6"/>`+shape('M38 21Q38 14 45 14 52 15 53 21 60 22 59 26 54 30 46 30 39 29 38 21Z',slate)+shape('M40 18Q31 13 26 17 30 24 40 24Z',slate)+`<circle cx="48" cy="21" r="1.700" fill="#fff" stroke="none"/><circle cx="58.500" cy="23.500" r="2" fill="${ink}" stroke="none"/></g>`+line('M10 9H22M6 4H14',3,teal))+
  // The hill behind the house with its flag.
  icon('sled-hill',shape('M2 58C14 56 16 26 34 24 50 24 50 54 62 58Z',grass)+shape('M21 38C25 27 29 24 34 24 41 24 44 30 47 39 43 43 41 36 37 38 33 44 30 36 27 40 24 42 22 41 21 38Z',snow)+line('M36 24V5',3)+shape('M36 5 53 10 36 16Z',red)+`<g transform="translate(17 40) rotate(-48) scale(.52)"><ellipse cx="0" cy="0" rx="20" ry="10" fill="${teal}" stroke-width="5"/>`+shape('M-10-8Q-14 2-9 9L0 10V2ZM10-8Q14 2 9 9L0 10V2Z',sun,'stroke-width="4"')+'</g>');
