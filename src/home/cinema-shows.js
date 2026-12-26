// The nine shows on the nursery wall, see cinema.js: flat pictures on one canvas, a dozen new ones a second. Only a
// 2d context comes in here, no three and no page. Every show has a background, a star (the rules say where it is),
// what happens to the star when it is caught, and a finale with everybody whom one has caught.
//   q {t clock, a seconds since the catch, k how many caught, mood '' | 'taunt' | 'fright' | 'jump', dir, up, side}
export const W=480,H=288;
const {PI,sin,cos,abs,min,max,floor}=Math,tau=PI*2,ink='#2d2438',soft=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},wave=(t,a,b)=>t<=a||t>=b?0:sin(PI*(t-a)/(b-a));
const dice=(a,b=0)=>{const v=sin(a*127.1+b*311.7+7.3)*4375.85;return v-floor(v)};
const oval=(c,x,y,a,b=a,fill,turn=0)=>{c.beginPath();c.ellipse(x,y,abs(a),abs(b),turn,0,tau);if(fill)c.fillStyle=fill;c.fill()};
const poly=(c,fill,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=fill;c.fill()};
const line=(c,color,width,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=color;c.lineWidth=width;c.lineCap=c.lineJoin='round';c.stroke()};
const curve=(c,color,width,x,y,...p)=>{c.beginPath();c.moveTo(x,y);for(let i=0;i<p.length;i+=4)c.quadraticCurveTo(p[i],p[i+1],p[i+2],p[i+3]);c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke()};
const slab=(c,fill,x,y,w,h)=>{c.fillStyle=fill;c.fillRect(x,y,w,h)};
const sky=(c,a,b)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)};
const at=(c,x,y,k,turn,f)=>{c.save();c.translate(x,y);c.rotate(turn||0);if(typeof k==='number')c.scale(k,k);else c.scale(k[0],k[1]);f();c.restore()};
// Two eyes and a mouth, they say most of it. A tease puts out the tongue, a fright opens everything.
function face(c,x,y,r,gap,q,mouth=1){
  const m=q.mood,big=m==='fright'||m==='jump'?1.5:1,look=m==='fright'?0:.35*r*sin(q.t*1.7);
  for(const s of [-1,1]){oval(c,x+s*gap,y,r*big,r*big*1.08,'#fff');if(m==='taunt'&&s>0)curve(c,ink,r*.4,x+gap-r*.7,y,x+gap,y-r*.9,x+gap+r*.7,y);else oval(c,x+s*gap+look,y+r*.1,r*(m==='fright'?.32:.55),r*(m==='fright'?.32:.6),ink)}
  if(!mouth)return;const v=y+r*2.1*mouth;
  if(m==='taunt'){oval(c,x,v,r*1.15,r*.8,ink);oval(c,x+r*.1,v+r*(1.0+.25*sin(q.t*26)),r*.62,r*1.05,'#ff6f8d')}
  else if(m==='fright'||m==='jump')oval(c,x,v+r*.2,r*.55,r*.85,ink);
  else curve(c,ink,r*.42,x-r*.9,v-r*.3,x,v+r*.8,x+r*.9,v-r*.3)
}
const twinkle=(c,x,y,r,color='#ffe27a')=>{c.fillStyle=color;c.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,k=i%2?r*.36:r;c.lineTo(x+sin(a)*k,y-cos(a)*k)}c.closePath();c.fill()};
const pow=(c,x,y,a,color='#fff')=>{for(let i=0;i<9;i++){const w=i*tau/9+.3,r=16+soft(a*2.4)*46,e=max(0,1-a*1.5);if(e>0)line(c,color,6*e,x+cos(w)*r*.62,y+sin(w)*r*.62,x+cos(w)*r,y+sin(w)*r)}};
export function print(c,x,y,r,fill){oval(c,x,y+r*.32,r*.62,r*.50,fill);for(const [a,b] of [[-.72,-.18],[-.27,-.62],[.27,-.62],[.72,-.18]])oval(c,x+a*r,y+b*r,r*.24,r*.29,fill)}

// ---- The four of them as cut-out figures: `p` runs with their legs, `m` lifts the arms
const legs=(c,x,y,w,h,p,col)=>{for(const [i,s] of [[0,-1],[1,-.72],[2,.72],[3,1]])line(c,col,w*.17,x+s*w*.42,y,x+s*w*.42+sin(p+i*2.2)*w*.24,y+h)};
export function dog(c,x,y,k,p=0,col='#4a5063',light='#dfe5ee',helmet=0){at(c,x,y,k,0,()=>{
  legs(c,0,8,62,24,p,col);oval(c,0,0,34,17,col);curve(c,col,9,-30,-4,-46,-14,-44+5*sin(p*1.3),-30);oval(c,-44+5*sin(p*1.3),-31,8,8,col);
  oval(c,32,-20,17,16,col);oval(c,28,-33,15,11,light);oval(c,46,-14,11,7,col);oval(c,55,-16,4,3.5,ink);oval(c,19,-14,6.500,14,col,.3+.2*sin(p));oval(c,37,-21,4.500,5,'#fff');oval(c,38.5,-20.5,2.500,3,ink);
  if(helmet){c.globalAlpha=.32;oval(c,35,-22,30,28,'#dffcff');c.globalAlpha=1;c.strokeStyle='#ffc94a';c.lineWidth=4;c.beginPath();c.arc(35,-22,30,0,tau);c.stroke();slab(c,'#ffc94a',18,4,34,7)}})}
export function cat(c,x,y,k,p=0,col='#9aa3b5',belly='#eef1f6'){at(c,x,y,k,0,()=>{
  legs(c,0,6,48,22,p,col);oval(c,0,0,27,13,col);curve(c,col,7,-24,-3,-42,-10,-36,-32+4*sin(p),-28,-46,-22,-40);oval(c,2,6,17,6,belly);
  oval(c,27,-15,15,13.500,col);poly(c,col,14,-20,15,-37,26,-27);poly(c,col,28,-27,38,-37,40,-19);oval(c,33,-10,7,5,belly);oval(c,24,-17,3.600,4.500,'#fff');oval(c,34,-17,3.600,4.500,'#fff');oval(c,25,-16.500,2,3.500,ink);oval(c,35,-16.500,2,3.500,ink);oval(c,34,-12,2.200,1.600,'#ef7f8f')})}
export function girl(c,x,y,k,p=0,m=0,coat='#ff7f9f'){at(c,x,y,k,0,()=>{
  for(const s of [-1,1])line(c,'#59648c',9,s*6,14,s*6+sin(p+(s>0?PI:0))*13,40);poly(c,coat,-11,-20,11,-20,20,18,-20,18);
  for(const s of [-1,1])line(c,coat,8,s*10,-14,s*24,-14+(m?-26*m:14)+sin(p+(s>0?0:PI))*7);oval(c,0,-38,18,18,'#8d6a49');oval(c,3,-35,14,14,'#ffdcc3');poly(c,'#8d6a49',-16,-42,4,-52,17,-42,10,-46,-6,-44);for(const s of [-1,1])oval(c,s*5+5,-36,2.300,3,ink);curve(c,'#d85f70',2.600,2,-28,6,-24,11,-28);oval(c,-17,-26,6,11,'#8d6a49',.3)})}

// ---- 0 Fish. Caught, it blows itself up and whizzes off like a balloon.
const fishes=['#ff9640','#ff6f91','#ffd23f','#9b7bff','#57d08a'];
function fish(c,x,y,k,col,q,dir=1){at(c,x,y,[k*dir,k],.10*sin(q.t*5),()=>{const f=sin(q.t*14)*8;poly(c,col,-26,0,-50,-20+f,-44,0,-50,20+f);oval(c,0,0,34,23,col);poly(c,col,-8,-18,8,-34,14,-16);for(const u of [-12,4])line(c,'#fff',6,u,-18+abs(u)*.2,u,18-abs(u)*.2)});at(c,x,y,1,0,()=>face(c,dir*17*k,-5*k,7*k,8*k,q,1))}
function puffer(c,x,y,k,col,q){for(let i=0;i<14;i++){const a=i*tau/14+q.t;line(c,col,5*k,x+cos(a)*30*k,y+sin(a)*30*k,x+cos(a)*43*k,y+sin(a)*43*k)}oval(c,x,y,34*k,33*k,col);oval(c,x,y+12*k,22*k,16*k,'#fff6df');at(c,x,y,1,0,()=>face(c,0,-8*k,9*k,13*k,q,1))}
const sea=(c,t,a='#39c3d6',b='#0e5f94')=>{sky(c,a,b);c.globalAlpha=.16;for(let i=0;i<5;i++)poly(c,'#fff',60+i*95+20*sin(t*.5+i),0,96+i*95+20*sin(t*.5+i),0,40+i*95+44*sin(t*.4+i),H,-20+i*95+44*sin(t*.4+i),H);c.globalAlpha=1;
  slab(c,'#f0d48c',0,262,W,30);for(let i=0;i<9;i++)oval(c,i*62,264,40,9+4*dice(i),'#f0d48c');for(let i=0;i<7;i++){const x=24+i*74+12*dice(i,3),h=54+50*dice(i,1);curve(c,i%2?'#2f9a63':'#e2607e',9,x,268,x-16*sin(t*1.3+i),268-h*.5,x+18*sin(t*1.3+i),268-h)}
  c.fillStyle='#e6fbff';for(let i=0;i<12;i++){const y=H-((t*34+i*61)%(H+20));c.globalAlpha=.55;c.beginPath();c.arc(30+i*39+8*sin(t*2+i),y,2.500+4*dice(i),0,tau);c.fill()}c.globalAlpha=1};

const mousy='#a3a0b5';
function mouse(c,x,y,k,q,dir=1,p=0,hat=0){at(c,x,y,[k*dir,k],0,()=>{curve(c,'#f0a0b0',5,-24,4,-46,10,-52,-10+6*sin(q.t*7));for(const s of [-1,1])oval(c,s*11+sin(p+(s>0?PI:0))*7,20,8,5,'#f0a0b0');oval(c,0,4,28,19,mousy);oval(c,24,-6,17,15,mousy);oval(c,12,-24,13,13,mousy);oval(c,33,-24,13,13,mousy);oval(c,12,-24,8,8,'#f3b6c2');oval(c,33,-24,8,8,'#f3b6c2');oval(c,41,-2,4,4,'#ef7f8f');if(hat){poly(c,'#ffd23f',4,-28,46,-30,26,-56);oval(c,20,-38,3.500,3.500,'#e0a020');oval(c,31,-35,2.500,2.500,'#e0a020')}});face(c,x+dir*26*k,y-9*k,5.500*k,6.500*k,q,1)}
const cheese=(c,x,y,k)=>{poly(c,'#ffd23f',x-30*k,y+14*k,x+30*k,y+14*k,x+30*k,y-4*k,x-30*k,y+2*k);poly(c,'#ffe680',x-30*k,y+2*k,x+30*k,y-4*k,x+8*k,y-22*k);for(const [a,b,r] of [[-10,8,4],[8,4,5],[20,9,3]])oval(c,x+a*k,y+b*k,r*k,r*k,'#e8a92a')};

const card='#33222e';
function bunny(c,x,y,k,q,up=1,knot=0,col=card){at(c,x,y,k,0,()=>{for(const s of [-1,1]){const l=s*(6+(knot?14:4)*1);if(knot)curve(c,col,13,s*8,-26,s*30,-66,-s*12,-52,-s*26,-40,-s*22,-30);else oval(c,l+s*3*sin(q.t*4),-54,7.500,30,col,s*.16)}oval(c,0,-12,22,22,col);oval(c,0,34,27,32,col);for(const s of [-1,1])oval(c,s*23,12+6*sin(q.t*6+s),7,14,col,s*-.7)});const g=k;face(c,x,y-16*g,6*g,8.500*g,q,1);if(q.mood!=='taunt'){slab(c,'#fff',x-4*g,y-1*g,3.500*g,6*g);slab(c,'#fff',x+.5*g,y-1*g,3.500*g,6*g)}}
const tent=(c,t)=>{sky(c,'#ffcf6b','#ff9a52');oval(c,W/2,150,196,150,'#ffe9a8');for(const s of [0,1])for(let i=0;i<4;i++){const x=s?W-i*17:i*17;poly(c,i%2?'#c33650':'#e04a63',x-(s?20:-0),0,x+(s?0:20),0,x+(s?0:20)+(s?-1:1)*5*sin(t+i),H,x-(s?20:0)+(s?-1:1)*5*sin(t+i),H)}for(let i=0;i<9;i++)oval(c,i*60,4,34,24,i%2?'#c33650':'#e04a63')};
const stage=c=>{slab(c,'#7a4a34',0,238,W,60);slab(c,'#99603f',0,238,W,9);for(const u of [.19,.5,.81])oval(c,u*W,241,42,9,'#4b2a20')};

function rocket(c,x,y,k,turn,q,flame=1){at(c,x,y,k,turn,()=>{if(flame){const f=1+.35*sin(q.t*37);poly(c,'#ff8a3a',-26,-11,-26,11,-62*f,0);poly(c,'#ffe27a',-26,-6,-26,6,-44*f,0)}poly(c,'#e2475c',-26,-12,-38,-27,-8,-15);poly(c,'#e2475c',-26,12,-38,27,-8,15);oval(c,0,0,36,17,'#f4f6fb');c.save();c.beginPath();c.rect(16,-20,30,40);c.clip();oval(c,0,0,36,17,'#e2475c');c.restore()});face(c,x,y-2*k,6.500*k,8*k,q,.75)}
const night=(c,t)=>{sky(c,'#1b1f58','#5a3f92');for(let i=0;i<44;i++){const k=1.2+2*dice(i,2)+.8*sin(t*3+i);oval(c,dice(i)*W,dice(i,1)*H,k,k,i%5?'#fff':'#ffe27a')}};
function moon(c,x,y,r,q,plaster=0){oval(c,x,y,r,r,'#ffe9a0');oval(c,x-r*.5,y+r*.45,r*.18,r*.14,'#f2d27a');oval(c,x+r*.55,y-r*.5,r*.15,r*.12,'#f2d27a');face(c,x,y-r*.1,r*.17,r*.30,q,1.15);if(plaster){at(c,x+r*.42,y-r*.42,1,.7,()=>{slab(c,'#f6b7a0',-r*.32,-r*.09,r*.64,r*.18)});at(c,x+r*.42,y-r*.42,1,-.8,()=>{slab(c,'#f6b7a0',-r*.32,-r*.09,r*.64,r*.18)})}}

function bone(c,x,y,k,q,p,col='#fff6e2',split=0,hat='#e2475c'){at(c,x,y,k,0,()=>{for(const s of [-1,1]){const a=split?s*30:s*8+sin(p+(s>0?PI:0))*12,b=split?40:44-abs(cos(p+(s>0?PI:0)))*8;line(c,col,7,s*7,24,a,b);oval(c,a+s*5,b+2,9,5,'#5b4bc0');line(c,col,6,s*10,0,s*28,-14+16*sin(p+s))}slab(c,col,-10,-26,20,52);for(const v of [-28,28])for(const s of [-1,1])oval(c,s*10,v,12,11,col);slab(c,hat,-15,-52,30,15);slab(c,hat,-24,-38,48,6)});face(c,x,y-8*k,5.500*k,8*k,q,1)}
const hall=(c,t,a='#5a2f86',b='#b03f83')=>{sky(c,a,b);for(let i=0;i<12;i++)for(let j=0;j<3;j++)poly(c,(i+j+floor(t*2.4))%2?'#ffd166':'#ef6f8e',i*46-30-(j*16),226+j*22,i*46+16-(j*16),226+j*22,i*50+10-(j*18)-8,248+j*22,i*50-44-(j*18),248+j*22);for(let i=0;i<4;i++){c.globalAlpha=.15;poly(c,['#fff','#ffe27a','#7fe7ff','#ff9ad0'][i],70+i*114,0,70+i*114+90*sin(t+i*1.7)-46,H,70+i*114+90*sin(t+i*1.7)+46,H);c.globalAlpha=1}};
const mirror=(c,x,y,r,t)=>{line(c,'#ddd',3,x,0,x,y-r);oval(c,x,y,r,r,'#9aa6d6');for(let i=-3;i<4;i++)for(let j=-3;j<4;j++){const u=(i+(t*1.5)%1)/3.6,v=j/3.6;if(u*u+v*v<.86)slab(c,['#fff','#ff9ad0','#7fe7ff','#ffe27a'][abs(i*2+j*3+floor(t*5))%4],x+u*r-3,y+v*r-3,r*.19,r*.19)}};
function note(c,x,y,k,q,col='#ffe27a'){at(c,x,y,k,.16*sin(q.t*6),()=>{line(c,col,8,20,8,20,-48);curve(c,col,9,20,-46,46,-42,42,-20);oval(c,0,12,26,20,col)});face(c,x,y+7*k,6*k,8.500*k,q,1)}

const pie=(c,x,y,k,q,turn=0)=>{at(c,x,y,k,turn,()=>{poly(c,'#d79a5c',-30,2,30,2,21,20,-21,20);for(let i=-2;i<3;i++)oval(c,i*12,-3-5*(2-abs(i)),11,10,'#fff7ec');oval(c,0,-22,8,8,'#e2475c')});if(q)face(c,x,y+7*k,5*k,8*k,q,.7)};
const town=(c,t)=>{sky(c,'#f3dfba','#dcb98a');oval(c,390,60,30,30,'#fff1cf');for(let i=0;i<8;i++){const x=((i*96-t*44)%768+768)%768-120,h=70+70*dice(i);slab(c,'#b98f63',x,228-h,70,h);poly(c,'#95704c',x-7,228-h,x+77,228-h,x+35,200-h);for(let j=0;j<2;j++)for(let l=0;l<floor(h/36);l++)slab(c,'#f6e3b0',x+13+j*28,240-h+l*32,15,18)}slab(c,'#95704c',0,226,W,64);for(let i=0;i<9;i++)slab(c,'#7d5c3e',((i*70-t*190)%630+630)%630-70,252,34,6)};
const chase=(c,t,x0=0,k=.86)=>{const p=t*11,b=n=>-abs(sin(p*.5+n))*9;pie(c,x0+438,196+b(0),.6,null);cat(c,x0+352,204+b(1),k,p,'#e69a45','#ffe9cc');cat(c,x0+254,204+b(2),k,p+1);dog(c,x0+150,198+b(3),k,p+2);girl(c,x0+48,188+b(4),k,p,.8)};
const old=(c,t)=>{c.globalAlpha=.10+.05*sin(t*19);slab(c,'#5b3a1c',0,0,W,H);c.globalAlpha=.35;for(let i=0;i<2;i++)line(c,'#fff',1.5,dice(floor(t*9),i)*W,0,dice(floor(t*9),i)*W+4,H);c.globalAlpha=1};

function octo(c,x,y,k,q,up=.5,col='#d05fc6',hat=1){at(c,x,y,k,0,()=>{for(let i=0;i<6;i++){const s=i-2.5;curve(c,col,11,s*9,12,s*15+6*sin(q.t*5+i),34+10*up,s*(17-8*up)+8*sin(q.t*5+i),44+16*up)}oval(c,0,-8,33,32,col);if(hat){slab(c,'#33283f',-18,-66,36,28);slab(c,'#33283f',-29,-41,58,7);slab(c,'#ffe27a',-18,-47,36,6)}});face(c,x,y-8*k,8*k,12*k,q,1)}
function cow(c,x,y,k,q,p=0){at(c,x,y,k,.10*sin(q.t*3),()=>{legs(c,0,12,50,20,p,'#f5f1ea');oval(c,0,0,32,19,'#f5f1ea');oval(c,-10,-5,11,8,ink);oval(c,12,6,8,6,ink);oval(c,34,-14,14,13,'#f5f1ea');oval(c,40,-6,11,8,'#f4a9b4');for(const s of [-1,1]){oval(c,34+s*16,-20,7,4,'#f5f1ea',s*.3);line(c,'#d9b36a',4,34+s*7,-25,34+s*10,-33)}});face(c,x+34*k,y-17*k,4.500*k,5.500*k,q,1.15)}
function ufo(c,x,y,k,q,beam=0){if(beam){c.globalAlpha=.34*beam;poly(c,'#c9ff8a',x-16*k,y+8,x+16*k,y+8,x+44*k,H,x-44*k,H);c.globalAlpha=1}at(c,x,y,k,.12*sin(q.t*2.6),()=>{oval(c,0,-12,24,24,'#bdf3ff');oval(c,0,-8,13,14,'#8be36b');oval(c,0,6,46,14,'#8f9bd6');oval(c,0,3,46,11,'#b9c4f2');for(let i=-2;i<3;i++)oval(c,i*17,6,4,4,(i+floor(q.t*6))%2?'#ffe27a':'#ff7fa0')});face(c,x,y-14*k,5*k,6*k,q,.9)}
const meadow=(c,t)=>{sky(c,'#23295f','#6a7fc0');for(let i=0;i<26;i++)oval(c,dice(i)*W,dice(i,1)*170,1.6,1.6,'#fff');oval(c,60,54,25,25,'#fff1c0');oval(c,130,300,220,80,'#2f7d55');oval(c,390,306,240,92,'#3b9462');for(let i=0;i<14;i++)oval(c,i*36+8,258+14*dice(i),4,4,['#ffd166','#ff9ad0','#fff'][i%3])};

const parade=(n,f,a)=>{for(let i=0;i<n;i++)f(i,(i+.5)/n*W,soft(a*1.6-i*.22))};
export const films=[
  {id:'fish',back:(c,t)=>{sea(c,t);const x=(t*30)%680-90;dog(c,x,96+10*sin(t*1.6),.62,t*4,'#4a5063','#dfe5ee',1)},
    star:(c,x,y,q)=>fish(c,x,y,1,fishes[q.k%5],q,q.dir),
    boom:(c,x,y,a,q)=>{const k=min(1.35,.8+a*2.4),b=max(0,a-.55),e=b*1.4;if(b>1.25)return;puffer(c,x+sin(b*13)*90*e+(x>W/2?-1:1)*e*70,y+cos(b*11)*60*e-90*e*e,b?max(.22,k-b*.9):k,fishes[(q.k+4)%5],q)},
    fin:(c,a,q)=>{parade(5,(i,x,k)=>{const y=330-k*(210+16*sin(q.t*2+i));curve(c,'#fff',2.5,x,y+30,x+6*sin(q.t*3+i),y+80,W/2,250);puffer(c,x,y,.92,fishes[i],q)},a);dog(c,W/2,236-30*soft(a-1.2),1,q.t*6,'#4a5063','#dfe5ee',1)}},
  {id:'mouse',back:c=>{sky(c,'#ffe3b8','#ffd09a');for(let i=0;i<12;i++)for(let j=0;j<5;j++)oval(c,i*44+(j%2)*22,j*40+12,4,4,'#f6bd84');for(const y of [116,240]){slab(c,'#a8653f',0,y,W,12);slab(c,'#c98253',0,y,W,5)}oval(c,18,232,30,34,'#6a3d2b');oval(c,W-18,108,28,32,'#6a3d2b');cheese(c,W/2,102,.9);cheese(c,W/2+20,226,.9);slab(c,'#e2475c',102,78,36,38);slab(c,'#fff',102,92,36,8);curve(c,'#e2475c',6,138,84,158,96,138,108)},
    star:(c,x,y,q)=>mouse(c,x,y,1,q,q.dir,q.up?q.t*24:0),
    boom:(c,x,y,a,q)=>{const u=min(1,a/.7);at(c,x,y-70*sin(PI*u),1,u*tau,()=>mouse(c,0,0,1.05,q,1,q.t*20,u>=1?1:0));if(a<.7)cheese(c,x+20,y-120+60*u,.8);if(a>1)for(let i=0;i<3;i++)twinkle(c,x+cos(q.t*5+i*2.1)*44,y-52+sin(q.t*5+i*2.1)*12,8)},
    fin:(c,a,q)=>{for(let i=0;i<5;i++)mouse(c,((a*96-i*88)%640+640)%640-60,214-abs(sin(q.t*6+i))*20,1.05,q,1,q.t*18+i,1);for(let i=0;i<4;i++)cheese(c,60+i*120,60+14*sin(q.t*4+i),.7)}},
  {id:'rabbit',back:(c,t)=>{tent(c,t)},over:c=>stage(c),
    star:(c,x,y,q)=>{slab(c,card,x-22,y+30,44,max(0,212-y));bunny(c,x,y+4,1.08,q,q.up)},
    boom:(c,x,y,a,q)=>{const Y=min(260,y+4+max(0,a-1.4)*300);slab(c,card,x-22,Y+26,44,max(0,216-Y));bunny(c,x,Y,1.1+.1*sin(a*20)*max(0,1-a),q,1,1);pow(c,x,y-30,a,'#e04a63')},
    fin:(c,a,q)=>{parade(5,(i,x,k)=>bunny(c,60+i*90,300-k*106-(i%2)*14,.86,q,1,1),a);dog(c,W/2,120-20*abs(sin(q.t*5)),1.25,q.t*8,card,card);for(let i=0;i<7;i++)oval(c,(i*73+a*90)%W,(a*120+i*53)%H,6,6,['#e04a63','#fff','#7a4ad0'][i%3])}},
  {id:'rocket',back:(c,t,q)=>{night(c,t);moon(c,392,74,42,Object.assign({},q,{mood:q.a<2?'jump':''}),q.k)},
    star:(c,x,y,q)=>rocket(c,x,y,.95,q.up,q),
    boom:(c,x,y,a,q)=>{const u=soft(a/.9),X=x+(392-x)*u,Y=y+(74-y)*u-60*sin(PI*u);if(a<.95)rocket(c,X,Y,.95-.3*u,a*15,q);else{for(let i=0;i<7;i++)twinkle(c,392+cos(i*.9)*(a-.8)*90,74+sin(i*.9)*(a-.8)*80,11*max(0,2-a),i%2?'#ffe27a':'#ff9ad0')}},
    fin:(c,a,q)=>{moon(c,W/2,150,92,Object.assign({},q,{mood:a%1.6<.8?'taunt':''}),1);for(let i=0;i<5;i++){const w=q.t*1.6+i*tau/5;rocket(c,W/2+cos(w)*172,146+sin(w)*104,.72,w+PI/2,q)}for(let i=0;i<4;i++){const b=(a*1.1+i*.37)%1;for(let j=0;j<9;j++)oval(c,[70,410,110,390][i]+cos(j*.7)*60*b,[60,70,220,226][i]+sin(j*.7)*60*b,4*(1-b),4*(1-b),['#ffe27a','#ff9ad0','#7fe7ff','#b6ff9a'][i])}}},
  {id:'bones',back:(c,t,q)=>{hall(c,t);for(let i=0;i<4;i++)bone(c,60+i*120,206-abs(sin(t*4+i))*10,.60,{t,mood:''},t*8+i,'#d9cdea',0,'#7a66c9')},
    star:(c,x,y,q)=>bone(c,x,y,1,q,q.t*9,'#ffd23f'),
    boom:(c,x,y,a,q)=>{const d=min(200,y+a*a*420);bone(c,x,d,1.08,q,0,'#ffd23f',d>=199?1:0);if(a<.5)pow(c,x,y,a,'#fff');if(d>=199&&a<1.4)for(const s of [-1,1])twinkle(c,x+s*62,214,12)},
    fin:(c,a,q)=>{parade(5,(i,x,k)=>bone(c,x,330-k*(130+abs(sin(q.t*6+i*.5))*22),.98,q,q.t*12,'#ffd23f',0,['#e2475c','#3aa8d8','#57b96a','#9b7bff','#ff9640'][i]),a);dog(c,W/2,58+8*sin(q.t*5),.9,q.t*8)}},
  {id:'disco',back:(c,t)=>{hall(c,t,'#2b1b5e','#7b2f98');mirror(c,W/2,52,36,t);for(let i=0;i<14;i++)oval(c,W/2+cos(t*.7+i*.9)*(90+i*14),120+sin(t*.9+i*1.7)*90,11,8,['rgba(255,255,255,.35)','rgba(255,154,208,.45)','rgba(127,231,255,.45)','rgba(255,226,122,.45)'][i%4])},
    star:(c,x,y,q)=>note(c,x,y,1,q,['#ffe27a','#ff9ad0','#7fe7ff','#b6ff9a','#ffb066'][q.k%5]),
    boom:(c,x,y,a,q)=>{for(let i=0;i<6;i++){const w=i*tau/6+a;note(c,x+cos(w)*a*110,y+sin(w)*a*80-20*a,max(.05,.62-a*.26),q,['#ffe27a','#ff9ad0','#7fe7ff','#b6ff9a','#ffb066','#fff'][i])}},
    fin:(c,a,q)=>{const p=q.t*9;girl(c,96,190-abs(sin(p*.6))*16,1.15,p,.5+.5*sin(p*.6));dog(c,206,204-abs(sin(p*.6+1))*18,1.05,p);cat(c,310,206-abs(sin(p*.6+2))*18,1.1,p);cat(c,404,206-abs(sin(p*.6+3))*18,1.1,p,'#e69a45','#ffe9cc');mirror(c,W/2,60+14*sin(q.t*2),46,q.t*2)}},
  {id:'movie',back:(c,t)=>{town(c,t);chase(c,t,-34+20*sin(t*.7),.84)},over:(c,t)=>old(c,t),
    star:(c,x,y,q)=>pie(c,x,y,1.15,q,.5*sin(q.t*4)),
    boom:(c,x,y,a,q)=>{const u=min(1,a/.5),i=(q.k+3)%4,X=[60,196,284,382][i],Y=[150,180,190,190][i];if(u<1)pie(c,x+(X-x)*u,y+(Y-y)*u-40*sin(PI*u),1.15,null,u*9);else{oval(c,X,Y,34,28,'#fff7ec');for(let j=0;j<7;j++)oval(c,X+cos(j*.9)*(30+a*10),Y+sin(j*.9)*26+(a-.5)*(a-.5)*70*(j%3===0?1:.2),10,11,'#fff7ec');oval(c,X+4,Y-28,8,8,'#e2475c');for(const s of [-1,1]){oval(c,X+s*10,Y-3,5,6,ink);oval(c,X+s*10+1,Y-5,1.8,2,'#fff')}}},
    fin:(c,a,q)=>{town(c,0);const p=q.t*8;girl(c,92,184,1.2,0,.6+.4*sin(p));dog(c,204,206,1.1,0);cat(c,308,210,1.1,0);cat(c,402,210,1.1,0,'#e69a45','#ffe9cc');for(let i=0;i<6;i++){const u=(a*.9+i*.29)%1;pie(c,(i%2?1:-1)*(u*W-W/2)+W/2,70+i*12-120*u*(1-u)+60*u,.62,null,u*10)}const r=a>3.4?max(0,1-(a-3.4)/.9):1;if(r<1){c.fillStyle='#33222e';c.beginPath();c.rect(0,0,W,H);c.arc(W/2,150,300*r,0,tau,true);c.fill()}}},
  {id:'octopus',back:(c,t)=>{sea(c,t,'#2f6fc2','#152a66');dog(c,60+((t*22)%560)-60,226+4*sin(t*2),.7,t*3,'#4a5063','#dfe5ee',1);oval(c,412,250,40,26,'#8a5a3a');slab(c,'#6b4228',372,250,80,22);oval(c,412,250,12,8,'#ffd23f')},
    star:(c,x,y,q)=>octo(c,x,y,.92,q,q.up),
    boom:(c,x,y,a,q)=>{octo(c,x,y+20*soft(a),.92,q,1,'#d05fc6',0);at(c,x,y-60-70*sin(PI*min(1,a/1.5)),1,a*7,()=>{slab(c,'#33283f',-18,-14,36,28);slab(c,'#33283f',-29,10,58,7)});const k=soft(a*2.2),o=max(0,1-max(0,a-1.2)*1.4);c.globalAlpha=.9*o;for(let i=0;i<8;i++)oval(c,x+cos(i*.8)*44*k,y+24+sin(i*.8)*30*k,24*k,22*k,'#241a3d');c.globalAlpha=o;if(k>.9){for(const s of [-1,1])oval(c,x+s*14,y+18,7,9,'#fff');curve(c,'#fff',5,x-18,y+34,x,y+54,x+18,y+34)}c.globalAlpha=1},
    fin:(c,a,q)=>{parade(5,(i,x,k)=>octo(c,x,340-k*(200+14*sin(q.t*4+i*1.3)),.76,q,.5+.5*sin(q.t*5+i),['#d05fc6','#ff8a5a','#57c5a0','#ffd23f','#8a8cf0'][i]),a);dog(c,W/2,222,1.05,q.t*7,'#4a5063','#dfe5ee',1)}},
  {id:'ufo',back:(c,t)=>{meadow(c,t);cow(c,90,226,.66,{t,mood:''},0);cow(c,392,234,.60,{t:t+1,mood:''},0)},
    star:(c,x,y,q)=>{ufo(c,x,y,1,q,q.up);if(q.up>.4)cow(c,x-6,min(H-30,y+66+8*sin(q.t*3)),.62,{t:q.t,mood:'jump'},q.t*9)},
    boom:(c,x,y,a,q)=>{ufo(c,x+(x>W/2?-1:1)*a*a*160,y-a*a*130,1-.2*a,q);const Y=min(232,y+50+a*88);c.strokeStyle='#fff';if(Y<232){oval(c,x,Y-62,42,25,'#ff7fa0');slab(c,'#6a7fc0',x-44,Y-60,0,0);for(const s of [-1,0,1])line(c,'#fff',2,x+s*36,Y-58,x,Y-14)}cow(c,x-6,Y,.74,q,q.t*14)},
    fin:(c,a,q)=>{for(let i=0;i<5;i++){const w=a*1.3+i*tau/5,x=W/2+cos(w)*160,y=112+sin(w*2)*50;cow(c,x-8,y-18,.62,q,0);at(c,x,y,.86,0,()=>{oval(c,0,8,46,14,'#8f9bd6');oval(c,0,5,46,11,'#b9c4f2');for(let j=-2;j<3;j++)oval(c,j*17,8,4,4,(j+floor(q.t*6))%2?'#ffe27a':'#ff7fa0')})}at(c,W/2,238,1.1,0,()=>{oval(c,0,-4,16,18,'#8be36b')});face(c,W/2,230,7,8,q,1);line(c,'#8be36b',7,W/2-14,246,W/2-34,228+8*sin(q.t*9));line(c,'#8be36b',7,W/2+14,246,W/2+34,228+8*cos(q.t*9))}}
];
// The mouse that has run out of the picture.
export function runaway(c,p,rude){c.clearRect(0,0,128,80);mouse(c,58,46,.98,{t:p*.1,mood:rude?'taunt':''},1,p,0)}
const tints={girl:'#ff7fa8',dog:'#7fd6ff',cat:'#c9d2e6',red:'#ffb04d'};

// What one chooses the show with: two round arrows, and between them the strip of film, `open` 0…1. The canvas is as
// wide as the picture and `size` pixels to the metre, `where` says the middles of arrows and frames in metres.
export function chooser(c,w,h,size,r,where,n,open,press){
  c.clearRect(0,0,w,h);
  if(open>.01){
    const a=where(2),b=where(3),W0=(b.x-a.x)*size,H0=.235*size,x0=a.x*size-W0*.56,x1=where(10).x*size+W0*.56,y=h-a.y*size+(1-open)*H0*1.7;
    slab(c,'#241a33',x0,y-H0*.68,x1-x0,H0*1.36);for(let i=0;i*W0*.25<x1-x0-6;i++)for(const s of [-1,1])slab(c,'#fff3dc',x0+i*W0*.25+W0*.07,y+s*H0*.59-H0*.04,W0*.12,H0*.08);
    // The one that runs stands out: a yellow frame, and a little bigger.
    for(const last of [0,1])films.forEach((f,i)=>{if((i===n)!==!!last)return;const x=where(i+2).x*size,k=last?1.16:.92,u=W0*k,v=H0*k;c.save();if(last)slab(c,'#ffc62e',x-u/2-4,y-v/2-4,u+8,v+8);c.beginPath();c.rect(x-u/2,y-v/2,u,v);c.clip();
      const g=c.createLinearGradient(0,y-v/2,0,y+v/2);g.addColorStop(0,looks[i][0]);g.addColorStop(1,looks[i][1]);c.fillStyle=g;c.fillRect(x-u/2,y-v/2,u,v);at(c,x+looks[i][3]*u,y+looks[i][4]*v,looks[i][2]*u/100,0,()=>f.star(c,0,0,{t:.4,a:99,k:0,mood:'',dir:1,up:i===8?0:i===3?-.5:1}));c.restore()})
  }
  for(const i of [0,1]){
    const p=where(i),x=p.x*size,y=h-p.y*size,s=i?1:-1,k=r*size*(1-.14*(press[i]||0));
    oval(c,x,y+k*.09,k,k,'rgba(36,20,30,.45)');oval(c,x,y,k*.96,k*.96,'#a4603d');oval(c,x,y,k*.84,k*.84,press[i]>.3?'#ffe08a':'#fff6e2');
    c.beginPath();c.moveTo(x+s*k*.50,y);c.lineTo(x-s*k*.30,y-k*.48);c.lineTo(x-s*k*.30,y+k*.48);c.closePath();c.fillStyle=c.strokeStyle='#ff8a3a';c.lineWidth=k*.16;c.lineJoin='round';c.stroke();c.fill()
  }
}
// How each of them looks on the strip: two colours behind, how big the star, and how far from the middle of its frame.
const looks=[['#39c3d6','#0e5f94',.92,0,.02],['#ffe3b8','#ffd09a',.88,-.03,.08],['#ffcf6b','#ff9a52',.74,0,.22],['#1b1f58','#5a3f92',.86,.05,0],['#5a2f86','#b03f83',.72,0,.02],['#2b1b5e','#7b2f98',.86,-.05,.16],['#f3dfba','#dcb98a',1.05,0,.04],['#2f6fc2','#152a66',.80,0,.10],['#23295f','#6a7fc0',.84,0,.08]];

// One sheet. `g` is the game, see cinema.js.
const q={t:0,a:99,k:0,mood:'',dir:1,up:1};
export function paint(c,g,me){
  const f=g.film,n=films[f.n],fin=f.count>=5&&f.since>1.6,s=g.out()?g.actor():null,k=fin?0:f.count;
  q.t=f.t;q.a=f.since;q.k=k;q.mood=f.fright>0?'fright':f.taunt<1.2?'taunt':f.jump<.6?'jump':'';
  c.save();c.clearRect(0,0,W,H);
  if(fin){if(f.n===3)night(c,f.t);else if(f.n!==6)n.back(c,f.t,q);q.mood='';n.fin(c,f.since-1.6,q)}
  else{
    n.back(c,f.t,q);
    if(s){const grow=min(1,max(0,(f.t-f.born)/.5)),x=s.u*W,y=(1-s.v)*H-(f.jump<.6?26*wave(f.jump,0,.6):0);q.dir=s.dir;q.up=s.up;
      // Before a giant it hides: only two eyes look out.
      at(c,x,y,f.fright>0?.7+.05*sin(f.t*40):.5+.5*grow,0,()=>{c.globalAlpha=grow;n.star(c,0,0,q)});c.globalAlpha=1}
    else if(f.since<2){q.mood='jump';q.up=1;n.boom(c,(f.z+3.92)/2.7*W,H-(f.y-.98)/1.62*H,f.since,q);if(f.since<.6)pow(c,(f.z+3.92)/2.7*W,H-(f.y-.98)/1.62*H,f.since)}
    if(n.over)n.over(c,f.t)
  }
  // Five paws: so many are caught already.
  for(let i=0;i<5;i++){const on=i<f.count,x=W/2+(i-2)*30,b=on&&i===f.count-1?1+.8*wave(f.since,0,.5):1;c.globalAlpha=on?1:.5;oval(c,x,18,13*b,13*b,on?'#ff6f91':'rgba(40,28,60,.55)');print(c,x,17,9*b,on?'#fff':'rgba(255,255,255,.75)')}c.globalAlpha=1;
  // Where the paw of every player would strike: as high as the star, if he is tall enough.
  if(!fin)for(const h of ['girl','dog','cat','red'])if(h===me?g.now.inn:g.live(h)&&g.here(h)&&g.area(g.bodyOf(h))){
    const m=g.mark(h),x=(m.z+3.92)/2.7*W,top=H-(m.y-.98)/1.62*H,y=max(top,s?(1-s.v)*H:H*.45),near=s&&s.on&&abs(m.z-s.z)<.27&&m.y>s.y-.2,r=near?25+3*sin(f.t*16):20;
    c.globalAlpha=h===me?.95:.55;c.lineWidth=5;c.strokeStyle=near?'#fff':tints[h];c.beginPath();c.arc(min(W-22,max(22,x)),min(H-20,y),r+6,0,tau);c.stroke();print(c,min(W-22,max(22,x)),min(H-20,y),r*.78,near?'#fff':tints[h]);c.globalAlpha=1
  }
  c.restore()
}
