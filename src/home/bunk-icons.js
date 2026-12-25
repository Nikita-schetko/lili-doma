// Pictures for the upper bunk, see bunk.js, drawn like those in yard/icons-sled.js.
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',milk='#fff3dc',wood='#e2a862',pink='#ff8fb0',rose='#d9907a',skin='#ffdcc3',hair='#94724d',slate='#6f7a92',grey='#d7dde6',cloth='#5b82cf',green='#74bf52',red='#ef5148';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,r,fill=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`;
const at=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;
const rungs=(x,y0,y1,step=9)=>{let s=line(`M${x-8} ${y0}V${y1}M${x+8} ${y0}V${y1}`,4,wood);for(let y=y0+4;y<y1;y+=step)s+=line(`M${x-8} ${y}H${x+8}`,4,wood);return s};
const girl=shape('M-10-2C-11-13-5-18 0-18S11-13 10-2C10 5-10 5-10-2Z',hair)+shape('M-7-3C-7-10-3-12 0-12S7-10 7-3C7 2 3 5 0 5S-7 2-7-3Z',skin)+dot(-3,-3,1.5)+dot(3,-3,1.5)+shape('M-3 0Q0 4 3 0Z','#e8717a','stroke-width="1.4"');
const dog=shape('M-9-2Q-15 1-13 9-9 11-7 4ZM9-2Q15 1 13 9 9 11 7 4Z',slate)+shape('M-9-1Q-9-11 0-12 9-11 9-1 8 9 0 11-8 9-9-1Z',slate)+`<circle cx="0" cy="-10" r="6.500" fill="${grey}"/>`+dot(-3.5,-1,1.6)+dot(3.5,-1,1.6)+shape('M-2 3H2L0 5Z',ink)+shape('M-2 7Q0 13 2 7Z','#f0808a','stroke-width="1.4"');
const cat=(fur=grey)=>shape('M-10-6-9-16-3-11H3L9-16 10-6C12 6 5 10 0 10S-12 6-10-6Z',fur)+dot(-4,-2,1.8)+dot(4,-2,1.8)+shape('M-1.500 2H1.500L0 3.500Z','#f0808a','stroke-width="1.2"')+line('M-9 3-15 2M9 3 15 2',1.6);
const pillow=shape('M-19-9Q-23-15-15-14 0-10 15-14 23-15 19-9 15 0 19 9 23 15 15 14 0 10-15 14-23 15-19 9-15 0-19-9Z',rose)+line('M-9-4Q-3-1 2-4M4 4Q8 6 11 3',2,'#a85f4c');
const chicken=shape('M-4-6C-14-4-15 14-3 16 10 16 12 4 6-4L6-12H-3Z',sun)+shape('M-5-14C-6-24 9-24 8-14 8-8-5-8-5-14Z',sun)+shape('M8-16 18-13 8-10Z','#f28a2e')+shape('M-4-21Q-6-27-1-25 0-30 3-25 8-27 6-20Z',red,'stroke-width="2.4"')+dot(3,-16,2)+line('M-4 16-7 25H-12M4 16 6 25H11',3,'#f28a2e');
const frog=shape('M-18 5C-20-6-9-10 0-10S20-6 18 5C16 14-16 14-18 5Z',green)+`<circle cx="-9" cy="-11" r="6" fill="#fff"/><circle cx="9" cy="-11" r="6" fill="#fff"/>`+dot(-8,-11,2.4)+dot(8,-11,2.4)+line('M-10 3Q0 11 10 3',3,'#a8323f')+shape('M-15 10-23 18H-10ZM15 10 23 18H10Z',green);
const basket=(x,y,k=1)=>at(x,y,k,shape('M-17-7H17L13 14H-13Z',wood)+line('M-15 0H15M-14 7H14M-6-7-4 14M6-7 4 14',2,'#a8703a'));
const paw=(x,y,k,turn=0,fill=slate)=>at(x,y,k,`<ellipse cx="0" cy="4" rx="8" ry="6.500" fill="${fill}"/><circle cx="-8" cy="-4" r="3.400" fill="${fill}"/><circle cx="-2.800" cy="-8" r="3.400" fill="${fill}"/><circle cx="3.200" cy="-8" r="3.400" fill="${fill}"/><circle cx="8.400" cy="-4" r="3.400" fill="${fill}"/>`,turn);
const arrow=(x,y,turn=0)=>at(x,y,1,shape('M0-12 11 0H5V12H-5V0H-11Z',sun),turn);
const stars=line('M8 12V20M4 16H12M54 8V14M51 11H57',2.6,sun);
export const bunkIcons=
  // The two beds, and somebody up there already.
  icon('bunk',at(41,16,.72,girl)+line('M8 8V58M57 12V58',5,milk)+line('M8 8V58M57 12V58',2,wood)+shape('M8 23H57V31H8Z',pink)+shape('M8 44H57V53H8Z',cloth)+rungs(18,18,57))+
  icon('bunk-up',rungs(22,6,60,11)+at(22,28,.95,girl)+arrow(48,30))+
  icon('bunk-beg',rungs(44,4,60,11)+at(20,34,1.15,dog)+line('M29 44 36 36M27 52 36 47',7,slate)+line('M8 14 11 19M18 7V13M28 12 25 17',2.8,sun))+
  icon('bunk-leap',shape('M30 14H62V22H30Z',pink)+line('M34 22V34M58 22V34',4,wood)+at(24,38,.95,cat(),-24)+shape('M12 44Q3 58 22 57 30 56 28 46Z',grey)+arrow(46,46))+
  icon('bunk-pillow',at(34,33,1.2,pillow,-14)+line('M4 18H12M2 28H9M6 50H14',3,teal))+
  icon('bunk-chicken',at(30,34,1.12,chicken,-10)+line('M50 14 56 9M54 24H61M50 34 56 38',3,teal))+
  icon('bunk-frog',at(32,36,1.2,frog)+line('M8 10V16M32 5V11M56 10V16',3,teal))+
  icon('bunk-catch',at(32,22,.85,pillow,10)+shape('M8 44Q4 30 12 28L20 40 26 36Q31 40 24 48L18 58Q10 56 8 44ZM56 44Q60 30 52 28L44 40 38 36Q33 40 40 48L46 58Q54 56 56 44Z',skin))+
  icon('bunk-lift',line('M32 2V16M32 16 17 38M32 16 47 38',2.6,'#c9a468')+at(32,32,.95,dog)+basket(32,48,1.05)+line('M55 40V22M50 27 55 21 60 27',3.4,teal))+
  icon('bunk-slide',shape('M6 8 24 8C26 34 40 48 60 49V59C32 60 12 42 6 8Z',milk)+shape('M7 15 24.500 14 26.500 24 10 27ZM15 38 30.500 32 37 40 23 49ZM35 56 46 47 54 48.500V59Z',pink,'stroke-width="2"')+at(42,28,.85,girl,24)+line('M22 4 27 2M54 12 59 8M58 22H63',2.8,teal))+
  icon('bunk-tent',shape('M32 8 58 54H6Z',cloth)+shape('M32 8 42 54H22Z','#3a2c55')+shape('M32 8C30 30 24 44 14 54H6ZM32 8C34 30 40 44 50 54H58Z',cloth)+dot(20,42,2.4,sun)+dot(45,40,2.4,sun)+dot(50,48,2,pink)+line('M32 8 38 3',3))+
  icon('bunk-show',`<circle cx="32" cy="32" r="27" fill="#ffe08a"/>`+shape('M22 54C18 40 22 34 27 33L20 13Q21 7 26 12L33 29 38 11Q43 7 44 14L40 33C47 37 46 45 40 48L42 54Z','#38264d','stroke="none"')+dot(36,39,2.2,'#ffe08a'))+
  icon('bunk-book',shape('M32 24Q20 15 5 20V52Q20 47 32 56 44 47 59 52V20Q44 15 32 24Z',milk)+line('M32 24V56',2.6)+at(18,36,.55,cat('#f0a04b'))+shape('M41 40 46 26 52 40 47 46Z',red,'stroke-width="2.4"')+line('M32 4V11M20 6 23 12M44 6 41 12',3,sun))+
  icon('bunk-sun',`<circle cx="32" cy="34" r="14" fill="${sun}"/>`+line('M32 6V13M12 14 17 19M52 14 47 19M4 34H11M53 34H60M12 54 17 49M52 54 47 49M32 55V61',4,sun)+dot(27,32,2)+dot(37,32,2)+line('M26 38Q32 44 38 38',2.8))+
  icon('bunk-flop',shape('M32 40Q20 33 4 38V58Q20 53 32 60 44 53 60 58V38Q44 33 32 40Z',milk)+shape('M10 42Q8 24 28 25 52 25 54 42 34 50 10 42Z','#f0a04b')+at(20,26,.95,cat('#f0a04b'))+line('M53 40Q63 34 57 24',5,'#f0a04b')+line('M40 14H48L40 22H48',2.8,teal))+
  icon('bunk-dig',at(46,17,.68,frog,18)+shape('M3 60Q18 38 32 46 46 40 61 60Z',pink)+paw(20,34,1.15,24)+line('M32 28 38 24M30 20 33 14',3,teal))+
  icon('bunk-loot',at(26,24,1.25,cat())+at(34,45,1.05,pillow,-8)+line('M52 14H60M50 24H62',3,teal))+
  icon('bunk-basket',basket(32,44,1.35)+at(32,20,.72,chicken,16)+stars)+'';
