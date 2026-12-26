// One go on the training machine, see gym.js: left foot, right foot. Rules only, no body, no page: robots play it in
// tests/yard-gym.mjs.
//
// One foot is wanted at a time, 0 the left one, 1 the right one, and it is known at the very moment of the step before. A
// right press is a step. From the twelfth on it is now and then the same foot twice, later more often, and the machine has so
// much way on that it does not wait for ever: whoever is late stumbles as well. The first mistake is only a stumble, and the
// machine stands; a second one before four clean steps, and the legs are in a knot.
const {exp,min,max}=Math;
export const strong=20,clean=4,both=.06,surprises=12,bored=12;
// Below `learning` steps a second mistake is forgiven too, and below `warm` the machine waits as long as one likes.
const learning=15,warm=12;
export const find=.42;
// How long the machine waits for step number n+1, in seconds.
export const patience=n=>n<warm?1e9:1.9*exp(-(n-warm)/92);
// How often the same foot comes twice.
export const twist=n=>n<surprises?0:min(.42,.12+(n-surprises)*.0036);

export function makeSteps({random=Math.random,cue=()=>{}}={}){
  const s={on:false,n:0,row:0,want:0,last:-1,since:0,trip:9,clean:9,slips:0,late:0,idle:0,pace:0,free:0,tug:false,over:false,t:0};
  let at=-9,foot=-1,same=0;
  function begin(n=0){Object.assign(s,{on:true,n,row:0,want:0,last:-1,since:0,trip:9,clean:9,slips:0,late:0,idle:0,pace:0,free:1,tug:false,over:false,t:0});at=-9;foot=-1;same=0}
  // `free`: so many steps for which it waits longer, after a stumble or a tug.
  const limit=()=>s.tug||s.last<0?1e9:patience(s.n)*(s.free>0?1.8:1);
  function next(f){
    // Against a friend it is a race: left, right, left, right.
    let twice=!s.tug&&same<(s.n>70?2:1)&&random()<twist(s.n);
    // The first surprise comes surely, so that nobody goes to sleep over it.
    if(!s.tug&&s.n===surprises+2&&!s.met)twice=true;if(twice)s.met=true;
    same=twice?same+1:0;return twice?f:1-f
  }
  // What a finger on foot f does: 1 a step, -1 a mistake, 0 nothing, she is still looking for her feet.
  function press(f){
    if(!s.on||s.over)return 0;const dt=s.t-at,twin=f!==foot&&dt<=both;at=s.t;foot=f;s.idle=0;
    if(s.trip<find)return 0;
    if(twin||f!==s.want)return slip(twin?'both':'wrong');
    const quick=s.last<0||s.trip<9&&s.clean===0?0:min(1,.34/max(.05,s.since));
    if(!s.tug){s.n++;s.row++;s.free=max(0,s.free-1)}s.clean++;s.pace+=(quick-s.pace)*.36;s.last=f;s.since=0;s.late=0;s.want=next(f);cue('step',{foot:f,n:s.n,row:s.row,twice:s.want===f});return 1
  }
  function slip(why){
    const again=s.clean<clean;s.slips++;s.pace=0;s.last=-1;if(!s.tug)s.row=0;s.since=0;s.late=0;
    // Who is only just learning it may stumble three times.
    if(!s.tug&&again&&(s.n>=learning||s.slips>2)){s.over=true;cue('knot',{n:s.n,why});return -1}
    s.clean=0;s.trip=0;s.free=3;cue('slip',{n:s.n,why});return -1
  }
  function step(dt){
    if(!s.on||s.over)return;s.t+=dt;s.since+=dt;s.idle+=dt;s.trip+=dt;const l=limit();s.late=min(1,s.since/l);
    // Without a press the way on her is soon gone.
    if(s.since>.7)s.pace*=exp(-dt*1.3);
    if(s.late>=1&&s.trip>find)slip('late');
    if(s.idle>=bored){s.over=true;cue('bored',{n:s.n})}
  }
  // A friend has pulled her over: a stumble, and the way on her is gone. But no foot of hers was wrong, so it counts as no mistake.
  function jolt(){if(!s.on||s.over)return;pull(false);Object.assign(s,{pace:0,last:-1,since:0,late:0,trip:0,clean:9,free:4})}
  // The rope begins, or it is over and the feet go on alone.
  function pull(on){if(s.tug===on)return;s.tug=on;s.clean=9;s.free=4;s.idle=0;s.since=0;s.last=on?s.last:-1}
  return Object.assign(s,{met:false,begin(n){s.met=false;begin(n)},press,step,pull,jolt,end(){s.on=false}})
}
