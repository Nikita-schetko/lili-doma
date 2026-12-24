// Sounds of snowman.js, cooked in the kitchen of yard-sounds.js: snow that is pressed, a
// carrot, and a girl who lifts something heavy. All of it soft and dry.
const rnd=(a,b)=>a+(b-a)*Math.random();
export const snowmanGaps={'snow-roll':.12,'snow-pack':.3,'snow-pat':.09,'snow-plop':.4,'snow-poke':.2,'snow-crunch':.12,'snow-snap':.4,'snow-heave':.35,'snow-tap':.06,'snow-woof':.4};
export const snowmanRecipes=({tone,puff,throat,flutter,chime})=>({
  // Snow creaks under a ball: the bigger the ball, the deeper. {n} 0…14 is its size.
  'snow-roll'(t,g,{n}){
    const k=1.5-Math.min(14,n)*.055;
    flutter(t,.3,.3*g,{hz:560*k,to:760*k,rate:38+rnd(0,10),q:2.4,attack:.08});puff(t+rnd(0,.03),1500*k,.24,.1*g,{to:1050*k,q:1.2,attack:.09});
    tone(t+.03,112*k,.22,.09*g,{to:88*k,attack:.07})
  },
  // Two mittens press a handful together: 'khrup-khrup'.
  'snow-pack'(t,g){
    [0,.2,.38].forEach((d,i)=>{const k=1+.13*i;puff(t+d,430*k,.1,.26*g,{to:300*k,attack:.014});for(let j=0;j<4;j++)puff(t+d+j*.019+rnd(0,.007),rnd(1500,2500)*k,.036,rnd(.18,.3)*g,{q:1.8,attack:.004})})
  },
  'snow-pat'(t,g){tone(t,190,.09,.17*g,{to:110,attack:.008});puff(t,620,.08,.28*g,{to:340,attack:.008});puff(t+.012,1900,.05,.08*g,{q:1.4,attack:.008})},
  // The ball sits down in the snow, and nothing will move it again.
  'snow-plop'(t,g){
    tone(t,118,.34,.36*g,{to:44,attack:.012});tone(t+.005,236,.14,.09*g,{to:98,type:'triangle',attack:.01});puff(t,500,.3,.3*g,{to:170,q:.6,attack:.012});
    for(let i=0;i<8;i++)puff(t+.07+.045*i+rnd(0,.02),rnd(900,2300),.07,.07*g*(1-i*.09),{q:1.4,attack:.01});
    [1175,1568].forEach((k,i)=>chime(t+.2+i*.1,k,.4,.04*g))
  },
  // A pebble goes into the snow with a squeak and stays.
  'snow-poke'(t,g){puff(t,900,.09,.24*g,{to:1700,q:1.6,attack:.02});tone(t+.03,640,.07,.07*g,{to:980,type:'triangle',attack:.015});tone(t+.1,240,.07,.18*g,{to:150,attack:.006});puff(t+.1,700,.05,.18*g,{attack:.005})},
  // A carrot between big teeth. {n:1}: the same with a full mouth.
  'snow-crunch'(t,g,{n}){
    const k=n?.72:1,m=n?3:6;tone(t,330*k,.05,.2*g,{to:170*k,type:'triangle',attack:.004});
    for(let i=0;i<m;i++)puff(t+i*.022+rnd(0,.008),rnd(1500,2700)*k,.042,rnd(.34,.52)*g*(1-i*.08),{q:1.5,attack:.003});
    if(!n){tone(t+.15,250,.05,.13*g,{to:140,type:'triangle',attack:.004});for(let i=0;i<4;i++)puff(t+.15+i*.024,rnd(1200,2200),.04,.26*g,{q:1.5,attack:.004})}
  },
  'snow-snap'(t,g){tone(t,520,.05,.27*g,{to:210,type:'triangle',attack:.002});puff(t,2100,.04,.42*g,{q:1.2,attack:.002});for(let i=0;i<4;i++)puff(t+.03+i*.03,rnd(1400,2600),.035,.15*g,{q:1.6});chime(t+.09,1319,.3,.05*g)},
  // 'Hnnn…': something is heavier than it looked.
  'snow-heave'(t,g){throat(t,.42,.19*g,{type:'triangle',pitch:[[0,300],[.7,372],[1,330]],mouth:[[0,360],[.8,520],[1,420]],rough:.3,hold:.7,attack:.06,q:1.5,top:1700});puff(t+.03,700,.36,.045*g,{to:1000,attack:.12})},
  // The answer to a press: at once, tiny, each a little different.
  'snow-tap'(t,g,{n}){const k=n?1.189:1;tone(t,784*k,.07,.11*g,{to:1046*k,attack:.005});puff(t,1400,.045,.11*g,{attack:.004});chime(t+.045,1568*k,.22,.035*g)},
  // Lili says 'rrup': come on. Half a bark, with a closed mouth.
  'snow-woof'(t,g){[[0,1],[.19,1.14]].forEach(([d,k])=>throat(t+d,.12,.27*g,{type:'triangle',pitch:[[0,300*k],[.3,420*k],[1,270*k]],mouth:[[0,420],[.4,900],[1,480]],rough:.35,hold:.4,attack:.018,q:1.2,top:2100}))}
});
