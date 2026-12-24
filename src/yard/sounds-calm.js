// Cats who have heard Lili, see fright.js: funny and soft, nobody screams and nobody hisses.
// And the two notes of the season switch. Cooked in the kitchen of yard-sounds.js.
export const calmGaps={'cat-yikes':.1,'cat-thud':.12,'cat-bonk':.4,'cat-scamper':.16,'cat-skid':.25,'cat-huff':.5,'cat-sorry':1,'cat-lick':.5,'cat-shake':.6,'season-snow':.12,'season-sun':.12,'season-card':1,'season-stay':1,'season-rest':.4};
export function calmRecipes({tone,puff,throat,flutter,spring,chime}){
  return {
    // «Мьип!» and up like a cork. The second time only the cork.
    'cat-yikes'(t,g,{n=0}={}){
      if(!n)throat(t,.17,.30*g,{type:'triangle',pitch:[[0,620],[.3,980],[1,1120]],mouth:[[0,800],[.5,1900],[1,1400]],rough:.05,hold:.4,attack:.014,q:1.4,top:3600});
      spring(t+.03,260,720,.34,.15*g,{fast:26,slow:11});puff(t+.02,1600,.16,.07*g,{to:3000,q:.7,attack:.03})
    },
    'cat-thud'(t,g){tone(t,230,.09,.18*g,{to:110,attack:.005});puff(t,480,.07,.18*g,{to:240,q:.7})},
    // A head and the belly of a car: a small empty pot.
    'cat-bonk'(t,g){tone(t,392,.16,.22*g,{to:360,type:'triangle',attack:.004});tone(t,1010,.07,.07*g,{to:960,attack:.004});chime(t+.12,1175,.4,.05*g)},
    // Sixteen little paws, they get nowhere at first and then all at once.
    'cat-scamper'(t,g){let at=t;for(let i=0;i<13;i++){puff(at,560+130*(i%2),.035,(.44-.02*i)*g,{to:300,q:.9,attack:.004});at+=i<7?.042:.058+.004*i}},
    'cat-skid'(t,g){puff(t,1500,.2,.20*g,{to:600,q:.8,attack:.02});tone(t+.17,190,.07,.12*g,{to:105})},
    // «Хм!», through the nose.
    'cat-huff'(t,g){puff(t,900,.15,.28*g,{to:420,q:.9,attack:.02});throat(t+.13,.2,.25*g,{type:'triangle',pitch:[[0,470],[.35,540],[1,330]],mouth:[[0,700],[1,480]],rough:.06,hold:.45,attack:.03,q:1.4,top:1700})},
    // Very small and very sorry.
    'cat-sorry'(t,g){throat(t,.5,.2*g,{type:'triangle',pitch:[[0,900],[.4,760],[.75,700],[1,560]],mouth:[[0,1000],[.5,820],[1,600]],rough:.05,hold:.55,attack:.08,q:1.5,top:2200})},
    'cat-lick'(t,g){puff(t+.04,800,.62,.17*g,{to:2300,q:1,attack:.14});flutter(t+.06,.56,.06*g,{hz:1200,to:2300,rate:40,q:1.3});tone(t+.62,430,.09,.13*g,{to:980,attack:.02})},
    'cat-shake'(t,g){for(let i=0;i<9;i++)puff(t+i*.058,880+260*(i%2),.05,.32*g*(1-.06*i),{q:.8,attack:.012})},
    'season-snow'(t,g){[1568,1319,1976].forEach((k,i)=>chime(t+.09*i,k,.8,.085*g))},
    'season-sun'(t,g){[659,784,1047].forEach((k,i)=>{tone(t+.08*i,k,.26,.11*g,{type:'triangle',attack:.02});chime(t+.08*i,k*2,.4,.035*g)})},
    // The card of the vote: one note of the sun and one of the snow, a question. It stays: the same, and home again.
    'season-card'(t,g){tone(t,659,.24,.11*g,{type:'triangle',attack:.02});chime(t,1319,.4,.04*g);chime(t+.2,1568,.7,.08*g)},
    'season-stay'(t,g){[784,659,784,1047].forEach((k,i)=>tone(t+.12*i,k,.24,.1*g,{type:'triangle',attack:.02}));chime(t+.36,2093,.6,.05*g)},
    // The switch sleeps: two soft notes, down.
    'season-rest'(t,g){tone(t,587,.24,.11*g,{type:'triangle',attack:.03});tone(t+.17,440,.42,.1*g,{type:'triangle',attack:.04})}
  }
}
