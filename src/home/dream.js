// The dream of whoever sleeps in Lili's bed, see hall.js: he flies. Rules only, no page. Held, the button lifts him, let go
// he sinks; the stick does the same. Good things come towards him in arcs, and between them alarm clocks: three of those
// and the dream is over, he wakes up. Every dozen the dream changes its sky and gets quicker, a pillow gives one Z back.
//
// Lengths are widths of the picture: x 0…1 to the right, y 0…TALL upwards.
export const TALL=.60,HX=.24,most=3,dozen=12,skies=3;
const {sin,min,max,abs,hypot,floor,PI}=Math,clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const TREAT=0,CLOCK=1,PILLOW=2;

export function makeDream({random=Math.random,cue=()=>{}}={}){
  const d={on:false,up:false,t:0,x:HX,y:.30,v:0,n:0,z:most,hurt:9,ate:9,food:0,items:[],speed:0,sky:0,skyAt:9,far:0,next:.55,path:.30,over:false,best:0,record:false,since:0,beat:9};
  let id=0,calm=0;
  const add=(kind,x,y,more)=>{const q=Object.assign({id:++id,kind,x,y:clamp(y,.07,TALL-.07),y0:clamp(y,.07,TALL-.07),food:0,wave:0,gone:0},more);d.items.push(q);return q};
  function begin(food=0){Object.assign(d,{on:true,up:false,t:0,y:.30,v:0,n:0,z:most,hurt:9,ate:9,food,items:[],speed:.28,sky:0,skyAt:9,far:0,next:.30,path:.30,over:false,record:false,since:0,beat:9});calm=2}
  // What comes next: a string of good things that leads somewhere, then a clock, most likely where he is flying just now.
  function more(){
    const lead=1.12,hard=min(1,d.n/40);d.since++;
    if(d.since%2){
      const to=clamp(d.path+(random()-.5)*.56,.11,TALL-.11),k=3+floor(random()*2),food=(d.food+(random()<.3?1+floor(random()*3):0))%4;
      for(let i=0;i<k;i++){const u=(i+1)/k;add(TREAT,lead+i*.115,d.path+(to-d.path)*u+.05*sin(u*PI),{food})}
      d.path=to;d.next=k*.115+.19-.05*hard
    }else{
      const at=random()<.62?d.y+(random()-.5)*.10:.1+random()*(TALL-.2),two=d.n>10&&random()<.25+.35*hard;
      add(CLOCK,lead,at,{wave:d.n>=dozen&&random()<.6?.09:0,p:random()*6});
      // A second one, and between the two there is always room.
      if(two)add(CLOCK,lead+.04,at>TALL/2?at-.33:at+.33,{p:random()*6});
      if(calm>0)calm--;else if(d.z<most&&random()<.34){add(PILLOW,lead+.20,TALL-clamp(at,.12,TALL-.12));calm=4}
      d.next=.36-.08*hard
    }
  }
  function step(dt,tilt=0){
    if(!d.on)return;d.t+=dt;d.hurt+=dt;d.ate+=dt;d.skyAt+=dt;d.beat+=dt;if(d.over)return;
    if(abs(tilt)>.2)d.v+=(tilt*.62-d.v)*min(1,dt*9);else d.v=clamp(d.v+(d.up?1.75:-1.05)*dt,-.62,.56);
    d.y+=d.v*dt;if(d.y<.075){d.y=.075;d.v=max(0,-d.v*.35)}if(d.y>TALL-.075){d.y=TALL-.075;d.v=min(0,d.v)}
    d.speed+=(.28+.030*min(9,d.n/6)-d.speed)*min(1,dt*1.5);const s=d.speed*(d.hurt<.5?.45:1)*dt;d.far+=s;
    if((d.next-=s)<=0)more();
    for(const q of d.items){
      q.x-=s*(q.kind===CLOCK?1.12:1);if(q.wave)q.y=clamp(q.y0+q.wave*sin(d.t*2.6+q.p),.06,TALL-.06);if(q.gone){q.gone+=dt;continue}
      const l=hypot(q.x-HX,q.y-d.y);
      if(q.kind===CLOCK){if(l<.076&&d.hurt>1.25)rung(q)}
      else if(l<.098){q.gone=1e-3;if(q.kind===PILLOW){d.z=min(most,d.z+1);cue('pillow',{z:d.z})}else ate(q)}
    }
    d.items=d.items.filter(q=>q.x>-.15&&q.gone<.45)
  }
  function ate(q){
    d.n++;d.ate=0;d.food=q.food;d.last=q.food;if(d.n>d.best){d.best=d.n;d.record=d.n>3}
    cue('ate',{n:d.n,food:q.food});if(d.n%dozen===0){d.sky=(d.sky+1)%skies;d.skyAt=0;cue('sky',{n:d.n,sky:d.sky})}
  }
  function rung(q){q.gone=1e-3;d.z--;d.hurt=0;d.v=.32;cue('rung',{z:d.z,n:d.n});if(d.z<=0){d.over=true;cue('over',{n:d.n,best:d.best,record:d.record})}}
  // A tap lifts him a little.
  const flap=()=>{if(d.on&&!d.over){d.v=max(d.v,.34);d.beat=0}};
  return Object.assign(d,{begin,step,flap,burst(){d.over=true;d.hurt=.12},end(){d.on=d.up=false;d.items=[]}})
}
