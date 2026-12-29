// What falls from the kitchen shelves: what one sees and hears of it, its pictures and sounds. See shows.js
// beside it, the rules are in shelf.js. All the things are one mesh and one draw call, the peas and the
// white cloud are two more, and only while there are any.
import * as T from 'three';
import {group,box} from '../kit.js';
import {pieces,place,joint,fresh} from '../nook-things.js';
import {things,heroes,HOME,FALL,FLOOR,WORN,CUP,SPOON,LID,FLOUR,COOKIES,MILK,POT,PEAS,green,corner} from './shelf.js';
const {PI,sin,cos,min,max,abs,hypot,exp,atan2,round,random}=Math,half=PI/2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,k)=>a+(b-a)*k,go=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};

// ---- Pictures
const ink='#5f3a30',milk='#fffdf2',honey='#ffc95a',teal='#6cc2b8',steel='#c9d3dc',dark='#8f9dac',wood='#d9a066',red='#ee5a48',cream='#fff0cf',brown='#8a5636',fur='#d3c9cd';
const icon=(id,body)=>`<symbol id="shelf${id&&'-'+id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,w=3,c=ink)=>`<path fill="none" stroke="${c}" stroke-width="${w}" d="${d}"/>`,dot=(x,y,r,c=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="none"/>`;
const at=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke-width="${3/k}">${body}</g>`;
const mug=shape('M9-8Q19-8 18 0 17 7 9 6',"none")+shape('M-11-12H11L9 11Q9 14 6 14H-6Q-9 14-9 11Z',honey)+shape('M-11-12H11L10.500-6H-10.500Z',milk);
const paw=shape('M-22-6H-2Q12-9 14 0 14 10 2 9H-22Z',fur)+shape('M2-6Q15-8 15 1 14 10 3 9-2 9-1 2-1-5 2-6Z',milk)+line('M8-3 13-2M9 4 14 4',2.2);
const plank=shape('M2 0H46V8H2Z',wood),crash=line('M-12-3-17-7M0-8V-14M12-3 17-7',3);
export const shelfIcons=
  // A cup that has just left its shelf.
  icon('',at(4,24,1,plank)+shape('M8 32V42L16 32Z',wood)+at(18,12,.66,mug)+at(49,39,.92,mug,28)+line('M37 12Q49 13 50 21',2.8,red)+line('M38 57 34 60M50 58V62M61 55 64 58',2.8))+
  // The paw that has nothing to do with it.
  icon('paw',at(12,44,1,plank)+shape('M36 52H58V60H36Z','none','stroke="none"')+at(24,30,1.08,paw)+at(50,29,.86,mug,12)+line('M58 52 61 57M52 54V60',2.8,red))+
  icon('catch',at(32,20,.88,mug,-14)+line('M14 10V18M50 8V17',2.8,red)+shape('M6 36Q5 31 9 31 12 31 13 36L18 42Q24 40 28 45L27 60H15L8 48Z','#ffdcc3')+shape('M58 36Q59 31 55 31 52 31 51 36L46 42Q40 40 36 45L37 60H49L56 48Z','#ffdcc3'))+
  // She does not look. Well, with one eye.
  icon('eyes',`<circle cx="32" cy="33" r="25" fill="#ffdcc3"/>`+shape('M7 32Q5 8 32 7 59 8 57 32 50 18 32 18 14 18 7 32Z',brown)+line('M23 48Q32 56 41 48')+shape('M10 27Q18 22 28 27L29 39Q20 45 11 40Z','#ffc9a8')+shape('M54 27Q46 22 40 29L42 41Q50 44 55 39Z','#ffc9a8')+line('M16 27V38M22 26V39M49 27V38',2)+dot(35.500,33,3.4))+
  icon('broom',line('M50 6 32 36',6)+line('M50 6 32 36',2.600,wood)+shape('M24 30 41 40 34 60Q18 60 6 49Z',honey)+line('M30 42 24 56M24 38 15 53M35 45 31 59',2.200,'#c98a2e')+shape('M25 28 43 39 40 44 22 33Z',red)+line('M50 50 58 47M50 57H60',2.800,'#b9a48e'))+
  icon('cookie',`<circle cx="32" cy="33" r="23" fill="#e8ad62"/>`+shape('M43 12Q40 20 47 23 48 30 56 29L62 20 50 6Z','#fff8ea','stroke="none"')+line('M43 13Q40 20 47 23 48 30 55 30',3)+[[22,24],[34,30],[24,40],[39,43],[31,17]].map(([x,y])=>dot(x,y,3.400,brown)).join(''))+
  icon('milk',shape('M4 52Q4 44 16 46 30 41 44 46 60 45 60 53 58 60 32 60 6 60 4 52Z',milk)+shape('M22 22Q32 18 42 22V29Q43 46 32 47 21 46 22 29Z','#ff8fa3')+line('M32 24V38',2.600)+shape('M10 5H54Q53 21 42 25 32 28 22 25 11 21 10 5Z',fur)+shape('M27 8Q32 5 37 8 37 13 32 14 27 13 27 8Z',ink))+
  icon('pot',shape('M10 27H4V34H10M54 27H60V34H54',steel)+shape('M12 40Q9 11 32 10 55 11 52 40Z',steel)+shape('M8 38H56V44H8Z',dark)+line('M20 30Q20 19 29 17',3,'#fff')+dot(24,52,3.200)+dot(40,52,3.200)+line('M27 59Q32 62 37 59',2.800))+
  icon('lid',`<g transform="rotate(-24 32 34)"><ellipse cx="32" cy="36" rx="25" ry="11" fill="${steel}"/><ellipse cx="32" cy="32" rx="20" ry="8" fill="#e6edf2"/><circle cx="32" cy="23" r="5.500" fill="${red}"/></g>`+line('M6 20Q8 11 17 8M58 46Q56 55 47 58M11 57 6 61M53 9 58 5',3,teal))+
  icon('flour',shape('M8 42Q0 30 12 26 12 12 26 15 36 4 46 14 60 14 58 28 66 38 54 46 48 58 34 52 18 60 8 42Z','#fff')+`<ellipse cx="25" cy="31" rx="4" ry="6" fill="${ink}"/><ellipse cx="41" cy="31" rx="4" ry="6" fill="${ink}"/>`+dot(26,29,1.500,'#fff')+dot(42,29,1.500,'#fff')+shape('M30 41Q33 38 36 41 36 46 33 46 30 46 30 41Z',ink,'stroke="none"'))+
  icon('spoon',`<g transform="rotate(38 32 32)"><ellipse cx="32" cy="16" rx="9" ry="13" fill="${steel}"/>`+shape('M29 28H35L36 58Q32 62 28 58Z',steel)+line('M28 12Q28 8 31 7',2.600,'#fff')+'</g>'+line('M10 14Q6 20 9 27M20 6Q15 7 13 9M50 52Q57 48 57 40',3,teal))+
  icon('cup',at(32,20,1.150,mug.replace('M9-8Q19-8 18 0 17 7 9 6','M9-8Q18-8 17 0 16 7 9 6'),180)+shape('M14 36Q13 56 32 58 51 56 50 36Q32 28 14 36Z',fur)+dot(24,41,2.800)+dot(40,41,2.800)+shape('M15 38Q6 40 8 50 12 56 17 49ZM49 38Q58 40 56 50 52 56 47 49Z','#6a5c69')+line('M28 51Q32 54 36 51',2.600))+
  icon('down',at(2,14,1,plank)+line('M30 34V44',7,ink)+shape('M32 58 18 42H27V28H37V42H46Z',honey));

// ---- What it sounds like
export const shelfGaps={'shelf-scrape':.13,'shelf-tick':.09,'shelf-cup':.12,'shelf-spoon':.1,'shelf-lid':.05,'shelf-hush':.2,'shelf-pouf':.4,'shelf-cookies':.2,'shelf-milk':.3,'shelf-pot':.12,'shelf-peas':.4,'shelf-crunch':.12,
  'shelf-whistle':1.2,'shelf-slip':.4,'shelf-hm':.7,'shelf-bump':.3,'shelf-broom':.22,'shelf-home':.07,'shelf-drop':.15,'shelf-tada':1.2,'shelf-bag':.2,'shelf-boop':.12};
const rnd=(a,b)=>a+random()*(b-a);
export const shelfRecipes=({tone,puff,throat,flutter,chime})=>{
  const metal=(t,hz,v,d=.5)=>{chime(t,hz,d,.10*v);chime(t,hz*1.51,d*.7,.055*v);chime(t,hz*2.32,d*.45,.03*v)};
  return {
    // Slowly over the wood. {n} 0…9: how near it is to the edge, the nearer the higher.
    'shelf-scrape'(t,g,{n=0}){puff(t,520+70*n,.17,.10*g,{to:640+80*n,q:1.4,attack:.05});tone(t,150+12*n,.13,.045*g,{to:168+14*n,type:'triangle',attack:.04})},
    'shelf-tick'(t,g){tone(t,860,.04,.09*g,{to:640,type:'triangle',attack:.003})},
    // «Плю-у-у…», and what it was.
    'shelf-drop'(t,g){tone(t,980,.40,.12*g,{to:300,attack:.02})},
    'shelf-cup'(t,g){[0,.17,.29,.37,.43].forEach((d,i)=>{metal(t+d,1320-i*36,g*Math.pow(.62,i),.26);tone(t+d,240,.05,.15*g*Math.pow(.6,i),{to:150,attack:.003})})},
    'shelf-spoon'(t,g){[0,.13,.23,.30,.35,.39].forEach((d,i)=>metal(t+d,2080+(i%2?170:0),.8*g*Math.pow(.68,i),.30))},
    // One tilt of the lid on the floor, {n} 0…9: it sings higher and higher.
    'shelf-lid'(t,g,{n=0}){const k=392*Math.pow(2,n/7);chime(t,k,.22,.085*g);tone(t,k*.5,.11,.06*g,{to:k*.52,type:'triangle',attack:.01});puff(t,1500+120*n,.05,.045*g,{attack:.004})},
    'shelf-hush'(t,g){metal(t,784,1.1*g,.7);tone(t,196,.16,.18*g,{to:140,attack:.004})},
    'shelf-pouf'(t,g){puff(t,420,.55,.55*g,{to:130,q:.5,attack:.012});tone(t,130,.24,.28*g,{to:52,attack:.008});puff(t+.05,2400,.8,.10*g,{to:900,q:.5,attack:.08})},
    'shelf-bag'(t,g){puff(t,900,.14,.26*g,{to:380,q:.7,attack:.006});tone(t,150,.12,.2*g,{to:80,attack:.005})},
    'shelf-cookies'(t,g){metal(t,980,.5*g,.22);for(let i=0;i<6;i++){tone(t+.05+i*.055+rnd(0,.02),rnd(420,620),.05,.12*g*(1-i*.1),{to:300,type:'triangle',attack:.003});puff(t+.05+i*.055,1700,.04,.08*g,{attack:.003})}},
    'shelf-crunch'(t,g){for(let i=0;i<3;i++){puff(t+i*.035,rnd(1500,2300),.05,.24*g,{to:900,q:1.2,attack:.003});tone(t+i*.035,rnd(260,340),.04,.07*g,{to:190,attack:.003})}},
    'shelf-milk'(t,g){for(let i=0;i<4;i++)tone(t+i*.09,300+i*40,.08,.15*g,{to:520+i*60,attack:.02});puff(t,900,.36,.32*g,{to:420,q:.6,attack:.02});puff(t+.1,2600,.4,.09*g,{to:1300,attack:.05})},
    // «Бом-м-м». {n:1} with somebody in it.
    'shelf-pot'(t,g,{n}){const k=n?294:220;chime(t,k,1.3,.16*g);chime(t,k*2.02,.9,.08*g);chime(t,k*2.98,.5,.045*g);tone(t,k*.5,.3,.16*g,{to:k*.48,attack:.004});if(!n)[.24,.40,.50].forEach((d,i)=>{chime(t+d,k*1.02,.5,.08*g*Math.pow(.6,i));tone(t+d,k*.5,.1,.08*g,{attack:.004})})},
    'shelf-peas'(t,g){for(let i=0;i<26;i++){const d=.9*Math.pow(i/26,1.5);tone(t+d+rnd(0,.03),rnd(900,1700),.028,.085*g*(1-i/34),{to:700,type:'triangle',attack:.002})}metal(t,1180,.5*g,.2)},
    // Who, me? Four notes of nothing at all.
    'shelf-whistle'(t,g){[[0,1175,.16],[.20,1319,.12],[.36,1047,.14],[.56,1397,.34]].forEach(([d,k,l])=>tone(t+d,k,l,.055*g,{to:k*1.02,attack:.03,trill:5.5}))},
    'shelf-slip'(t,g){tone(t,520,.5,.13*g,{to:1500,attack:.03,trill:12});puff(t,900,.5,.12*g,{to:2300,q:.8,attack:.05})},
    'shelf-hm'(t,g){throat(t,.42,.20*g,{type:'triangle',pitch:[[0,250],[.5,235],[1,330]],mouth:[[0,420],[1,520]],rough:.04,hold:.7,attack:.05,q:1.3,top:1700})},
    'shelf-bump'(t,g){tone(t,120,.18,.42*g,{to:58,attack:.005});puff(t,300,.16,.3*g,{to:150,q:.6,attack:.005});for(let i=0;i<7;i++)metal(t+.05+i*.045+rnd(0,.02),rnd(1500,2500),.30*g*(1-i*.1),.12)},
    'shelf-broom'(t,g){puff(t,1500,.24,.22*g,{to:2900,q:.7,attack:.07});puff(t+.02,600,.2,.10*g,{to:900,attack:.06})},
    'shelf-home'(t,g,{n=0}){const k=523*Math.pow(2,[0,2,4,7,9,12,14,16][n%8]/12);tone(t,k*.5,.12,.17*g,{to:k,attack:.008});chime(t+.40,k*2,.35,.06*g);tone(t+.40,190,.06,.12*g,{to:140,attack:.004})},
    'shelf-boop'(t,g){tone(t,440,.09,.15*g,{to:300,attack:.004})},
    'shelf-tada'(t,g){[523,659,784,1047].forEach((k,i)=>{chime(t+i*.07,k,.6,.07*g);tone(t+i*.07,k,.2,.04*g,{type:'triangle',attack:.012})})}
  }
};

// ---- Models. Each stands on y 0 where it stands on the shelf. All of them together have about three thousand
// triangles: they are drawn all the time.
const P={cup:0,spoon:1,lid:2,flour:3,plate:4,cookie:5,jug:10,puddle:11,pot:12,jar:13,heap:14,broom:15,crumbs:16};
const enamel=0xffc34d,blue=0x3f7fb5,white=0xfffaf0,silver=0xc3ccd4,shade=0x8f9ba8,sage=0x86ad92,sageDark=0x5f8a70,coral=0xee6a55,doughs=[0xe0a058,0xe8b06a,0xd99650];
function models(){
  const kept={},shared=(k,f)=>kept[k]||(kept[k]=f()),paint={};
  const put=(g,c,geo,x,y,z,sx=1,sy=sx,sz=sx)=>{const m=new T.Mesh(geo,paint[c]||(paint[c]=new T.MeshLambertMaterial({color:c})));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
  // A wall without lids from y0 to y1, a round face up or down, a small ball, a bead, half a ball.
  const tube=(g,c,y0,r0,y1,r1,n=14)=>put(g,c,new T.CylinderGeometry(r1,r0,y1-y0,n,1,true),0,(y0+y1)/2,0);
  const face=(g,c,y,r,n=14,down=false)=>put(g,c,shared('f'+n+down,()=>new T.CircleGeometry(1,n).rotateX(down?half:-half)),0,y,0,r,1,r);
  const lump=(g,c,x,y,z,rx,ry=rx,rz=rx,n=7)=>put(g,c,shared('l'+n,()=>new T.SphereGeometry(1,n,n>7?5:4)),x,y,z,rx,ry,rz);
  const bead=(g,c,x,y,z,rx,ry=rx,rz=rx)=>put(g,c,shared('b',()=>new T.OctahedronGeometry(1,0)),x,y,z,rx,ry,rz);
  const dome=(g,c,x,z,r,h)=>put(g,c,shared('d',()=>new T.SphereGeometry(1,8,3,0,PI*2,0,half)),x,0,z,r,h,r);
  const block=(g,c,x,y,z,w,h,d)=>put(g,c,shared('x',()=>new T.BoxGeometry(1,1,1)),x,y,z,w,h,d);
  const stick=(g,c,a,b,r,n=6)=>{const s=new T.Vector3(...a),v=new T.Vector3(...b).sub(s),l=v.length();s.addScaledVector(v,.5);const m=put(g,c,shared('s'+n,()=>new T.CylinderGeometry(1,1,1,n)),s.x,s.y,s.z,r,l,r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m};
  const grip=(g,c,x,y,z,r,t,sy=1)=>{const m=put(g,c,new T.TorusGeometry(r,t,4,8,PI*1.16),x,y,z,1,sy,1);m.rotation.set(0,0,-PI*.58);return m};
  const list=[
    // An enamel mug: it does not break, it rings.
    g=>{tube(g,enamel,0,.044,.094,.050);tube(g,blue,.094,.0515,.102,.0515);face(g,0x7a5038,.090,.047);tube(g,white,.102,.0505,.088,.0465);face(g,white,.0005,.044,14,true);grip(g,enamel,.047,.050,0,.027,.0075);
      for(let i=0;i<5;i++){const a=i*1.257+.9,m=put(g,white,shared('dot',()=>new T.CircleGeometry(1,7)),.0492*sin(a),.052+.012*(i%2),.0492*cos(a),.0105);m.rotation.y=a}},
    g=>{lump(g,silver,-.065,.009,0,.036,.009,.024,8);face(g,0xe9eef2,.0145,.022,8).position.x=-.065;stick(g,silver,[-.032,.009,0],[.105,.013,0],.0058,5);bead(g,silver,.108,.013,0,.016,.007,.010)},
    g=>{face(g,shade,.0005,.136,20,true);tube(g,shade,0,.136,.012,.139,20);tube(g,sage,.012,.137,.031,.088,20);tube(g,0xb9d3bf,.031,.088,.037,.040,16);tube(g,coral,.034,.012,.048,.013,7);lump(g,coral,0,.058,0,.025,.017,.025,8)},
    // A paper bag with an ear of wheat on it.
    g=>{box(g,0xf3e2c0,0,.078,0,.118,.156,.128,.016);block(g,0xe9d3a8,0,.164,0,.120,.024,.050);block(g,0xf8ecd2,0,.178,0,.116,.012,.032);block(g,coral,0,.026,0,.121,.011,.131);
      for(const s of [-1,1]){const w=group(g,s*.0605,.082,0,s*half);stick(w,0xc98a2e,[0,-.046,0],[0,.040,0],.0032,3);for(let i=0;i<4;i++)for(const k of [-1,1])bead(w,0xe3a53a,k*.015,-.012+i*.018,.001,.014,.009,.004).rotation.z=k*.9;bead(w,0xe3a53a,0,.056,.001,.009,.017,.004)}},
    g=>{tube(g,0xfbf2dc,0,.072,.018,.118,20);face(g,0xf3e8cf,.0005,.072,16,true);face(g,0xfffaf1,.0165,.116,20);put(g,0x6fa3c4,new T.RingGeometry(.103,.1165,20).rotateX(-half),0,.0172,0);tube(g,0xfffaf1,.0165,.117,.019,.1185,20)}
  ];
  for(let k=0;k<5;k++)list.push(g=>{tube(g,doughs[k%3],0,.036,.017,.037,10);face(g,doughs[k%3],.017,.037,10);face(g,0xb9793c,0,.036,10,true);for(let i=0;i<5;i++){const a=i*2.4+k,r=.008+.021*((i*.37)%1);const m=put(g,0x5e3a26,shared('chip',()=>new T.CircleGeometry(1,5).rotateX(-half)),r*sin(a),.0180,r*cos(a),.0068);m.rotation.y=i}});
  list.push(
    // A jug of milk, with a cow's spots.
    g=>{tube(g,white,0,.046,.060,.056);tube(g,white,.060,.056,.092,.056);tube(g,white,.092,.056,.148,.038);tube(g,white,.148,.038,.172,.046);tube(g,blue,.170,.0465,.176,.0475);face(g,0xfffef8,.168,.044);face(g,0xf0e8d8,.0005,.046,14,true);lump(g,white,-.044,.166,0,.018,.010,.016);grip(g,white,.052,.102,0,.036,.008,1.25);
      for(const [a,y,r] of [[.3,.055,.022],[2.0,.080,.019],[3.6,.045,.024],[4.9,.085,.016]])lump(g,0x4f4a55,.0510*sin(a),y,.0510*cos(a),r,r*.85,.007).rotation.y=a},
    // Round and with a few arms, as milk runs.
    g=>{for(const [x,z,a,b] of [[0,0,.62,.55],[.46,.16,.34,.26],[-.40,.30,.32,.30],[-.34,-.34,.30,.26],[.28,-.42,.28,.24],[.70,.34,.13,.12],[-.10,.66,.12,.11]])put(g,0xfffdf4,shared('f14false',()=>new T.CircleGeometry(1,14).rotateX(-half)),x,.0004*(1+list.length%2),z,a,1,b)},
    // The pot: hollow, so that a head fits in.
    g=>{tube(g,sage,.006,.128,.156,.137,20);tube(g,sageDark,0,.120,.006,.128,20);face(g,sageDark,.0005,.121,20,true);face(g,0x55695f,.010,.123,20);
      const inner=new T.CylinderGeometry(.131,.122,.146,20,1,true),i=inner.index.array,n=inner.attributes.normal;for(let k=0;k<i.length;k+=3){const a=i[k];i[k]=i[k+1];i[k+1]=a}for(let k=0;k<n.count;k++)n.setXYZ(k,-n.getX(k),-n.getY(k),-n.getZ(k));put(g,0x4a5d55,inner,0,.083,0);
      put(g,sageDark,new T.RingGeometry(.130,.1405,20).rotateX(-half),0,.157,0);tube(g,sageDark,.150,.1405,.157,.1405,20);tube(g,0xb9d3bf,.057,.1325,.064,.1330,20);
      for(const s of [-1,1]){stick(g,sageDark,[-.028,.122,s*.130],[-.030,.126,s*.170],.008,5);stick(g,sageDark,[.028,.122,s*.130],[.030,.126,s*.170],.008,5);stick(g,sageDark,[-.037,.126,s*.170],[.037,.126,s*.170],.010,6)}},
    g=>{tube(g,0xb9dbd6,0,.050,.024,.053,14);face(g,0xa7cdc7,.0005,.050,14,true);tube(g,0x8fc24e,.024,.0505,.120,.0505,14);for(let i=0;i<13;i++){const a=i*2.4;bead(g,i%3?0xa6d862:0x77ad3a,.0475*sin(a),.032+.0064*i,.0475*cos(a),.0145)}tube(g,0xcfe8e4,.120,.052,.134,.044,14);tube(g,coral,.132,.048,.156,.047,14);face(g,0xf48a76,.156,.047)},
    g=>{for(const [x,z,r,h] of [[0,0,.80,.30],[.42,.20,.44,.15],[-.38,.32,.42,.17],[-.24,-.44,.40,.14],[.34,-.38,.36,.12]])dome(g,0xfffdf8,x,z,r,h)},
    // The broom. Bristles at the bottom, the handle goes up.
    g=>{for(let i=0;i<7;i++)stick(g,i%2?0xe5b24c:0xf0c463,[(i-3)*.036,.0,(i%2-.5)*.022],[(i-3)*.020,.150,0],.017,5);block(g,0xe5b24c,0,.080,0,.19,.10,.036);block(g,coral,0,.158,0,.150,.036,.050);block(g,0xffe2a0,0,.106,0,.196,.010,.042);stick(g,0xd9a066,[0,.165,0],[0,.90,0],.0125,7);lump(g,coral,0,.905,0,.019,.022,.019)},
    g=>{for(let i=0;i<9;i++){const a=i*2.4,r=.35+.6*((i*.61)%1);bead(g,0xe0a864,r*sin(a),.008,r*cos(a),.05+.04*(i%3),.03,.05)}}
  );
  return list
}

// Soft white balls that burst, spread and sink. `size` in metres.
function cloud(scene,most){
  const pos=new Float32Array(most*3),look=new Float32Array(most*2),g=new T.BufferGeometry(),bits=Array.from({length:most},()=>({t:9,T:1,x:0,y:0,z:0,u:0,v:0,w:0,s:.1}));
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('look',new T.BufferAttribute(look,2).setUsage(T.DynamicDrawUsage));
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tall:{value:700}},
    vertexShader:'attribute vec2 look;uniform float tall;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);a=look.y;gl_PointSize=min(420.,look.x*tall*projectionMatrix[1][1]/max(.05,-p.z));gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying float a;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float s=smoothstep(1.,.25,r)*a;if(s<.01)discard;gl_FragColor=vec4(vec3(1.,.985,.95)*(.93+.07*(1.-q.y*2.)),s);}'});
  const mesh=new T.Points(g,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=20;mesh.name='Shelf cloud';scene.add(mesh);let next=0;
  return {mesh,
    puff(x,y,z,n,far,size,up=.5,T0=1.7){for(let i=0;i<n;i++){const b=bits[next=(next+1)%most],a=i*2.4+random(),r=far*(.25+.75*random());b.t=-.04*random();b.T=T0*(.6+.6*random());b.x=x+sin(a)*.04;b.y=y+.03*random();b.z=z+cos(a)*.04;b.u=sin(a)*r*2.6;b.w=cos(a)*r*2.6;b.v=up*(.3+1.3*random());b.s=size*(.6+.7*random())}},
    update(dt,height){
      let live=false;mat.uniforms.tall.value=height*.5;
      for(let i=0;i<most;i++){const b=bits[i];b.t+=dt;const u=b.t/b.T;if(u<0||u>=1){look[i*2]=look[i*2+1]=0;continue}live=true;const e=1-exp(-b.t*3.2);
        pos[i*3]=b.x+b.u*e/3.2*1.1;pos[i*3+1]=max(.05,b.y+b.v*e/3.2-.10*b.t*b.t);pos[i*3+2]=b.z+b.w*e/3.2*1.1;look[i*2]=b.s*(.35+1.2*e);look[i*2+1]=.80*Math.pow(1-u,2.4)*min(1,b.t*24)}
      if(live||mesh.visible){g.attributes.position.needsUpdate=g.attributes.look.needsUpdate=true}mesh.visible=live
    },
    clear(){for(const b of bits)b.t=9;mesh.visible=false},dispose(){g.dispose();mat.dispose()}}
}

// Flour in a coat: every hair is white, the eyes, the nose and the collar are what they were. The colours of the
// corners are put aside and come back; no program and no draw call more.
function flouring(model){
  const coats=[],cloths=[];let k=0;
  model.root.traverse(m=>{
    if(!m.isMesh)return;for(let o=m;o&&o!==model.root;o=o.parent)if(o.name==='Eyes'||o.name==='Collar')return;
    if(m.material.isShaderMaterial&&m.geometry.attributes.color&&m.geometry.attributes.uv)coats.push({c:m.geometry.attributes.color,uv:m.geometry.attributes.uv,was:null});
    else if(m.material.emissive&&cloths.indexOf(m.material)<0)cloths.push(m.material)
  });
  return {get k(){return k},set(v){
    v=round(clamp(v)*6)/6;if(v===k)return;
    for(const q of coats){
      const a=q.c.array,n=q.c.normalized?255:1;if(!q.was)q.was=a.slice();const was=q.was,s=q.c.itemSize;
      for(let i=0,j=0;j<q.c.count;j++,i+=s){if(q.uv.getX(j)<0)continue;const w=v*(.86+.14*((j*7)%5)/4);a[i]=was[i]+(n*.98-was[i])*w;a[i+1]=was[i+1]+(n*.965-was[i+1])*w;a[i+2]=was[i+2]+(n*.93-was[i+2])*w}
      q.c.needsUpdate=true
    }
    for(const m of cloths)m.emissive.setRGB(.50*v,.49*v,.47*v);
    k=v
  }}
}

export function shelfParts({models:cast,scene,lightDevice,reduced,decor,loose,world,tools}){
  const set=pieces(scene,models(),'Kitchen things',tools.seen),puffs=cloud(scene,lightDevice?34:56),room=decor('kitchen');
  // What the kitchen has baked in at these places: the pan, the plate with the mug, one of the jars. Mine stand there now.
  const pan=loose('kitchen',[1.30,.9225,-1.10],[1.63,1.16,-.60]),tea=loose('kitchen',[-.96,.7815,-.91],[-.44,.92,-.62]),jar=loose('kitchen',[1.59,1.9725,.38],[1.78,2.24,.55]);
  const many=lightDevice?22:34,peas=new T.InstancedMesh(new T.SphereGeometry(.0125,lightDevice?5:7,lightDevice?4:5),new T.MeshLambertMaterial({color:0x8ccb45}),many);
  peas.name='Shelf peas';peas.frustumCulled=false;peas.visible=false;peas.castShadow=false;scene.add(peas);
  const coats={},M=new T.Matrix4(),N=new T.Matrix4(),V=new T.Vector3(),U=new T.Vector3(),W=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),ONE=new T.Vector3(1,1,1),UP=new T.Vector3(0,1,0),X=new T.Vector3(),Z=new T.Vector3();
  let on=false,time=0,lidTurns=0,lidWas=0,scrape=0,swish=0,broomAt=null,homes=0,hushed=0;
  function swap(mine){if(mine===on)return;on=mine;set.mesh.visible=mine;if(mine){pan.makeTranslation(0,-.34,0);tea.makeScale(0,0,0);jar.makeScale(0,0,0)}else{pan.identity();tea.identity();jar.identity()}}

  // ---- On a head, on a nose, between two hands. Lili's body is put into its place only after this, so it is reckoned.
  function bone(h,w){
    const m=cast[h],b=w.body(h);if(!m||!b)return null;fresh(m);const head=joint(m,'Head');if(!head)return null;
    if(h==='dog'){M.copy(m.root.matrixWorld).invert();N.compose(V.set(b.x,b.y,b.z),Q.setFromEuler(E.set(0,b.heading,0)),ONE);M.premultiply(N);return {m,b,fix:M,head}}
    return {m,b,fix:null,head}
  }
  const spot=(q,o)=>{V.setFromMatrixPosition(o.matrixWorld);if(q.fix)V.applyMatrix4(q.fix);return V};
  const crowns={girl:[0,.105,-.012,1.24],dog:[0,.075,.012,1.02],cat:[0,.035,.012,.80],red:[0,.035,.012,.80]};
  function wear(i,s,w,m){
    const q=bone(s.who,w);if(!q)return false;const h=s.who,t=s.t;
    N.copy(q.head.matrixWorld);if(q.fix)N.premultiply(q.fix);
    if(s.mode==='helm'){
      // Upside down over the ears, down to the eyes, a little askew.
      const [x,y,z,k]=crowns[h],jump=.10*max(0,1-t*5);M.compose(U.set(x,y+.075*k+jump,z),Q.setFromEuler(E.set(PI+.10,.5,.09+.05*sin(time*2)*(t<1?3:1))),W.set(k,k,k));m.multiplyMatrices(N,M);return true
    }
    if(s.mode==='nose'){
      if(h==='dog')M.compose(U.set(0,-.030,.285),Q.setFromEuler(E.set(-half-.05,0,0)),W.set(.92,.92,.92));
      else M.compose(U.set(.02,h==='girl'?.245:.175,-.01),Q.setFromEuler(E.set(PI,.4,.14)),W.set(1,1,1));
      m.multiplyMatrices(N,M);return true
    }
    // Caught: before the breast, for all to see.
    const p=q.m.points,o=h==='girl'?p.palm:null,n=things[i];
    if(o){U.copy(spot(q,o[0]));V.copy(spot(q,o[1])).add(U).multiplyScalar(.5);U.copy(V);U.y-=i===POT||i===FLOUR||i===MILK||i===PEAS?.07:.02;U.x+=sin(q.b.heading)*.02;U.z+=cos(q.b.heading)*.02}
    else{U.copy(spot(q,h==='dog'?p.nose:p.paw||p.nose));U.y-=n.h*.45;U.x+=sin(q.b.heading)*(h==='dog'?.05:n.r*.6);U.z+=cos(q.b.heading)*(h==='dog'?.05:n.r*.6)}
    place(m,U.x,U.y,U.z,q.b.heading+half,0,.08*sin(time*9));return true
  }

  // ---- Where each of them is just now
  const lying=[0,0,0,0,0,0,0,0];
  function thing(i,g,w,dt){
    const s=g.now[i],n=things[i],p=g.here(i),m=set.at([P.cup,P.spoon,P.lid,P.flour,P.plate,P.jug,P.pot,P.jar][i]),x=p.x,y=p.y,z=p.z;
    if(s.kind===WORN&&s.who&&wear(i,s,w,m)){extra(i,g,s,x,y,z,w);return}
    let ry=0,rx=0,rz=0,yy=y;
    if(s.kind===HOME){
      const pushed=heroes.some(h=>g.up[h]&&g.up[h].i===i&&g.up[h].press),edge=go(s.p,green[0]-.08,1),shake=pushed?1:max(0,1-(time-lying[i])*1.4);if(pushed)lying[i]=time;
      // Over the edge it leans, and trembles.
      const lean=edge*(.10+.24*edge)+edge*shake*.07*sin(time*17);rz=-n.dx*lean;ry=(pushed?.05*sin(time*26):0)+(i===SPOON?.25:0);yy=y+abs(lean)*n.r*.25;
      if(s.from&&s.t<.62)ry+=(1-s.t/.62)*7
    }else if(s.kind===FALL){
      const u=max(0,s.t-(s.c>=10?.34:.14)),still=min(1,s.t/.3);rz=-n.dx*(.34*still+(i===LID||i===POT?PI:i===COOKIES?.6:i===FLOUR?2.2:2.6)*min(1,u/.55));rx=(i===SPOON?9:i===LID?2:.6)*u
    }else{
      // On the floor: some lie on their side, the lid goes round and round and sings.
      const t=s.t,roll=s.glide?clamp(t/(s.glide+.45)):1,back=1-(1-roll)*(1-roll),a=s.x*7+s.z*5;
      if(i===CUP||i===MILK||i===PEAS){const r=i===CUP?.049:i===MILK?.054:.050;rz=half;ry=a+back*(i===CUP?4.2:1.6);yy=y+r}
      else if(i===FLOUR){rz=half*.96;ry=a+back*.8;yy=y+.062}
      else if(i===SPOON){ry=a+back*9;yy=y+.10*max(0,sin(t*17))*exp(-t*5.5)}
      else if(i===POT){rz=PI;ry=a+back*2;yy=y+.160;rx=.16*sin(t*24)*exp(-t*3)}
      else if(i===COOKIES){ry=a}
      else if(i===LID){
        const T0=5.2,sung=s.c?0:clamp(1-t/T0),th=s.c?.02:1.05*Math.pow(sung,.75),turns=7*t+20*t*t*t/(3*T0*T0);
        ry=turns;rx=th;yy=y+sin(th)*.139;
        if(!s.c&&t<T0){const k=Math.floor(turns/PI);if(k!==lidWas){lidWas=k;tools.play('shelf-lid',{x,z},.75,{n:min(9,Math.floor(t/T0*10))})}}
        else if(!s.c&&lidWas>=0&&t<T0+.4){lidWas=-1;tools.play('shelf-hush',{x,z},.45)}
      }
    }
    place(m,x,yy,z,ry,rx,rz);extra(i,g,s,x,y,z,w)
  }
  // What belongs to it: five cookies, a puddle, a heap, thirty peas.
  function extra(i,g,s,x,y,z,w){
    if(i===COOKIES){
      for(let k=0;k<5;k++){
        const m=set.at(P.cookie+k),a=k*1.257+.6,left=s.kind!==FLOOR||s.c>>k&1;if(!left){m.makeScale(0,0,0);continue}
        // On the plate they lie on each other, on the floor all about.
        let px=x+(k<4?.045*sin(k*1.571+.4):0),pz=z+(k<4?.045*cos(k*1.571+.4):0),py=y+.019+(k<4?.004*(k%2):.021),far=0;
        if(s.kind===FALL)far=.5*max(0,s.t-.3);else if(s.kind===FLOOR)far=min(1,.35+s.t*2);
        if(far){const r=(.15+.045*((k*2)%3))*min(1,far);px=x+sin(a)*r;pz=z+cos(a)*r;py=s.kind===FLOOR?y+.05*max(0,sin(s.t*9+k))*exp(-s.t*4):y+.05+.06*far*(k%3)}
        px=min(px,5.60);place(m,px,py,pz,k*1.3,s.kind===FALL?k+s.t*8:.06*(k%2),0)
      }
      const c=set.at(P.crumbs);if(s.kind===FLOOR&&s.c<31)place(c,x,.0145,z,.4,0,0,.14,.14,.14);else c.makeScale(0,0,0)
    }else if(i===MILK){
      const m=set.at(P.puddle),a=s.x*7+s.z*5+.9;if(s.kind===FLOOR&&s.c>0){const k=(.13+.055*s.c)*go(s.t,-.05,.7);place(m,s.x-cos(a)*.2,.0165,s.z+sin(a)*.2,a,0,0,k,1,k)}else m.makeScale(0,0,0)
    }else if(i===FLOUR){
      const m=set.at(P.heap);if(s.kind===FLOOR){const k=(.11+.045*s.c)*go(s.t,0,.4),a=s.x*7+s.z*5;place(m,s.x-cos(a)*.17,.014,s.z+sin(a)*.17,a,0,0,k,k,k)}else m.makeScale(0,0,0)
    }else if(i===PEAS){
      const lie=s.kind===FLOOR,home=s.kind===HOME&&s.from&&s.t<.5&&s.hop;peas.visible=on&&(lie||home&&peas.visible);if(!peas.visible)return;
      if(lie&&s.t>3&&peas.userData.at===s.ord)return;peas.userData.at=lie&&s.t>3?s.ord:-1;
      const t=lie?s.t:9,cx=lie?s.x:s.from.x,cz=lie?s.z:s.from.z,k=home?1-s.t/.5:1;
      for(let j=0;j<many;j++){
        const a=j*2.4+.7,r=(.09+.50*Math.pow(((j*.618)%1),.7))*(1-exp(-t*(1.6+(j%5)*.35))),h=.16*abs(sin(t*(8+j%4)))*exp(-t*(2.6+.3*(j%3)));let px=cx+sin(a)*r,pz=cz+cos(a)*r;px=min(5.605,px);
        N.makeTranslation(px+(x-px)*(1-k),.030+h+(1-k)*y,pz+(z-pz)*(1-k));peas.setMatrixAt(j,N)
      }
      peas.instanceMatrix.needsUpdate=true
    }
  }

  // ---- The broom: in its corner, in her hands, or on its own way
  const stick={x:corner.x,y:.02,z:corner.z,tx:2.70,ty:.92,tz:-1.46,turn:half};
  function sweeper(g,w,dt){
    const h=heroes.filter(h=>g.sweep[h]&&w.body(h))[0],a=g.wand();let k=1-exp(-dt*11),x=corner.x,z=corner.z,y=.02,tx=2.705,ty=.90,tz=corner.z-.03,turn=half;
    if(h){
      const b=w.body(h),t=g.sweep[h].t,s=.17*sin(t*6.2),c=cos(b.heading),n=sin(b.heading);k=1-exp(-dt*22);
      x=b.x+n*.46+c*s;z=b.z+c*.46-n*s;y=.022+.02*abs(cos(t*6.2));tx=b.x+n*.20+c*.05;ty=.96;tz=b.z+c*.20-n*.05;turn=b.heading;
      if((swish-=dt)<=0){swish=.5;tools.play('shelf-broom',{x,z},.8);puffs.puff(x,.05,z,2,.25,.12,.25,.7)}
    }else if(a){
      // By itself, with little hops, and at each thing it bends down and brushes.
      const work=go(a.t,.45,.6)*(1-go(a.t,1.1,1.3)),s=.13*sin(time*15)*work;x=a.x+s;z=a.z+.16;y=.02+.10*abs(sin(time*9))*(1-work);tx=x-s*1.9+.10*sin(time*6);tz=z+.20-.12*work;ty=y+.88;turn=.25*sin(time*7);k=1-exp(-dt*(a.t<.2?5:8));
      if((swish-=dt)<=0){swish=.24;tools.play(work>.5?'shelf-broom':'shelf-boop',{x,z},.55);if(work>.5)puffs.puff(x,.05,z,2,.25,.10,.25,.6)}
    }else if(hypot(stick.x-x,stick.z-z)>.05)y=.02+.12*abs(sin(time*9));
    for(const [n,v] of [['x',x],['y',y],['z',z],['tx',tx],['ty',ty],['tz',tz]])stick[n]+=(v-stick[n])*k;stick.turn+=atan2(sin(turn-stick.turn),cos(turn-stick.turn))*k;
    UP.set(stick.tx-stick.x,stick.ty-stick.y,stick.tz-stick.z).normalize();X.set(cos(stick.turn),0,-sin(stick.turn));Z.crossVectors(X,UP).normalize();X.crossVectors(UP,Z);
    const m=set.at(P.broom);m.makeBasis(X,UP,Z);m.setPosition(stick.x,stick.y,stick.z)
  }

  function update(dt,t,g,w,camera){
    if(!g||!g.now)return;time=t;swap(true);
    // As long as nobody sees the kitchen nothing of it is drawn.
    set.mesh.visible=room.visible;g.live.wide=camera.aspect>1;
    for(let i=0;i<things.length;i++)thing(i,g,w,dt);
    if(!room.visible)peas.visible=false;
    sweeper(g,w,dt);
    // The scraping, and the ticking when it stands on the very edge.
    let i=-1,s=null;for(const h of heroes)if(g.up[h]&&g.up[h].press&&g.now[g.up[h].i].kind===HOME&&!(h==='dog'&&things[g.up[h].i].place==='shelf')){i=g.up[h].i;s=g.now[i]}
    if(s&&(scrape-=dt)<=0){scrape=s.p>green[0]?.11:.17;tools.play(s.p>green[0]?'shelf-tick':'shelf-scrape',things[i],.8,{n:round(s.p*9)})}
    for(const h of heroes){
      const b=w.body(h),q=g.ghost[h],dust=b&&b.fun&&b.fun.dust;
      if(!q&&!dust&&!coats[h])continue;const m=cast[h];if(!m)continue;
      if(dust&&!coats[h]&&!reduced)puffs.puff(b.x,b.y+.48,b.z,2,.32,.21,.18,1.3);
      const c=coats[h]||(coats[h]=flouring(m)),want=dust||q&&b?1:0;c.v=(c.v||0)+clamp(want-(c.v||0),-dt*2.2,dt*9);c.set(c.v);
      // A white breath behind him as he runs.
      if(q&&b&&b.pace>1&&!reduced&&(q.puff=(q.puff||0)-dt)<=0){q.puff=.16;puffs.puff(b.x-sin(b.heading)*.12,b.y+.16,b.z-cos(b.heading)*.12,1,.10,.13,.12,.8)}
      if(!want&&!c.v)delete coats[h]
    }
    puffs.update(dt,world.renderer.domElement.height)
  }
  const voice=h=>({voice:max(0,heroes.indexOf(h))}),named=[['shelf-cup',1],['shelf-spoon',1],['shelf-pot',.55],['shelf-pouf',1],['shelf-cookies',1],['shelf-milk',1],['shelf-pot',1],['shelf-peas',1]];
  function event(what,d,k){
    if(what==='press')k.play('shelf-boop',d,.5);
    else if(what==='stop')k.play('shelf-tick',d,.6);
    else if(what==='leap')k.play('boing',d,.5);
    else if(what==='down')k.play('thump',d,.6);
    else if(what==='turn')k.play('pads',d,.5);
    else if(what==='edge')k.play('shelf-tick',d,.4);
    else if(what==='drop')k.play('shelf-drop',d,.9);
    else if(what==='bump'){k.play('shelf-bump',d,1);if(d.good)k.burst('stars',5.55,1.35,d.z,.6)}
    else if(what==='bong'){k.play('shelf-pot',d,1,{n:1});k.burst('stars',d.x,d.y+(d.h==='girl'?1.45:.75),d.z,.8)}
    else if(what==='land'){
      const q=named[d.i];
      if(d.caught){k.play('shelf-tada',d,.8);k.burst('stars',d.x,d.y+.12,d.z,.8);if(d.i!==FLOUR)return}
      if(d.h&&d.i!==FLOUR&&d.i!==MILK){k.play(d.i===POT?'shelf-pot':'shelf-hush',d,.8,{n:1});k.burst('stars',d.x,d.y+.1,d.z,.7)}
      if(!(d.i===POT&&d.h))k.play(q[0],d,q[1]);
      if(d.i===FLOUR){k.play('shelf-bag',d,.8);puffs.puff(d.x,max(.12,d.y),d.z,lightDevice?22:38,.62,.62,.75,2.5)}
      else if(d.i===MILK)k.burst('drops',d.x,d.y+.08,d.z,1);
      else if(d.neat&&!d.h)k.burst('stars',d.x,.14,d.z,.5);
      else k.burst('puffs',d.x,.05,d.z,.5);
      if(d.i===LID)lidWas=0
    }
    else if(what==='moved'){if(d.i===LID){lidWas=0;k.play(d.c?'shelf-hush':'shelf-spoon',d,.6)}else if(d.i===CUP||d.i===SPOON)k.play(named[d.i][0],d,.6);else if(d.i===POT)k.play('shelf-pot',d,.4);else if(d.i===FLOUR&&d.was===FLOOR){k.play('shelf-pouf',d,.7);puffs.puff(d.x,.12,d.z,lightDevice?14:22,.42,.48,.55,1.9)}}
    else if(what==='home'){if(d.hop){k.play('shelf-home',d,.8,{n:homes++})}else homes=0}
    else if(what==='worn'){if(d.mode==='helm')k.play('shelf-pot',d,.7,{n:1});else if(d.mode==='nose')k.play('shelf-hush',d,.5)}
    else if(what==='ghost')k.play('fluff',d,.6);
    else if(what==='clean'){const b=d.h;const m=cast[b];if(m){const p=m.root.position;puffs.puff(p.x,p.y+(b==='girl'?.8:.3),p.z,lightDevice?10:18,.45,.40,.35,1.6);k.play('fluff',p,.8)}}
    else if(what==='cue')k.play(d.name,d,d.gain,voice(d.h));
    else if(what==='wand'){if(d.on)k.play('shelf-tada',d,.5);homes=0}
    else if(what==='broom')k.play('whoosh',d,.5);
    else if(what==='peek')k.play('giggle',d,.6,{voice:0});
    else if(what==='hint')k.say(d.n===1?'Держи кнопку: Лили думает, что ты не видишь!':'Лови то, что падает, и подметай!',3.2)
  }
  function clear(){swap(false);peas.visible=false;puffs.clear();set.mesh.visible=false;for(const h in coats){coats[h].set(0);delete coats[h]}}
  return {update,event,clear,dispose(){puffs.dispose();peas.geometry.dispose()}}
}
