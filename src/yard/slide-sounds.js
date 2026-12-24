// What «Вжух!» sounds like, see slide.js. Cooked in the kitchen of yard-sounds.js, soft and short.
export const slideGaps={'slide-hop':.12,'slide-grab':.3,'slide-shuh':.15,'slide-scrape':.4,'slide-wiggle':.16,'slide-whee':.6,'slide-flump':.2,'slide-mmf':.4,'slide-uncork':.15,'slide-roll':.5,'slide-blink':.3,'slide-rumble':1,'slide-whomp':.6,'slide-huh':.5};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const slideRecipes=({tone,puff,throat,flutter,spring,chime})=>({
  // Off the ground on four soft paws.
  'slide-hop'(t,g){tone(t,300,.13,.13*g,{to:620,attack:.012});puff(t,700,.09,.12*g,{to:1300,attack:.02})},
  // Two forepaws catch hold of the edge, and it gives a little.
  'slide-grab'(t,g){for(const d of [0,.07]){puff(t+d,1500,.05,.2*g,{to:700,q:1.2,attack:.004});tone(t+d,240,.07,.14*g,{to:130,attack:.006})}tone(t+.12,520,.22,.06*g,{to:360,type:'triangle',attack:.04,trill:12})},
  // «Шурх»: some of the snow has made up its mind.
  'slide-shuh'(t,g){puff(t,900,.34,.2*g,{to:420,q:.6,attack:.09});puff(t+.06,2400,.24,.06*g,{to:1300,q:.7,attack:.08});for(let i=0;i<4;i++)puff(t+.22+i*.06+rnd(0,.03),rnd(700,1300),.05,.07*g,{to:420,attack:.008})},
  // The hind legs run on the spot.
  'slide-scrape'(t,g){for(let i=0;i<6;i++)puff(t+i*.062,1250+i*110,.05,(.15-.012*i)*g,{to:760+i*60,q:1.3,attack:.01})},
  // The bottom goes to and fro, a little higher with every press.
  'slide-wiggle'(t,g,{n}){const k=Math.pow(1.122,Math.min(4,n));for(let i=0;i<4;i++)tone(t+i*.055,(i%2?430:360)*k,.06,.1*g,{to:(i%2?360:430)*k,type:'triangle',attack:.014});puff(t,1500,.2,.05*g,{to:2300,attack:.06})},
  // Down the roof it climbs, in the air it falls: wheee-ooo.
  'slide-whee'(t,g){
    puff(t,420,.66,.34*g,{to:2700,q:.8,attack:.2});puff(t+.03,1500,.6,.1*g,{to:4200,q:.7,attack:.26});
    tone(t+.05,392,.6,.12*g,{to:1244,attack:.1,trill:7});tone(t+.05,784,.56,.026*g,{to:2488,attack:.12,trill:7});
    tone(t+.62,1244,.42,.12*g,{to:466,attack:.03,trill:8});puff(t+.62,2300,.38,.13*g,{to:700,q:.9,attack:.06})
  },
  // All at once into something deep and soft.
  'slide-flump'(t,g){puff(t,520,.34,.5*g,{to:120,q:.5,attack:.012});tone(t,128,.24,.3*g,{to:52,attack:.01});puff(t+.03,1900,.3,.1*g,{to:700,q:.6,attack:.03});for(let i=0;i<6;i++)puff(t+.2+i*.07+rnd(0,.04),rnd(900,1700),.05,.05*g*(1-i*.1),{to:500,attack:.008})},
  // Somebody says something with his mouth full of snow.
  'slide-mmf'(t,g){throat(t,.2,.3*g,{type:'triangle',pitch:[[0,300],[.4,420],[1,330]],mouth:[[0,320],[1,420]],rough:.15,hold:.6,attack:.03,q:1.4,top:620});throat(t+.24,.26,.28*g,{type:'triangle',pitch:[[0,340],[.3,470],[1,290]],mouth:[[0,380],[1,320]],rough:.15,hold:.6,attack:.03,q:1.4,top:620})},
  'slide-uncork'(t,g){tone(t,250,.085,.34*g,{to:1050,attack:.008});puff(t+.05,1700,.07,.16*g,{to:2800,attack:.006});tone(t+.075,1050,.05,.06*g,{to:1500,attack:.01})},
  // A big snowball: thud, thud, thud.
  'slide-roll'(t,g){[0,.2,.38,.53].forEach((d,i)=>{puff(t+d,300,.19,(.3-.03*i)*g,{to:170,q:.6,attack:.06});tone(t+d+.02,92+i*7,.13,.14*g,{to:66,attack:.03})})},
  // Two eyes open: plink, plink.
  'slide-blink'(t,g){chime(t,1318,.16,.1*g);chime(t+.09,1760,.24,.1*g)},
  // Up there something starts to move. More of a yawn than of thunder.
  'slide-rumble'(t,g){flutter(t,.62,.24*g,{hz:180,to:330,rate:13,q:.7,attack:.3});tone(t+.05,72,.55,.2*g,{to:96,attack:.24,trill:11});puff(t+.1,700,.5,.13*g,{to:1500,q:.6,attack:.3})},
  'slide-whomp'(t,g){puff(t,380,.5,.55*g,{to:90,q:.45,attack:.016});tone(t,104,.34,.36*g,{to:44,attack:.012});puff(t+.08,1500,.5,.1*g,{to:600,q:.6,attack:.08});for(let i=0;i<5;i++)chime(t+.42+i*.09,[1976,1760,1568,1318,1175][i],.22,.022*g)},
  // Hm? Where is he?
  'slide-huh'(t,g){throat(t,.24,.3*g,{type:'triangle',pitch:[[0,250],[.4,270],[1,430]],mouth:[[0,520],[1,900]],rough:.2,hold:.6,attack:.04,q:1.3,top:1600})}
});
