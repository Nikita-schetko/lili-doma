// Pictures for grand.js and its acts: her face and his, a hug, a tongue over a moustache, a hand under
// a cat's chin. An act brings its own in a file of its own and adds the string at the end of `icons`.
const ink='#5f3a30',skin='#f8cda9',rosy='#f59a86',blond='#d99a5b',light='#edbb7c',navy='#3a4568',white='#fffdf6',steel='#b9bcc4',black='#33343c',violet='#a46bd0',pink='#ff7f9c',teal='#46b9ac';
const icon=(id,body)=>`<symbol id="grand-${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,flat=(d,fill)=>shape(d,fill,'stroke="none"');
const line=(d,w=2.6,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`,dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
const glad=(x,y,w=4.5)=>line(`M${x-w} ${y}Q${x} ${y-w*1.25} ${x+w} ${y}`);
// Both faces have their middle in 0,0 and are 40 wide. `eyes`: open, or shut with joy.
const eyes=(w,y,open)=>open?dot(-w,y,3,'#342630')+dot(w,y,3,'#342630')+dot(-w+1,y-1.2,1.1,white)+dot(w+1,y-1.2,1.1,white):glad(-w,y+1.5)+glad(w,y+1.5);
export const granFace=(open=true)=>shape('M-19 2C-23-24 21-28 20 3 21 26-19 27-19 2Z',skin)+dot(-12,8,4.4,rosy)+dot(12.500,8,4.4,rosy)+
  shape('M-20 6C-28-14-17-29 1-28 20-29 28-13 21 6 19-2 17-7 13-11 3-6-9-7-15-11-18-6-19-1-20 6Z',blond)+line('M-11-19Q2-14 12-19M-15-14Q-12-19-7-22',2.2,light)+
  // A lock over each ear and long lashes: even as big as a pea it is a grandmother.
  shape('M-19 0C-24 3-25 9-21 13-19 11-17 8-17 4ZM19 0C24 3 25 9 21 13 19 11 17 8 17 4Z',blond)+(open?line('M-11.5-2.500-14.500-5.500M-8.500-3.500-10-7M11.500-2.500 14.500-5.500M8.500-3.500 10-7',1.9):'')+
  eyes(7.500,1,open)+line('M-13.500 1A6 6 0 1 0-1.500 1 6 6 0 1 0-13.500 1ZM1.500 1A6 6 0 1 0 13.500 1 6 6 0 1 0 1.500 1ZM-1.500 0Q0-1.500 1.500 0',1.7,'#b8743c')+
  shape('M-6.500 11.500Q-3 9.800 0 11 3 9.800 6.500 11.500 4 17.500 0 17.500-4 17.500-6.500 11.500Z','#e8475f','stroke-width="1.6"')+dot(-19.500,15,2.9,'#ffc83d')+dot(19.500,15,2.9,'#ffc83d');
export const grampsFace=(open=true)=>shape('M-18-2C-20-28 20-28 18-2 19 25-19 25-18-2Z',skin)+dot(-11.500,8,4,rosy)+dot(11.500,8,4,rosy)+
  shape('M-17-4C-25-6-24-17-18-20-19-13-18-9-17-4ZM17-4C25-6 24-17 18-20 19-13 18-9 17-4Z',steel)+line('M-5-23Q-6-29-9-31M0-23Q0-30 1-33M5-23Q6-28 9-30',2.4,'#8f939d')+
  eyes(8,0,open)+`<g fill="#ffffff40" stroke="${black}" stroke-width="3"><rect x="-15.500" y="-6.500" width="13.500" height="12" rx="4.500"/><rect x="2" y="-6.500" width="13.500" height="12" rx="4.500"/></g>`+line('M-2-1H2M-15.500-2-19-3M15.500-2 19-3',2.6,black)+
  shape('M0 9C-4 6-12 8-14 14-8 17-3 16 0 14 3 16 8 17 14 14 12 8 4 6 0 9Z',white)+line('M-4 18.500Q0 21 4 18.500',2.4);
const heart=(x,y,k)=>put(x,y,k,shape('M0 11C-17-1-11-14 0-6 11-14 17-1 0 11Z','#ff5d6e'));
// The girl's head from the side of the lens: her curls and her shut eye.
const kid=shape('M-14-10C-24 0-21 18-24 27-16 30-9 27-8 20L10 20C12 27 19 28 23 25 18 16 22-2 13-11Z','#c98a4c')+shape('M-15 2C-17-17 14-19 15 0 15 18-14 19-15 2Z',skin)+shape('M-16 9C-24-8-14-20 0-20 15-20 20-9 16 5 14-2 11-6 7-8-1-3-9-4-12-6-14-1-14 4-16 9Z','#c98a4c')+glad(-5,3,3.4)+glad(6,3,3.4)+dot(-9,8,3,rosy)+dot(10,8,3,rosy)+line('M-3 9.500Q1 13 5 9.500',2.4);
const pup=shape('M-15-10C-32-12-36 26-17 18L0 4 17 18C36 26 32-12 15-10Z','#6a5c69')+shape('M-19-8Q-26-20-13-20-9-28 0-24 9-28 13-20 26-20 19-8 19 23 0 23T-19-8Z','#d3c9cd')+`<ellipse cx="0" cy="11" rx="12" ry="9" fill="#f6e9db" stroke="none"/>`+glad(-8,-2,5)+glad(8,-2,5)+`<ellipse cx="0" cy="6" rx="5" ry="3.500" fill="#342630" stroke="none"/>`;
const puss=shape('M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z','#f3e4cf')+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z','#8b7b77')+line('M-15 1Q-10 7-5 1M5 1Q10 7 15 1',2.8,white)+flat('M-5 8H5L0 14Z','#493639');
// A fist that comes out of a blue sleeve, the thumb on the inner side; a toffee, a bone, a fish, a toy duck.
const fist=shape('M18 66 20 52H45L47 66Z',navy)+line('M19.500 56.500H45.500',4,white)+shape('M14 32C13 24 20 21 24 24 26 19 33 19 35 23 38 19 45 20 46 25 51 24 54 29 53 35 53 47 46 53 33 53 20 53 14 45 14 32Z',skin)+line('M24 24C22 27 22 32 24 35M35 23C33 27 33 32 35 35M46 25C44 28 44 32 45 35',2.4)+shape('M15 35C20 32 29 34 36 37 41 39 40 45 34 45 26 46 18 45 15 41Z',skin);
const toffee=shape('M-13 0-24-9C-27-3-27 3-24 9Z','#ff9cc6')+shape('M13 0 24-9C27-3 27 3 24 9Z','#ff9cc6')+`<ellipse cx="0" cy="0" rx="15" ry="10.500" fill="#ff5fa2"/>`+line('M-6-9Q-1 0-6 9M4-10Q9 0 4 10',3.4,white);
const bone=shape('M-13-5C-15-13-26-10-23-2-28 4-20 12-13 5L13 5C20 12 28 4 23-2 26-10 15-13 13-5Z','#e5ab5c')+dot(-6,0,1.7,'#8a5322')+dot(1,0,1.7,'#8a5322')+dot(8,0,1.7,'#8a5322');
const fish=shape('M-13 0-26-10-23 0-26 10Z','#ffa23c')+shape('M-15 0C-9-12 13-13 22 0 13 13-9 12-15 0Z','#8fc4ea')+flat('M-12 3C-3 11 11 11 19 3 9 6-3 6-12 3Z','#f3fbff')+dot(12,-2,3.4,white)+dot(13,-2,1.8,'#26242b')+line('M2-6Q-2 0 2 6',2.2,'#3f79b8');
const duck=shape('M-20 8C-29 0-24-6-18-3-12 0-6 1-3-1-11-14-1-24 8-22 18-20 19-9 13-3 25 3 21 21 2 21-10 21-17 17-20 8Z','#ffd02e')+shape('M14-14C20-17 26-14 26-11 22-8 16-8 13-10Z','#ff7a26')+dot(9,-14,2.8,'#26242b')+dot(10,-15,1,white)+line('M-5 7Q3 14 10 6',2.6,'#c98a12');
// His face without the frame: the eyes are small, and he blinks into the wrong direction.
const frame=`<g fill="#cfeafb99" stroke="${black}" stroke-width="3.400"><rect x="-17" y="-7" width="15" height="12.500" rx="4.800"/><rect x="2" y="-7" width="15" height="12.500" rx="4.800"/></g>`+line('M-2-2H2',3,black);
const bare=()=>shape('M-18-2C-20-28 20-28 18-2 19 25-19 25-18-2Z',skin)+dot(-11.500,8,4,rosy)+dot(11.500,8,4,rosy)+shape('M-17-4C-25-6-24-17-18-20-19-13-18-9-17-4ZM17-4C25-6 24-17 18-20 19-13 18-9 17-4Z',steel)+line('M-5-23Q-6-29-9-31M0-23Q0-30 1-33M5-23Q6-28 9-30',2.4,'#8f939d')+
  dot(-7,1,2.3,'#342630')+dot(7,1,2.3,'#342630')+line('M-11.500-4Q-7-6.500-3-3.500M11.500-4Q7-6.500 3-3.500',2.4,'#a8a29d')+shape('M0 9C-4 6-12 8-14 14-8 17-3 16 0 14 3 16 8 17 14 14 12 8 4 6 0 9Z',white)+line('M-3 19Q0 17.500 3 19',2.4);
const cloud=shape('M-17 11C-27 11-27-2-18-4-18-15-3-18 2-11 9-18 22-12 20-3 28 0 25 11 16 11Z',white)+`<g transform="scale(.78) translate(0 -1)">${frame}</g>`;
const icons=[
  // Her blue jacket and the dress with the flowers, his black one with the white collar.
  icon('gran',shape('M8 63C9 50 20 47 32 47S55 50 56 63Z',navy)+shape('M17 47 22 64H42L47 47Q32 42 17 47Z','#2f9d8c')+dot(25,55,3.7,'#ff7fb0')+dot(25,55,1.4,'#ffe27a')+dot(34,59,3.9,'#ffb3d1')+dot(34,59,1.5,'#ffe27a')+dot(40,53,3.4,'#b98be0')+dot(40,53,1.3,'#ffe27a')+line('M17 47 22 64M47 47 42 64',3,white)+put(32,27,1.02,granFace())),
  icon('gramps',shape('M8 63C9 51 20 48 32 48S55 51 56 63Z',black)+line('M32 53V63',2.6,white)+line('M21 51Q32 58 43 51',4,white)+put(32,33,.98,grampsFace())),
  // She with the girl in her arms, the sleeve with the white stripe round the small back.
  icon('hug',shape('M7 62C6 42 16 36 30 37L38 62Z',navy)+put(25,22,.80,granFace(false))+shape('M30 62C29 50 36 46 44 46 55 46 61 53 61 62Z','#8fcdbf')+put(45,37,.76,kid)+shape('M12 48C20 60 38 62 54 57L56 50C42 53 30 50 22 41Z',navy)+line('M49.500 51 51 58.500',4,white)+shape('M54 57C62 59 64 50 56 50L52 53Z',skin)+heart(53,10,.62)),
  icon('lick',put(38,30,.98,grampsFace(false))+put(15,45,.60,pup,-14)+shape('M21 50C28 52 33 47 34 41 29 38 23 42 18 46Z','#ff8f9b')+heart(55,54,.46)),
  icon('chin',put(33,27,1.02,puss)+shape('M2 63 8 47C15 41 25 46 33 45 41 44 45 47 42 51 38 55 31 55 28 58L20 64Z',skin)+line('M34 45Q36 41 39 44M27 45.500Q29 42 32 45',2.6)+shape('M-1 65 4 49 15 54 12 66Z',navy)+line('M52 42 58 46M53 34 60 34',3,teal))
,
  // His cheek in the folds of the flowered dress.
  icon('dress',shape('M22 0H70V64H16C24 44 25 20 22 0Z','#2f9d8c')+line('M34 2C35 24 33 44 28 62M50 2C51 24 50 44 47 62',2.2,'#1f7f74')+[[31,12,4.6,'#ff7fb0'],[45,8,4,'#c9a2ea'],[57,16,4.8,'#ff9cc4'],[42,24,4.6,'#a46bd0'],[55,34,4.4,'#ffd0e2'],[50,50,4.8,'#ff7fb0'],[60,55,4,'#a46bd0']].map(([x,y,r,c])=>dot(x-r*.7,y,r*.62,c)+dot(x+r*.7,y,r*.62,c)+dot(x,y-r*.7,r*.62,c)+dot(x,y+r*.7,r*.62,c)+dot(x,y,r*.42,'#ffe27a')).join('')+put(25,38,.86,puss,14)+heart(12,11,.5)),
  // ---- grand-candy.js: her two fists, what is in them, and a finger on the lips.
  icon('fist',fist),icon('fist2',`<g transform="matrix(-1 0 0 1 64 0)">${fist}</g>`),
  icon('candy',put(5,15,.82,fist)+put(33,17,.95,toffee,-16)),
  icon('bone',put(5,15,.82,fist)+put(33,17,.95,bone,-18)),
  icon('fish',put(5,15,.82,fist)+put(32,16,.95,fish,-10)),
  icon('duck',put(32,34,1.04,duck)),
  icon('hush',put(32,30,1.12,granFace())+shape('M27 63V44C27 39 35 39 35 44V49C43 47 49 51 48 58L46 66H28Z',skin)+line('M36 53H42M36 58H41',2.2)),
  // ---- grand-glasses.js: he without them, he who has them on his forehead, and the frame itself.
  icon('lost',put(29,37,.92,bare(true))+put(46.5,14,.58,cloud)+dot(37,26,4.2,'#5f3a30')+dot(37,26,2.5,white)),
  icon('forehead',put(32,36,1.02,bare(true))+put(32,18,1.02,frame)),
  icon('glasses',`<g transform="translate(32 34)">${line('M-24-6-29-13M24-6 29-13',4,black)}<g fill="#bfe4fa" stroke="${black}" stroke-width="5"><rect x="-26" y="-10" width="22" height="20" rx="7"/><rect x="4" y="-10" width="22" height="20" rx="7"/></g>${line('M-4-4Q0-8 4-4',4.5,black)}${line('M-20-4-14-7M10-4 16-7',2.4,white)}</g>`+shape('M53 8 55.500 15 62 17 55.500 19.500 53 26 50.500 19.500 44 17 50.500 15Z','#ffd84a','stroke-width="2"'))
];
// ---- The house of the red blanket and the warm bonnet (grand-fort.js, grand-bonnet.js).
{
  const red='#d42a45',deep='#a5152f',snow='#fff3ee',blue='#5f86a8',glass='#cfe6f2',sock='#fbfaf4';
  const flake=(x,y,r)=>line([0,1,2].map(i=>{const a=i*Math.PI/3+.3,c=Math.cos(a)*r,s=Math.sin(a)*r;return `M${(x-c).toFixed(1)} ${(y-s).toFixed(1)}L${(x+c).toFixed(1)} ${(y+s).toFixed(1)}`}).join(''),2.2,snow),love=(x,y,k)=>put(x,y,k,flat('M0 11C-17-1-11-14 0-6 11-14 17-1 0 11Z',snow));
  const paw=(x,y,k,a=0)=>put(x,y,k,shape('M-9 26C-12 10-14-2-10-8-6-14 6-14 10-8 14-2 12 10 9 26Z','#f3e4cf')+line('M-3.500-10V-4M3.500-10V-4',2.4),a);
  icons.push(
    // A red hill with a door, and out of the door looks somebody.
    icon('fort',shape('M3 58C6 34 13 12 24 9 32 14 44 14 53 24 58 36 60 48 61 58Z',red)+line('M9 40Q30 47 57 38M14 25Q32 32 52 27',2.2,snow)+flake(21,19,4)+love(38,23,.32)+flake(49,33,4)+love(15,50,.30)+flat('M22 57C22 44 28 38 35 38 43 38 48 45 48 57Z','#5a1420')+put(35,49,.60,kid)+line('M20 58C20 44 27 37 35 37 44 37 50 45 50 58',2.6,deep)),
    // Behind the hem two eyes, shut with laughing, and a hand before the mouth.
    icon('giggle',put(32,34,1.12,shape('M-14-10C-24 0-21 18-24 27-16 30-9 27-8 20L10 20C12 27 19 28 23 25 18 16 22-2 13-11Z','#c98a4c')+shape('M-15 2C-17-17 14-19 15 0 15 18-14 19-15 2Z',skin)+shape('M-16 9C-24-8-14-20 0-20 15-20 20-9 16 5 14-2 11-6 7-8-1-3-9-4-12-6-14-1-14 4-16 9Z','#c98a4c')+glad(-6,2,4)+glad(6,2,4)+dot(-10,7,3,rosy)+dot(11,7,3,rosy)+shape('M-7 18C-9 11-7 7-3 8L6 8C10 8 10 14 8 18L6 25H-5Z',skin)+line('M-3 8V13M1.500 8V13',2))+line('M55 14 60 9M57 22H63M50 8 52 2',3,'#ffb52e')),
    icon('boo',line('M8 12 3 7M32 8V1M56 12 61 7',3.4,'#ffb52e')+shape('M13 34 5 17C4 11 11 10 13 15L21 30ZM51 34 59 17C60 11 53 10 51 15L43 30Z',skin)+put(32,34,1.0,kid.replace(/<path d="M-3 9.500[^>]*>/,'')+shape('M-5 9Q1 7 7 9 6 16 1 16-4 16-5 9Z','#8c2f3c'))+shape('M4 63C10 50 22 47 32 47S54 50 60 63Z',red)+flake(20,56,3.6)+love(32,56,.30)+flake(44,56,3.6)),
    // Lili or a cat plays: then it is their face behind the hem, and a paw before the mouth.
    ...[['dog',pup,'#d3c9cd',.96],['cat',puss,'#f3e4cf',1],['red',puss.replace('#f3e4cf','#f2a154').replace('#8b7b77','#fbe3c8').replace(white,ink),'#f2a154',1]].map(([h,own,fur,k])=>{
      // The eyes of a laughing cat go up.
      const face=own.replace('M-15 1Q-10 7-5 1M5 1Q10 7 15 1','M-15 4Q-10-4-5 4M5 4Q10-4 15 4');
      const pat=(x,y,k,a)=>paw(x,y,k,a).replace('#f3e4cf',fur);
      return icon('giggle-'+h,put(32,32,k,face)+pat(27,47,.72,16)+line('M56 12 60 7M59 21H64M49 6 51 1',3,'#ffb52e'))+
        icon('boo-'+h,line('M10 9 5 4M32 5V1M54 9 59 4',3.4,'#ffb52e')+pat(9,29,.86,-16)+pat(55,29,.86,16)+put(32,31,k*.86,face+shape('M-5 14Q0 12 5 14 5 21 0 21-5 21-5 14Z','#8c2f3c'))+shape('M4 63C10 52 22 50 32 50S54 52 60 63Z',red)+flake(20,58,3.4)+love(32,58,.28)+flake(44,58,3.4))
    }),
    // Two white soles look out from below the hem, grey at the heel and the toes, and a finger comes to the left one.
    icon('socks',shape('M2 25C10 1 54 1 62 25L62 31Q47 24 32 31 17 24 2 31Z',red)+line('M9 16Q32 22 55 16',2.2,snow)+flake(24,9,3.6)+love(40,9,.28)+[[20,43,-9,1],[45,42,11,-1]].map(([x,y,a,q])=>put(x,y,1.12,
      `<g transform="scale(${q} 1)">`+shape('M-2 17C-8 17-9 11-7 5-6 1-8-3-9-7-10-14-4-17 1-17 8-17 11-11 9-4 8 1 6 3 7 8 8 14 4 17-2 17Z',sock)+flat('M-8.500-7C-9-13-4-15.500 1-15.500 7-15.500 9.500-11 8-6 3-9-3-9-8.500-7Z','#c6cbd6')+flat('M-6 9C-2 12 2 12 6 9 6.500 13 3 15.500-2 15.500-6 15.500-7 12-6 9Z','#c6cbd6')+line('M-3.500-15.500-3-11M1.500-16V-11.500M6-14 5-10.500',1.6)+'</g>',a)).join('')+
      shape('M36 66C37 58 34 56 30 53 27 50 30 46 34 48L41 52C49 50 56 54 58 66Z',skin)+line('M44 53Q47 57 45 61M50 54Q53 58 51 62',1.9)+line('M4 38Q0 43 4 48M61 36Q65 41 61 46',3,teal)),
    icon('bonnet',shape('M2 60C2 46 9 40 22 38L31 20Q50 15 63 20V60Z',blue)+shape('M27 38 35 24Q50 20 63 23V38Z',glass)+put(27,30,.72,puss)+line('M46 9C43 12 49 14 46 18M56 7C53 10 59 12 56 16',2.8,'#ffb52e')),
    icon('wiper',shape('M4 52C6 30 12 14 18 10Q38 5 60 10V52Z',glass)+line('M42 52 26 20',5,black)+line('M42 52 26 20',1.6,steel)+line('M18 26Q24 16 36 14',2.6,'#7fb2cf')+paw(17,46,.86,14)),
    icon('finger',shape('M4 56C6 32 12 14 18 10Q38 5 60 10V56Z',glass)+shape('M62 40 47 38C44 32 40 30 33 29 28 29 28 35 33 36L40 38C36 42 38 50 44 52L62 54Z',skin)+line('M41 43H48M42 48H49',2)+paw(18,46,.84,20)+line('M26 22 23 18M33 21V16',2.8,'#ffb52e')),
    icon('doze',put(28,38,1.1,puss)+line('M44 14H54L44 26H54M55 4H62L55 12H62',3,teal))
  )
}
export const grandIcons=icons.join('');
