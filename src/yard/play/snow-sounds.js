// What the snowball games sound like, cooked in the kitchen of yard-sounds.js. Soft and short.
export const snowNoise={'snow-wind':.3,'snow-nyah':.25,'snow-plump':.4,'snow-hop':.12,'snow-pop':.4,'snow-scoop':.3,'snow-land':.09,'snow-land2':.09,'snow-mine':.2,'snow-near':.25,'snow-spout':.5,
  'battle-grow':.8,'battle-wall':.1,'battle-wall2':.1,'battle-load':.08,'battle-part':.3,'battle-ready':1.2,'battle-start':1,'battle-line':.8,'battle-puff':.2};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const snowCook=({tone,puff,throat,flutter,chime})=>({
  // The arm goes back.
  'snow-wind'(t,g){tone(t,210,.26,.10*g,{to:390,type:'triangle',attack:.05});puff(t,700,.22,.10*g,{to:1500,q:.8,attack:.08})},
  // «Ня-ня-ня!»: the tune every child knows how to sing, two notes of it.
  'snow-nyah'(t,g){[[0,784],[.17,659],[.34,880]].forEach(([a,k])=>throat(t+a,.15,.15*g,{type:'triangle',pitch:[[0,k*.94],[.3,k],[1,k*.97]],mouth:[[0,700],[.5,1300],[1,900]],rough:.05,hold:.6,attack:.02,q:1.3,top:3200}))},
  // A big soft heap right on him.
  'snow-plump'(t,g){tone(t,150,.26,.36*g,{to:52,attack:.008});puff(t,600,.34,.42*g,{to:140,q:.5,attack:.01});for(let i=0;i<5;i++)puff(t+.18+i*.06,rnd(900,1700),.05,.05*g,{to:500,attack:.008})},
  // He hops, all of him at once.
  'snow-hop'(t,g){tone(t,190,.12,.18*g,{to:330,attack:.01});tone(t+.25,170,.12,.24*g,{to:80,attack:.006});puff(t+.25,800,.14,.20*g,{to:300,q:.6,attack:.006})},
  // Out he bursts.
  'snow-pop'(t,g){tone(t,240,.10,.34*g,{to:900,attack:.006});puff(t+.03,1500,.26,.32*g,{to:500,q:.6,attack:.008});[784,1047,1319].forEach((k,i)=>chime(t+.08+i*.05,k,.4,.045*g))},
  'snow-scoop'(t,g){for(let i=0;i<3;i++)puff(t+i*.10,700+rnd(0,300),.09,.17*g,{to:380,q:.8,attack:.02})},
  // It comes down beside him: a dry «пф», or a small splash.
  'snow-land'(t,g){puff(t,900,.12,.26*g,{to:280,q:.7,attack:.006});tone(t,150,.08,.10*g,{to:80,attack:.006})},
  'snow-land2'(t,g){puff(t,1500,.16,.22*g,{to:600,q:.7,attack:.006});for(let i=0;i<3;i++)tone(t+.03+i*.045,rnd(700,1200),.05,.05*g,{to:rnd(1300,1900),attack:.006})},
  // My ball has hit: a bright little word for it.
  'snow-mine'(t,g){[659,988].forEach((k,i)=>{chime(t+i*.07,k,.4,.09*g);tone(t+i*.07,k,.12,.05*g,{type:'triangle',attack:.008})})},
  // One flies at me: a whistle that falls.
  'snow-near'(t,g){tone(t,1250,.5,.055*g,{to:620,attack:.06,trill:6});puff(t,1700,.5,.04*g,{to:900,attack:.15})},
  'snow-spout'(t,g){puff(t,1100,1.5,.16*g,{to:1500,q:.5,attack:.2});for(let i=0;i<9;i++)tone(t+.1+i*.15,rnd(650,1300),.07,.045*g,{to:rnd(1200,2200),attack:.01})},
  // Walls come out of the ground.
  'battle-grow'(t,g){puff(t,220,1.3,.34*g,{to:620,q:.6,attack:.3});tone(t,82,1.1,.18*g,{to:150,attack:.25});[523,659,784].forEach((k,i)=>chime(t+.95+i*.08,k,.5,.06*g))},
  'battle-wall'(t,g){puff(t,520,.16,.34*g,{to:180,q:.6,attack:.006});tone(t,118,.12,.18*g,{to:70,attack:.006});for(let i=0;i<3;i++)puff(t+.08+i*.05,rnd(1000,1900),.04,.06*g,{to:600,attack:.006})},
  // A block full of air: «буйнь».
  'battle-wall2'(t,g){tone(t,170,.3,.24*g,{to:110,type:'triangle',attack:.008,trill:19});puff(t,1300,.14,.16*g,{to:600,attack:.006});tone(t+.02,640,.09,.05*g,{to:320,attack:.006})},
  // One ball after the other into the arms: {n} goes up.
  'battle-load'(t,g,{n=1}){const k=[392,440,494,587][Math.max(0,Math.min(3,n-1))];tone(t,k,.08,.16*g,{to:k*1.5,attack:.006});puff(t,1000,.06,.10*g,{to:600,attack:.006})},
  'battle-part'(t,g,{n=1}){const k=[523,587,659,784,1047][Math.max(0,Math.min(4,n-1))];tone(t,150,.12,.22*g,{to:300,attack:.008});chime(t+.06,k,.6,.11*g);chime(t+.16,k*1.5,.5,.06*g)},
  // The snowman is ready: a small tune of its own.
  'battle-ready'(t,g){[[0,523],[.14,659],[.28,784],[.42,1047],[.63,784],[.77,1047],[.98,1319]].forEach(([a,k])=>{chime(t+a,k,.5,.085*g);tone(t+a,k,.16,.05*g,{type:'triangle',attack:.01})});for(let i=0;i<4;i++)tone(t+i*.28,131+(i%2)*65,.16,.12*g,{to:98,attack:.01})},
  'battle-start'(t,g){tone(t,392,.16,.14*g,{type:'triangle',attack:.01});tone(t+.18,392,.12,.12*g,{type:'triangle',attack:.01});tone(t+.32,587,.42,.17*g,{to:600,type:'triangle',attack:.012});chime(t+.32,1175,.5,.05*g)},
  'battle-line'(t,g){tone(t,300,.14,.13*g,{to:210,type:'triangle',attack:.01});tone(t+.15,260,.16,.12*g,{to:180,type:'triangle',attack:.01})},
  'battle-puff'(t,g){puff(t,500,.3,.28*g,{to:1500,q:.6,attack:.05});tone(t,300,.2,.10*g,{to:760,attack:.03})}
});
