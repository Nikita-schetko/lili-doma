// Pictures for the pranks of the yard, drawn like those in yard-ui.js. The
// player cannot read yet, so every picture is one big shape first and a story
// second: it has to be told from the others at the size of a phone button.
const ink='#5f3a30',teal='#57bdb2',water='#6fd0f2',pink='#ff8f9b',grey='#d3c9cd',dark='#6a5c69',cream='#f6e9db',milk='#f3e4cf',mask='#8b7b77',ginger='#f2a450',rust='#c4622a',skin='#ffdcc3',hair='#94724d';
const antic=(id,body)=>`<symbol id="antic-${id}" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const flat=(d,fill)=>shape(d,fill,'stroke="none"');
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const mirror=body=>`<g transform="translate(64) scale(-1 1)">${body}</g>`;
// The heroes seen from the front, the middle of the face at zero.
const thin=k=>`stroke-width="${Math.round(17/k)/10}"`;
const catFace='M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z';
const blink='<path d="M-13-7-6-3-13 1M13-7 6-3 13 1" fill="none"/>';
const smile='<path d="M-14-1Q-10-7-6-1M6-1Q10-7 14-1" fill="none"/>';
const tom=(x,y,k,eyes,turn)=>put(x,y,k,shape(catFace,milk)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+(eyes||`<g fill="#83def9" ${thin(k)}><circle cx="-10" cy="1" r="6.5"/><circle cx="10" cy="1" r="6.5"/></g>`)+flat('M-5 8H5L0 14Z','#493639'),turn);
const red=(x,y,k,eyes,turn)=>put(x,y,k,shape(catFace,ginger)+line('M0-15V-8M-9-13-7-7M9-13 7-7',4,rust)+oval(0,13,11,7,'#fff6e8')+(eyes||`<g fill="#c6e05a" ${thin(k)}><circle cx="-10" cy="1" r="6.5"/><circle cx="10" cy="1" r="6.5"/></g>`)+flat('M-5 7H5L0 13Z','#a34a45'),turn);
const dots=oval(-9,-3,4,4.4,'#342630')+oval(9,-3,4,4.4,'#342630');
const nose=oval(0,6,5,3.5,'#342630');
// Her head without the ears: they are what flies when she shakes herself.
const liliHead=shape('M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z',grey)+oval(0,10,12,9,cream);
const lili=(x,y,k,eyes=dots,turn)=>put(x,y,k,shape('M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z',dark)+liliHead+eyes+nose,turn);
const girl=(x,y,k,eyes,turn)=>put(x,y,k,shape('M-23 26C-27 8-26-27 0-27S27 8 23 26Q16 30 11 25H-11Q-16 30-23 26Z',hair)+shape('M-17 0C-17-14-9-18 0-18S17-14 17 0C17 13 8 22 0 22S-17 13-17 0Z',skin)+shape('M-19 4C-20-12-12-21 2-21-4-15-12-11-19 4ZM19 5C20-10 14-20 1-21 7-14 15-10 19 5Z',hair)+
  (eyes||oval(-7,2,3.6,4.2,'#5a4326')+oval(7,2,3.6,4.2,'#5a4326'))+oval(-12,9,3.4,3,'#ffb0a3')+oval(12,9,3.4,3,'#ffb0a3')+shape('M-6 11Q0 17 6 11Z','#e8717a'),turn);
const heart=(x,y,k)=>put(x,y,k,shape('M0 12C-20-2-14-15-6-15Q-1-15 0-9 1-15 6-15C14-15 20-2 0 12Z','#ff6f7d'));
const drop=(x,y,k,turn=0)=>put(x,y,k,shape('M0-11C5-4 8 0 8 4A8 8 0 0 1-8 4C-8 0-5-4 0-11Z',water),turn);
const star=(x,y,k)=>put(x,y,k,shape('M0-14 4-5 14-4 6 3 9 13 0 8-9 13-6 3-14-4-4-5Z','#ffd23f'));

// A paw held up, seen from the pads.
const paw=(x,y,turn,fill,pad)=>put(x,y,1,shape('M-7 28V12Q-14 9-13 0-14-9-7-11-5-17 1-16 7-16 8-10 14-8 13 0 14 9 7 12V28Z',fill)+oval(0,4,5.6,4.6,pad)+oval(-7.5,-4,2.3,2.8,pad)+oval(0,-9,2.3,2.8,pad)+oval(7.5,-4,2.3,2.8,pad),turn);
// Fur that stands on end: locks along an arc, from one angle to another.
function comb(x,y,rx,ry,from,to,n,k){
  let d='';
  for(let i=0;i<=n*2;i++){const a=from+(to-from)*i/n/2,s=i%2?1+k:1;d+=(i?'L':'')+[x+Math.sin(a)*rx*s,y-Math.cos(a)*ry*s].map(v=>Math.round(v*10)/10).join(' ')}
  return d
}

export const anticIcons=
  // Lili from the left, Winter from the right, and only the noses touch.
  antic('sniff',shape('M6 33Q1 25 8 21 8 11 17 13 26 12 25 22 28 28 24 32L30 37Q33 43 28 47 20 52 12 49 5 45 6 33Z',grey)+shape('M12 30Q2 31 3 45 4 58 11 58 18 56 17 43 17 33 12 30Z',dark)+oval(20.5,36,2.8,3.1,'#342630')+oval(28.8,41,3.8,3.5,'#342630')+
    mirror(shape('M8 39 7 16 16 23 25 15 26 30 31 38Q32 46 25 50 14 55 8 50 5 45 8 39Z',milk)+flat('M9.5 21 14.5 25 9.5 30ZM19 25 23.5 20 24 28ZM19 33Q26 30 29.5 39 30 45 24.5 48.5 16 45 19 33Z',mask)+oval(19.5,37,4,4,'#83def9','stroke-width="1.8"')+oval(29.5,41,2.7,2.7,pink))+
    heart(32,14,.72)+line('M24 58Q28 54 32 58T40 58',3.2,teal))+
  antic('five',paw(18.5,32,17,grey,dark)+paw(45.5,32,-17,ginger,'#ffd9c9')+star(32,10,.62)+line('M17 7 20 11M47 7 44 11',3,teal))+
  // A tongue as long as that needs somebody to touch: right across the cheek of a friend.
  antic('lick',girl(45,20,.7,'<path d="M-11 0Q-7-6-3-1M4-1Q8-6 12 0" fill="none"/>',9)+lili(21,40,.66,smile,-10)+
    shape('M19 45Q29 49 32 42 32 36 35 31 39 26 44 30 47 35 43 41 38 51 29 55 19 57 17 50Z',pink)+line('M26 50.500Q36 47 39 35',2.4,'#d95f72')+
    drop(53,45,.72,-25)+drop(43,56,.54,25))+
  // A huge tail that asks to be caught, and Lili looks round at it.
  antic('tail',shape('M10 38Q22 30 35 36 40 42 37 50V61H28V52H19V61H10Z',grey)+shape('M31 42Q40 37 38 26 34 14 43 7 49 1 53 7 61 7 60 16 65 23 58 30 52 42 40 48 33 50 31 42Z',grey)+
    flat('M39.5 18Q39 11 44.5 8 49 4 51.5 9 59 9 58 17 62.5 23 56.5 29 55 32 52 34 53 28 48 29 48 23 43 24 43 19 39.5 18Z',dark)+
    lili(17.5,24,.53)+line('M36 4Q32 9 32 14M61 38Q58 45 52 48',3.6,teal))+
  // Everything flies the way she turns: ears, drops and the wind of it.
  antic('shake',put(32,33,.64,shape('M-15-13C-18-26-32-33-39-26-45-18-39-9-31-10-24-8-19-2-15-13ZM15-13C22-20 32-14 40-4 44 7 36 14 29 10 23 6 17 3 15-13Z',dark)+liliHead+blink+nose+shape('M-6 13Q0 23 6 13Z','#f98083'),-12)+
    line('M25 6Q30 3.500 35 4M14 55Q17 57 19 58M53 52Q56 50 57 48',3,teal)+drop(45,8.500,.72,-93)+drop(18.500,10,.54,-149)+drop(8,48,.58,120)+drop(26,56,.62,74)+drop(45,53,.72,29)+drop(57.500,43,.5,-6))+
  // The back is a comb and the tail a bottle brush, yet the face is only surprised.
  antic('boo',shape('M43 36L'+comb(52.5,21,5.5,11,-2.5,2.3,7,.5)+'L50 44Z',ginger)+
    shape('M17 42L7 55 15 57 26 48H40L47 57 55 54 50 42L'+comb(34,38,16,19,1.5,-1.4,8,.36)+'Z',ginger)+
    red(19,35,.64,oval(-10,1,8.5,9.5,'#fff',thin(.64))+oval(10,1,8.5,9.5,'#fff',thin(.64))+oval(-9,2,3.6,4.2,'#342630')+oval(11,2,3.6,4.2,'#342630'))+line('M8 61.5H17M27 61.5H37M47 61.5H56',3,teal))+
  antic('bow','<g transform="translate(0 -5)">'+shape('M27 36 14 58 24 56 29 62 33 40ZM37 36 50 58 40 56 35 62 31 40Z','#f0527f')+shape('M32 30C20 10 3 8 4 20V37C4 49 20 46 32 34 44 46 60 49 60 37V20C61 8 44 10 32 30Z','#ff7aa2')+
    [[12,20],[12,34],[21,27.5],[52,20],[52,34],[43,27.5]].map(([x,y])=>oval(x,y,3.2,3.2,'#fff')).join('')+shape('M26 25Q32 21 38 25V38Q32 42 26 38Z','#ffa3be')+'</g>')+
  antic('heap',girl(32,19,.6)+lili(17.5,43,.52)+red(48.5,44,.54)+heart(32,54,.56))+
  antic('snow',line('M4 38 18 31M7 54 22 43M23 60 33 51',4,teal)+oval(12,20,3.8,3.8,'#f4fbff','stroke-width="2.4"')+oval(50,55,4.2,4.2,'#f4fbff','stroke-width="2.4"')+
    '<circle cx="41" cy="24" r="19.5" fill="#f4fbff"/>'+line('M29.5 26Q31 36 40 38M36 13Q39 10 46 11',3.8,'#a9cfe6'))+
  antic('splash',line('M4 41 15 35M25 60 33 51',4,teal)+
    put(40,24,1,shape('M0 25C-15 14-19 5-18-4-16-16-8-21 0-21S16-16 18-4C19 5 15 14 0 25Z','#ff7a9c')+flat('M-16.5-2Q-11-7-6-3T5-3 16.5-2C17 5 13 13 0 23-13 13-17 5-16.5-2Z',water)+line('M-9-12Q-6-15-2-15',3.4,'#ffe1e8')+shape('M-5 30 0 23 5 30Q0 33-5 30Z','#e8567c'),42)+
    drop(8,55,.72,-140)+drop(11,20,.55,-70)+drop(47,55,.55,170))+
  antic('hug',girl(19,23,.72,'<path d="M-11 3Q-7-2-3 3M3 3Q7-2 11 3" fill="none"/>',-6)+lili(41,30,.71,smile,8)+
    shape('M2 60Q0 45 14 45 30 51 47 46L50 54Q34 63 18 60V61H2Z','#6f93dc')+shape('M46 46Q53 41 58 45 61 50 56 54L49 55Z',skin))+
  // Cheek to cheek, and both purr.
  antic('rub',line('M4 26Q6 16 13 11M60 26Q58 16 51 11',3.2,teal)+tom(18.5,41,.66,smile,12)+red(45.5,41,.66,smile,-12)+heart(32,14,.8))+
  // In her arms: his paws hang over her sleeve, and her face is over his ears.
  antic('carry',shape('M9 62V47Q10 35 23 34H41Q54 35 55 47V62Z','#6f93dc')+girl(32,19,.64,'<path d="M-11 1Q-7-4-3 1M3 1Q7-4 11 1" fill="none"/>')+shape('M20 42H44V60H20Z',ginger)+red(32,41,.6)+
    line('M12 56.500H42',13)+line('M12 56.500H42',7.500,'#86a6e8')+shape('M42 52Q49 48 53 52 55 58 49 61 43 62 42 60Z',skin)+shape('M19 51Q23 48 27 51V58Q23 61.500 19 58ZM31 51Q35 48 39 51V58Q35 61.500 31 58Z','#fff6e8'))+
  antic('belly',put(29,32,.95,shape('M-15 2C-27-6-32 2-26 8L-14 14ZM15 2C27-6 32 2 26 8L14 14ZM-10 17C-23 14-27 27-17 29-10 30-6 27-5 23ZM10 17C23 14 27 27 17 29 10 30 6 27 5 23Z',grey)+shape('M0-6C-15-6-17 6-17 13-15 25-6 28 0 28S15 25 17 13C17 6 15-6 0-6Z',grey)+oval(0,12,10.5,12,'#ffd9c9')+oval(-18,23,3,3.2,dark)+
      put(0,-14,.68,shape('M-15-10C-32-14-44 4-34 14-24 18-18 8-15 2ZM15-10C32-14 44 4 34 14 24 18 18 8 15 2Z',dark)+liliHead+smile+nose+shape('M-6 13Q0 24 6 13Z','#f98083')),-8)+
    // The hand that tickles.
    shape('M55 41Q46 38 40 40 34 41 37 44L32 45Q28 47 33 49.5L31 51.5Q30 55 35 54L37 57Q46 59 55 55Z',skin)+shape('M53 38 62 36V60L53 58Z','#6f93dc'))+
  antic('hunt',put(48,14,.5,'<g transform="translate(-32 -32)">'+shape('M8 34C8 20 22 14 32 21 35 9 53 9 53 23L61 27 53 31C52 47 36 55 24 51L12 55 13 47C9 44 8 39 8 34Z','#a9b6cc')+shape('M18 33q12-7 23 1-7 13-21 9Z','#8393b0')+oval(45,22,3,3,'#3b2a2e')+'</g>')+
    red(18.5,46,.66,`<g fill="#d8f06a" ${thin(.66)}><circle cx="-10" cy="1" r="8.5"/><circle cx="10" cy="1" r="8.5"/></g>`+oval(-8,-1.5,3.6,4.8,'#342630')+oval(12,-1.5,3.6,4.8,'#342630'))+
    shape('M2 62V57L6 51 11 59 17 55 22 60 28 54 33 59 41 42 46 54 54 44 57 54 62 49V62Z','#5fbf5a'))+
  // Outline first, colour on top: a cat made of thick strokes.
  antic('pounce',line('M12 39Q2 36 6 24',9)+line('M12 39Q2 36 6 24',4,mask)+
    line('M16 42 6 53M22 45 15 57M42 32 57 43M37 36 49 50',11)+line('M17 39 39 27',21)+
    line('M16 42 6 53M22 45 15 57M42 32 57 43M37 36 49 50',5.6,milk)+line('M17 39 39 27',15.4,milk)+line('M6.5 52.5 6 53M15.3 56.4 15 57M56.5 42.6 57 43M48.6 49.5 49 50',5.6,mask)+
    tom(43,20,.68)+line('M26 60H35M42 60H50M23 8Q16 11 12 17',3.2,teal))+
  antic('seesaw',shape('M31 46 41 62H21Z','#1f7fc4')+shape('M2 53 58 38 60 44 4 59Z','#ffcf3f')+lili(15.5,37,.45)+tom(46,17.5,.56)+line('M38 33V38M46 35V38M54 32V35',3.2,teal))+
  antic('jump',shape('M4 54H60V61H4Z','#e39a5c')+line('M20 52 44 47 20 41 44 36 30 32',7.5)+line('M20 52 44 47 20 41 44 36 30 32',2.8,'#dfe5ee')+shape('M25 32V21H13L32 2 51 21H39V32Z','#ff7a5c')+line('M8 46V40M56 46V40',3.2,teal));
