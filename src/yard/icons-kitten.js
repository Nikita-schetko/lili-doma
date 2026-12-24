// Pictures of «Кто пищит?», see kitten.js: buttons and bubbles, drawn like antic-icons.js.
const ink='#5f3a30',cream='#fff6ea',ginger='#f2a450',dark='#53424a',blue='#5cbcf8',milk='#f3e4cf',mask='#8b7b77',wood='#c98d54',pale='#e2ba80',teal='#58b6b4',rust='#c4622a';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const flat=(d,fill)=>shape(d,fill,'stroke="none"');
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const put=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const heart=(x,y,k)=>put(x,y,k,shape('M0 12C-20-2-14-15-6-15Q-1-15 0-9 1-15 6-15C14-15 20-2 0 12Z','#ff6f7d'));
// Her face from the front: a big round head, one dark ear, eyes like two lakes.
const eyes=oval(-9.5,3,7.2,8,'#fff')+oval(9.5,3,7.2,8,'#fff')+oval(-9.5,3,6.6,7.4,blue,'stroke-width="2"')+oval(9.5,3,6.6,7.4,blue,'stroke-width="2"')+oval(-9,3.5,3.6,4.8,'#2b1d22')+oval(9,3.5,3.6,4.8,'#2b1d22')+oval(-11,0.5,1.8,2,'#fff')+oval(7,0.5,1.8,2,'#fff');
const shut='<path d="M-15 4Q-9.5 9-4 4M4 4Q9.5 9 15 4" fill="none"/>';
const face=(x,y,k,look=eyes,turn=0)=>put(x,y,k,shape('M-20-7-24-26Q-14-24-8-17ZM20-7 24-26Q14-24 8-17Z',ginger)+shape('M8-17Q14-24 24-26L20-7Z',dark)+shape('M0-20C17-20 25-9 25 3S16 23 0 23-25 15-25 3-17-20 0-20Z',ginger)+
  flat('M0-18C3-8 4 2 14 12 12 20 6 21.5 0 21.5S-12 20-14 12C-4 2-3-8 0-18Z',cream)+look+flat('M-3.5 11H3.5L0 15Z','#e8707c'),turn);
// Her mother: a slim face in white, black and orange, green eyes.
const mother=(x,y,k)=>put(x,y,k,shape('M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z',cream)+flat('M-20.5 0Q-25-13-23.5-25-13-23-8-15.5L-2-16.5Q-3-3-10-1-17 0-20.5 0Z',dark)+flat('M20.5 0Q25-13 23.5-25 13-23 8-15.5L3-16.5Q3-5 11-2 17 0 20.5 0Z',ginger)+
  oval(-10,2,6.4,6.4,'#8fd15a','stroke-width="2.4"')+oval(10,2,6.4,6.4,'#8fd15a','stroke-width="2.4"')+oval(-10,2,2.2,4.6,'#2b1d22')+oval(10,2,2.2,4.6,'#2b1d22')+flat('M-5 9H5L0 15Z','#e8707c')+line('M0 15Q-4 20-8 17M0 15Q4 20 8 17',2.4));
const tom=(x,y,k)=>put(x,y,k,shape('M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z',milk)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+'<path d="M-16 1Q-10 7-4 1M4 1Q10 7 16 1" fill="none"/>'+flat('M-5 8H5L0 14Z','#493639'));
const note=(x,y,k)=>put(x,y,k,line('M-3 9V-12L9-15V5',4,'#a4603d')+oval(-7,10,5,4,'#a4603d')+oval(5,7,5,4,'#a4603d'));
const zed=(x,y,k)=>line(`M${x} ${y}h${7*k}l${-7*k} ${8*k}h${7*k}`,3.4,'#7a8fc4');

export const kittenIcons=
  icon('kitten',face(32,35,1.12))+
  // Boards, a gap, and in the dark of it two eyes; on top two tiny ears.
  icon('kitten-ears',shape('M20 27 17 9Q27 11 32 19Z',ginger)+shape('M44 27 47 9Q37 11 32 19Z',dark)+oval(32,30,18,15,'#3a2a30')+oval(25,30,5.4,6.4,blue,'stroke="none"')+oval(39,30,5.4,6.4,blue,'stroke="none"')+oval(25.5,30.5,2.8,4,'#1c1216')+oval(39.5,30.5,2.8,4,'#1c1216')+oval(24,28,1.5,1.7,'#fff')+oval(38,28,1.5,1.7,'#fff')+
    shape('M4 38 60 33 61 44 5 49Z',pale)+shape('M3 50 60 45 60 57 4 60Z',teal)+line('M12 43.500 30 42M36 53 50 52',2,'#a4603d'))+
  icon('kitten-mama',mother(32,33,1.14)+heart(53,53,.62))+
  // He purrs with his eyes shut, and it can be seen.
  icon('kitten-purr',tom(27,34,.96)+line('M53 16Q60 24 53 32M56 38Q61 44 56 50',4,'#ff8f9b'))+
  // The tip of a tail that will not keep still.
  icon('kitten-swish',line('M6 56Q28 60 34 42 37 24 50 22',15,ink)+line('M6 56Q28 60 34 42 37 24 50 22',10,ginger)+line('M45 23.500 50 22',10,cream)+line('M46 7Q57 7 60 17M20 28Q14 34 15 42',3.4,'#a4603d'))+
  icon('kitten-tail',line('M60 14Q42 10 40 28 38 42 28 42',14,ink)+line('M60 14Q42 10 40 28 38 42 28 42',9,rust)+face(22,42,.72))+
  icon('kitten-roll',put(32,40,1,shape('M-18-2C-20-16 14-18 19-4 22 10-14 14-18-2Z',ginger)+oval(1,-6,12,6,cream)+line('M-6-14-9-24M6-14 9-25',9,ink)+line('M-6-14-9-24M6-14 9-25',5,cream))+face(17,44,.60,undefined,-150)+line('M14 13A24 24 0 0 1 48 11M49 3 50 12 41 13',3.6,'#a4603d'))+
  icon('kitten-nap',shape('M6 50C6 34 22 30 38 32 56 34 60 44 58 52 50 58 14 58 6 50Z',ginger)+flat('M40 34Q48 34 50 42 42 46 37 40Z',dark)+face(22,42,.72,shut,-8)+zed(40,8,1.25)+zed(33,19,.8))+
  // Lili with a hat that breathes.
  icon('kitten-crown',shape('M16 38C2 34 0 58 11 60 18 61 20 52 20 46ZM48 38C62 34 64 58 53 60 46 61 44 52 44 46Z','#6a5c69')+shape('M15 38Q32 26 49 38C51 54 44 62 32 62S13 54 15 38Z','#d3c9cd')+oval(32,55,9,6.500,'#f6e9db')+oval(24,46,3,3.4,'#342630')+oval(40,46,3,3.4,'#342630')+oval(32,52,4.4,3.1,'#342630')+
    shape('M14 33C13 21 27 17 37 18 50 19 54 27 51 34 42 38 21 39 14 33Z',ginger)+flat('M42 19.500Q49 21 51 27 44 31 40 26Z',dark)+face(24,25,.52,shut,-6)+zed(52,3,1))+
  icon('kitten-song',face(25,38,.92,shut)+oval(25,54,5.5,6.500,'#b8424f','stroke-width="2.6"')+note(51,18,.95))+
  // Up on the cat's head, both paws on his brow.
  icon('kitten-ride',put(32,43,.8,shape('M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z',milk)+flat('M-21-21-14-15-19-9ZM21-21 14-15 19-9ZM-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+oval(-10,2,6.4,6.4,'#83def9','stroke-width="2.6"')+oval(10,2,6.4,6.4,'#83def9','stroke-width="2.6"')+flat('M-5 9H5L0 15Z','#493639'))+face(32,19,.68)+oval(23,34,4.5,3.6,cream,'stroke-width="2.6"')+oval(41,34,4.5,3.6,cream,'stroke-width="2.6"'));
