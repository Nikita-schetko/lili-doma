// Sounds of the nooks in nooks-b.js, cooked in the kitchen of yard-sounds.js: a colander that slips
// over the eyes, things in a drawer, wicker, springs, feathers, a picture on its nail. All soft.
const rnd=(a,b)=>a+(b-a)*Math.random();
export const nookGaps={'pan-bonk':.25,'pan-clatter':.5,drawer:.4,wicker:.3,'chair-boing':.12,'pillow-pop':.6,'frame-knock':.2,'plush-boop':.15};
export const nookRecipes=({tone,puff,chime,spring})=>({
  // Enamel on a head: 'bonk', and it rings after.
  'pan-bonk'(t,g){tone(t,196,.16,.22*g,{to:148,type:'triangle',attack:.004});puff(t,1300,.05,.16*g,{to:700,attack:.003});[[622,.42,.085],[941,.30,.05],[1489,.2,.026]].forEach(([k,d,v])=>tone(t+.004,k,d,v*g,{to:k*.985,attack:.003}))},
  // Spoons and lids that make room.
  'pan-clatter'(t,g){for(let i=0;i<7;i++){const d=i*.055+rnd(0,.025),k=[880,1175,740,1319,988,660,1046][i];tone(t+d,k,.09,.055*g,{to:k*.96,attack:.003});puff(t+d,2100+rnd(-500,700),.035,.10*g,{q:1.4,attack:.003})}},
  drawer(t,g){puff(t,420,.34,.20*g,{to:760,q:.9,attack:.06});for(let i=0;i<5;i++)puff(t+.04+i*.055,900+60*i,.03,.05*g,{q:2,attack:.004});tone(t+.33,150,.1,.2*g,{to:96,attack:.005});puff(t+.33,520,.06,.14*g,{attack:.004})},
  wicker(t,g){for(let i=0;i<8;i++)puff(t+i*.038+rnd(0,.02),rnd(1200,2500),.045,.09*g*(1-i*.07),{q:2.6,attack:.005});tone(t+.03,210,.12,.08*g,{to:168,type:'triangle',attack:.02})},
  // {n}: every bounce sounds a little different, up the ladder.
  'chair-boing'(t,g,{n=0}={}){const k=[1,1.12,1.26,1.12][n%4];spring(t,150*k,225*k,.34,.15*g,{fast:21,slow:11,deep:.22});puff(t,330,.1,.16*g,{to:200,attack:.008})},
  'pillow-pop'(t,g){puff(t,900,.09,.30*g,{to:300,q:.7,attack:.003});tone(t,300,.12,.15*g,{to:120,attack:.004});for(let i=0;i<6;i++)puff(t+.09+i*.06,rnd(2200,3600),.16,.028*g,{q:1.2,attack:.05});[1568,2093,2637].forEach((k,i)=>chime(t+.12+i*.09,k,.5,.035*g))},
  'frame-knock'(t,g){tone(t,420,.07,.17*g,{to:300,type:'triangle',attack:.003});puff(t,1100,.04,.15*g,{attack:.003});tone(t+.1,360,.06,.08*g,{to:280,type:'triangle',attack:.003})},
  'plush-boop'(t,g){tone(t,392,.14,.16*g,{to:660,type:'triangle',attack:.01});tone(t+.05,784,.12,.05*g,{to:1175,attack:.01});puff(t,480,.08,.14*g,{to:260,attack:.008})}
});
