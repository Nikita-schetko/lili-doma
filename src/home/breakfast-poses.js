// A shared beat, with small differences between the four faces. The clock is
// the age of the bite on the table, so a late viewer sees the same mouthful.
const {min,max,cos,sin,PI}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
const rise=(t,a,b)=>smooth((t-a)/(b-a));
const hold=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
const bell=(t,a,b)=>{const u=(t-a)/(b-a);return u>0&&u<1?sin(PI*u)**2:0};

export function breakfastPose(f,h,m,idleTime){
  const girl=h==='girl',dog=h==='dog',i=girl?0:dog?1:h==='cat'?2:3;
  const active=(m.phase==='bite'||m.phase==='gift')&&(m.mask&1<<i);
  const t=active?m.t:0,n=m.round||0,phase=idleTime+i*2.1;
  const side=(n+i)%2?1:-1,waiting=m.phase==='pick'&&!!(m.ready&1<<i);
  const attention=hold(t,.01,.32,1.05,1.35),follow=hold(t,.36,.93,1.28,1.52);
  const bite=hold(t,1.10,1.36,1.52,1.74),dip=hold(t,.70,1.44,1.60,1.97);
  const crunch=bell(t,1.52,1.87),full=hold(t,1.54,1.75,2.53,2.79);
  const chew=full*(.5-.5*cos((t-1.72)*(18.9+.35*i+.22*n)));
  const swallow=bell(t,2.49,2.97),yum=bell(t,2.80,3.55);
  const look=attention*.16+follow*.08,still=1-hold(t,.02,.45,2.86,3.56);
  const blink=bell((phase+3)%4.8,0,.27)*still;
  const joy=hold(t,1.52,1.70,1.87,2.08)+.89*swallow;
  f.wide=max(waiting?.65:.16,.84*attention,.75*bite,.85*yum)*(1-joy);
  f.shut=max(blink,joy,.21*chew);
  f.hz=.066*still*sin(phase*2.4)+side*(.12*attention+.066*full+.18*yum);
  f.hy=.075*still*sin(phase*1.5)+side*(.075*full+.15*yum);
  f.squash=.1*yum-.046*crunch-.036*chew+.075*swallow;
  if(girl){
    // The fingers curl around a piece, the elbow leads on the return. Keep
    // the palm clear of the chin while the piece touches the lips.
    const reach=hold(t,.03,.56,.68,1.31),holdFood=hold(t,.56,1.31,1.73,2.4);
    const wrist=bell(t,.55,1.37),elbow=bell(t,1.73,2.41);
    f.right=f.left=1;
    f.rx=-.174+.024*reach+.140*holdFood-.037*elbow;
    f.ry=.844+.141*reach+.141*holdFood+.032*wrist+.044*elbow;
    f.rz=.31+.086*reach-.103*holdFood+.032*wrist+.046*elbow;
    f.fist=.91*hold(t,.36,.65,1.64,1.98);
    f.lx=.18+.014*reach;f.ly=.827+.02*reach;f.lz=.29+.041*reach;
    f.lean=.36*reach+.09*holdFood+.037*crunch+.027*chew-.21*swallow;
    f.neck=.12*reach+.10*holdFood-.12*swallow;
    f.hx=.14+.033*still*sin(phase*2.1)+look-.09*holdFood+.064*crunch+.036*chew-.41*swallow-.20*yum;
    f.hy-=.11*reach;
    f.mouth=max(.14*still,bite,.18*chew);
    f.cheek=side*full*(.98-.54*chew);
    f.laugh=.36*yum;
    // A little smear on the cheek after the last bite. Let go of the
    // ordinary left-hand target so the sleeve can actually touch her cheek.
    f.wipe=n===2&&t<3.54?rise(t,2.44,3.54):0;
    f.left=1-hold(t,2.44,2.67,3.28,3.54)*(n===2?1:0)
  }else{
    // Both cats sniff first. Lili dips much further, her ears and tail
    // following the change of weight a fraction later.
    f.sit=1;
    const sniff=bell(t,.18,.46)+.76*bell(t,.44,.68);
    const lick=bell(t,2.78+.025*i,3.29+.025*i);
    // Follow the arc just ahead of the treat and dip back onto its landing.
    const track=bell(t,.86,1.38);
    f.hx=.15+.049*still*sin(phase*2.4)+.079*sniff+.30*dip+.10*crunch+.056*chew-.36*swallow-.21*yum-(dog?.26:.32)*track;
    f.neck=.16*sniff+.35*dip+.045*chew-.23*swallow;
    f.mouth=max(.19*still,bite,.40*chew,.24*yum);
    f.tongue=.84*lick-(dog?hold(t,.22,.72,2.54,2.84):0);
    f.lap=sin((t-2.89-.025*i)*8.6)*lick;
    f.droop=.16*sniff+.28*crunch+.11*chew;
    f.wag=min(1,(dog?.40:.18)+.16*sniff+.44*full+.77*yum);
    f.lash=dog?0:.5*attention+.81*yum;
    f.laugh=0
  }
}
