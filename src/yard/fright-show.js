// What one hears and sees of the frightened cats, see fright.js, and Winter behind his window.
const {PI,sin,max,min}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},go=(t,a,b)=>smooth((t-a)/(b-a));

// `heard(name,at,gain,more)` is a sound at its place, `burst` the stickers of antic-props.js,
// `lead()` who is played: Lili may lick him herself, the girl has to ask her.
export function catShow({heard,burst,dust,say,lead}){
  let told=-99,cross=-99;
  return (name,d,t)=>{
    const {x,y,z}=d;
    switch(name){
      case 'cat-yikes':heard(name,d,d.low?.6:1,{n:d.again?1:0});burst('fluff',x,y+.55,z,d.again?.4:.8);if(!d.low)burst('stars',x,y+.75,z,.45);break;
      case 'cat-bonk':heard(name,d,.9);burst('stars',x,y,z,.6);break;
      case 'cat-thud':heard(name,d,.8);dust(x,y+.05,z,.5);break;
      case 'cat-scamper':heard(name,d,.9);burst('puffs',x,y+.06,z,.9);break;
      case 'cat-skid':heard(name,d,.8);burst('puffs',x,y+.05,z,.7);break;
      case 'cat-huff':
        heard(name,d,.8);
        // A friend sits down right before us with his back to her. What now?
        if(d.on&&d.known&&t-cross>25&&/girl|dog/.test(lead())){cross=t;say(lead()==='dog'?'Котик обиделся! Лизни его.':'Котик обиделся! Лили, лизни его.',2.8)}
        break;
      case 'cat-sorry':heard(name,d,.9);break;
      case 'cat-lick':heard(name,d);burst('slobber',x,y,z,.8);break;
      case 'cat-shake':heard(name,d,.8);burst('fluff',x,y+.1,z,.5);break;
      // The first of them, once for every bark.
      case 'cat-scared':if(t-told>25){told=t;say('Ой! Котик испугался!',2.2)}
    }
  }
}

// He sits on the sill over our door while nobody plays him. A bark: up, down into the room, and
// a while later two ears rise over the edge, two eyes, and he is back as if nothing had been.
export function makeSill(sitter){
  const low=-.98,long=6.6,home=sitter.position.clone();let t=99;
  return {
    // Under the sill he hears nothing new, he only waits a little longer.
    scare(){if(t>long)t=0;else if(t>.62&&t<4.4)t=.62;else if(t>=4.4)t=.1},
    away:()=>t<long-.4,
    update(dt){
      if(t>long+.1)return;
      t+=dt;
      const up=t<.3?.24*sin(PI/2*min(1,t/.16)):0,fall=go(t,.26,.56),peek=go(t,3.1,3.6)*(1-go(t,4.55,4.68)),back=go(t,5.45,5.85),leap=t>5.45&&t<6.05?.16*sin(PI*(t-5.45)/.6):0;
      const y=up*(1-fall)+low*fall*(1-back)+.50*peek*(1-back)+leap+(t>6.05?-.02*sin(PI*min(1,(t-6.05)/.2)):0);
      // Into the room and only then down, or his paws would come out through the wall. Behind the
      // sill he looks to one side and to the other.
      sitter.position.set(home.x-.25*go(t,.10,.27)*(1-go(t,5.62,5.9)),home.y+y,home.z+.11*sin((t-3.6)*4.4)*peek);
      if(t>long)sitter.position.copy(home)
    }
  }
}
