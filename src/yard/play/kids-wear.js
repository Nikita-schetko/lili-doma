import * as T from 'three';
import {clay,tailor,joints,makeSkull,buildHead,cap,hem,curve,skinOf,hairTint,bright,inHair,inPrint,inWool,blank} from '../people.js';

// The three children of kids.js: their measures, faces and clothes for both seasons, and their things.
// Cousins of the neighbours in people.js, out of the same workshop, but with half the points: about
// two thousand triangles for each of them. Everything here is invented.
const {PI,sin,cos,abs,min,max}=Math,tau=PI*2,pair=[1,-1];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{let k=(x-a)/(b-a);k=k<0?0:k>1?1:k;return k*k*(3-2*k)};
const PELVIS=0,CHEST=1,HEAD=2,TAIL=5,TIP=6,FORE=8,FOOT=13;
export const bodies=[
  {hip:.700,thigh:.319,shin:.316,ankle:.065,waist:.09,shoulder:.245,neck:.297,head:.180,big:1.12,span:.100,upper:.172,fore:.152,foot:.84,width:.052,step:1.05,swing:1.2},
  {hip:.668,thigh:.304,shin:.301,ankle:.063,waist:.088,shoulder:.236,neck:.286,head:.178,big:1.13,span:.094,upper:.164,fore:.146,foot:.78,width:.050,step:1.05,swing:1},
  {hip:.440,thigh:.196,shin:.186,ankle:.058,waist:.085,shoulder:.205,neck:.243,head:.170,big:1.10,span:.093,upper:.128,fore:.110,foot:.64,width:.050,step:1.2,swing:.8}
];
export const faces=[
  {skin:'246,208,182',iris:['#2a1c14','#6b4528','#9a7040'],ex:.0505,ey:-.016,half:.0268,up:.0186,lo:.0144,ir:.0170,brow:'70,46,34',thick:1.25,lift:.031,bend:.0055,tilt:.03,lash:0x33221a,
    nose:[-.0515,.0112,.0095,.0112],mouth:-.0835,mw:.0295,curl:.0130,open:.3,lip:[0xdc837a,0xe8968b],rosy:.34,jaw:.04,chin:.8,age:0,hair:0x5d3b29,shade:'120,70,44'},
  {skin:'255,222,204',iris:['#1f4a4a','#3f9a8e','#8ad0c0'],ex:.0510,ey:-.0165,half:.0276,up:.0196,lo:.0144,ir:.0176,brow:'176,128,70',thick:.95,lift:.0305,bend:.0055,tilt:.02,lash:0x5a3b2a,
    nose:[-.051,.0104,.0090,.0108],mouth:-.0830,mw:.0272,curl:.0120,open:.3,lip:[0xe2726f,0xec8a84],rosy:.42,jaw:.0,chin:.8,age:0,freckles:1,hair:0xe0b45c,shade:'190,130,70'},
  {skin:'255,224,208',iris:['#24486b','#4f88b8','#8cc0e2'],ex:.0520,ey:-.0215,half:.0296,up:.0216,lo:.0166,ir:.0194,brow:'196,158,104',thick:.8,lift:.0325,bend:.0055,tilt:-.04,lash:0x6b4a35,
    nose:[-.052,.0098,.0082,.0098],mouth:-.0805,mw:.0236,curl:.0110,open:.3,lip:[0xe2807a,0xee958c],rosy:.62,jaw:.16,chin:.55,age:0,hair:0xf0d49a,shade:'210,160,110'}
];
const thinRows=[-1,-.95,-.82,-.68,-.55,-.42,-.28,-.12,.05,.22,.42,.65,.88,1];

function wear(c,X,B,J,K,F,i,winter){
  const skin=skinOf(F),hair=hairTint(F),A=B.upper,L=J.L,puffy=i===2&&winter;
  // ---- sleeves, trousers, shoes: few rings, all of them bend in the right place
  const sleeve=(s,color,r,{cuff=color,short=0,uv}={})=>{
    c.at(s*B.span,J.shoulder,-.004);c.grip(X.elbow(s));
    const end=short?-short:-L-.004;
    c.loft(color,short?[[end+.006,r*.7,r*.7,0,0,.55],[end,r*1.04,r*1.04],[-.05,r,r*1.03],[.0,r*.97,r],[r*.45,r*.8,r*.86],[r*.85,0,0]]:
      [[end+.006,r*.6,r*.6,0,0,.5],[end,r*.86,r*.86],[end+.026,r*.92,r*.92],[end+.031,r*.92,r*.92],[-A-.03,r*.96,r*.98],[-A+.03,r,r*1.03],[-.05,r*1.02,r*1.06],[0,r,r],[r*.45,r*.8,r*.86],[r*.85,0,0]],{sides:7,uv,tune:(p,a,t,col)=>{if(p.y<end+.029)col.set(cuff)}})
  };
  const bare=(s,r)=>{c.at(s*B.span,J.shoulder,-.004);c.grip(X.elbow(s));c.loft(skin,[[-L-.004,r*.72,r*.8],[-A-.05,r*.94,r],[-A+.02,r,r*1.05],[-A*.4,r*1.1,r*1.12]],{sides:7})};
  const hand=(s,color,k=1,wool=false)=>{
    c.at(s*B.span,J.shoulder-L,-.004,k);c.grip(FORE+(s>0?0:2));
    c.egg(color,0,-.040,0,.021,.044,.031,{seg:7,rows:5,uv:wool?(u,v)=>inWool(u*4,v*2):undefined});c.egg(color,s*.010,-.030,-.030,.011,.024,.012,{seg:5,rows:3,rot:[-.45,0,s*.3]})
  };
  const leg=(s,color,r0,r1,r2,{low=.08,cuff=color,open=false,uv}={})=>{
    c.at(s*B.width,0,0);c.grip(X.knee(s));const K0=J.knee,H=J.hip;
    c.loft(color,(open?[[low+.01,r1*.8,r1*.8,0,0,.5],[low,r1*1.14,r1*1.18]]:[[low+.01,r2*.7,r2*.7,0,0,.5],[low,r2,r2*1.04],[low+.028,r2*1.06,r2*1.1],[low+.032,r2*1.06,r2*1.1],[mix(low,K0,.6),mix(r2,r1,.6),mix(r2,r1,.6)*1.05,-.004],[K0-.03,r1,r1*1.05]]).concat([[K0+.03,r1*1.02,r1*1.08],[mix(K0,H,.55),mix(r1,r0,.6),mix(r1,r0,.6)*1.08],[H-.03,r0,r0*1.1],[H+.03,r0*.8,r0*.9],[H+.05,0,0]]),
      {sides:8,uv,tune:(p,a,t,col)=>{if(p.y<low+.030)col.set(cuff)}})
  };
  const shoe=(s,sole,color,toe,k=1,shaft=0,fur=0)=>{
    c.at(s*B.width,0,0,B.foot*k);c.grip(FOOT+(s>0?0:3));
    c.loft(color,[[-.074,0,0,.036],[-.070,.026,.034,.040],[-.02,.036,.050,.054],[.03,.041,.043,.046],[.08,.045,.034,.036],[.124,.030,.023,.027],[.144,0,0,.022]],{axis:'z',sides:9,tune:(p,a,t,col)=>{if(p.y<.022){p.y=max(p.y,0);col.set(sole)}else if(p.z>.088)col.set(toe)}});
    if(!shaft)return;
    const q=s>0?0:3;c.at(s*B.width,0,0);c.grip(p=>{const w=ease(J.ankle+.07,J.ankle+.01,p.y);return [[12+q,1-w],[FOOT+q,w]]});
    const r=.046*k;c.loft(color,[[.04,r*.8,r*.9],[mix(.04,shaft,.6),r*.94,r],[shaft-.02,r,r*1.05],[shaft-.018,r*1.16,r*1.2],[shaft+.018,r*1.16,r*1.2],[shaft+.02,r*.8,r*.8]],{sides:8,tune:(p,a,t,col)=>{if(p.y>shaft-.019)col.copy(bright(fur))}})
  };
  const neck=()=>{c.at(0,0,0);c.grip(p=>{const k=ease(J.neck-.02,J.neck+.05,p.y);return [[CHEST,1-k],[HEAD,k]]});const r=B.span*.33;c.loft(skin,[[J.neck-.06,r*1.2,r*1.1],[J.neck,r,r],[J.neck+.08,r*1.1,r*1.1]].map(q=>[...q,-.004]),{sides:7,tune:(p,a,t)=>mix(.97,.8,t)})};
  const trunk=(color,rings,o={})=>X.trunk(color,rings,Object.assign({sides:12,hold:X.drape(.5)},o));
  const scarf=(color,stripe,at)=>{
    c.at(0,0,0);c.grip(CHEST);const y=J.neck-.008,pts=[];for(let k=0;k<7;k++){const a=k/7*tau;pts.push(V(sin(a)*.060,y-.006*cos(a),cos(a)*.060))}
    c.cord(color,pts,.026,{n:9,sides:5,closed:true,uv:(u,t)=>inWool(t*6,u*2)});
    c.cord(color,[0,.5,1].map(k=>{const q=y-.015-.13*k;return V(.026+.012*k,q,k?at.front(.03,q)+.012:.074)}),.021,{n:4,sides:4,flat:.34,up:V(0,0,1),tune:(p,t,a,col)=>{if(t>.6&&t<.9)col.set(stripe)}})
  };

  if(i===0){
    // A striped shirt, wide shorts, a plaster on his knee; in winter a green jacket and a blue hat.
    if(winter){
      const top=trunk(0x7ccb4c,[[-.10,.10,.092,0,0,.5],[-.115,.124,.112],[-.05,.130,.118],[-.03,.121,.109,0,0,.8],[.05,.127,.115],[.085,.117,.104,0,0,.8],[.16,.121,.105],[.235,.106,.082],[.275,.072,.066],[.29,0,0]],{tune:(p,a,t,col)=>{if(p.y>J.hip+.075&&p.y<J.hip+.165)col.set(0x2e6fb8)}});
      c.grip(CHEST);X.placket(0xffd84f,top,-.10,.25,.007,{flat:.6,lift:.002});scarf(0xf2793a,0xfff3c9,top);
      for(const s of pair){sleeve(s,0x7ccb4c,.049,{cuff:0x2e6fb8});hand(s,0xf2793a,1.12,true);leg(s,0x3d4a68,.066,.056,.052,{low:.14});shoe(s,0x2c3038,0x3f5fa0,0x3f5fa0,1.06,.175,0xf7f1e6)}
    }else{
      const top=trunk(0xffffff,[[-.075,.10,.092,0,0,.5],[-.085,.121,.108],[0,.116,.104],[.08,.109,.096],[.18,.108,.09],[.245,.103,.076],[.275,.072,.06],[.29,.044,.046,0,0,.8]],{uv:(u,y)=>inPrint(u*2,(y-J.hip+.09)/.37)});
      c.at(0,0,0);c.grip(PELVIS);c.loft(0x33507e,[[J.hip-.09,0,0],[J.hip-.085,.06,.05],[J.hip-.05,.108,.094],[J.hip+.03,.106,.094],[J.hip+.05,0,0]],{sides:10});neck();
      for(const s of pair){sleeve(s,0xffffff,.043,{short:A*.74,uv:(u,y)=>inPrint(u*2,(y+B.shoulder+.09)/.37)});bare(s,.026);hand(s,skin,.92);leg(s,0x33507e,.060,.062,.05,{low:J.knee+.05,open:true});leg(s,skin,.04,.039,.030,{low:.1});shoe(s,0xffffff,0xffb52e,0xfaf8f4,1.02,.13,0xfaf8f4)}
      c.at(B.width,J.knee-.012,0);c.grip(12);for(const r of [.6,-.6])c.sheet(0xf3c98e,1,4,(k,j,p)=>{const u=(j/2-1)*.021,v=(k-.5)*.013,x=u*cos(r)-v*sin(r),y=u*sin(r)+v*cos(r);p.set(x,y,Math.sqrt(max(0,.0425*.0425-x*x))+.003+(r>0?.0012:0))})
    }
  }else if(i===1){
    // A yellow dress with a round hem; in winter a violet coat and pink trousers.
    if(winter){
      const top=trunk(0x9a72d2,[[-.185,.13,.12,.004,0,.5],[-.2,.158,.140,.006],[-.11,.147,.13,.004],[-.095,.137,.122,.003,0,.8],[0,.131,.116],[.075,.121,.106,0,0,.8],[.16,.118,.102],[.225,.102,.08],[.262,.068,.064],[.275,0,0]],{hold:X.drape(.9)});
      c.grip(X.drape(.9));X.buttons(0xffe08a,[[0,.17],[0,.07],[0,-.03]],top,.012,.002);scarf(0xffffff,0xf07fa0,top);
      for(const s of pair){sleeve(s,0x9a72d2,.047,{cuff:0xf4ecff});hand(s,0xf07fa0,1.08,true);leg(s,0xf07fa0,.062,.053,.049,{low:.14});shoe(s,0xe9dcc6,0xb98a5e,0xb98a5e,1.06,.17,0xfff6e8)}
    }else{
      const yellow=0xffd044;
      trunk(yellow,[[-.165,.13,.118,.004,0,.5],[-.18,.172,.150,.008],[-.156,.171,.149,.008],[-.152,.170,.148,.008],[-.06,.134,.119,.004],[.03,.104,.092,.002],[.11,.103,.089],[.19,.100,.078],[.225,.074,.06],[.238,.05,.05,0,0,.85]],{sides:16,hold:X.drape(.9),tune(p,a,t,col){const k=ease(J.hip+.02,J.hip-.16,p.y),f=cos(a*8)*k;p.x*=1+.04*f;p.z*=1+.04*f;if(p.y<J.hip-.155)col.set(0xffffff);return .95+.06*f}});
      c.at(0,0,0);c.grip(PELVIS);c.loft(0xffffff,[[J.hip-.08,0,0],[J.hip-.07,.06,.05],[J.hip-.03,.09,.08],[J.hip+.03,0,0]],{sides:8});neck();
      for(const s of pair){sleeve(s,yellow,.040,{short:A*.5,cuff:0xffffff});bare(s,.024);hand(s,skin,.88);leg(s,skin,.042,.037,.030,{low:.1});shoe(s,0xffffff,0x35a8a2,0x35a8a2,1,.125,0xffffff)}
    }
  }else if(winter){
    // One thick red suit: his arms cannot hang down in it.
    const red=0xe2483d,top=trunk(red,[[-.115,0,0],[-.11,.07,.065,0,0,.6],[-.075,.118,.112],[-.02,.139,.132,.004],[.03,.146,.140,.008],[.085,.143,.136,.006],[.14,.134,.12],[.19,.112,.094],[.23,.075,.07],[.24,0,0]],{hold:X.drape(.35),sides:14});
    c.grip(CHEST);X.placket(0xffd84f,top,-.06,.2,.008,{flat:.6,lift:.002});c.at(0,0,0);c.egg(0xffffff,-.058,J.hip+.105,top.front(-.058,J.hip+.105),.024,.024,.008,{seg:8,rows:3});
    for(const s of pair){sleeve(s,red,.050,{cuff:0xffffff});hand(s,0x3a8fd0,1.1,true);leg(s,red,.070,.064,.056,{low:.11});shoe(s,0x2c3038,0x3a8fd0,0x3a8fd0,1.12,.13,0xffffff)}
  }else{
    // Dungarees over a white shirt, one strap has a star on it.
    const blue=0x55a7dc;
    const top=trunk(blue,[[-.10,0,0],[-.095,.06,.055,0,0,.7],[-.065,.106,.100],[0,.121,.116,.006],[.05,.121,.118,.008],[.1,.114,.108,.006],[.104,.108,.10,.003],[.15,.107,.092],[.19,.094,.074],[.215,.065,.055],[.228,.046,.046,0,0,.85]],{sides:14,tune:(p,a,t,col)=>{if(p.y>J.hip+.102)col.set(0xffffff)}});neck();
    c.grip(CHEST);for(const s of pair)c.cord(blue,[V(s*.05,J.hip+.10,top.front(.05,J.hip+.10)+.002),V(s*.058,J.hip+.17,top.front(.055,J.hip+.17)+.004),V(s*.058,J.hip+.213,.0),V(s*.045,J.hip+.16,top.back(.04,J.hip+.16)-.004)],.013,{n:6,sides:4,thin:.4,up:V(1,0,0)});
    c.at(0,0,0);for(const s of pair)c.egg(0xffd84f,s*.052,J.hip+.105,top.front(.052,J.hip+.105)+.004,.012,.012,.006,{seg:6,rows:3});
    for(const s of pair){sleeve(s,0xffffff,.041,{short:A*.8,cuff:0xf07a5a});bare(s,.026);hand(s,skin,.84);leg(s,blue,.060,.052,.047,{low:.075,cuff:0xffffff});shoe(s,0xffffff,0xe2483d,0xffffff,1.06)}
  }

  // ---- what is on their heads
  c.at(0,J.head,.006,B.big);c.grip(HEAD);
  const lock=(x,y,dx,dy,l=.013)=>c.cord(hair,[V(x,y,K.face(x,y)+.007),V(x+dx*.5,y+dy*.5,K.face(x,y)+.019),V(x+dx,y+dy,K.face(x+dx,min(.09,y+dy))+.011)],t=>t>.99?0:mix(l,.004,t),{n:3,sides:4,up:V(0,0,1),flat:.55,uv:(u,t)=>inHair(u*2,t)});
  const knit=(color,edge,ball,stripe,rim)=>{
    cap(c,K,color,rim,(t,a)=>mix(.032,.013,ease(.2,1,t)),{n:5,m:14,uv:(u,v)=>inWool(u*8,v*2),tune:(t,a,p,col)=>{if(t>.35&&t<.65)col.set(stripe)}});
    hem(c,K,edge,rim.map(([a,y])=>[a,y+.012]),.0145,.0155,{thin:.62,uv:(u,t)=>inWool(u*2,t*10),n:14,sides:4});
    const top=K.over(0,.1,0,.046,V());c.egg(bright(ball),top.x,top.y+.008,top.z-.004,.036,.034,.036,{seg:7,rows:5,uv:(u,v)=>inHair(u*4,v*2)})
  };
  if(i===0){
    // Dark hair sticks out below the helmet.
    cap(c,K,hair,[[0,.07],[.5,.062],[.9,.030],[1.2,-.008],[1.45,.012],[1.7,.0],[1.95,-.056],[PI,-.088]],(t,a)=>.010*ease(1.1,.86,t)+.001,{n:5,m:winter?12:18,uv:(u,v)=>inHair(u*6,v),skip:t=>t<(winter?.55:.35)});
    for(const [x,dx,dy] of [[-.040,-.020,-.022],[-.012,-.016,-.032],[.018,.014,-.034],[.044,.018,-.020]])lock(x,winter?.068:.074,dx,dy);
    if(winter)knit(0x2e6fb8,0xf2793a,0xffd84f,0x7ccb4c,[[0,.07],[.8,.06],[1.4,.022],[1.7,-.01],[PI,-.02]]);
    else{
      const blue=0x2f86d8,rim=[[0,.066],[.6,.060],[1.2,.026],[1.6,.004],[PI,-.018]];
      cap(c,K,blue,rim,t=>.022+.014*sin(PI*min(1,t*1.1)),{n:6,m:18,tune:(t,a,p,col)=>{if(abs(sin(a))<.2)col.set(0xffd84f);return t>.95?.8:1}});hem(c,K,0x23324a,rim,.020,.008,{n:16,sides:4});
      for(const s of pair)c.cord(0x23324a,[K.over(s*1.42,.012,1,.012,V()).clone(),V(s*.086,-.075,.022),V(s*.030,-.150,.052)],.006,{n:4,sides:4,flat:1.5,thin:.4})
    }
  }else if(i===1){
    cap(c,K,hair,[[0,.052],[.45,.044],[.85,.016],[1.15,-.014],[1.4,-.012],[1.7,-.036],[2.1,-.066],[PI,-.074]],(t,a)=>.016-.003*t,{n:6,m:winter?14:20,skip:t=>winter&&t<.45,uv:(u,v)=>inHair(u*7,v),shape(p,t,a){p.y-=.004*abs(sin(a*7))*ease(.8,1,t)},tune:(t,a)=>mix(.88,1,ease(0,.3,t))*(abs(a)>2.9?.84:1)});
    // Two plaits with bows. They swing.
    for(const s of pair){
      const line=[V(s*.098,-.045,-.040),V(s*.128,-.085,-.036),V(s*.122,-.135,-.012),V(s*.108,-.180,.004)];
      c.cord(hair,line,t=>t>.99?.004:(.021-.007*t)*(1+.16*abs(sin(t*13))),{n:9,sides:6,uv:(u,t)=>inHair(u*2,t*3),hold:(p,t)=>{const w=ease(.05,.6,t),q=ease(.5,1,t);return [[HEAD,1-w],[TAIL,w*(1-q)],[TIP,w*q]]}});
      c.egg(winter?0xffd84f:0xf0526f,s*.112,-.160,-.002,.021,.013,.014,{seg:6,rows:4,hold:()=>[[TIP,1]]});
      if(!winter)for(const u of pair)c.egg(0xf0526f,s*.104+u*.020,-.052,-.052,.020,.015,.009,{seg:6,rows:3,rot:[0,0,u*.5]})
    }
    if(winter)knit(0xfaf6ee,0xf07fa0,0xf07fa0,0xf07fa0,[[0,.062],[.8,.054],[1.4,.018],[1.7,-.01],[PI,-.02]]);
  }else if(winter){
    // A hood with two round ears, tight round his cheeks.
    const red=0xe2483d,rim=[[0,.062],[.5,.052],[.85,.014],[1.08,-.05],[1.22,-.100],[1.6,-.125],[PI,-.125]];
    cap(c,K,red,rim,(t,a)=>.024+.006*sin(PI*t),{n:6,m:16,tune:(t,a)=>abs(sin(a))<.1?.9:1});hem(c,K,bright(0xfff6ea),rim,.018,.015,{n:16,sides:5,uv:(u,t)=>inHair(t*9,u)});
    for(const s of pair){const q=K.over(s*1.25,.092,1,.026,V()).clone();c.egg(red,q.x,q.y+.012,q.z-.01,.030,.031,.017,{seg:8,rows:5});c.egg(0xffb9a8,q.x,q.y+.012,q.z+.004,.018,.019,.010,{seg:7,rows:4})}
    lock(-.012,.056,.016,-.022,.011)
  }else{
    // Fine fair hair, one curl stands up.
    cap(c,K,hair,[[0,.074],[.5,.064],[.95,.028],[1.2,-.004],[1.4,.004],[1.7,-.018],[2.1,-.058],[PI,-.078]],(t,a)=>.0115-.003*t+.0015*sin(a*9)*t,{n:5,m:18,uv:(u,v)=>inHair(u*6,v),shape(p,t,a){p.y-=.005*abs(sin(a*6))*ease(.75,1,t)}});
    for(const [x,dx,dy] of [[-.030,-.016,-.018],[0,.010,-.026],[.030,.014,-.016]])lock(x,.082,dx,dy,.012);
    c.cord(hair,[V(0,.142,-.01),V(.006,.176,.0),V(.026,.186,.016),V(.036,.170,.026)],t=>t>.99?0:mix(.012,.005,t),{n:5,sides:4,uv:(u,t)=>inHair(u*2,t)})
  }
}

const hidden=[w=>[[0,.074],[.9,.032],[1.25,.0],[1.8,-.066],[PI,-.085]],w=>[[0,.056],[.9,.012],[1.2,-.02],[1.5,-.02],[2.1,-.07],[PI,-.078]],w=>w?[[0,.066],[.85,.02],[1.1,-.05],[1.25,-.1],[PI,-.115]]:[[0,.080],[.95,.03],[1.25,.0],[1.8,-.04],[PI,-.08]]];
// One child: the clay with everything on it, its joints and where the plaits hang.
export function makeKid(i,winter){
  const B=bodies[i],F=faces[i],J=joints(B),K=makeSkull(F),c=clay(blank),X=tailor(c,B,J,'boy');
  wear(c,X,B,J,K,F,i,winter);
  c.at(0,J.head,.006,B.big);c.grip(HEAD);
  buildHead(c,F,K,curve(hidden[i](winter)),{ears:!(winter&&i===2)&&i!==1,girl:i===1,fine:[18,6,6],ROWS:thinRows});
  return {B,F,J,geometry:c.geometry()}
}

// ---- Their things. Each has a bone of its own, everything in one more lump of clay.
export const THINGS={RIDE:0,WHEEL:1,WHEEL2:2,CONE:3,SCOOP:4,FORT:5};
const wall=[[-.62,.18,.17],[-.34,.02,.185],[0,-.06,.19],[.34,.02,.185],[.62,.18,.17]];
export function makeThings(winter){
  const c=clay(blank),wood=0xd9a25a,ring=(color,y,r,h)=>c.loft(color,[[y-h,r*.55,r*.55],[y-h,r,r],[y+h,r,r],[y+h,r*.55,r*.55]],{sides:9});
  if(winter){
    // A child's snow shovel: blade in front, a long handle with a cross bar.
    c.grip(0);c.sheet(0xf2503f,3,4,(i,j,p)=>{const u=j/4*2-1,v=i/3;p.set(u*.20,.012+.21*v*v+.02*abs(u),.50+.10*v-.10*v*v+.035*abs(u));return .86+.14*v});
    c.sheet(0xc93a30,3,4,(i,j,p)=>{const u=j/4*2-1,v=i/3;p.set(u*.20,.018+.21*v*v+.02*abs(u),.485+.10*v-.10*v*v+.035*abs(u))},{flip:true});
    c.cord(wood,[[0,.12,.52],[0,.40,.40],[0,.66,.285]],.012,{n:3,sides:6});c.cord(0xffd84f,[[-.125,.66,.285],[0,.66,.285],[.125,.66,.285]],.015,{n:2,sides:6,up:V(0,1,0)});
    // A bucket, its bottom is the origin; and what lies in it.
    c.grip(THINGS.CONE);c.loft(0x3a9ad8,[[0,0,0],[.002,.052,.052,0,0,.8],[.115,.072,.072],[.120,.079,.079],[.128,.079,.079],[.128,.068,.068,0,0,.8],[.03,.052,.052,0,0,.6],[.028,0,0,0,0,.6]],{sides:12});c.cord(0xffd84f,[[-.073,.12,0],[-.055,.19,0],[0,.215,0],[.055,.19,0],[.073,.12,0]],.005,{n:7,sides:4,up:V(0,0,1)});
    // The fort: three rows of big balls.
    for(let row=0;row<3;row++){c.grip(THINGS.FORT+row);const n=row===1?4:5;for(let k=0;k<n;k++){const u=row===1?(k-1.5)*.32:(k-2)*.31*(row?.86:1),r=.175-.018*row,z=.62*u*u;c.egg(row%2?0xeef4ff:0xffffff,u,.10+row*.225,-z+.12,r,r*.86,r*.95,{seg:7,rows:4,tune:p=>p.y<0?.86:1})}}
    // A flag on top, she has thought of everything.
    c.cord(wood,[[0,.70,.12],[0,1.05,.12]],.010,{n:1,sides:5,up:V(0,0,1)});for(const f of [false,true])c.sheet(0xf0526f,1,3,(i,j,p)=>{p.set(j/3*.20,1.03-.13*i*(1-j/3*.9)-.02*j/3,.12+(f?-.002:.002)+.014*sin(j*2))},{flip:f})
  }else{
    // The scooter: a deck, a stem, a bar, two wheels.
    c.grip(0);c.loft(0xff6a3c,[[-.30,0,0,.085],[-.295,.045,.010,.085],[-.15,.060,.011,.080],[.15,.060,.011,.080],[.23,.035,.012,.095],[.27,0,0,.12]],{axis:'z',sides:8,square:.7,tune:(p,a,t,col)=>{if(p.y>.086&&abs(p.z)<.17)col.set(0x3f414d)}});
    c.cord(0x5cb1e6,[[0,.10,.20],[0,.15,.265],[0,.50,.255],[0,.80,.245]],.015,{n:5,sides:6,up:V(1,0,0)});c.cord(0x5a6070,[[-.185,.80,.245],[0,.80,.245],[.185,.80,.245]],.011,{n:2,sides:6});
    for(const s of pair)c.cord(0xff6a3c,[[s*.10,.80,.245],[s*.19,.80,.245]],.0175,{n:1,sides:6});c.egg(0xffd84f,.055,.822,.250,.020,.015,.020,{seg:7,rows:4});
    const wheel=(b,z)=>{c.grip(b);const pts=[];for(let k=0;k<10;k++){const a=k/10*tau;pts.push(V(0,.056+cos(a)*.043,z+sin(a)*.043))}c.cord(0x3f414d,pts,.015,{n:10,sides:5,closed:true,up:V(1,0,0)});for(const s of pair)c.sheet(0xfff0d2,1,6,(i,j,p)=>{const a=j/6*tau;p.set(s*.008,.056+cos(a)*.034*i,z+sin(a)*.034*i);return j%2?.8:1.05},{flip:s<0})};
    wheel(THINGS.WHEEL,.275);wheel(THINGS.WHEEL2,-.31);
    // The cone, its tip is the origin, and what sits on it.
    c.grip(THINGS.CONE);c.loft(0xe0a050,[[0,0,0],[.01,.008,.008],[.10,.032,.032],[.112,.034,.034],[.112,0,0]],{sides:8,tune:(p,a,t)=>.88+.16*(Math.round(a*4+p.y*90)%2)});
    c.grip(THINGS.SCOOP);c.egg(0xff9fbe,0,.030,0,.041,.037,.041,{seg:9,rows:6,tune:p=>{const k=1+.05*sin(p.x*190+p.z*150);p.multiplyScalar(k);return p.y<-.016?.88:1}});c.egg(0xe2483d,.008,.070,.004,.014,.014,.014,{seg:6,rows:4})
  }
  return c.geometry()
}
