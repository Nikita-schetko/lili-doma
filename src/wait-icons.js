// The pictures of the line before a full yard: eight little animals for those who wait, and ten things
// that one may say. A child of six cannot type, and the link may reach strangers: so nobody ever sends
// words, only the number of a picture. Drawn like everything else here, no emoji.
const ink='#5f3a30';
const symbol=(id,body)=>`<symbol id="wait-${id}" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const flat=(d,fill)=>shape(d,fill,'stroke="none"');
const line=(d,color=ink,width=3)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const eyes=(y,d=9.5,r=3.4)=>oval(32-d,y,r,r*1.12,'#342630')+oval(32+d,y,r,r*1.12,'#342630')+oval(33.2-d,y-1.3,1.1,1.1,'#fff')+oval(33.2+d,y-1.3,1.1,1.1,'#fff');
const cheeks=(y,d=15)=>oval(32-d,y,4,2.8,'#ff9d9a')+oval(32+d,y,4,2.8,'#ff9d9a');
const smile=y=>line(`M27 ${y}Q32 ${y+5} 37 ${y}`,ink,2.6);
const bits=(...list)=>list.map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="2.600" fill="${c}" stroke="none"/>`).join('');
const heart=(x,y,k,fill)=>`<path transform="translate(${x} ${y}) scale(${k})" stroke-width="${3/k}" fill="${fill}" d="M0 16C-22 3-20-14-9-14-3-14 0-10 0-7 0-10 3-14 9-14 20-14 22 3 0 16Z"/>`;
// A paw that is held up, the toes above.
const paw=(x,y,k,turn,fill,pad)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke-width="${3/k}"><path fill="${fill}" d="M-13 30V12Q-20 6-18-4-23-7-20-14-16-19-11-15-11-23-5-23 0-23 0-17 1-23 7-22 13-20 11-13 17-17 20-12 22-6 17-2 19 7 12 12V30"/><g stroke="none" fill="${pad}"><ellipse cx="0" cy="3" rx="8" ry="6.500"/><circle cx="-13" cy="-9" r="3"/><circle cx="-5" cy="-15" r="3"/><circle cx="6" cy="-14.500" r="3"/><circle cx="13.500" cy="-8" r="3"/></g></g>`;

// The spot in the line is the number of the animal: a new one goes to the end.
export const animals=[
  {name:'Зайчик',icon:'wait-bunny',body:shape('M20 28C10 17 11 1 18 2 26 3 27 15 27 24ZM44 28C54 17 53 1 46 2 38 3 37 15 37 24Z','#f4ece6')+flat('M20 23C15 15 15 7 18.500 7 22 8 23.500 15 23.500 22ZM44 23C49 15 49 7 45.500 7 42 8 40.500 15 40.500 22Z','#ffb3b4')+oval(32,41,21,19,'#f4ece6',' ')+eyes(39)+cheeks(47)+oval(32,45,3.4,2.4,'#e8737c')+line('M32 47V50M27 51Q30 54 32 50 34 54 37 51',ink,2.4)},
  {name:'Ёжик',icon:'wait-hedgehog',body:shape('M32 5 37 11 44 7 46 15 54 14 53 22 60 25 56 32 61 38 55 43 57 50 32 58 7 50 9 43 3 38 8 32 4 25 11 22 10 14 18 15 20 7 27 11Z','#8a6552')+shape('M32 25C38 18 51 23 50 36 49 50 41 57 32 57S15 50 14 36C13 23 26 18 32 25Z','#ffe6c4')+eyes(37)+cheeks(45,13)+oval(32,44,4.6,3.6,'#342630')+smile(49.5)},
  {name:'Утёнок',icon:'wait-duckling',body:line('M29 11Q25 4 31 3M33 11Q34 4 39 5')+oval(32,34,23,23,'#ffd94f',' ')+eyes(30,11)+cheeks(38,17)+shape('M20 40Q32 31 44 40 42 48 32 48T20 40Z','#ff9a3d')+line('M20.500 40.500Q32 44 43.500 40.500',ink,2.4)},
  {name:'Мишка',icon:'wait-bear',body:oval(14,17,9,9,'#c08a5e',' ')+oval(50,17,9,9,'#c08a5e',' ')+oval(14,17,4,4,'#f3cfa6')+oval(50,17,4,4,'#f3cfa6')+oval(32,35,24,22,'#c08a5e',' ')+oval(32,44,12,9.5,'#f3cfa6')+eyes(32)+oval(32,40,4.8,3.5,'#342630')+smile(45.500)},
  {name:'Лягушонок',icon:'wait-frog',body:shape('M32 18C38 14 40 7 47 7 55 7 57 16 54 23 65 40 52 57 32 57S-1 40 10 23C7 16 9 7 17 7 24 7 26 14 32 18Z','#8ccf62')+oval(17,17,6,6,'#fffdf2')+oval(47,17,6,6,'#fffdf2')+oval(18,17.5,3.3,3.8,'#342630')+oval(46,17.5,3.3,3.8,'#342630')+cheeks(38,18)+line('M18 38Q32 52 46 38')+oval(28,31,1.4,1.4,ink)+oval(36,31,1.4,1.4,ink)},
  {name:'Мышонок',icon:'wait-mouse',body:oval(14,20,12,12,'#b9b4d6',' ')+oval(50,20,12,12,'#b9b4d6',' ')+oval(14,20,6.5,6.5,'#ffc0c4')+oval(50,20,6.5,6.5,'#ffc0c4')+shape('M32 19C46 19 54 29 53 39 51 50 41 58 32 58S13 50 11 39C10 29 18 19 32 19Z','#cfcae6')+eyes(38)+cheeks(45,13)+oval(32,47,4.2,3.4,'#e8737c')+line('M6 44 16 45M6 51 17 49M58 44 48 45M58 51 47 49',ink,2)},
  {name:'Совёнок',icon:'wait-owl',body:shape('M11 7Q20 13 32 12 44 13 53 7 56 17 54 26 58 57 32 58 6 57 10 26 8 17 11 7Z','#a583bd')+shape('M20 46Q32 38 44 46 42 56 32 56T20 46Z','#eadcf0','stroke="none"')+oval(21,28,10.5,10.5,'#fffdf2',' ')+oval(43,28,10.5,10.5,'#fffdf2',' ')+oval(22.5,28,4.6,5,'#342630')+oval(41.5,28,4.6,5,'#342630')+oval(24,26,1.5,1.5,'#fff')+oval(43,26,1.5,1.5,'#fff')+shape('M27.500 35H36.500L32 43Z','#ffb63d')},
  {name:'Пингвинёнок',icon:'wait-penguin',body:oval(32,33,24,25,'#4d6a92',' ')+shape('M32 24C37 15 51 18 50 33 49 48 41 56 32 56S15 48 14 33C13 18 27 15 32 24Z','#fffdf2','stroke="none"')+eyes(33)+cheeks(42,13)+shape('M25.500 38Q32 34 38.500 38 36 45 32 45T25.500 38Z','#ff9a3d')+line('M30 7Q32 3 35 6')}
];
// What one may say, by number over the network: api/yard.js lets as many pass as there are here. New
// ones go to the end, in both files.
export const phrases=[
  {text:'Привет!',icon:'wait-hi',body:paw(33,31,1,14,'#fff1d6','#ff9d9a')+line('M9 13Q6 19 7 26M16 7Q12 10 10 13M58 33Q58 40 54 45','#1fa79c',3.4)},
  {text:'Можно мне?',icon:'wait-may',body:oval(24,38,20,19,'#ffe0b8',' ')+shape('M8 27Q3 14 12 14 20 15 21 21M40 27Q45 14 36 14 28 15 27 21','#e9b27c')+oval(16.5,36,4,5,'#342630')+oval(31.500,36,4,5,'#342630')+oval(18,34,1.6,1.6,'#fff')+oval(33,34,1.6,1.6,'#fff')+oval(24,43,3.4,2.4,'#342630')+line('M20.500 47.500Q24 51 27.500 47.500',ink,2.6)+line('M46 16Q46 7 53.500 7T61 15Q61 20 54 23V27','#fff',9)+line('M46 16Q46 7 53.500 7T61 15Q61 20 54 23V27','#e4454f',5)+oval(54,35.500,5,5,'#fff')+oval(54,35.500,3.4,3.4,'#e4454f')},
  {text:'Скорее!',icon:'wait-quick',body:line('M4 24H16M2 34H12M5 44H15','#1fa79c',3.6)+shape('M20 20 33 17Q38 27 49 30 60 32 60 42V46H20Q18 32 20 20Z','#ff7a6b')+shape('M20 46H60Q61 53 55 53H24Q19 53 20 46Z','#fffdf2')+line('M34 25 40 22M38 30 44 27M20 34Q28 35 30 46',ink,2.4)},
  {text:'Подожди!',icon:'wait-hold',body:shape('M17 13Q17 26 29 32 17 38 17 51H47Q47 38 35 32 47 26 47 13Z','#e6f7fb')+flat('M21 21H43Q41 27 32 31 23 27 21 21ZM20 49.500Q24 40 32 39.500 40 40 44 49.500Z','#ffc83d')+line('M32 31V39','#ffc83d',2.6)+shape('M12 6H52V13H12ZM12 51H52V58H12Z','#c98a55')},
  {text:'Сейчас!',icon:'wait-soon',body:`<g stroke="none" fill="#a5694b"><g transform="translate(13 47) rotate(28)"><ellipse rx="7" ry="5.500" cy="3"/><circle cx="-7" cy="-4" r="2.700"/><circle cx="0" cy="-7" r="2.700"/><circle cx="7" cy="-4" r="2.700"/></g><g transform="translate(26 29) rotate(28)"><ellipse rx="7" ry="5.500" cy="3"/><circle cx="-7" cy="-4" r="2.700"/><circle cx="0" cy="-7" r="2.700"/><circle cx="7" cy="-4" r="2.700"/></g></g>`+shape('M33 45 43 30 36 26 59 8 57 37 50 33 40 49Z','#5ecf7a')},
  {text:'Ура!',icon:'wait-hooray',body:shape('M32 9 39 24 55 26 43 37 46 53 32 45 18 53 21 37 9 26 25 24Z','#ffd23f')+oval(27,31,2.300,3,'#342630')+oval(37,31,2.300,3,'#342630')+shape('M26 36.500H38Q37 42 32 42T26 36.500Z','#e4454f','stroke-width="2.200"')+bits([10,12,'#ff6f7d'],[54,12,'#1fa79c'],[20,5,'#6f9bff'],[45,4,'#ff9a3d'],[6,44,'#6f9bff'],[58,46,'#ff6f7d'],[32,58,'#1fa79c'])},
  {text:'Ха-ха!',icon:'wait-haha',body:oval(13,18,9,9,'#f0b26a',' ')+oval(51,18,9,9,'#f0b26a',' ')+oval(13,18,4,4,'#ffe3c2')+oval(51,18,4,4,'#ffe3c2')+oval(32,35,25,23,'#f0b26a',' ')+line('M14 31Q20 23 26 31M38 31Q44 23 50 31',ink,3.4)+oval(32,32,4,3,'#342630')+shape('M17 38H47Q46 53 32 53T17 38Z','#b33a4a')+flat('M20.500 39.500H43.500L42.500 43H21.500Z','#fff')+oval(32,49.500,7,2.6,'#ff8f9b')},
  {text:'Пока!',icon:'wait-bye',body:shape('M24 27Q21 12 29 9 38 14 46 6 57 9 60 19 51 25 56 34 45 36 40 30 32 36 24 27Z','#fffdf2')+line('M33 19Q40 22 47 16M35 25Q41 26 46 23','#ffb3b4',2.8)+paw(17,42,.78,-14,'#fff1d6','#ff9d9a')+line('M48 43Q55 44 58 40M46 51Q53 53 58 50','#1fa79c',3.4)},
  {text:'Дружим!',icon:'wait-heart',body:heart(28,37,1.18,'#ff6f7d')+heart(48,17,.6,'#ffb0b5')+line('M15 31Q16 26 21 25','#fff',3.4)},
  {text:'Спасибо!',icon:'wait-thanks',body:line('M32 34V59M32 52Q22 53 20 44M32 55Q43 54 44 46','#3f9b57',4)+['0','60','120','180','240','300'].map(a=>`<ellipse transform="rotate(${a} 32 23)" cx="32" cy="11.500" rx="6.500" ry="8.500" fill="#ff9fc0"/>`).join('')+oval(32,23,6.8,6.8,'#ffd23f',' ')}
];
// On a bench, close together.
const bench=`<g transform="translate(3 3) scale(.5)">${animals[0].body}</g><g transform="translate(29 5) scale(.5)">${animals[3].body}</g>`+shape('M4 36H60V44H4Z','#e39a5c')+line('M12 44V57M52 44V57',ink,5)+line('M4 50H60',ink,2.4);
const waitIcons=animals.concat(phrases).map(q=>symbol(q.icon.slice(5),q.body)).join('')+symbol('bench',bench)+
  symbol('talk',shape('M9 9H55Q60 9 60 15V37Q60 43 55 43H31L19 56V43H9Q4 43 4 37V15Q4 9 9 9Z','#fffdf2')+'<g stroke="none" fill="#1fa79c"><circle cx="19" cy="26" r="4"/><circle cx="32" cy="26" r="4"/><circle cx="45" cy="26" r="4"/></g>');
// They come into the page once, for the lobby and for the game.
export function putIcons(){
  if(document.getElementById('wait-talk'))return;
  document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+waitIcons+'</defs></svg>')
}
export const picture=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${id}" xlink:href="#${id}"/></svg>`;
// Whoever has not written a name is called by his animal.
export const animal=w=>animals[(w-1)%animals.length]||animals[0];
export const calls=q=>q.name||animal(q.w).name;
