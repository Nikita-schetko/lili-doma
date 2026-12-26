// Pictures for the small jokes of hall.js and blocks.js, drawn like those in cinema-icons.js.
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',milk='#fff3dc',wood='#c98a5a',pink='#ff8fb0',red='#e2475c',night='#4a3f7c',grey='#d3c9cd',blue='#4f8fd0',green='#74bf52';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,width=3,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,r,fill=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`,ring=(x,y,r,fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const at=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke-width="${3/k}">${body}</g>`;
export const bone=shape('M-10-4C-9-12-19-13-18-6-25-6-24 4-17 3-18 11-8 11-9 4H9C8 11 18 11 17 3 24 4 25-6 18-6 19-13 9-12 10-4Z',milk);
const fish=shape('M-11 0-21-8V8ZM-13 0C-8-12 10-12 16 0 10 12-8 12-13 0Z','#ff9640')+dot(8,-2,2.4),ice=shape('M-9 0H9L0 22Z','#e2a862')+ring(0,-6,11,pink),cake=shape('M-16-2Q0-16 16-2V12H-16Z',pink)+line('M-16 5H16',3,milk)+ring(0,-12,4,red);
const cloud=shape('M12 40C2 40 2 26 12 25 12 12 28 8 34 16 42 8 56 14 53 25 64 27 62 40 52 40Z','#fff');
const bow=(x,y)=>shape(`M${x} ${y}l-7-5v10zM${x} ${y}l7-5v10z`,red,'stroke-width="2"');
const brolly=shape('M6 32Q8 8 32 7 56 8 58 32 50 26 45 32 38 26 32 32 26 26 19 32 14 26 6 32Z',red)+shape('M19 32Q20 14 32 7 44 14 45 32 38 26 32 32 26 26 19 32Z',sun)+line('M32 32V50Q32 58 25 57 21 56 21 51',4,wood);
const block=(x,y,fill,t=0)=>at(x,y,1,shape('M-8-8H8V8H-8Z',fill)+dot(0,0,3,'#fff'),t);
export const hallIcons=
  icon('hall-bed',shape('M4 38Q4 30 12 30H52Q60 30 60 38V50Q60 56 54 56H10Q4 56 4 50Z',wood)+shape('M12 36H52V46H12Z',milk)+shape('M16 38Q14 24 27 24 34 22 40 28 50 28 50 39Z',grey)+shape('M17 26Q10 32 15 38 22 38 22 28Z','#9c8f98')+line('M24 33 28 34')+at(47,13,.30,line('M-14-14H14L-14 14H14',9)))+
  icon('hall-dream',cloud+at(33,27,.72,bone,-14)+ring(16,49,4,'#fff')+ring(9,57,2.6,'#fff'))+
  icon('hall-fly',cloud+at(29,30,.86,shape('M-2-6Q-20-18-30-10-22-2-30 8-14 6-2 6Z',red)+shape('M-4 6Q-6-12 10-12 24-12 22 2 20 12 8 12Z',wood)+dot(13,-3,2.4)+dot(22,2,3))+shape('M47 60V48H40L51 35 62 48H55V60Z',sun))+icon('hall-bone',at(32,32,1.15,bone,-20))+icon('hall-fish',at(34,32,1.3,fish))+icon('hall-ice',at(32,26,1.35,ice))+icon('hall-cake',at(32,34,1.4,cake))+
  icon('hall-umbrella',brolly)+
  icon('hall-hat',shape('M10 46Q32 56 54 46 50 40 45 41L43 14Q32 9 21 14L19 41Q14 40 10 46Z',night)+shape('M20 33Q32 38 44 33L45 41Q32 46 19 41Z',red))+
  icon('hall-ring',shape('M14 44Q20 38 20 26 20 12 32 12 44 12 44 26 44 38 50 44Z',sun)+ring(32,50,5,wood)+line('M32 12V6M8 20Q6 28 9 34M56 20Q58 28 55 34'))+
  icon('hall-light',shape('M32 6Q50 6 50 24 50 33 42 40V46H22V40Q14 33 14 24 14 6 32 6Z',sun)+line('M23 52H41M27 58H37')+line('M26 26 32 32 38 26',2.6))+
  icon('hall-disco',line('M32 4V14')+ring(32,33,19,'#cfe3f7')+line('M13 33H51M17 23H47M17 43H47M32 14Q18 33 32 52M32 14Q46 33 32 52',2)+dot(9,12,4,pink)+dot(55,14,4,sun)+dot(8,54,4,teal)+dot(56,54,4,green))+
  icon('hall-slipper',shape('M6 44Q6 32 18 32 30 32 36 26 50 24 56 34 60 44 54 48H12Q6 48 6 44Z',pink)+shape('M36 27Q28 8 36 7 43 8 42 25ZM46 26Q46 8 53 10 58 14 51 28Z',milk)+dot(48,36,2.4)+line('M6 49H56',4,wood))+
  icon('hall-tickle',shape('M52 6Q26 10 18 36L14 48 24 42Q50 36 52 6Z',teal)+line('M46 13Q30 24 12 56')+line('M34 50Q42 48 46 53M42 42Q50 40 55 45',3,red));
export const blocksIcons=
  icon('blocks-tower',block(31,54,teal)+block(34,38,sun)+block(29,22,red)+shape('M20 14 30 2 40 14Z',green)+line('M50 14V26M44 20H56',4,red))+
  icon('blocks-drop',shape('M13 5H51M32 5V11','none')+line('M12 5H52',5,red)+line('M32 6V12',4)+block(32,22,sun)+line('M32 35V42M26 38 32 44 38 38',4,red)+block(32,56,teal))+
  icon('blocks-bang',shape('M32 4 38 18 54 10 48 26 62 32 48 39 54 55 38 47 32 60 26 47 10 55 16 39 2 32 16 26 10 10 26 18Z',sun)+block(24,28,teal,-24)+block(41,36,red,18))+
  icon('blocks-marble',ring(36,34,20,teal)+line('M22 28Q34 40 50 24',5,sun)+line('M22 42Q36 52 52 36',5,pink)+ring(36,34,20,'none')+line('M4 26H12M2 36H12M6 46H13'))+
  icon('blocks-robot',shape('M16 26H44V50H16Z',teal)+shape('M19 8H41V24H19Z',grey)+ring(26,16,3.4,sun)+ring(35,16,3.4,sun)+line('M30 8V3M22 50V58H17M38 50V58H43')+line('M44 38H50')+shape('M50 38Q50 28 56 30 62 33 57 38 62 43 56 46 50 48 50 38Z',sun))+
  icon('blocks-cat',shape('M12 14 24 20H40L52 14 54 38Q52 56 32 56 12 56 10 38Z','#f0954a')+dot(23,34,3.6)+dot(41,34,3.6)+shape('M29 42H35L32 46Z',pink,'stroke-width="2"')+line('M6 6 14 9M58 6 50 9M32 3V9',4,red))+
  icon('blocks-dog',shape('M18 22Q4 24 6 42 12 52 20 42ZM46 22Q60 24 58 42 52 52 44 42Z','#6f6871')+shape('M16 26Q14 8 32 8 50 8 48 26L46 44Q44 56 32 56 20 56 18 44Z',grey)+shape('M16 22Q14 6 32 6 50 6 48 22 40 27 32 23 24 27 16 22Z','#fff')+dot(25,32,3.4)+dot(39,32,3.4)+shape('M27 42H37L32 48Z',ink)+line('M6 6 13 11M58 6 51 11',4,red))+
  icon('blocks-bear',ring(16,16,8,wood)+ring(48,16,8,wood)+ring(32,33,22,wood)+shape('M22 42Q22 33 32 33 42 33 42 42 40 50 32 50 24 50 22 42Z',milk)+dot(24,28,3)+dot(40,28,3)+dot(32,38,3.4)+line('M28 44Q32 47 36 44',2.6));
