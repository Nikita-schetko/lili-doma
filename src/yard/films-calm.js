import {clamp} from '../navigation.js';

// Lili has barked, see fright.js. yikes: a hero among the cats goes up like a cork, tail like a
// brush, comes down and looks at her: well, really! puzzled: Lili with her head to one side.
// Told like the films in films.js. Nobody starts them with a button and nobody is told of them:
// every screen has heard the bark. `x`: how far round from his nose the other one stands.
const {PI,sin,min,max}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const go=(t,a,b)=>smooth((t-a)/(b-a));
const bump=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const hold=(t,a,b,e=.18,l=e)=>smooth((t-a)/e)*smooth((b-t)/l);

export const calmLong={yikes:3.3,puzzled:2.3};
export const calmFilms={
  yikes({f,o,me,t,L,x}){
    const w=1-smooth(((me.pace||0)-.5)/1.2),j=t<.12||t>.62?0:t<.24?sin((t-.12)/.12*PI/2):t<.42?1:1-((t-.42)/.2)**2,s=hold(t,.06,1.15,.06,.3),cross=go(t,1.25,1.6)*go(L-t,0,.35)*w,away=x>0?-1:1;
    f.k=min(smooth(t/.05),smooth((L-t)/.25));
    o.y+=.30*j;f.squash=-.45*bump(t,0,.13)+.35*j-.5*bump(t,.6,.8);
    f.arch=s;f.puff=max(s,.4*hold(t,1,2.2,.2,.5));f.wide=s;f.droop=max(.7*s,.45*cross);f.mouth=.4*bump(t,.1,.5);o.roll+=.05*sin(t*40)*hold(t,.62,1.05,.06);
    // He looks at her, slowly, and then as slowly the other way, his nose in the air.
    const look=hold(t,.75,2.0,.2,.25),off=go(t,2.05,2.3)*go(L-t,0,.3)*w;
    f.hy=clamp(x,-1.15,1.15)*look+away*.85*off;f.hx=-.10*look*cross-.26*off;f.shut=.5*cross*(1-off)+.85*off;f.sit=cross;f.wag=cross;f.hz=.10*away*off;f.neck=.25*off
  },
  puzzled({f,o,me,t,L,x,eye}){
    const w=1-smooth(((me.pace||0)-.2)/.6),s=hold(t,.42,L-.05,.22,.35)*w,b=go(t,1.25,1.45);
    f.k=max(.001,min(smooth((t-.35)/.2),smooth((L-t)/.25)));
    // To one side, and to the other. The ears go along.
    f.hz=s*.42*eye*(1-2*b);f.hy=clamp(x,-.9,.9)*s;f.hx=-.12*s;f.wide=.85*s;f.neck=.22*s;f.droop=-.25*s;f.wag=.1;f.mouth=0;o.y+=.03*bump(t,.42,.6)
  }
};
export const calmSaid={
  yikes({at}){at(0,.1,'play',{sound:'cat-yikes',gain:.6,burst:'fluff'});at(1,.62,'play',{sound:'cat-thud',gain:.7});at(2,2.1,'play',{sound:'cat-huff',gain:.6})},
  puzzled({at}){at(0,.75,'play',{sound:'whine',gain:.45})}
};
