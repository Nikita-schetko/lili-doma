// Sounds of the girl's voice and hands (girl-play.js, girl-friends.js), see sounds-more.js for the words of the kitchen.
export const girlGaps={call:.9,hup:.3,hush:.6,sigh:.9,skid:.4,tread:.12,yip:.35,hm:.6,yes:.5,snuff:.4,ruffle:.3,kiss:.8};
export function girlRecipes(kitchen){return {
  // «Ли-ли!»: two notes over the whole yard, the
  // second one lower and longer, as one calls a friend home. No word, only the tune of it.
  call(t,g){const {throat,tone}=kitchen;
    [[0,.24,[[0,560],[.25,660],[1,650]]],[.30,.52,[[0,540],[.2,524],[1,494]]]].forEach(([d,dur,pitch],i)=>{
      throat(t+d,dur,.34*g,{type:'triangle',pitch,mouth:[[0,430],[.35,780],[1,560]],rough:.05,hold:.7,attack:.035,q:1.3,sway:i?7:0,top:3000});tone(t+d,pitch[1][1]*2,dur*.8,.035*g,{to:pitch[2][1]*2,attack:.05})})},
  // «Оп!» Short and bright, the sign for something nice.
  hup(t,g){const {throat,chime}=kitchen;throat(t,.17,.27*g,{type:'triangle',pitch:[[0,470],[.55,690],[1,740]],mouth:[[0,620],[1,900]],rough:.08,hold:.6,attack:.02,q:1.3,top:2800});chime(t+.13,1319,.3,.035*g)},
  // «Тш-ш…» with a smile in it.
  hush(t,g){const {puff}=kitchen;puff(t,2600,.42,.085*g,{to:3300,q:.7,attack:.12});puff(t+.03,1500,.3,.03*g,{attack:.1})},
  // Two short barks full of joy: I am on my way!
  yip(t,g){const {throat}=kitchen;[[0,1],[.17,1.12]].forEach(([d,k])=>throat(t+d,.12,.36*g,{pitch:[[0,430*k],[.3,560*k],[1,340*k]],mouth:[[0,760],[.4,1350*k],[1,700]],rough:.3,rasp:.12,hold:.35,attack:.012,q:1.6,top:2600}))},
  // «М-м?» A dog who has done nothing at all looks into the clouds.
  hm(t,g){const {throat}=kitchen;throat(t,.34,.17*g,{type:'triangle',pitch:[[0,330],[.45,300],[1,470]],mouth:[[0,420],[1,620]],rough:.08,hold:.6,attack:.05,q:1.2,top:1500})},
  // «Ага, можно!» No word, two warm notes and the second one goes up. {voice} is whose it is.
  yes(t,g,{voice:who}){const {throat}=kitchen,k=[1.15,1.35,.78][who%3];
    [[0,.13,250,235,480],[.17,.3,240,330,760]].forEach(([d,dur,a,b,m])=>throat(t+d,dur,.26*g,{type:'triangle',pitch:[[0,a*k],[1,b*k]],mouth:[[0,m*.8],[.5,m],[1,m*.8]],rough:.12,hold:.6,attack:.03,q:1.3,top:2000}))},
  // A wet nose in an open palm: quick little breaths.
  snuff(t,g){const {puff}=kitchen;for(let i=0;i<5;i++)puff(t+i*.13+(i%2)*.02,1100+i*90,.075,(i%2?.13:.2)*g,{to:700,q:1.1,attack:.02})},
  // Fingers in thick fur.
  ruffle(t,g){const {puff}=kitchen;[0,.16,.3].forEach((d,i)=>puff(t+d,900+i*200,.15,.12*g,{to:1700+i*150,q:.6,attack:.06}))},
  // «Кс-кс-кс»: only breath between the teeth.
  kiss(t,g){const {puff}=kitchen;[0,.2,.4].forEach(d=>{puff(t+d,3000,.03,.12*g,{q:1.8,attack:.004});puff(t+d+.035,5200,.1,.085*g,{to:4600,q:1.2,attack:.01})})},
  // A big happy dog lets out all her air.
  sigh(t,g){const {puff,throat}=kitchen;puff(t,900,.62,.15*g,{to:340,q:.7,attack:.14});throat(t+.1,.5,.09*g,{type:'triangle',pitch:[[0,300],[1,175]],mouth:[[0,520],[1,300]],rough:.35,hold:.4,attack:.12,q:1.1,top:1300})},
  // Four paws brake: grass and grit, or snow, and then she stands.
  skid(t,g){const {puff,tone}=kitchen;puff(t,1500,.34,.2*g,{to:480,q:.7,attack:.02});puff(t+.03,3200,.26,.06*g,{to:1500,attack:.03});tone(t+.3,150,.09,.12*g,{to:84,attack:.01})},
  // Paws in a hurry, two and two.
  tread(t,g){const {puff,tone}=kitchen;puff(t,560,.05,.16*g,{to:300,attack:.006});tone(t,170,.05,.09*g,{to:110,attack:.006});puff(t+.055,640,.04,.1*g,{to:330,attack:.006})}
}}
