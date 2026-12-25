// Pictures and sounds of «Санки», see sleigh.js. Drawn like those in icons-sled.js, cooked in the kitchen
// of yard-sounds.js: soft and short.
const ink='#5f3a30',wood='#e3ab62',red='#ef5148',sun='#ffc62e',teal='#19b5c4',snow='#f4f9ff',shade='#bcd6f2',slate='#6f7a92',skin='#ffdcc3',hair='#94724d',steel='#9fb0c4';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`;
const line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
// The sledge from the side, its nose to the right.
const sledge=line('M5 57H38Q50 57 50 47',6.5)+line('M5 57H38Q50 57 50 47',3,steel)+line('M13 55V46M33 55V46',4.5)+shape('M4 39H43V46H4Z',wood)+line('M17 39V46M30 39V46',2,'#b9803f')+line('M7 39 4 24M4 24V24',5)+line('M7 38 4 25',2.4,red);
const dog=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">`+shape('M-10 4Q-14-2-10-7L-7-3ZM10 4Q14-2 10-7L7-3Z',slate)+shape('M-8-5Q-8-13 0-14 8-13 8-5 8 5 0 7-8 5-8-5Z',slate)+`<circle cx="0" cy="-11" r="6" fill="#d7dde6"/><circle cx="-3" cy="-3" r="1.500" fill="${ink}" stroke="none"/><circle cx="3" cy="-3" r="1.500" fill="${ink}" stroke="none"/>`+shape('M-2 1H2L0 3Z',ink)+shape('M-1.500 4Q0 10 1.500 4Z','#f0808a','stroke-width="1.400"')+'</g>';
const girl=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">`+shape('M-9 14C-10 5-6 1 0 1S10 5 9 14Z','#ff8fb4')+shape('M-9-3C-10-13-5-17 0-17S10-13 9-3C9 3-9 3-9-3Z',hair)+shape('M-6.5-4C-6.5-10-3-11 0-11S6.500-10 6.500-4C6.500 1 3 4 0 4S-6.500 1-6.500-4Z',skin)+line('M-3.200-5V-4M3.200-5V-4',2.6)+shape('M-3-1Q0 3 3-1Z','#e8717a','stroke-width="1.6"')+'</g>';
const bell=(x,y,r=4.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${sun}"/><path d="M${x-r*.5} ${y+r*.35}H${x+r*.5}" fill="none" stroke-width="2"/>`;
const wind=(x,y)=>line(`M${x} ${y}h-10M${x-3} ${y+8}h-9`,3,teal);
export const icons=
  // Lili before it, a bell on her rope.
  icon('sleigh','<g transform="translate(-1 1)">'+sledge+'</g>'+line('M49 47Q53 44 53 38',2.6,red)+girl(22,24,.92)+dog(51,22,.98)+bell(53,37))+
  // One runner in the air, and she leans against it.
  icon('sleigh-lean',shape('M2 62Q18 53 34 56 48 53 62 60V63H2Z',snow)+'<g transform="rotate(-20 32 44) translate(6 3) scale(.92)">'+line('M10 52V45M46 52V45',4.5)+shape('M6 38H50V45H6Z',wood)+line('M20 38V45M35 38V45',2,'#b9803f')+line('M7 54H13M43 54H49',6)+'</g><g transform="rotate(14 32 30)">'+girl(33,24,1.12)+'</g>'+line('M8 20Q5 27 9 33M3.500 28 9 33.500 14 28',3.4,red))+
  // Up from the hump.
  icon('sleigh-hop',shape('M2 62Q14 60 22 53T42 53 62 62Z',snow)+'<g transform="rotate(-13 30 30) translate(3 -15) scale(.94)">'+sledge+girl(22,24,.92)+'</g>'+line('M20 60Q16 54 19 49M46 58Q50 52 47 47',3,teal)+bell(56,14))+
  // Both feet on the ground again.
  icon('sleigh-off','<g transform="translate(16 5) scale(.86)">'+sledge+'</g>'+girl(15,30,.98)+line('M12 45V56M19 45V56',4.5)+line('M7 58H13M18 58H24',5)+line('M32 14Q27 9 21 11M26 5 20.500 11 27 15',3.2,teal))+
  // The same for the pink button.
  icon('antic-sleigh-off','<g transform="translate(16 5) scale(.86)">'+sledge+'</g>'+girl(15,30,.98)+line('M12 45V56M19 45V56',4.5)+line('M7 58H13M18 58H24',5)+line('M32 14Q27 9 21 11M26 5 20.500 11 27 15',3.2,teal)).replace('-icon','')+
  // There is a place left.
  icon('sleigh-pro','<g transform="translate(-1 6) scale(.94)">'+sledge+girl(22,24,.92)+'</g><path d="M50 4 54.600 14 65 15 57 22 59.500 32.500 50 27 40.500 32.500 43 22 35 15 45.400 14Z" transform="translate(-3 0)" fill="'+sun+'"/>')+
  // Down the hill!
  icon('sleigh-down',shape('M2 20Q14 18 24 30T46 54L62 57V63H2Z',snow)+'<g transform="translate(17 -1) rotate(38 24 40) scale(.80)">'+sledge+girl(22,24,.92)+'</g>'+line('M8 46Q14 53 22 56M15 58 23 56.500 21 49',3.4,red))+
  // Once round.
  icon('sleigh-lap',line('M52 25A23 23 0 1 0 55 39',8)+line('M52 25A23 23 0 1 0 55 39',4,teal)+shape('M44 24 57 27 58 13Z',teal)+'<g transform="translate(14 17) scale(.62)">'+sledge+girl(22,24,.92)+'</g>')+
  // Whoa! A paw against the snow, and a hand.
  icon('sleigh-whoa',shape('M2 60Q20 50 34 55T62 57V63H2Z',snow)+'<path fill="'+red+'" d="M23 4H41L54 17V35L41 48H23L10 35V17Z"/>'+dog(32,30,1.3))+
  icon('sleigh-tired',girl(32,34,1.55)+line('M10 22Q4 32 10 36 16 32 10 22ZM54 14Q49 23 54 26 59 23 54 14Z',2.6,teal)+line('M14 56Q10 48 16 44M50 56Q54 48 48 44',5))+
  icon('sleigh-flag',line('M18 60V6',7)+line('M18 60V6',3,wood)+shape('M20 8 54 19 20 31Z',red))+
  icon('sleigh-medal',shape('M20 4H30L34 22H24Z',red)+shape('M44 4H34L30 22H40Z','#4a8fd6')+'<circle cx="32" cy="40" r="19" fill="'+sun+'"/><path fill="#fff6d8" stroke-width="2" d="M32 28 35.500 36 44 36.800 37.500 42.500 39.500 51 32 46.500 24.500 51 26.500 42.500 20 36.800 28.500 36Z"/>')+
  icon('sleigh-sit','<g transform="translate(6 2)">'+sledge+'</g>'+line('M31 8V29M22 21 31 31 40 21',9)+line('M31 8V29M22 21 31 31 40 21',4.6,sun)+bell(56,36));

export const gaps={'sleigh-bells':.09,'sleigh-hiss':.2,'sleigh-yoke':.5,'sleigh-knock':.12,'sleigh-over':.6,'sleigh-hup':.5,'sleigh-drift':.8,'sleigh-puff':.2,'sleigh-thud':.4,'sleigh-soft':.12,'sleigh-kick':.12,'sleigh-creak':.4,'sleigh-gate':.15,'sleigh-lap':1,'sleigh-whoa':.5,'sleigh-squeal':.3,'sleigh-toss':.15,'sleigh-ready':.8};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const recipes=({tone,puff,chime})=>{
  // A handful of little round bells: never the same twice, but always of one chord.
  const ring=(t,g,n,high=1)=>{for(let i=0;i<n;i++){const hz=[2093,2637,3136,3951,2349][(i*2+Math.floor(rnd(0,2)))%5]*high*rnd(.995,1.005);chime(t+i*rnd(.012,.030),hz,rnd(.10,.22),g*rnd(.5,1)/(1+i*.15));puff(t+i*.02,5200,.03,g*.35,{to:6400,attack:.003})}};
  return {
  // {n} counts the bounds: two of them are one jingle, high and low, like a horse that trots.
  'sleigh-bells'(t,g,{n=0,k=.5}){ring(t,(.018+.022*k)*g,3+Math.round(2*k),n%2?1:.89)},
  'sleigh-hiss'(t,g,{k=.5,side=0}){puff(t,900+900*k,.40,(.035+.055*k)*g,{to:1200+1100*k,q:.6,attack:.13});if(side>.5)puff(t,2600,.34,Math.min(.12,.05*side)*g,{to:1500,attack:.05})},
  // A buckle clicks, and she shakes herself: all the bells at once.
  'sleigh-yoke'(t,g){puff(t,2600,.03,.2*g,{to:1500,attack:.002});tone(t+.01,1250,.04,.08*g,{to:900,attack:.002});for(let i=0;i<5;i++)ring(t+.14+i*.09,.045*g*(1-i*.12),4,i%2?1:.89)},
  // Wood on wood, boots on the boards.
  'sleigh-knock'(t,g,{n=0}){tone(t,n?250:205,.07,.24*g,{to:n?170:130,attack:.003});puff(t,1100,.05,.12*g,{to:500,attack:.003});tone(t+.075,n?290:240,.05,.12*g,{to:180,attack:.003})},
  'sleigh-creak'(t,g){tone(t,310,.26,.05*g,{to:470,type:'triangle',attack:.05,trill:21});tone(t+.05,150,.2,.06*g,{to:190,attack:.04})},
  // Everything comes down: boards, bells and a lot of snow.
  'sleigh-over'(t,g){puff(t+.05,700,.5,.42*g,{to:140,q:.5,attack:.02});for(let i=0;i<5;i++)tone(t+.10+i*.085+rnd(0,.02),rnd(180,330),.07,.19*g*(1-i*.15),{to:130,attack:.003});ring(t+.06,.06*g,7);ring(t+.36,.045*g,5,.89);puff(t+.3,2300,.5,.10*g,{to:800,q:.6,attack:.05})},
  // Two clicks of the tongue, as one says it to a horse.
  'sleigh-hup'(t,g,{fast}){for(let i=0;i<2;i++){tone(t+i*.15,720+120*i,.045,.20*g,{to:1500,attack:.002});puff(t+i*.15,2400,.03,.10*g,{to:1200,attack:.002})}if(fast)puff(t+.3,600,.5,.24*g,{to:2100,q:.7,attack:.14})},
  // A wide bend, held to the end.
  'sleigh-drift'(t,g){puff(t,2600,.6,.16*g,{to:900,q:.6,attack:.03});[784,988,1175,1568].forEach((k,i)=>{chime(t+.12+i*.07,k,.5,.07*g);tone(t+.12+i*.07,k,.18,.035*g,{type:'triangle',attack:.012})})},
  // Right through the soft heap: «пуф!»
  'sleigh-puff'(t,g){puff(t,480,.30,.46*g,{to:150,q:.5,attack:.008});tone(t,170,.14,.20*g,{to:85,attack:.006});puff(t+.03,3000,.42,.09*g,{to:1300,q:.6,attack:.04})},
  'sleigh-thud'(t,g){tone(t,150,.16,.30*g,{to:70,attack:.005});puff(t,900,.12,.22*g,{to:300,attack:.005});ring(t+.03,.045*g,5)},
  'sleigh-soft'(t,g){puff(t,620,.16,.26*g,{to:240,q:.6,attack:.01});tone(t,160,.09,.12*g,{to:100,attack:.006})},
  'sleigh-kick'(t,g){puff(t,1300,.07,.18*g,{to:600,q:.9,attack:.006});tone(t+.01,420,.06,.07*g,{to:620,attack:.006})},
  // A gate: one step further up the scale each time, so one hears how far it is.
  'sleigh-gate'(t,g,{n=1}){const hz=[523,587,659,784,880,1047,1175,1319,1568,1760][Math.min(9,n-1)];chime(t,hz,.5,.10*g);chime(t+.07,hz*1.5,.45,.06*g);ring(t+.05,.03*g,4)},
  'sleigh-lap'(t,g,{good}){(good?[523,659,784,1047,1319,1568]:[523,659,784,1047]).forEach((k,i)=>{chime(t+i*.095,k,.6,.09*g);tone(t+i*.095,k/2,.16,.05*g,{type:'triangle',attack:.01})});ring(t+.5,.05*g,7)},
  'sleigh-whoa'(t,g){puff(t,2100,.42,.26*g,{to:420,q:.6,attack:.02});ring(t+.05,.05*g,5);tone(t+.02,230,.2,.07*g,{to:150,attack:.02})},
  // One runner alone on the ice: the higher it is, the nearer they are to the snow.
  'sleigh-squeal'(t,g,{k=.5}){tone(t,820+520*k,.30,.030*g,{to:980+700*k,type:'triangle',attack:.05,trill:17});puff(t,3200,.30,.05*g,{to:2300,q:2.2,attack:.05})},
  'sleigh-toss'(t,g){puff(t,700,.22,.20*g,{to:1900,q:.8,attack:.03})},
  // It stands on its runners again.
  'sleigh-ready'(t,g){tone(t,190,.08,.22*g,{to:120,attack:.004});tone(t+.11,230,.07,.14*g,{to:150,attack:.004});ring(t+.05,.05*g,4)}
  }
};
