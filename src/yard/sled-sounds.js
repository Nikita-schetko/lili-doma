// What «Горка» sounds like, see sled.js. Cooked in the kitchen of yard-sounds.js, soft and short.
export const sledGaps={'sled-sit':.12,'sled-wiggle':.7,'sled-gulp':.8,'sled-push':.8,'sled-rush':.2,'sled-lift':.25,'sled-land':.2,'sled-whee':.06,'sled-crash':.6,'sled-stir':.8,'sled-pop':.12,'sled-tada':.8,'sled-glide':.3,'sled-hoop':.8,'sled-spin':.6,'sled-dizzy':1,'sled-roll':.4,'sled-coin':1.2,'sled-skid':.6,'sled-lost':.6,'sled-rope':.8};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const sledRecipes=({tone,puff,throat,flutter,chime})=>({
  // A bottom on a cushion full of air. {n:1} on cardboard.
  'sled-sit'(t,g,{n}){if(n){puff(t,900,.08,.3*g,{to:380,q:.9,attack:.004});tone(t,170,.09,.16*g,{to:110,attack:.005})}else{tone(t,150,.16,.3*g,{to:290,attack:.012,trill:16});puff(t+.03,1500,.22,.09*g,{to:700,q:.8,attack:.03})}},
  // To and fro with the bottom: rubber squeaks.
  'sled-wiggle'(t,g){for(let i=0;i<4;i++){tone(t+i*.16,i%2?520:430,.1,.075*g,{to:i%2?430:560,type:'triangle',attack:.02});puff(t+i*.16,800,.1,.1*g,{to:1300,attack:.03})}},
  // «Ой, как высоко…»
  'sled-gulp'(t,g){tone(t,330,.12,.2*g,{to:150,attack:.012});tone(t+.13,210,.09,.13*g,{to:390,attack:.012})},
  'sled-push'(t,g){puff(t,420,.5,.36*g,{to:1700,q:.7,attack:.12});tone(t,180,.34,.13*g,{to:420,attack:.05})},
  // Air and snow (or grass) under it: {n} 0..9 is how fast.
  'sled-rush'(t,g,{n}){puff(t,620+130*n,.42,(.05+.018*n)*g,{to:760+150*n,q:.6,attack:.14});puff(t,2500,.34,.006*n*g,{to:3200,attack:.12})},
  'sled-lift'(t,g){tone(t,300,.42,.13*g,{to:900,attack:.05});puff(t,900,.34,.12*g,{to:2300,attack:.1})},
  'sled-land'(t,g){tone(t,190,.2,.28*g,{to:78,attack:.008});puff(t,700,.24,.26*g,{to:260,q:.6,attack:.01});tone(t+.1,240,.16,.07*g,{to:420,type:'triangle',attack:.02})},
  // «И-и-и!» Everybody in a voice of his own: the girl, Lili, Winter, Ryzhik. {n:1} is the short one.
  'sled-whee'(t,g,{voice=0,n}){
    const k=n?.55:1;
    if(voice===0){throat(t,.95*k,.24*g,{type:'triangle',pitch:[[0,520],[.18,900],[.6,985],[1,820]],mouth:[[0,560],[.3,1050],[1,900]],rough:.05,hold:.7,attack:.05,q:1.2,sway:9,top:3200});tone(t+.04,1800*(n?1.06:1),.7*k,.02*g,{to:1960,attack:.1,trill:7})}
    else if(voice===1)throat(t+.05,.85*k,.27*g,{pitch:[[0,330],[.25,640],[.7,610],[1,430]],mouth:[[0,480],[.35,900],[1,560]],rough:.14,rasp:.05,hold:.6,attack:.05,q:1.4,sway:6,top:2400});
    else{const h=voice===2?700:560;throat(t+.1,.8*k,.22*g,{pitch:[[0,h*.8],[.25,h*1.3],[.7,h*1.18],[1,h*.75]],mouth:[[0,h*1.4],[.35,h*2.5],[1,h*1.3]],rough:.06,hold:.6,attack:.04,q:1.6,sway:12,top:3800})}
  },
  // All of it at once into something deep and soft.
  'sled-crash'(t,g){puff(t,560,.42,.55*g,{to:110,q:.5,attack:.012});tone(t,122,.3,.32*g,{to:46,attack:.01});puff(t+.04,2100,.42,.12*g,{to:700,q:.6,attack:.04});for(let i=0;i<8;i++)puff(t+.24+i*.07+rnd(0,.04),rnd(900,1800),.05,.05*g*(1-i*.08),{to:500,attack:.008})},
  // Something moves in there.
  'sled-stir'(t,g){for(let i=0;i<4;i++)puff(t+i*.08,700+rnd(0,500),.08,.12*g,{to:420,q:.9,attack:.02})},
  // A head comes out. {n} higher with each of them, so that it makes a tune.
  'sled-pop'(t,g,{n=0}){const k=[262,330,392,523][Math.min(3,n)];tone(t,k,.09,.32*g,{to:k*3.4,attack:.006});puff(t+.05,1600,.08,.17*g,{to:2700,attack:.006});chime(t+.08,k*4,.3,.05*g)},
  'sled-tada'(t,g){[523,659,784,1047].forEach((k,i)=>{chime(t+i*.06,k,.6,.075*g);tone(t+i*.06,k,.24,.04*g,{type:'triangle',attack:.012})})},
  // On the belly over smooth snow: a long soft «ш-ш-ш» with a squeak in it.
  'sled-glide'(t,g){puff(t,1300,.7,.17*g,{to:560,q:.6,attack:.1});tone(t+.1,880,.5,.03*g,{to:620,type:'triangle',attack:.12,trill:9})},
  // A ring round all of them: plomp, and it rings a little.
  'sled-hoop'(t,g){tone(t,140,.24,.34*g,{to:70,attack:.008});tone(t+.03,300,.42,.13*g,{to:210,type:'triangle',attack:.01,trill:13});puff(t,900,.26,.28*g,{to:300,q:.6,attack:.01});[784,1047,1319].forEach((k,i)=>chime(t+.12+i*.08,k,.5,.05*g))},
  'sled-spin'(t,g){for(let i=0;i<5;i++){const v=1-i*.13;puff(t+i*.2,600,.2,.2*v*g,{to:1700,q:.8,attack:.09});tone(t+i*.2,420-i*20,.18,.05*v*g,{to:760-i*50,attack:.07})}},
  // The birds one hears when it goes round in one's head.
  'sled-dizzy'(t,g){[1568,1760,1568,1976,1760].forEach((k,i)=>{tone(t+i*.17,k,.12,.045*g,{to:k*1.09,attack:.03,trill:8});if(i%2)chime(t+i*.17,k/2,.3,.025*g)})},
  // On its rim over the snow.
  'sled-roll'(t,g){flutter(t,.6,.26*g,{hz:210,to:280,rate:11,q:.7,attack:.12});for(let i=0;i<4;i++)tone(t+i*.15,118+i*6,.1,.09*g,{to:88,attack:.02})},
  // Like a coin on the table: faster and faster, and then it lies.
  'sled-coin'(t,g){let a=0;for(let i=0;i<13;i++){const v=1-i*.045;tone(t+a,i%2?232:196,.09,.17*v*g,{to:i%2?170:146,attack:.006});puff(t+a,620,.06,.12*v*g,{to:330,attack:.005});a+=.15*Math.pow(.87,i)}},
  'sled-skid'(t,g){puff(t,1700,.5,.3*g,{to:480,q:.7,attack:.02});puff(t+.05,3300,.4,.08*g,{to:1500,attack:.04});tone(t+.05,300,.36,.05*g,{to:190,type:'triangle',attack:.05,trill:15})},
  // Everybody flies off: «ва-а-а!»
  'sled-lost'(t,g){tone(t,340,.3,.17*g,{to:1080,attack:.03});tone(t+.3,1080,.34,.13*g,{to:330,attack:.02,trill:9});puff(t,700,.5,.16*g,{to:2000,q:.8,attack:.16})},
  // A rope goes tight.
  'sled-rope'(t,g){tone(t,190,.14,.14*g,{to:330,type:'triangle',attack:.01});puff(t+.06,900,.3,.13*g,{to:560,q:.7,attack:.08})}
});
