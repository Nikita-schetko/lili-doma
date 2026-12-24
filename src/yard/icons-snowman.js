// Pictures for snowman.js, drawn like those in antic-icons.js: one big shape first, a story
// second. Blue is the shade of snow, yellow lines say that something moves.
const ink='#5f3a30',ice='#b9d8f6',white='#ffffff',carrot='#ff8a2b',leaf='#4fae45',wood='#9a653f',teal='#57bdb2',redd='#ea4b40',grey='#d3c9cd',dark='#6a5c69',cream='#f6e9db',milk='#f3e4cf',mask='#8b7b77',ginger='#f2a450',rust='#c4622a',coal='#3a3440';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const flat=(d,fill)=>shape(d,fill,'stroke="none"');
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const disc=(x,y,r,fill,more='stroke="none"')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
// A ball of snow: white, with a blue sickle where the light does not come.
const n1=v=>Math.round(v*10)/10;
const ball=(x,y,r)=>disc(x,y,r,white,'')+flat(`M${n1(x+r*.86)} ${n1(y-r*.3)}A${n1(r*.91)} ${n1(r*.91)} 0 0 1 ${n1(x-r*.56)} ${n1(y+r*.72)}Q${n1(x+r*.46)} ${n1(y+r*.56)} ${n1(x+r*.86)} ${n1(y-r*.3)}Z`,ice);
const eyes=(x,y,w=7,r=3)=>disc(x-w,y,r,coal)+disc(x+w,y,r,coal)+disc(x-w-.9,y-1,r*.32,white)+disc(x+w-.9,y-1,r*.32,white);
const smile=(x,y,w=9)=>line(`M${x-w} ${y}Q${x} ${y+w*.95} ${x+w} ${y}`,2.6,coal);
const root=(x,y,k,turn)=>put(x,y,k,shape('M-20 0C-20-8-10-9-4-7L26-1Q28 0 26 1L-4 7C-10 9-20 8-20 0Z',carrot)+line('M-9-7Q-7-4-8-1M2-5Q4-3 3 0M-3 6Q-2 4-3 2',2.2,'#d9641a')+shape('M-19 0C-27-1-33-7-34-12-27-12-23-7-21-3-27 0-31 5-32 9-26 9-21 5-19 0Z',leaf),turn);
const pailUp=(x,y,k,turn)=>put(x,y,k,shape('M-13-14H13L18 10H-18Z',redd)+shape('M-21 10H21V16H-21Z',redd)+line('M-14.500-5H14.500',4,'#ffd467'),turn);
const cone='M0-22C9-20 14-8 13 4 12 14 6 21 0 22-6 21-12 14-13 4-14-8-9-20 0-22Z';
const cones=(x,y,k,turn)=>put(x,y,k,shape(cone,'#a56b3b')+line('M-10-9Q-4-3 0-9 4-3 10-9M-12 1Q-6 7 0 1 6 7 12 1M-9 11Q-4 16 0 11 4 16 9 11',2.4,'#5d3a25'),turn);
const catFace='M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z';
const thin='stroke-width="2.200"';
const tom=(x,y,k,turn)=>put(x,y,k,shape(catFace,milk)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+`<g fill="#83def9" ${thin}><circle cx="-10" cy="1" r="6.5"/><circle cx="10" cy="1" r="6.5"/></g>`+flat('M-5 8H5L0 14Z','#493639'),turn);
const liliHead=(coat,ear,face)=>shape('M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z',ear)+shape('M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z',coat)+oval(0,10,12,9,face)+oval(-9,-3,4,4.4,'#342630')+oval(9,-3,4,4.4,'#342630')+oval(0,6,5,3.5,'#342630');
const lili=(x,y,k,turn)=>put(x,y,k,liliHead(grey,dark,cream),turn);
const twig=(x,y,k,turn)=>put(x,y,k,line('M0 22V-8M0-6-9-20M0-8 2-23M0-4 11-15M0 6 9-1',8.500)+line('M0 22V-8M0-6-9-20M0-8 2-23M0-4 11-15M0 6 9-1',3.6,wood),turn);

export const snowmanIcons=
  // All of him: three things one knows him by, the hat, the nose, the arms.
  icon('snowman',line('M17 39 5 28M8.500 31 4 34M47 39 59 28M55.500 31 60 34',3.4,wood)+ball(32,46,15.5)+ball(32,24,12)+pailUp(32,8.500,.52)+eyes(32,21,4.6,2.1)+put(33,26,.5,shape('M-4-5 25 1Q27 3 24 4L-4 6Q-9 1-4-5Z',carrot))+disc(32,43,2,coal)+disc(32,50.500,2,coal))+
  icon('snowball',shape('M8 44Q10 35 19 36L45 36Q54 35 56 44 52 57 32 57T8 44Z',redd)+ball(32,28,19)+line('M10 14 13 18M54 14 51 18M32 3V6',3,teal))+
  // A ball that leaves a way behind it.
  icon('snow-roll',flat('M2 55 22 46 40 57 26 62H4Z',ice)+ball(39,31,21)+line('M30 20Q35 14 42 15M27 33Q26 28 28 25',2.6,ice)+line('M4 24H12M2 33H11M5 42H13',3.2,teal))+
  icon('snow-up',ball(32,51,13.500)+ball(32,22,13)+line('M9 44V20M9 20 4 26M9 20 14 26M55 44V20M55 20 50 26M55 20 60 26',3.6,teal))+
  icon('snow-eyes',ball(32,32,25)+disc(22,29,6.4,coal,'')+disc(42,29,6.4,coal,'')+disc(20,26.500,2,white)+disc(40,26.500,2,white)+smile(32,42,9))+
  icon('snow-eyes2',ball(32,32,25)+[[21,'#3aa7d8'],[43,'#ffa63d']].map(([x,c])=>disc(x,28,9,c,'')+disc(x-2.6,25.500,1.500,coal)+disc(x+2.6,25.500,1.500,coal)+disc(x-2.6,30.500,1.500,coal)+disc(x+2.6,30.500,1.500,coal)).join('')+smile(32,44,8))+
  icon('snow-arms',twig(21,36,.9,-22)+twig(43,36,.9,22))+
  icon('snow-arms2',[-1,1].map(s=>put(32+s*14.500,30,1,`<g transform="scale(${-s} 1)">`+line('M0 30V14',8.500)+line('M0 30V14',3.6,wood)+shape('M-9 14V-10C-9-22 9-22 9-10V-3C15-10 21-3 15 3L9 9V14Z',redd)+shape('M-11 12H11V19H-11Z','#fff4e2')+'</g>',s*10)).join(''))+
  icon('snow-hat',put(32,34,1.250,shape('M-13-17H13L18 9H-18Z',redd)+shape('M-22 9H22V16H-22Z',redd)+line('M-14.500-6H14.500',4.4,'#ffd467')+line('M-18 12C-20 26 20 26 18 12',3)))+
  icon('snow-hat2',shape('M10 44C10 18 20 12 32 12S54 18 54 44Z','#24a69a')+line('M14.500 30H49.500',5,'#ffc94d')+shape('M7 42H57V54H7Z','#fff1d8')+line('M16 45V51M24 45V51M32 45V51M40 45V51M48 45V51',2.2,'#d8bf98')+disc(32,10,7.500,'#ff7a59',''))+
  icon('snow-nose',root(36,33,.92,-26))+
  icon('snow-nose2',put(37,30,.96,shape('M-20-8C-14-13-4-10 2-6L26-10Q28-9 26-7L6 2 20 21Q20 24 17 23L-6 9C-16 10-26 0-20-8Z',carrot)+line('M-8-8Q-6-5-7-2M10-7Q11-5 10-3M4 9Q6 8 8 9',2.2,'#d9641a')+shape('M-19-2C-27-2-32-9-32-14-26-13-22-8-20-4-26-1-30 5-30 9-24 8-20 3-19-2Z',leaf),-6))+
  icon('snow-crunch',root(28,43,.8,-20)+lili(43,21,.68,8)+line('M12 25 7 21M20 20 18 13M8 34 2 33',3,teal))+
  // Half for you and half for me.
  icon('snow-half',put(21,34,.8,shape('M-14 1C-14-7-4-9 3-7L14-5 9-1 14 2 9 6-2 7C-9 9-14 8-14 1Z',carrot)+shape('M-13 0C-19-1-25-7-25-12-19-12-15-7-14-3-20 0-24 5-24 9-18 9-14 5-13 0Z',leaf),-14)+put(49,30,.86,shape('M-14-6 14-1Q17 0 14 1L-14 7-10 3-14 0-10-3Z',carrot),12)+line('M32 8V15M23 11 26 17M41 11 38 17',3,teal)+put(32,50,.62,shape('M0 12C-20-2-14-15-6-15Q-1-15 0-9 1-15 6-15C14-15 20-2 0 12Z','#ff6f7d')))+
  icon('snow-cone',cones(32,32,1.180,24))+
  icon('snow-lili',ball(32,50,12.500)+put(32,27,.98,liliHead(white,ice,'#e4f1ff')))+
  icon('snow-puss',ball(32,50,12.500)+put(32,28,.95,shape(catFace,white)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9Z',ice)+oval(-9,2,3.6,4.6,'#342630')+oval(9,2,3.6,4.6,'#342630')+flat('M-4.500 9H4.500L0 14Z','#342630')))+
  icon('snow-circus',ball(32,45,17)+tom(32,17,.62)+line('M6 38Q4 46 8 54M58 38Q60 46 56 54',3.2,teal))+
  icon('snow-top',ball(32,52,14)+pailUp(32,34,.72)+tom(32,15,.54)+eyes(32,51,5,2.200));
