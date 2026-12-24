// The voice of Пуговка and the small noises round her, cooked in the kitchen of yard-sounds.js.
// Thin, but never sharp: nothing in here lies above 2.3 kHz for long, and nothing is loud.
export const kittenGaps={'kitten-pi':.22,'kitten-sing':.4,'kitten-chi':.5,'kitten-growl':.6,'kitten-mama':.6,'kitten-swish':.18,'kitten-pat':.1,'kitten-plop':.2,'kitten-ruffle':.4,'kitten-lick':.2,'kitten-dogchi':.8,'kitten-zzz':1.5};
export function kittenSounds({tone,puff,throat,flutter,spring,chime}){
  // «Пи!»: a tiny round mouth. `k` the height, `l` the length.
  const pi=(t,g,k,l,bend=1.16)=>{
    throat(t,l,.34*g,{type:'triangle',pitch:[[0,1040*k],[.28,1290*k*bend],[.6,1250*k*bend],[1,860*k]],mouth:[[0,1300],[.35,2500],[1,1500]],rough:.03,hold:.5,attack:.022,q:1.2,top:4200});
    tone(t,1040*k,l*.8,.05*g,{to:1240*k*bend,attack:.03})
  };
  return {
    // 0 a question, 1 pleased, 2 a long small «пи-и»
    'kitten-pi'(t,g,{n}){
      if(n===1){pi(t,g*.8,1.08,.13);pi(t+.17,g,1.22,.2)}
      else if(n===2)pi(t,g*.9,.94,.44,1.08);
      else pi(t,g,1,.24)
    },
    // Three notes of one chord, each longer and more daring than the last.
    'kitten-sing'(t,g,{n}){pi(t,g*[.8,1,1][n%3],[1,1.19,1.26][n%3],[.42,.72,.62][n%3],1.12);if(n%3===2)chime(t+.5,1568,.5,.05*g)},
    'kitten-chi'(t,g){
      pi(t,g*.35,1.2,.09,1.2);puff(t+.13,4200,.09,.2*g,{to:5200,q:.9,attack:.012});throat(t+.15,.09,.2*g,{type:'triangle',pitch:[[0,1500],[1,900]],mouth:[[0,2600],[1,1700]],rough:.25,hold:.4,attack:.012,q:1.3,top:4200})
    },
    // She thinks that she is a tiger.
    'kitten-growl'(t,g){flutter(t,.5,.10*g,{hz:900,to:1250,rate:34,q:1.6});throat(t,.48,.13*g,{type:'triangle',pitch:[[0,430],[.6,520],[1,470]],mouth:[[0,900],[1,1300]],rough:.2,growl:.6,hold:.7,attack:.05,q:1.4,top:2600})},
    // Her mother: a soft trill that goes up, as cats call their children.
    'kitten-mama'(t,g){
      tone(t,430,.24,.20*g,{to:640,type:'triangle',attack:.03,trill:23});
      throat(t+.2,.42,.34*g,{pitch:[[0,560],[.25,760],[.6,700],[1,520]],mouth:[[0,900],[.35,1750],[1,900]],rough:.05,hold:.55,attack:.04,q:1.6,top:3600})
    },
    'kitten-swish'(t,g){puff(t,700,.2,.16*g,{to:1500,q:.7,attack:.07});puff(t+.2,1300,.18,.10*g,{to:650,q:.7,attack:.06})},
    'kitten-pat'(t,g){puff(t,520,.045,.2*g,{to:320,q:.8});tone(t,210,.06,.13*g,{to:120});puff(t+.06,560,.04,.12*g,{q:.8})},
    // A soft little sack falls over.
    'kitten-plop'(t,g){tone(t,290,.13,.24*g,{to:105,attack:.006});puff(t,420,.1,.24*g,{to:210,q:.7});spring(t+.05,620,880,.2,.05*g,{fast:30,slow:14})},
    'kitten-ruffle'(t,g){for(let i=0;i<8;i++)puff(t+i*.075,900+240*(i%2),.06,.15*g*(1-.07*i),{q:.8,attack:.02})},
    // A tongue like a warm grater; n 1: over a whole head.
    'kitten-lick'(t,g,{n}){const l=n?.46:.26;puff(t,1100,l,.17*g,{to:n?2500:1900,q:1.1,attack:.08});flutter(t+.03,l*.9,.06*g,{hz:1700,to:2500,rate:52,q:1.4});tone(t+l*.92,560,.07,.12*g,{to:1050,attack:.02})},
    // A big one tries to hold it back.
    'kitten-dogchi'(t,g){
      puff(t,1100,.12,.30*g,{to:2700,q:.7,attack:.01});throat(t+.01,.2,.34*g,{type:'triangle',pitch:[[0,420],[.3,360],[1,190]],mouth:[[0,1200],[1,520]],rough:.4,hold:.35,attack:.012,q:1.2,top:2400});puff(t+.18,700,.22,.14*g,{to:380,q:.7})
    },
    // Asleep: in, and out with a tiny whistle.
    'kitten-zzz'(t,g){puff(t,620,.5,.09*g,{to:950,q:1.2,attack:.25});tone(t+.62,880,.5,.035*g,{to:700,attack:.18});puff(t+.6,900,.55,.06*g,{to:520,q:1.2,attack:.15})}
  }
}
