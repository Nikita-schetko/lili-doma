// What the upper bunk sounds like, see bunk-parts.js. Cooked in the kitchen of yard-sounds.js, soft and short.
export const bunkGaps={'bunk-rung':.12,'bunk-creak':.2,'bunk-oops':.6,'bunk-bounce':.15,'bunk-puff':.12,'bunk-chicken':.2,'bunk-frog':.2,'bunk-ding':.4,'bunk-unroll':.5,'bunk-rope':.6,'bunk-heave':.2,'bunk-slip':.3,'bunk-page':.2,'bunk-yawn':1};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const bunkRecipes=({tone,puff,throat,flutter,chime})=>({
  // A bare foot on wood.
  'bunk-rung'(t,g){const k=rnd(.92,1.1);tone(t,210*k,.08,.2*g,{to:130*k,type:'triangle',attack:.005});puff(t,640,.06,.14*g,{to:380,attack:.004})},
  // Old springs, one of them out of tune.
  'bunk-creak'(t,g){const k=rnd(.9,1.12);tone(t,330*k,.14,.09*g,{to:470*k,type:'triangle',attack:.03,trill:31});tone(t+.13,455*k,.13,.07*g,{to:320*k,type:'triangle',attack:.03,trill:27})},
  'bunk-oops'(t,g){tone(t,620,.22,.12*g,{to:250,attack:.02});throat(t+.05,.24,.2*g,{type:'triangle',pitch:[[0,560],[.3,680],[1,390]],mouth:[[0,480],[.4,900],[1,520]],rough:.12,hold:.5,attack:.03,q:1.2,top:2600})},
  'bunk-bounce'(t,g){tone(t,150,.16,.26*g,{to:74,attack:.007});puff(t,520,.16,.2*g,{to:230,q:.6,attack:.008});[0,.11,.19].forEach((d,i)=>tone(t+.05+d,300+i*46,.1,(.075-.02*i)*g,{to:430+i*50,type:'triangle',attack:.02,trill:30}))},
  // Full of feathers.
  'bunk-puff'(t,g){puff(t,520,.2,.46*g,{to:170,q:.5,attack:.007});tone(t,135,.13,.2*g,{to:62,attack:.007});puff(t+.05,2300,.26,.07*g,{to:1200,q:.6,attack:.05})},
  // Rubber and air: «пи-и-ип!»
  'bunk-chicken'(t,g){const k=rnd(.94,1.1);throat(t,.36,.2*g,{type:'square',pitch:[[0,520*k],[.16,1180*k],[.55,1090*k],[1,560*k]],mouth:[[0,900],[.3,2100],[1,1000]],rough:.12,hold:.6,attack:.012,q:1.6,sway:22,top:3600});tone(t+.40,760*k,.1,.05*g,{to:1240*k,attack:.02});puff(t,700,.08,.16*g,{to:380,attack:.005})},
  'bunk-frog'(t,g){for(const d of [0,.17])throat(t+d,.13,.3*g,{pitch:[[0,150],[.4,235],[1,170]],mouth:[[0,420],[.5,1150],[1,520]],rough:.1,growl:58,hold:.6,attack:.012,top:2000});puff(t,480,.08,.16*g,{to:240,attack:.005})},
  'bunk-ding'(t,g){[784,1047,1319,1568].forEach((k,i)=>chime(t+i*.07,k,.6,.08*g))},
  // Cloth in the wind, and it lies.
  'bunk-unroll'(t,g){flutter(t,.5,.26*g,{hz:420,to:1500,rate:16,q:.7,attack:.12});puff(t+.42,600,.2,.24*g,{to:230,q:.6,attack:.01})},
  // A small wheel that wants some oil.
  'bunk-rope'(t,g){for(let i=0;i<7;i++){tone(t+i*.11,980-i*52+(i%2)*90,.07,.045*g,{to:860-i*48,type:'triangle',attack:.012});puff(t+i*.11,1500,.05,.05*g,{q:1.6,attack:.006})}tone(t+.86,190,.12,.2*g,{to:96,attack:.007})},
  'bunk-heave'(t,g,{n=0}){const k=1+.09*Math.min(7,n);tone(t,420*k,.16,.09*g,{to:640*k,type:'triangle',attack:.03});tone(t+.12,840*k,.09,.045*g,{to:960*k,type:'triangle',attack:.01});puff(t,520,.2,.2*g,{to:980,q:.7,attack:.05})},
  // Through the hands it goes: «вжик!»
  'bunk-slip'(t,g){tone(t,900,.26,.1*g,{to:300,attack:.012,trill:14});puff(t,2200,.22,.13*g,{to:900,q:.8,attack:.02});tone(t+.26,150,.12,.18*g,{to:80,attack:.008})},
  'bunk-page'(t,g){puff(t,1700,.16,.2*g,{to:4200,q:.8,attack:.05});puff(t+.17,2600,.09,.13*g,{to:1500,attack:.012})},
  'bunk-yawn'(t,g){throat(t,1.1,.2*g,{type:'triangle',pitch:[[0,300],[.3,470],[.6,430],[1,215]],mouth:[[0,420],[.35,1050],[1,360]],rough:.25,hold:.6,attack:.2,q:1.1,top:2200})}
});
