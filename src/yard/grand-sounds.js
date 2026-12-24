// What one hears of grand.js, cooked in the kitchen of yard-sounds.js. Two warm old voices without a
// word, and a small car that is glad to see you.
export const grandGaps={'grand-toot':.5,'grand-beep':1,'grand-snore':2,'grand-page':.6,'grand-start':.8,'grand-sneeze':1,'grand-door':.25,'grand-clunk':.25,'grand-ah':.8,'grand-ho':.7,'grand-ha':.7,'grand-hum':.8,
  'grand-hm':.7,'grand-paper':.3,'grand-knock':.1,'grand-tada':.6,'grand-pop':.2,'grand-duck':.25,'grand-oh':.6,'grand-crunch':.12,'grand-yum':.9,'grand-me':.8,
  'grand-pat':.12,'grand-pleased':.9,'grand-post':.2,'grand-glint':.7,'grand-click':.2,'grand-sharp':.8,'grand-who':.9};
// The house of the blanket, see grand-fort.js.
Object.assign(grandGaps,{'fort-clack':.08,'fort-flap':.2,'fort-whoosh':.6,'fort-flump':.6,'fort-boo':.6,'wiper':.12,'glass-pat':.1,'glass-ring':.6,'yawn':.8,'fort-splash':.2});
export const grandRecipes=({tone,puff,throat,flutter,chime})=>{
  // Two notes together, as real horns have: higher and rounder than those of the Kadjar.
  const horn=(t,g,d,dur,up=1)=>{for(const [k,v] of [[494,.20],[622,.17],[988,.045]])tone(t+d,k*up,dur,v*g,{type:'triangle',attack:.012})};
  return {
    'grand-toot'(t,g){horn(t,g,0,.16)},
    // «Би-би-бип!»
    'grand-beep'(t,g){horn(t,g,0,.13);horn(t,g,.19,.13);horn(t,g,.38,.30,1.122)},
    // «Хр-р-р… пш-ш»: and the moustache flutters.
    'grand-snore'(t,g){flutter(t,.9,.30*g,{hz:240,to:380,rate:23,attack:.5});puff(t+1.2,620,.75,.10*g,{to:380,attack:.22});flutter(t+1.25,.6,.10*g,{hz:900,to:640,rate:17,attack:.2})},
    'grand-page'(t,g){puff(t,1900,.22,.13*g,{to:3400,q:.7,attack:.09});puff(t+.16,2800,.12,.10*g,{to:1500,q:.8,attack:.03});puff(t+.3,700,.05,.09*g,{attack:.006})},
    // «Хм?! А?» Who, what, where?
    'grand-start'(t,g){throat(t,.16,.30*g,{type:'triangle',pitch:[[0,150],[1,215]],mouth:[[0,380],[1,560]],rough:.3,hold:.5,attack:.02,q:1.3,top:1500});throat(t+.24,.24,.26*g,{type:'triangle',pitch:[[0,190],[.4,250],[1,300]],mouth:[[0,520],[1,820]],rough:.18,hold:.6,attack:.03,q:1.3,top:1800})},
    // «А… а-а… пчхи!»: two small breaths upwards, and out it comes, through the whole moustache.
    'grand-sneeze'(t,g){throat(t,.13,.17*g,{type:'triangle',pitch:[[0,170],[1,215]],mouth:[[0,520],[1,700]],rough:.2,hold:.5,attack:.03,q:1.2,top:1500});throat(t+.17,.17,.20*g,{type:'triangle',pitch:[[0,200],[1,285]],mouth:[[0,600],[1,860]],rough:.22,hold:.6,attack:.03,q:1.2,top:1700});puff(t+.37,2300,.16,.20*g,{to:1300,q:.7,attack:.008});throat(t+.37,.2,.26*g,{type:'triangle',pitch:[[0,290],[1,150]],mouth:[[0,760],[1,420]],rough:.35,hold:.4,attack:.01,q:1.2,top:1600})},
    'grand-door'(t,g){puff(t,1900,.03,.22*g,{q:2});tone(t,300,.05,.12*g,{to:190,type:'triangle',attack:.004});puff(t+.06,520,.34,.08*g,{to:900,q:.7,attack:.14})},
    'grand-clunk'(t,g){puff(t,280,.12,.34*g,{to:150});tone(t,120,.16,.26*g,{to:62,attack:.006});puff(t+.01,1700,.025,.09*g,{q:2})},
    // «О-о-ой, кто пришёл!» Only the tune of it: up, high, and down into the open arms.
    'grand-ah'(t,g){throat(t,.34,.27*g,{type:'triangle',pitch:[[0,300],[.5,470],[1,440]],mouth:[[0,480],[.6,820],[1,700]],rough:.08,hold:.7,attack:.05,q:1.2,sway:6,top:2400});throat(t+.38,.52,.25*g,{type:'triangle',pitch:[[0,470],[.25,520],[1,300]],mouth:[[0,760],[.5,640],[1,430]],rough:.08,hold:.6,attack:.04,q:1.2,sway:7,top:2300});chime(t+.12,988,.4,.028*g)},
    // Grandpa: «хо-хо-хо», from deep below the jacket.
    'grand-ho'(t,g){[0,.17,.33,.5].forEach((d,i)=>throat(t+d,.14,(.27-.03*i)*g,{type:'triangle',pitch:[[0,178-i*7],[.4,190-i*7],[1,140-i*5]],mouth:[[0,420],[.5,560],[1,400]],rough:.22,hold:.45,attack:.018,q:1.2,top:1500}))},
    // Grandma laughs loudest of all, and one has to laugh as well.
    'grand-ha'(t,g){[0,.14,.27,.4,.55].forEach((d,i)=>throat(t+d,.12,(.27-.028*i)*g,{type:'triangle',pitch:[[0,[392,440,494,440,370][i]],[1,[350,392,430,370,300][i]]],mouth:[[0,700],[.4,980],[1,640]],rough:.13,hold:.45,attack:.014,q:1.25,top:2700}))},
    // «М-м-м…» with the eyes shut.
    'grand-hum'(t,g){throat(t,.7,.17*g,{type:'triangle',pitch:[[0,262],[.3,330],[1,247]],mouth:[[0,340],[1,360]],rough:.05,hold:.7,attack:.09,q:1.1,sway:5,top:1100});throat(t+.06,.7,.12*g,{type:'triangle',pitch:[[0,131],[.3,165],[1,123]],mouth:[[0,300],[1,320]],rough:.12,hold:.7,attack:.1,q:1.1,top:800})},
    // ---- grand-candy.js. «М-м-м?» up at the end, as innocent as can be.
    'grand-hm'(t,g){throat(t,.5,.19*g,{type:'triangle',pitch:[[0,300],[.4,262],[1,440]],mouth:[[0,330],[1,390]],rough:.06,hold:.7,attack:.06,q:1.1,sway:4,top:1200})},
    // The paper of a sweet: the best sound of all.
    'grand-paper'(t,g){[0,.05,.09,.16,.21,.25,.33,.38].forEach((d,i)=>puff(t+d,[3400,4300,2900,4800,3600,5200,3100,4400][i],.035,[.22,.14,.24,.12,.20,.13,.22,.10][i]*g,{q:1.6,attack:.003}));puff(t+.12,2600,.2,.05*g,{to:3800,attack:.06})},
    'grand-knock'(t,g){tone(t,310,.06,.24*g,{to:210,type:'triangle',attack:.004});puff(t,900,.025,.16*g,{q:1.5,attack:.002})},
    'grand-tada'(t,g){[[0,659],[.09,784],[.18,1047]].forEach(([d,k],i)=>{chime(t+d,k,i>1?.7:.2,.13*g);tone(t+d,k/2,i>1?.4:.12,.06*g,{type:'triangle',attack:.012})})},
    'grand-pop'(t,g){tone(t,260,.09,.26*g,{to:720,type:'triangle',attack:.004});puff(t+.02,1500,.03,.12*g,{q:1.3,attack:.002})},
    // A rubber duck: the air goes out, and in again.
    'grand-duck'(t,g){throat(t,.13,.34*g,{pitch:[[0,520],[.3,760],[1,600]],mouth:[[0,1100],[.4,1900],[1,1200]],rough:.18,rasp:.3,hold:.5,attack:.008,q:2.4,top:3600});throat(t+.17,.10,.20*g,{pitch:[[0,640],[1,930]],mouth:[[0,1300],[1,2100]],rough:.16,rasp:.2,hold:.5,attack:.01,q:2.4,top:3800})},
    'grand-oh'(t,g){throat(t,.3,.27*g,{type:'triangle',pitch:[[0,190],[.35,285],[1,205]],mouth:[[0,400],[.4,560],[1,380]],rough:.16,hold:.6,attack:.03,q:1.2,top:1600})},
    'grand-crunch'(t,g){puff(t,520,.05,.24*g,{attack:.003});for(const [d,k] of [[0,2100],[.022,3000],[.05,1700],[.075,2600]])puff(t+d,k,.03,.26*g,{q:1.7,attack:.002})},
    // «М-м-м-м!» of a child with a full mouth.
    'grand-yum'(t,g){throat(t,.62,.20*g,{type:'triangle',pitch:[[0,392],[.25,587],[.6,523],[1,440]],mouth:[[0,360],[1,420]],rough:.05,hold:.7,attack:.06,q:1.1,sway:7,top:1500})},
    // «А… мне-е?»
    'grand-me'(t,g){throat(t,.14,.26*g,{type:'triangle',pitch:[[0,165],[1,175]],mouth:[[0,620],[1,700]],rough:.2,hold:.5,attack:.02,q:1.2,top:1700});throat(t+.2,.42,.27*g,{type:'triangle',pitch:[[0,175],[.45,215],[1,310]],mouth:[[0,330],[.3,520],[1,640]],rough:.14,hold:.7,attack:.04,q:1.2,sway:4,top:1700})},
    // ---- grand-glasses.js
    'grand-pat'(t,g){puff(t,420,.07,.26*g,{to:240,attack:.004});puff(t+.01,1500,.03,.06*g)},
    // «О-очень рад!» to a lamp post, and the post answers.
    'grand-pleased'(t,g){throat(t,.22,.24*g,{type:'triangle',pitch:[[0,150],[1,190]],mouth:[[0,420],[1,560]],rough:.2,hold:.6,attack:.03,q:1.2,top:1500});throat(t+.26,.16,.22*g,{type:'triangle',pitch:[[0,185],[1,165]],mouth:[[0,360],[1,480]],rough:.2,hold:.5,attack:.02,q:1.2,top:1500});throat(t+.48,.3,.25*g,{type:'triangle',pitch:[[0,170],[.4,215],[1,135]],mouth:[[0,640],[1,420]],rough:.2,hold:.6,attack:.03,q:1.2,top:1500})},
    'grand-post'(t,g){chime(t,392,.5,.10*g);chime(t+.005,1046,.3,.05*g);tone(t,196,.16,.10*g,{type:'triangle',attack:.003})},
    'grand-glint'(t,g){[1568,2093,2637].forEach((k,i)=>chime(t+i*.07,k,.4,.07*g))},
    'grand-click'(t,g){tone(t,1150,.03,.16*g,{type:'triangle',attack:.002});tone(t+.05,1500,.04,.13*g,{type:'triangle',attack:.002});puff(t,3200,.02,.10*g,{attack:.002})},
    // The world has edges again.
    'grand-sharp'(t,g){tone(t,330,.4,.09*g,{to:990,type:'triangle',attack:.1});[784,988,1175,1568].forEach((k,i)=>chime(t+.28+i*.05,k,.8,.09*g))},
    // «О-о-о! Так это же ты!»
    'grand-who'(t,g){throat(t,.5,.28*g,{type:'triangle',pitch:[[0,170],[.5,300],[1,260]],mouth:[[0,400],[.5,620],[1,520]],rough:.15,hold:.7,attack:.05,q:1.2,sway:5,top:1700});[[.58,235],[.76,262],[.95,196]].forEach(([d,k])=>throat(t+d,.15,.25*g,{type:'triangle',pitch:[[0,k],[1,k*.86]],mouth:[[0,560],[.5,720],[1,460]],rough:.2,hold:.5,attack:.018,q:1.2,top:1600}))},
    // ---- The house of the blanket. A folding chair: two pieces of wood and a creak.
    'fort-clack'(t,g){puff(t,1500,.03,.26*g,{q:2.2});tone(t,410,.05,.16*g,{to:300,type:'triangle',attack:.003});puff(t+.07,900,.035,.22*g,{q:2});tone(t+.07,290,.06,.15*g,{to:220,type:'triangle',attack:.003})},
    // Shaken out: heavy soft cloth, no crack of a whip.
    'fort-flap'(t,g){puff(t,420,.16,.34*g,{to:900,q:.7,attack:.03});puff(t+.09,1400,.12,.14*g,{to:600,q:.6,attack:.02});tone(t+.05,120,.12,.14*g,{to:70,attack:.01})},
    // Up it goes, hangs in the air and sinks.
    'fort-whoosh'(t,g){puff(t,300,.55,.30*g,{to:1300,q:.7,attack:.22});puff(t+.42,1100,.8,.16*g,{to:260,q:.6,attack:.2});puff(t+.1,2400,.5,.04*g,{to:1500,q:.8,attack:.2})},
    'fort-flump'(t,g){puff(t,260,.34,.42*g,{to:110,q:.7,attack:.02});tone(t,96,.26,.30*g,{to:48,attack:.008});puff(t+.12,900,.4,.10*g,{to:300,attack:.05})},
    // «Бу!» without a fright: a round low note that jumps up.
    'fort-boo'(t,g){throat(t,.30,.30*g,{type:'triangle',pitch:[[0,300],[.25,420],[1,360]],mouth:[[0,340],[1,420]],rough:.06,hold:.7,attack:.02,q:1.3,top:1700});chime(t+.05,784,.35,.05*g);chime(t+.13,1175,.4,.04*g)},
    // ---- The warm bonnet. Rubber over dry glass, there and back.
    'wiper'(t,g,{n=0}={}){puff(t,900+90*n,.26,.16*g,{to:1700,q:.9,attack:.08});tone(t+.03,620+40*n,.14,.035*g,{to:760,type:'triangle',attack:.05})},
    // Five soft pads against a window.
    'glass-pat'(t,g){tone(t,210,.07,.20*g,{to:150,type:'triangle',attack:.003});puff(t,1300,.04,.12*g,{q:1.4});tone(t+.004,1180,.05,.03*g,{to:1040,attack:.002})},
    'glass-ring'(t,g){chime(t,880,.6,.10*g);chime(t+.10,1319,.7,.07*g);tone(t,210,.07,.16*g,{to:150,type:'triangle',attack:.003})},
    // «А-а-ах…» with the whole mouth.
    'yawn'(t,g,{voice=0}={}){const k=voice?1:2.1;throat(t,.85,.16*g,{type:'triangle',pitch:[[0,190*k],[.35,250*k],[1,130*k]],mouth:[[0,420],[.45,900],[1,380]],rough:.12,hold:.6,attack:.18,q:1.1,top:2200})},
    'fort-splash'(t,g){puff(t,2100,.22,.18*g,{to:1200,q:.7,attack:.02});for(let i=0;i<4;i++)tone(t+.06+i*.05,900+i*170,.05,.05*g,{to:1300+i*120,attack:.004})}
  }
};
