// What the bicycle sounds like, see bike.js. Cooked in the kitchen of yard-sounds.js, soft and short.
export const bikeGaps={'bike-star':.03,'bike-fast':.5,'bike-veer':.5,'bike-chalk':.2,'bike-frog':.5,'bike-beat':.2,'bike-go':.5,'bike-lap':1,'bike-bell':.28,'bike-mount':.3,'bike-off':.3,'bike-roll':.2,'bike-tick':.12,'bike-skid':.5,'bike-bump':.4,'bike-hop':.25,'bike-fly':.5,'bike-trick':.4,'bike-land':.2,'bike-pop':.02,'bike-tune':1,'bike-squeak':.2,'bike-quack':.2,'bike-splash':.25,'bike-plunge':.8,'bike-rummage':.4,'bike-peek':.6,'bike-pull':.4,'bike-drop':.2,'bike-slip':.8,'bike-bottom':.6,'bike-stunt':1,'bike-parade':1,'bike-come':.8};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const bikeRecipes=({tone,puff,throat,chime})=>({
  // «Дзынь-дзынь!» The hammer goes to and fro, that is why there are always two.
  'bike-bell'(t,g){[0,.075,.20,.275].forEach((a,i)=>{const k=i%2?2349:2637;chime(t+a,k,.5-.04*i,.085*g);tone(t+a,k*2.01,.1,.018*g,{attack:.002});puff(t+a,5200,.02,.05*g,{attack:.002})})},
  // A bottom on a saddle with a spring.
  'bike-mount'(t,g){tone(t,210,.2,.2*g,{to:330,type:'triangle',attack:.01,trill:21});tone(t+.03,1250,.09,.03*g,{to:1650,attack:.02});puff(t,700,.1,.16*g,{to:380,attack:.006})},
  'bike-off'(t,g){tone(t,300,.14,.13*g,{to:190,attack:.01});for(let i=0;i<3;i++)puff(t+.16+i*.05,2600,.02,.07*g,{attack:.002})},
  // Two tyres on the ground. {n} 0..9 is how fast, {voice:1} on grass.
  'bike-roll'(t,g,{n=0,voice=0}){puff(t,(voice?520:340)+60*n,.42,(.03+.011*n)*g,{to:(voice?620:380)+70*n,q:.7,attack:.13});if(n>5)puff(t,2300,.36,.004*n*g,{to:3000,attack:.13});if(voice)puff(t+.1,1900,.07,.03*g,{to:900,attack:.01})},
  // The hind wheel runs free: «тр-р-р».
  'bike-tick'(t,g,{n=5}){const gap=.16/(1+n*.35);for(let i=0;i<Math.min(5,1+n);i++)puff(t+i*gap,3400,.012,.05*g,{q:3,attack:.001})},
  'bike-skid'(t,g){puff(t,1500,.5,.24*g,{to:520,q:.7,attack:.02});tone(t+.03,620,.32,.035*g,{to:380,type:'triangle',attack:.05,trill:17});puff(t+.06,3300,.36,.05*g,{to:1500,attack:.05})},
  // Everything on it rattles, and the bell says «дз».
  // A star: each one a step higher than the last, up a merry ladder.
  'bike-star'(t,g,{n=1}){const step=[0,2,4,7,9][(n-1)%5]+12*(Math.floor((n-1)/5)%2),k=587*Math.pow(2,step/12);chime(t,k,.8,.10*g);chime(t+.05,k*1.5,.6,.05*g);tone(t,k,.16,.045*g,{type:'triangle',attack:.004})},
  'bike-fast'(t,g){puff(t,500,.6,.22*g,{to:2600,q:.7,attack:.12});tone(t,220,.4,.09*g,{to:520,type:'triangle',attack:.05})},
  // «О-о-ой!»: the bar goes to one side.
  'bike-veer'(t,g){tone(t,520,.42,.10*g,{to:330,type:'triangle',attack:.03,trill:13});puff(t,1700,.34,.14*g,{to:700,q:.8,attack:.02})},
  // A big stick of chalk: «тук», and it rocks.
  'bike-chalk'(t,g){[0,.42,.80].forEach((a,i)=>{tone(t+a,430-60*i,.09,.17*g*(1-i*.32),{to:250,attack:.003});puff(t+a,2100,.03,.10*g*(1-i*.3),{attack:.002})})},
  // «Ква!»
  'bike-frog'(t,g){for(const [a,k] of [[0,1],[.24,1.12]])throat(t+a,.17,.20*g,{pitch:[[0,150*k],[.5,215*k],[1,140*k]],mouth:[[0,600],[.45,1500],[1,700]],rough:.22,hold:.55,attack:.012,q:2.6,top:2800})},
  'bike-beat'(t,g){tone(t,523,.16,.16*g,{attack:.005});chime(t,1047,.3,.05*g);puff(t,1800,.03,.07*g,{attack:.002})},
  'bike-go'(t,g){tone(t,1047,.34,.15*g,{attack:.006});chime(t,2093,.6,.08*g);puff(t+.02,900,.4,.16*g,{to:3000,q:.7,attack:.06})},
  'bike-lap'(t,g){[523,659,784,1047,784,1047,1319].forEach((k,i)=>{const a=[0,.12,.24,.36,.54,.66,.80][i];chime(t+a,k,.9,.08*g);tone(t+a,k,i>5?.5:.16,.055*g,{type:'triangle',attack:.008})})},
  'bike-bump'(t,g){tone(t,150,.2,.3*g,{to:70,attack:.006});puff(t,620,.16,.22*g,{to:240,q:.6,attack:.006});tone(t+.05,300,.3,.08*g,{to:520,type:'triangle',attack:.01,trill:15});for(let i=0;i<4;i++)puff(t+.05+i*.05,rnd(2200,3400),.025,.07*g*(1-i*.2),{q:2,attack:.002});chime(t+.08,2637,.22,.03*g)},
  'bike-hop'(t,g){tone(t,240,.18,.17*g,{to:620,attack:.012});puff(t+.02,1200,.12,.08*g,{to:2200,attack:.03})},
  // Off the ramp: a long breath upwards, and the wheels hum in the air.
  'bike-fly'(t,g){puff(t,480,.7,.24*g,{to:2300,q:.7,attack:.16});tone(t,262,.5,.12*g,{to:784,attack:.05});tone(t+.12,392,.55,.05*g,{to:1175,type:'triangle',attack:.1})},
  'bike-trick'(t,g){for(let i=0;i<3;i++)puff(t+i*.17,700+i*180,.18,.17*g,{to:1900+i*250,q:.8,attack:.07});[784,988,1319].forEach((k,i)=>chime(t+i*.08,k,.4,.045*g))},
  'bike-land'(t,g,{n=0}){tone(t,170,.16,(n?.3:.19)*g,{to:74,attack:.006});puff(t,680,.18,(n?.26:.15)*g,{to:260,q:.6,attack:.008});tone(t+.05,260,.2,.06*g,{to:430,type:'triangle',attack:.012,trill:18});for(let i=0;i<3;i++)puff(t+.05+i*.045,rnd(2300,3200),.02,.05*g,{q:2,attack:.002})},
  // A bubble. {note} in Hz: a row of them is a tune.
  'bike-pop'(t,g,{note=784}){puff(t,2600,.035,.14*g,{to:4200,attack:.002});tone(t,note*.5,.06,.12*g,{to:note,attack:.004});chime(t+.012,note,.85,.13*g);tone(t+.012,note,.34,.055*g,{type:'triangle',attack:.008})},
  'bike-tune'(t,g){[523,659,784,1047,1319].forEach((k,i)=>{chime(t+.10+i*.055,k,1.1,.07*g);tone(t+.10+i*.055,k,.42,.03*g,{type:'triangle',attack:.012})})},
  // A rubber duck: over it, and past it.
  'bike-squeak'(t,g){tone(t,900,.11,.13*g,{to:1500,type:'triangle',attack:.01});tone(t+.12,1400,.2,.11*g,{to:680,type:'triangle',attack:.012,trill:24})},
  'bike-quack'(t,g,{n=0}){const k=1+.09*Math.min(5,n);throat(t,.13,.13*g,{pitch:[[0,300*k],[.4,380*k],[1,280*k]],mouth:[[0,900],[.4,1500],[1,1000]],rough:.05,hold:.5,attack:.01,q:3,top:3000});chime(t+.04,523*k,.3,.035*g)},
  // {n:1} at full speed.
  'bike-splash'(t,g,{n=0}){puff(t,900,.46,(n?.4:.24)*g,{to:2600,q:.5,attack:.015});puff(t+.05,420,.3,.22*g,{to:170,q:.6,attack:.01});for(let i=0;i<6;i++)tone(t+.14+i*.05+rnd(0,.03),rnd(700,1500),.05,.045*g,{to:rnd(1500,2300),attack:.004})},
  // Head first into something green.
  'bike-plunge'(t,g){tone(t,560,.3,.1*g,{to:240,attack:.02});puff(t+.18,1500,.5,.4*g,{to:420,q:.5,attack:.02});for(let i=0;i<9;i++)puff(t+.22+i*.045+rnd(0,.03),rnd(1500,4000),.045,.1*g*(1-i*.08),{to:900,attack:.004});tone(t+.2,130,.24,.22*g,{to:58,attack:.01})},
  'bike-rummage'(t,g){for(let i=0;i<6;i++)puff(t+i*.075,rnd(1400,3000),.07,.11*g,{to:800,q:.9,attack:.015})},
  'bike-peek'(t,g){tone(t,330,.1,.26*g,{to:990,attack:.006});puff(t+.02,2200,.14,.16*g,{to:3400,attack:.008});chime(t+.09,1319,.4,.05*g)},
  // Up with the front wheel…
  'bike-pull'(t,g){tone(t,196,.6,.11*g,{to:523,type:'triangle',attack:.08});puff(t,420,.4,.13*g,{to:1200,q:.8,attack:.1})},
  'bike-drop'(t,g){tone(t,180,.12,.18*g,{to:90,attack:.006});puff(t,800,.1,.13*g,{to:320,attack:.005})},
  // …and too far. «У-у-уп!» and a bottom on the path.
  'bike-slip'(t,g){tone(t,392,.42,.17*g,{to:131,attack:.02,trill:9});puff(t+.05,900,.3,.12*g,{to:380,attack:.05})},
  'bike-bottom'(t,g){tone(t,150,.2,.34*g,{to:62,attack:.006});puff(t,520,.2,.26*g,{to:180,q:.6,attack:.006});tone(t+.06,220,.18,.08*g,{to:360,type:'triangle',attack:.01})},
  'bike-stunt'(t,g){[659,784,988,1319].forEach((k,i)=>{chime(t+i*.09,k,.6,.075*g);tone(t+i*.09,k,.2,.04*g,{type:'triangle',attack:.01})})},
  // One more duck on board: a very small brass band.
  'bike-parade'(t,g){[392,523,659,523,784].forEach((k,i)=>{const a=[0,.13,.26,.39,.52][i];throat(t+a,.12,.09*g,{pitch:[[0,k],[1,k]],mouth:[[0,1000],[1,1300]],rough:.02,hold:.6,attack:.012,q:2.4,top:3000});chime(t+a,k*2,.3,.03*g)})},
  // It comes by itself, like a horse that has been whistled for.
  'bike-come'(t,g){[0,.11,.30,.41].forEach((a,i)=>chime(t+a,i%2?2349:2637,.3,.05*g));for(let i=0;i<7;i++)puff(t+.1+i*.1,3000,.014,.05*g,{q:3,attack:.001})}
});
