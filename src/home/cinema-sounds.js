// What the cinema in the nursery sounds like, see cinema-parts.js. Cooked in the kitchen of yard-sounds.js, soft and short.
export const cinemaGaps={'cinema-wake':.5,'cinema-hop':.2,'cinema-down':.2,'cinema-on':.4,'cinema-rope':.1,'cinema-roll':.4,'cinema-click':.3,'cinema-dust':.4,'cinema-swat':.1,'cinema-hit':.25,'cinema-tongue':.5,'cinema-fin':1.5,'cinema-tick':.15};
const major=[523,587,659,784,880,1047,1175,1319];
export const cinemaRecipes=({tone,puff,throat,flutter,chime})=>({
  // It opens its one eye.
  'cinema-wake'(t,g){tone(t,420,.12,.10*g,{to:760,type:'triangle',attack:.02});tone(t+.16,640,.18,.10*g,{to:1280,type:'triangle',attack:.02});puff(t+.36,1800,.12,.08*g,{to:2600,attack:.02})},
  'cinema-hop'(t,g){tone(t,300,.18,.13*g,{to:720,type:'triangle',attack:.01});puff(t+.42,520,.09,.2*g,{to:260,attack:.006})},
  'cinema-down'(t,g){tone(t+.34,170,.12,.22*g,{to:82,attack:.006});puff(t+.34,620,.08,.16*g,{to:300,attack:.005})},
  // The lamp goes on, the reel begins to turn.
  'cinema-on'(t,g){puff(t,900,.07,.18*g,{to:500,attack:.004});tone(t+.05,196,.6,.07*g,{to:392,type:'triangle',attack:.12});for(let i=0;i<9;i++)puff(t+.18+i*.075,2400,.03,.06*g,{q:2,attack:.003})},
  'cinema-tick'(t,g){puff(t,2600,.025,.035*g,{q:2,attack:.003})},
  'cinema-rope'(t,g,{n=0}){const k=1+.05*Math.min(12,n);puff(t,1300*k,.05,.12*g,{q:2,attack:.004});tone(t,300*k,.06,.05*g,{to:260*k,type:'triangle',attack:.005})},
  // «Тр-р-р-р!»
  'cinema-roll'(t,g){for(let i=0;i<13;i++)puff(t+i*.034,760+i*150,.035,.17*g,{q:1.4,attack:.003});tone(t+.05,240,.42,.09*g,{to:980,type:'triangle',attack:.03,trill:28});tone(t+.47,150,.10,.2*g,{to:88,attack:.005})},
  'cinema-click'(t,g){puff(t,1500,.04,.2*g,{q:2,attack:.003});[784,1175].forEach((k,i)=>chime(t+.06+i*.09,k,.4,.07*g))},
  'cinema-dust'(t,g){tone(t,120,.18,.26*g,{to:58,attack:.007});puff(t,440,.34,.3*g,{to:170,q:.5,attack:.01})},
  'cinema-swat'(t,g){puff(t,700,.15,.15*g,{to:2300,q:.8,attack:.04})},
  // Splash, squeak, pop: for every show one of its own, the more are caught the higher.
  'cinema-hit'(t,g,{n=0}){const k=major[n%8];puff(t,520,.09,.26*g,{to:240,attack:.005});tone(t+.02,k*.5,.16,.12*g,{to:k,type:'triangle',attack:.01});chime(t+.16,k,.45,.08*g);chime(t+.25,k*1.26,.4,.06*g)},
  // «Бе-е-е!»
  'cinema-tongue'(t,g){throat(t,.5,.17*g,{pitch:[[0,420],[.3,520],[1,330]],mouth:[[0,700],[.4,1300],[1,800]],rough:.2,growl:24,hold:.6,attack:.02,q:1.4,top:2400})},
  'cinema-fin'(t,g){[0,2,4,5,4,5,7].forEach((k,i)=>{const d=[0,.14,.28,.42,.60,.72,.86][i];tone(t+d,major[k],.18,.08*g,{type:'triangle',attack:.01});chime(t+d,major[k],.5,.05*g)});puff(t+.86,2200,.6,.08*g,{to:3400,q:.6,attack:.05})}
});
