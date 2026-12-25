import * as T from 'three';
import {group,box,cyl,rod,seed,bake} from '../kit.js';
import {sculpt} from './items.js';
import {front,blocks,neighbours,floorY} from './layout.js';
import {whole as yardPicture,atlas,yardAtlas,leafMaterial,sheet,mass,plantTree,plantBush,habit,shade,pick,oval,leaf,bouquet,twigs,turnedBasis,curve,norm,cross,along} from './greenery.js';

// Everything green on the street side. The trees and bushes come from the yard
// and share its picture; the old lime, the beds and the weeds have their own.
const {PI,sin,cos,min,max,abs,hypot,pow,floor,round,sqrt,atan2,exp}=Math,tau=2*PI,gold=2.39996;
const clamp=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const lime=front.lime;

/* ---------- the second atlas ---------- */

const cells={
  lime:[0,0,512,512],bark:[512,0,512,512],
  grass:[0,512,256,256],clover:[256,512,256,256],daisy:[512,512,256,256],blossom:[768,512,256,256],
  tagetes:[0,768,256,256],petunia:[256,768,256,256],violet:[512,768,256,256],chicory:[768,768,256,256]
};
// A linden leaf: a lopsided heart with a pulled-out tip.
function heart(c){
  c.beginPath();c.moveTo(.03,.62);c.bezierCurveTo(.26,1,1,.88,.96,.16);c.bezierCurveTo(.92,-.38,.32,-.6,.06,-1.14);
  c.bezierCurveTo(-.22,-.6,-.86,-.42,-.92,.1);c.bezierCurveTo(-1,.84,-.3,.98,.03,.62);c.closePath()
}
function dot(c,x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
function stalk(c,x0,y0,x1,y1,x2,y2,w,color){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(x1,y1,x2,y2);c.stroke()}
// A tapering blade with a dark foot and a light tip.
function blade(c,x,len,lean,w,low,high){
  const tx=x+lean,ty=250-len,mx=x+lean*.25,my=250-len*.6,g=c.createLinearGradient(0,250,0,ty);
  g.addColorStop(0,low);g.addColorStop(.75,high);g.addColorStop(1,shade(high,1.14));
  c.fillStyle=g;c.beginPath();c.moveTo(x-w,252);c.quadraticCurveTo(mx-w,my,tx,ty);c.quadraticCurveTo(mx+w,my,x+w,252);c.closePath();c.fill()
}
// Pale wings with a bunch of cream flowers, the smell of July.
function linden(c,x,y,a,s,r){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);
  oval2(c,0,34,8,32,'#cddc84','#a3b75c');
  c.strokeStyle='#a9b866';c.lineWidth=2.4;
  for(let i=0;i<6;i++){const q=(i-2.5)*9+(r()-.5)*5,h=74+r()*18;c.beginPath();c.moveTo(0,38);c.lineTo(q,h);c.stroke();dot(c,q,h,6.4,'#d8c65e');dot(c,q-1,h-1.5,4.4,'#fdf6c4')}
  c.restore()
}
function oval2(c,x,y,w,h,color,line){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill();c.strokeStyle=line;c.lineWidth=2;c.stroke()}

// Long plates of bark with furrows between them. The picture wraps round the trunk.
function paintBark(c,r,winter){
  const P=500,x0=6,wrap=(x,draw)=>{for(const o of [-P,0,P])if(x+o>-30&&x+o<542)draw(x0+x+o)};
  c.fillStyle='#57473c';c.fillRect(0,0,512,512);
  for(let i=0;i<430;i++){
    const x=r()*P,y=r()*600-40,l=30+r()*58,w=7+r()*8,lean=(r()-.5)*16,bow=(r()-.5)*10,col=pick(['#8b7a69','#7f6f60','#948371','#776757','#887765'],r);
    wrap(x,X=>{
      const plate=()=>{c.beginPath();c.moveTo(X-lean,y-l);c.bezierCurveTo(X+w+bow,y-l*.55,X+w+bow,y+l*.45,X+lean,y+l);c.bezierCurveTo(X-w+bow,y+l*.55,X-w+bow,y-l*.45,X-lean,y-l);c.closePath()};
      c.save();c.translate(2.5,2);plate();c.fillStyle='#43352c';c.fill();c.restore();
      const g=c.createLinearGradient(X-w,0,X+w,0);g.addColorStop(0,shade(col,1.12));g.addColorStop(.5,col);g.addColorStop(1,shade(col,.84));plate();c.fillStyle=g;c.fill();
      c.strokeStyle='#4a3b3166';c.lineWidth=1.4;for(let k=0;k<2;k++){const q=y+(k-.4)*l*.7;c.beginPath();c.moveTo(X-w*.5+bow*.6,q);c.lineTo(X+w*.45+bow*.6,q+4-k*7);c.stroke()}
    })
  }
  // Moss creeps up from the roots, thick on one side.
  for(let i=0;i<(winter?700:1200);i++){
    const x=r()*P,side=.5+.5*sin(x/P*tau+1),h=pow(r(),1.7)*mix(.25,1,side),s=(3+r()*6)*(1-h*.55);
    wrap(x,X=>dot(c,X,510-h*170,s,pick(winter?['#6f7f4c','#7d8c57','#5f7043']:['#6b8f3f','#7d9f47','#587b38','#8cab53'],r)+(winter?'48':'60')))
  }
}

function paint(ctx,winter){
  const cell=(name,draw,inset=5)=>{
    const [x,y,w,h]=cells[name];
    ctx.save();ctx.beginPath();ctx.rect(x+inset,y+inset*.8,w-inset*2,h-inset*1.6);ctx.clip();ctx.translate(x,y);draw(ctx,seed(name.length*131+x+y));ctx.restore()
  };
  cell('bark',(c,r)=>paintBark(c,r,winter),0);
  if(winter){
    cell('grass',(c,r)=>{for(let i=0;i<22;i++)blade(c,128+(r()-.5)*86,90+r()*140,(r()-.5)*120,2.6+r()*1.6,'#a98a58',pick(['#d3b87f','#c2a266','#dfc894'],r))});
    // Last summer's yarrow under small hats of snow.
    cell('daisy',(c,r)=>{
      for(let i=0;i<7;i++){
        const x=128+(i-3)*15,tx=128+(i-3)*32+(r()-.5)*12,ty=48+r()*76+abs(i-3)*9;stalk(c,x,252,x,150,tx,ty,4.4,'#8a6544');
        for(let k=-3;k<=3;k++){stalk(c,tx,ty+20,tx+k*4,ty+10,tx+k*7.5,ty+abs(k)*1.6,2.4,'#8a6544');dot(c,tx+k*7.5,ty+abs(k)*1.6,5,'#74503a')}
        c.fillStyle='#d3e0f0';c.beginPath();c.ellipse(tx,ty-3,25,8.5,0,PI,tau);c.fill();c.fillStyle='#ffffff';c.beginPath();c.ellipse(tx,ty-5,24,9.5,0,PI,tau);c.fill()
      }
    });
    return
  }
  cell('lime',(c,r)=>{
    bouquet(c,heart,r,[[25,190,46,['#5a8f35','#639839','#4f8332']],[22,154,46,['#6ea43c','#79af42','#639a38']],[17,112,46,['#87b946','#92c34d','#7aae40']],[11,70,44,['#a0cc55','#abd55e','#93c14c']],[4,24,42,['#b9df6b','#c4e677']]],2);
  });
  cell('blossom',(c,r)=>{
    stalk(c,128,4,120,60,128,120,5,'#7a6a48');
    for(const [x,y,a,s] of [[84,60,-2.1,40],[172,66,2.2,42],[128,112,3,40]])leaf(c,heart,x,y,a,s,pick(['#6cab46','#7cb84e'],r),2);
    for(const [x,y,a] of [[92,74,.35],[160,80,-.35],[128,112,.05],[112,96,.2],[146,100,-.15]])linden(c,x,y,a,1.1+r()*.2,r)
  });
  cell('grass',(c,r)=>{
    for(let i=0;i<46;i++){const e=(r()-.5)*2;blade(c,128+e*62,70+r()*150*(1-abs(e)*.45),e*70+(r()-.5)*50,3+r()*2.6,pick(['#417a2c','#4b8632'],r),pick(['#74ad43','#86bd4e','#68a23c','#9acb5c'],r))}
    for(let i=0;i<5;i++){const x=100+i*14,tx=x+(r()-.5)*90,ty=20+r()*30;stalk(c,x,250,x,130,tx,ty,2.4,'#9cba62');for(let k=0;k<9;k++)dot(c,tx+(r()-.5)*9,ty+k*4.4,2.6,'#c9c07a')}
  });
  cell('clover',(c,r)=>{
    for(let i=0;i<40;i++){
      const e=(r()-.5)*2,x=128+e*98,y=236-(1-e*e)*r()*104,s=15+r()*5;
      stalk(c,128+e*50,250,x,235,x,y,2.6,'#5d9440');
      const col=pick(['#4d8f3a','#5b9f42','#6bae4a'],r),a0=r()*2;
      for(let k=0;k<3;k++){const a=a0+k*tau/3,X=x+sin(a)*s*.62,Y=y-cos(a)*s*.62;dot(c,X,Y+1.5,s*.62,shade(col,.72));dot(c,X,Y,s*.58,col);c.strokeStyle='#b9dc9099';c.lineWidth=2.4;c.beginPath();c.arc(x,y,s*.72,a-PI/2-.4,a-PI/2+.4);c.stroke()}
    }
    for(let i=0;i<7;i++){
      const x=40+i*29+r()*8,y=104+abs(i-3)*14+r()*34;stalk(c,128+(x-128)*.6,240,x,170,x,y,3,'#6da04a');
      for(let k=0;k<26;k++){const a=k*gold,d=sqrt(k/26)*14;dot(c,x+cos(a)*d,y+sin(a)*d*.95,4,pick(['#e98cb4','#f5b0cc','#d972a2','#fbd0e0'],r))}
    }
  });
  const daisies=(c,r,n,color,center,petals)=>{
    for(let i=0;i<26;i++){const e=(r()-.5)*2;stalk(c,128+e*44,252,128+e*60,200,128+e*92,250-r()*110*(1-abs(e)*.5),3.2,pick(['#5f9640','#6fa84a','#4f8636'],r))}
    for(let i=0;i<n;i++){
      const e=(i+.5)/n*2-1,x=128+e*98+(r()-.5)*8,y=44+abs(e)*52+(i%2)*46+r()*18,s=23+r()*5;stalk(c,128+e*42,250,128+e*56,160,x,y,3.4,'#5c9040');
      c.save();c.translate(x,y);c.scale(1,.86);c.rotate(r());
      for(let k=0;k<petals;k++){c.rotate(tau/petals);c.beginPath();c.ellipse(0,-s*.66,s*.24,s*.42,0,0,tau);c.fillStyle=shade(color,.94+(k%2)*.06);c.fill()}
      dot(c,0,1,s*.36,shade(center,.78));dot(c,0,0,s*.33,center);c.restore()
    }
  };
  cell('daisy',(c,r)=>daisies(c,r,8,'#ffffff','#ffc93a',12));
  cell('chicory',(c,r)=>daisies(c,r,7,'#7f9bf0','#5a6fd0',13));
  const mound=(c,r,colors,fine)=>{
    for(let i=0;i<(fine?210:64);i++){
      const a=PI+r()*PI,d=sqrt(r()),x=128+cos(a)*112*d,y=238+sin(a)*150*d,k=mix(.62,1.12,clamp((236-y)/150));
      if(fine){const b=(r()-.5)*2.4;stalk(c,x,y+10,x,y,x+sin(b)*17,y-cos(b)*15,3.6,shade(pick(colors,r),k))}
      else leaf(c,oval,x,y,(x-128)/110+(r()-.5)*1.2,20+r()*5,shade(pick(colors,r),k),1)
    }
  };
  const heads=(n,r)=>{
    const out=[];
    for(let i=0;i<n;i++){const d=sqrt((i+.4)/n),a=i*gold+.6;out.push([128+cos(a)*92*d,122+sin(a)*76*d+(r()-.5)*8])}
    return out.sort((a,b)=>a[1]-b[1])
  };
  // Marigolds: ruffled buttons over feathery leaves.
  cell('tagetes',(c,r)=>{
    mound(c,r,['#2f6e33','#3d8139','#4b9142'],true);
    for(const [i,[x,y]] of heads(10,r).entries()){
      const s=27+r()*5,[a,b,d]=[['#e8720c','#ff9417','#ffb53a'],['#efa00f','#ffc02a','#ffdc62'],['#b5330f','#dc4d16','#ffb02e']][i%3];
      dot(c,x+1,y+6,s*1.02,'#1c4a2499');
      for(const [n,q,col] of [[13,.98,a],[11,.72,b],[8,.42,d]]){
        const o=r();for(let k=0;k<n;k++){const w=o+k*tau/n;dot(c,x+cos(w)*s*q*.74,y+sin(w)*s*q*.68,s*.27,shade(col,.92+(k%2)*.13))}
        dot(c,x,y,s*q*.62,shade(col,.9))
      }
      dot(c,x-1,y-1,s*.17,shade(d,1.04))
    }
  });
  const funnel=(c,x,y,s,r,edge,star,throat)=>{
    c.save();c.translate(x,y);c.scale(1,.9);c.rotate(r()*tau);
    const path=k=>{c.beginPath();for(let i=0;i<=40;i++){const a=i*tau/40,q=s*k*(.93+.075*cos(5*a));c.lineTo(cos(a)*q,sin(a)*q)}c.closePath()};
    c.fillStyle='#173f2499';c.save();c.translate(0,5);path(1.04);c.fill();c.restore();
    c.fillStyle=shade(edge,.86);path(1);c.fill();c.fillStyle=edge;path(.93);c.fill();
    c.fillStyle=star;for(let i=0;i<5;i++){c.rotate(tau/5);c.beginPath();c.moveTo(-s*.13,0);c.quadraticCurveTo(s*.42,-s*.15,s*.9,0);c.quadraticCurveTo(s*.42,s*.15,-s*.13,0);c.fill()}
    dot(c,0,0,s*.24,throat);dot(c,0,0,s*.11,'#f5e27a');c.restore()
  };
  cell('petunia',(c,r)=>{mound(c,r,['#3f8a3d','#4d9945','#5ca84c']);for(const [i,[x,y]] of heads(11,r).entries())funnel(c,x,y,31+r()*5,r,...[['#e0358c','#f77cba','#8e1458'],['#f45d9f','#ffd9ea','#b02a6c'],['#d92a76','#ffffff','#8c1450']][i%3])});
  cell('violet',(c,r)=>{mound(c,r,['#3f8a3d','#4d9945','#5ca84c']);for(const [i,[x,y]] of heads(11,r).entries())funnel(c,x,y,31+r()*5,r,...[['#7a45c8','#b088ec','#3f1b7c'],['#ffffff','#f1e8ff','#b9a2dc'],['#8f5ad8','#ffffff','#4d2590']][i%3])})
}
const plan={W:1024,H:1024,cells,paint};

/* ---------- the old lime ---------- */

function plantLime(ctx,still){
  const {leaves,own,solid,winter}=ctx,r=seed(1601),X=lime.x,Z=lime.z,at=(x,y,z)=>[X+x,y,Z+z];
  // A limb with painted bark. Rings are carried along the curve, so it never twists.
  const wood=(pts,rad,{sides=8,span=1,u0=0,rib=null,tint=1}={})=>{
    const n=pts.length-1;let a=null,len=rib?0:2.2,last=null;
    for(let i=0;i<=n;i++){
      const p=pts[i],d=norm(pts[min(n,i+1)].map((v,k)=>v-pts[max(0,i-1)][k]));
      if(!a)a=norm(cross(d,abs(d[1])>.8?[0,0,1]:[0,1,0]));
      const q=a[0]*d[0]+a[1]*d[1]+a[2]*d[2];a=norm([0,1,2].map(k=>a[k]-d[k]*q));
      const b=cross(d,a);if(i)len+=hypot(...p.map((v,k)=>v-pts[i-1][k]));
      const w=len/2%2,v=rib?1-(w>1?2-w:w):.62*(w>1?2-w:w),R=rad(i/n),ring=[];
      for(let s=0;s<=sides;s++){
        const t=s/sides*tau,f=x=>1+(rib?rib(p[1],x):0),k=f(t),slope=(f(t+.05)-f(t-.05))/.1/k,o=[0,1,2].map(j=>a[j]*cos(t)+b[j]*sin(t)),e=[0,1,2].map(j=>b[j]*cos(t)-a[j]*sin(t));
        const g=tint*(rib?mix(.72,1,clamp(p[1]*1.6))*(1+.9*(k-1)):1);
        ring.push(own.vert(along(p,o,R*k),norm(o.map((c,j)=>c-e[j]*slope)),'bark',u0+span*s/sides,v,[g,g*.99,g*.96],0,9))
      }
      if(last)for(let s=0;s<sides;s++)own.face(last[s],last[s+1],ring[s],last[s+1],ring[s+1],ring[s]);
      last=ring
    }
  };
  // Roots spread at the ground, the folds between them run up the trunk.
  const girth=y=>mix(.345,.245,smooth(y/2.9))*(1+.36*pow(clamp(1-y/.5),2))*(1-.45*smooth((y-2.75)/.4));
  const folds=(y,t)=>{const low=pow(clamp(1-y/.75),1.6);return (.035+.11*low)*sin(5*t+.7)+(.022+.03*low)*sin(8*t+2.1)+.012*sin(13*t)};
  const ys=[-.04,.07,.2,.4,.7,1.1,1.55,2,2.4,2.75,2.95,3.15];
  wood(ys.map(y=>at(.02*sin(y*1.4),y,.015*sin(y*2))),i=>girth(ys[round(i*11)]),{sides:20,rib:folds});

  // The two boughs of the cat come first: flat on top where she lies.
  const limbs=[
    {pts:[[-.05,1.92,0],[.2,2.06,0],[.45,2.165,0],[.68,2.176,0],[1,2.182,.02],[1.32,2.22,.03],[1.68,2.48,-.04],[1.98,2.95,-.12],[2.12,3.6,-.14]],r:[.2,.185,.136,.124,.118,.108,.088,.062,.034]},
    {pts:[[0,2.42,0],[-.18,2.76,.11],[-.37,2.925,.222],[-.52,2.932,.312],[-.74,2.945,.444],[-1.05,3.14,.62],[-1.36,3.62,.78],[-1.52,4.25,.86]],r:[.19,.165,.124,.118,.105,.088,.062,.032]},
    {pts:[[.02,2.45,.02],[.07,3,-.03],[.02,4,.02],[-.07,4.6,.07],[.03,5.15,0],[.02,5.6,-.03]],r:[.19,.222,.17,.125,.08,.03]}
  ];
  // Then the rest of the skeleton, up and outwards.
  [[-.95,2.72,1.72,1.5,.125],[-2.05,2.95,1.62,1.75,.115],[-3.02,3.2,1.75,1.5,.105],[.85,2.8,1.7,1.65,.12],[1.72,3.1,1.62,1.75,.11],[.05,3.6,1.45,1.75,.095],[-1.45,3.95,1.2,1.65,.085],[2.6,4.05,1.15,1.6,.08]].forEach(([a,y,far,up,R],i)=>{
    const c=cos(a),s=sin(a),pts=[];
    for(let k=0;k<=5;k++){const t=k/5,q=far*(1-pow(1-t,1.45)),w=.09*sin(t*5+i*2);pts.push([c*q-s*w,y+up*pow(t,1.25),s*q+c*w])}
    limbs.push({pts,r:[1,.86,.7,.52,.36,.2].map(k=>k*R)})
  });
  const tips=[],perches=[];
  limbs.forEach((l,i)=>{
    // A smooth line through the points above, thickness and all.
    const m=l.pts.length-1,line=new T.CatmullRomCurve3(l.pts.map(p=>new T.Vector3(...p))),n=i<2?(winter?13:11):winter?7:5;
    const pts=Array.from({length:n+1},(_,k)=>{const p=line.getPoint(k/n);return at(p.x,p.y,p.z)}),R=t=>{const q=t*m,k=min(m-1,floor(q));return mix(l.r[k],l.r[k+1],q-k)};
    wood(pts,R,{sides:i<3?9:7,span:i<3?.5:.4,u0:(i*.37)%.5,tint:.97});
    const spot=t=>{const q=t*n,k=min(n-1,floor(q)),f=q-k;return pts[k].map((v,j)=>mix(v,pts[k+1][j],f))};
    if(i>2)perches.push({p:along(spot(.5),[0,1,0],R(.5)),a:0});
    tips.push({p:pts[n],dir:norm(pts[n].map((v,j)=>v-pts[n-1][j])),s:1});
    // Side shoots start behind the place where she lies.
    const list=i===0?(winter?[.62,.74,.86,.95]:[.88,.95]):i===1?(winter?[.7,.82,.93]:[.93]):[.42,.56,.7,.84,.95];
    list.forEach((t,k)=>{
      const p=spot(t),q=spot(min(1,t+.05)),d=norm(q.map((v,j)=>v-p[j])),side=norm(cross(d,[0,1,0])),s=k%2?1:-1,out=[p[0]-X,0,p[2]-Z];
      const dir=norm([d[0]*.75+side[0]*s*.85+out[0]*.18,abs(d[1])*.5+.42+r()*.25,d[2]*.75+side[2]*s*.85+out[2]*.18]),len=mix(1.05,.6,t)*(.85+r()*.3),arm=curve(p,dir,len,.3,3);
      if(winter||k%2===0)wood(arm.points,u=>mix(R(t)*.52,.012,pow(u,.8)),{sides:5,span:.22,u0:(k*.23+i*.1)%.7});
      tips.push({p:arm.end,dir:arm.dir,s:.92});
      if(!winter)return;
      solid.snow.tube(arm.points.map(p=>along(p,[0,1,0],R(t)*.34)),R(t)*.5,.012,4);
      const m=arm.points[2],b=norm([dir[0]+side[0]*s*-.7,dir[1]+.1,dir[2]+side[2]*s*-.7]),sub=curve(m,b,len*.6,.3,2);
      solid.limb.tube(sub.points,R(t)*.3,.008,3);tips.push({p:sub.end,dir:sub.dir,s:.8})
    });
    if(winter&&i!==2){
      // Snow keeps clear of both places where the cat likes to sit.
      const start=i===0?.6:i===1?.62:.12,m=7;
      solid.snow.tube(Array.from({length:m+1},(_,k)=>{const t=mix(start,.97,k/m);return along(spot(t),[0,1,0],R(t)*.5)}),u=>R(mix(start,.97,u))*.9*min(1,u*5+.25)+.004,0,6)
    }
  });
  if(winter){
    for(const q of tips){
      const up=norm([q.dir[0],q.dir[1]+.25,q.dir[2]]),[right]=turnedBasis(up,r()*tau),w=.94*q.s,g=.94+r()*.12;
      for(let j=0;j<2;j++)leaves.card('leaf',along(q.p,up,w*.36),j?cross(up,right):right,up,norm([q.dir[0],.8,q.dir[2]]),w,w,[g,g*.97,g*.94],{puff:0,wind:[.03,0],low:1,mirror:r()<.5})
    }
    solid.snow.blob(at(.02,.03,-.03),.72,.13,.7,{seg:16,rings:5,lump:.22,flat:.1});
    solid.snow.blob(at(-.1,3.02,-.02),.13,.07,.13,{seg:8,rings:4,flat:.4})
  }else{
    // The crown is a bell: closed outside, open over the boughs, so that
    // whoever stands below can see the cat.
    const lobes=[];
    const ring=(n,far,y,R,V,o)=>{for(let k=0;k<n;k++){const a=o+k*tau/n+(r()-.5)*.25,q=.92+r()*.16;lobes.push({p:at(cos(a)*far,y+(r()-.5)*.24,sin(a)*far),r:R*q,v:V*q})}};
    ring(8,1.68,3.86,.86,.84,.3);ring(6,1.2,4.72,.92,.86,.7);ring(4,.66,5.42,.78,.66,.2);lobes.push({p:at(0,5.72,0),r:.72,v:.64});
    const mid=at(0,4.4,0),cat=front.cats.find(c=>c.id==='musya').safe;
    lobes.push({p:at(0,4.7,0),r:1.35,v:.86,hem:true});
    for(const l of lobes){
      const deep=hypot(l.p[0]-cat.x,l.p[1]-cat.y,l.p[2]-cat.z)<1.55?.5:.74;
      solid.core.blob(l.p,l.r*deep,l.v*deep,l.r*deep,{seg:8,rings:6,lump:.18,phase:l.p[0]*5});
      const n=l.hem?70:56,spin=r()*tau;
      for(let k=0;k<n;k++){
        const yy=1-2*(k+.5)/n,rr=sqrt(1-yy*yy),a=spin+k*gold,d=[cos(a)*rr,yy,sin(a)*rr],q=[l.p[0]+d[0]*l.r*.93,l.p[1]+d[1]*l.v*.93,l.p[2]+d[2]*l.r*.93];
        if(lobes.some(o=>o!==l&&hypot((q[0]-o.p[0])/o.r,(q[1]-o.p[1])/o.v,(q[2]-o.p[2])/o.r)<(l.hem?.62:.8)))continue;
        const far=hypot(q[0]-X,q[2]-Z);
        if(q[1]<3.7&&far<.8||hypot(q[0]-cat.x,q[1]-cat.y-.2,q[2]-cat.z)<.75)continue;
        q[1]=max(q[1],3.02+.5*pow(1-clamp(far/1.7),2));
        const n0=norm([d[0]*.6+(q[0]-mid[0])*.3,d[1]*.6+(q[1]-mid[1])*.28+.12,d[2]*.6+(q[2]-mid[2])*.3]),height=clamp((q[1]-2.9)/3.3),lit=mix(.66,1.16,height*.55+clamp(yy*.5+.5)*.45)*(.88+r()*.26);
        const f=norm([d[0]+(r()-.5)*.8,d[1]+(r()-.5)*.8,d[2]+(r()-.5)*.8]),[right,up]=turnedBasis(f,r()*tau),s=.82*(.84+r()*.34);
        own.card('lime',q,right,up,n0,s,s,[lit*mix(.92,1.1,height),lit,lit*mix(.98,.84,height)],{puff:.17,wind:[.03,.03],mirror:r()<.5,low:1})
      }
    }
    // Flowering sprigs hang from the lower leaves.
    for(let k=0;k<40;k++){
      const l=lobes[k%8],a=atan2(l.p[2]-Z,l.p[0]-X)+(r()-.5)*2.4,e=-.75+r()*.9,w=.27+r()*.09,q=[l.p[0]+cos(a)*cos(e)*l.r*1.02,l.p[1]+sin(e)*l.v*1.02-w*.3,l.p[2]+sin(a)*cos(e)*l.r*1.02];
      if(lobes.some(o=>o!==l&&hypot((q[0]-o.p[0])/o.r,(q[1]-o.p[1])/o.v,(q[2]-o.p[2])/o.r)<1))continue;
      const t=a+PI/2+(r()-.5)*.8;own.card('blossom',q,[cos(t),0,sin(t)],norm([cos(a)*-.12,1,sin(a)*-.12]),norm([cos(a),.35,sin(a)]),w,w*1.05,[1.02,1,.95],{puff:.1,wind:[.026,.05],low:1})
    }
  }
  // The hollow, with a lip of old bark round the dark.
  {
    const a=.72,y=1.34,R=girth(y),o=[cos(a),0,sin(a)],s=[-sin(a),0,cos(a)],lip=[],p=(u,v,d)=>[X+o[0]*(R+d-u*u*1.3)+s[0]*u,y+v,Z+o[2]*(R+d-u*u*1.3)+s[2]*u];
    for(let k=0;k<=16;k++){const t=k*tau/16,q=1+.08*sin(3*t+1);lip.push(p(cos(t)*.112*q,sin(t)*.165*q,.008+.02*cos(t)))}
    wood(lip,()=>.038,{sides:6,span:.12,u0:.3,tint:.95});
    solid.dark.blob(p(0,0,-.012),.12,.168,.05,{seg:12,rings:8,lump:0,yaw:PI/2-a});
    if(winter)solid.snow.tube(lip.slice(1,8).map(q=>along(q,[0,1,0],.03)),t=>.03*sin(PI*clamp(t*.9+.05)),0,5);
    else for(const [u,v] of [[.05,-.13],[-.045,-.135],[.005,-.14]])solid.nut.blob(p(u,v,.012),.021,.026,.021,{seg:6,rings:4,lump:0})
  }
  // The starling house.
  {
    const a=-.72,R=girth(2.2)+.02,g=group(still,X+cos(a)*R,2.02,Z+sin(a)*R,PI/2-a),plank=0xd9a868,edge=0xb47f45;
    box(g,edge,0,.17,.015,.06,.62,.03);box(g,plank,0,.2,.12,.21,.34,.2,.012);
    const roof=box(g,0xc0523f,0,.395,.135,.28,.028,.3,.01);roof.rotation.x=.17;
    const hole=cyl(g,0x2b1d18,0,.255,.221,.036,.036,.008,14);hole.rotation.x=PI/2;
    const rim=cyl(g,edge,0,.255,.219,.049,.049,.008,14);rim.rotation.x=PI/2;
    rod(g,edge,[0,.17,.215],[0,.17,.29],.0085);
    for(const x of [-.07,0,.07])box(g,0xc6945a,x,.2,.2205,.004,.33,.002);
    if(winter)solid.snow.blob([X+cos(a)*(R+.135),2.435,Z+sin(a)*(R+.135)],.15,.055,.155,{seg:9,rings:4,lump:.1,flat:.3,yaw:PI/2-a})
  }
  if(winter)hangFeeder(ctx,still,perches);
  return perches
}

// A little table with a roof on two ropes, sunflower seeds on the tray.
const feeder={x:lime.x+.66,y:1.72,z:lime.z-.9,ry:.62};
function hangFeeder(ctx,still,perches){
  const {solid}=ctx,{x,y,z,ry}=feeder,g=group(still,x,y,z,ry),plank=0xc98f55,dark=0x9a683c;
  box(g,plank,0,0,0,.44,.022,.32,.008);
  for(const s of [-1,1]){box(g,dark,0,.02,s*.155,.44,.045,.016);box(g,dark,s*.215,.02,0,.016,.045,.31);for(const t of [-1,1])box(g,dark,s*.195,.14,t*.135,.022,.26,.022)}
  for(const s of [-1,1]){const p=box(g,0x3f86a8,0,.305,s*.09,.52,.02,.225,.006);p.rotation.x=s*.5}
  for(const s of [-1,1])rod(g,0xe9dcc0,[s*.17,.345,0],[s*.03,1.5,0],.007);
  const r=seed(33);
  for(let i=0;i<22;i++)solid[i%3?'seedDark':'nut'].blob([x+(r()-.5)*.3,y+.018,z+(r()-.5)*.24],.014,.008,.01,{seg:4,rings:2,lump:0,yaw:r()*3});
  for(const s of [-1,1]){const p=box(g,0xffffff,0,.331,s*.098,.5,.045,.2,.02);p.rotation.x=s*.5}
  perches.feeder=[[-.12,.055],[.13,-.03]].map(([u,v])=>({x:x+cos(ry)*u+sin(ry)*v,y:y+.013,z:z-sin(ry)*u+cos(ry)*v}))
}

/* ---------- hedges, beds, weeds ---------- */

// Clipped straight and low. `foot` is the height of the planter under it.
function hedge(ctx,still,x0,x1,z,foot=0,phase=1){
  const {leaves,solid,winter}=ctx,r=seed(round(900+x0*17+z*3)+phase),d=.42,top=.53,len=x1-x0,cx=(x0+x1)/2;
  const tone=[mix(.86,1.02,r()),1,mix(.78,.95,r())];
  if(foot){
    box(still,winter?0xc3c4c6:0xc9c2b4,cx,foot/2,z,len+.1,foot,d+.12);box(still,winter?0xf6f9ff:0xd8d2c5,cx,foot-.01,z,len+.13,.035,d+.15);
    box(still,winter?0xf6f9ff:0x5a4434,cx,foot-.001,z,len+.04,.02,d+.06)
  }
  if(winter){
    box(still,0x5d4036,cx,(foot+.38)/2,z,len-.12,.38-foot,d*.4);
    const n=round(len/.085);
    for(let k=0;k<n;k++){
      const s=k%2?1:-1,x=x0+(k+.5)*len/n+(r()-.5)*.05,h=(.5-foot)*(.94+r()*.1),up=norm([(r()-.5)*.35,1,s*.3]),g=.86+r()*.22,a=(r()-.5)*.7;
      leaves.card('bush',[x,foot+h*.46,z+s*d*.36],norm([cos(a),0,sin(a)]),up,norm([0,.6,s]),h*.92,h,[g,g,g],{puff:0,wind:[.006,0],low:.72,mirror:r()<.5})
    }
    for(const s of [-1,1])for(const q of [-.09,.09])leaves.card('bush',[(s<0?x0:x1)-s*.02,foot+(.48-foot)*.46,z+q],[0,0,1],norm([s*.22,1,q]),norm([s,.6,0]),.4,.48-foot,[.95,.95,.95],{puff:0,wind:[.006,0],low:.72,mirror:q>0});
    // Pillows of snow run into each other and never rise above the hedge line.
    const m=max(2,round(len/.46));
    for(let k=0;k<m;k++)solid.snow.blob([mix(x0,x1,(k+.5)/m),.425,z+(r()-.5)*.05],len/m*.72,.085+r()*.018,.175+r()*.025,{seg:9,rings:5,lump:.16,flat:.55,phase:k*1.7+x0});
    return
  }
  box(still,0x3d7a34,cx,(foot+.42)/2,z,len-.12,.42-foot,d-.13);
  const put=(x,y,q,n,s)=>{
    const f=norm(n.map(v=>v+(r()-.5)*(n[1]>.5?.5:1.05))),[right,up]=turnedBasis(f,r()*tau),h=clamp((y-foot)/(top-foot)),lit=mix(.6,1.16,h)*(.86+r()*.28);
    leaves.card('bush',[x,y,q],right,up,norm([n[0],n[1]+.25,n[2]]),s,s,[tone[0]*lit*.96,tone[1]*lit,tone[2]*lit],{puff:.1,wind:[.006,.006],low:1,mirror:r()<.5})
  };
  const face=(n,put1)=>{for(let k=0;k<n;k++)put1((k+.5)/n+(r()-.5)*.9/n)};
  // The side one walks along gets a third row of leaves.
  for(const s of [-1,1])for(const row of s===(foot?-1:1)?[0,1,.5]:[0,1])face(max(2,round(len/(row===.5?.3:.19))),u=>put(mix(x0+.05,x1-.05,u),mix(foot+.12,.34,row)+(r()-.5)*.07,z+s*(d/2-.04),[0,.1,s],.27+r()*.07));
  for(const row of [-.25,.25])face(max(2,round(len/.2)),u=>put(mix(x0+.05,x1-.05,u),.445,z+row*d,[0,1,row*.8],.25+r()*.06));
  for(const s of [-1,1])for(const [y,q] of [[foot+.09,-.09],[foot+.12,.09],[.36,-.07],[.36,.1]])put((s<0?x0:x1)-s*.03,y,z+q,[s,.1,0],.23)
}
function hedges(ctx,still){
  // Between the road and the red pitch grows a loose one.
  [-42.6,-39.3,-36.4,-33.1,-29.8].forEach((x,i)=>plantBush({x,z:-23.72,h:.72+(i%3)*.06},i+110,ctx,true));
  hedge(ctx,still,-31.6,-26.9,-21.44);hedge(ctx,still,-26.96,-22,-21.44,0,2);
  // Planters close the gaps of the car park; behind every car the way out stays free.
  const out=front.cars.filter(c=>c.z>45).sort((a,b)=>a.x-b.x);let x=-7.2;
  for(const c of out.concat([{x:16.6,w:1.8}])){
    const end=c.x-c.w/2-.06;if(end-x>.5){const n=end-x>2.4?2:1,w=(end-x+.14)/n;for(let k=0;k<n;k++)hedge(ctx,still,x+k*w,x+k*w+w-.14,51.98,.15,k+3)}
    x=c.x+c.w/2+.06
  }
}

function flowerbed(b,i,ctx,still){
  const {leaves,own,solid,winter}=ctx,r=seed(377+i*91),wood=0xb58554,w=b.w,d=b.d,H=.17;
  for(const s of [-1,1]){box(still,wood,b.x,H/2,b.z+s*(d/2-.025),w,H,.05);box(still,shadeOf(wood,.92),b.x+s*(w/2-.025),H/2,b.z,.05,H,d-.1);
    for(const t of [-1,1])box(still,0x94683e,b.x+s*(w/2-.03),H*.56,b.z+t*(d/2-.03),.08,H*1.12,.08)}
  if(winter){
    // Tucked in for the winter: spruce boughs over the roots, snow over the boughs.
    solid.snow.blob([b.x,.1,b.z],w*.46,.1,d*.42,{seg:14,rings:5,lump:.1,flat:.3,phase:i});
    for(let k=0;k<15;k++){
      const u=(k%5+.5)/5-.5,v=floor(k/5)/2-.5,s=k%2?1:-1,a=s*(.35+r()*.5)+(r()-.5)*.4,len=.52+r()*.14,dir=norm([sin(a)*1.1,.12+r()*.16,cos(a)*(v>.2?1:v<-.2?-1:s)]),n=norm([dir[0]*.2,1,dir[2]*.2]),g=.92+r()*.2;
      leaves.card('paw',[b.x+u*(w-.42),.215+.02*(k%3)+r()*.02,b.z+v*(d-.5)],norm(cross(n,dir)),dir,n,len*.86,len,[g,g,g],{puff:.09,wind:[.004,0],low:.8,round:.2})
    }
    for(let k=0;k<6;k++)solid.snow.blob([b.x+((k%3)-1)*w*.27+(r()-.5)*.16,.25,b.z+(k<3?-1:1)*d*.16+(r()-.5)*.08],.14+r()*.07,.045,.1+r()*.04,{seg:9,rings:4,lump:.2,flat:.3,phase:k+i,yaw:r()*3});
    for(const s of [-1,1]){solid.snow.blob([b.x,H+.004,b.z+s*(d/2-.025)],w*.5,.022,.042,{seg:12,rings:4,lump:.1,flat:.2,phase:s});solid.snow.blob([b.x+s*(w/2-.025),H+.004,b.z],.04,.022,d*.5,{seg:12,rings:4,lump:.1,flat:.2,phase:s})}
    return
  }
  box(still,0x4d382b,b.x,.07,b.z,w-.09,.14,d-.09);
  // Marigolds stand behind, petunias lean out over the plank towards the path.
  const plantOne=(cell,x,z,s,lean)=>{
    const a0=r()*PI,g=.94+r()*.12;
    for(let j=0;j<2;j++){const a=a0+j*PI/2+(r()-.5)*.3;own.card(cell,[x,.13+s*.4,z+lean*.1],[cos(a),0,sin(a)],norm([0,1,lean]),norm([0,1,.35]),s,s*.88,[g,g,g],{puff:.08,wind:[.012,0],low:.72,round:.3,mirror:r()<.5})}
    own.card(cell,[x,.13+s*.56,z+lean*.16],[1,0,0],norm([0,.42,-1]),norm([0,1,.5]),s*.96,s*.82,[g*1.05,g*1.05,g*1.05],{puff:.16,wind:[.01,.01],low:.95,round:.4,mirror:r()<.5})
  };
  for(let k=0;k<6;k++)plantOne('tagetes',b.x+(k-2.5)*(w-.34)/5+(r()-.5)*.05,b.z-.22+(r()-.5)*.05,.4+r()*.06,0);
  for(let k=0;k<5;k++)plantOne(k%2^i?'violet':'petunia',b.x+(k-2)*(w-.42)/4+(r()-.5)*.05,b.z+.02+(r()-.5)*.05,.36+r()*.05,.15);
  for(let k=0;k<6;k++)plantOne((k+i)%2?'petunia':'violet',b.x+(k-2.5)*(w-.32)/5+(r()-.5)*.05,b.z+.27,.36+r()*.05,.5)
}
const shadeOf=(hex,k)=>new T.Color(hex).multiplyScalar(k).getHex();

// Weeds follow the kerbs, the fence and the feet of things, where no mower goes.
const dust=[{x:-5,z:44.5},{x:-25.5,z:55.7}];
function weeds(ctx){
  const {own,winter}=ctx,r=seed(5003);
  const inside=(b,x,z,m)=>x>b.x0-m&&x<b.x1+m&&z>b.z0-m&&z<b.z1+m;
  const clear=(x,z,m)=>!front.paving.some(b=>inside(b,x,z,m))&&!front.roads.some(b=>inside(b,x,z,m))&&!blocks.some(b=>inside(b,x,z,m*.4))&&
    !front.flowerbeds.some(b=>abs(x-b.x)<b.w/2+.12&&abs(z-b.z)<b.d/2+.12)&&!dust.some(d=>hypot(x-d.x,z-d.z)<.62)&&hypot(x-lime.x,z-lime.z)>.5;
  const tuft=(cell,x,z,h,w,tint)=>{
    const a0=r()*PI;
    for(let k=0;k<2;k++){const a=a0+k*PI/2+(r()-.5)*.4;own.card(cell,[x,h*.47,z],[cos(a),0,sin(a)],[0,1,0],[0,1,0],w,h,tint,{puff:0,wind:[.09*h,0],low:.86,round:0,mirror:r()<.5})}
  };
  const grow=(x,z,tall)=>{
    if(!clear(x,z,.07))return;
    const g=.92+r()*.16,k=r();
    if(winter){if(k<.34)tuft('daisy',x,z,.34+r()*.16+tall*.1,.36+r()*.08,[g,g,g]);else tuft('grass',x,z,.22+r()*.14+tall*.1,.3+r()*.08,[g,g,g]);return}
    if(k<.5)tuft('grass',x,z,.17+r()*.12+tall*.12,.28+r()*.12,[g,g,g*.95]);
    else if(k<.74)tuft('clover',x,z,.2+r()*.05,.32+r()*.1,[g,g,g]);
    else if(k<.9)tuft('daisy',x,z,.2+r()*.08+tall*.08,.2+r()*.07,[g,g,g]);
    else tuft('chicory',x,z,.28+r()*.1+tall*.12,.22+r()*.06,[g,g,g])
  };
  // [x0,z0,x1,z1, distance between clumps, extra height]
  for(const [x0,z0,x1,z1,step,tall] of [
    [-25.46,-17.6,-25.46,45.2,2.3,0],[-25.3,45.26,15.3,45.26,2.2,0],[-27,47.34,-7.7,47.34,1.7,0],
    [-17.54,47.6,-17.54,62.2,2,0],[-15.66,47.6,-15.66,62.2,2,0],[-31.2,62.26,-7.7,62.26,2,0],[-31.2,64.14,-7.7,64.14,2,0],
    [-31.4,65.86,-7.6,65.86,.62,1],[-31.34,47.7,-31.34,65.7,1.1,.7],[-7.64,52.1,-7.64,65.7,1.1,.7],
    [-20.46,-17.3,-20.46,39.6,2.6,.3],[-20,39.96,15.3,39.96,2.4,.3]
  ]){
    const len=hypot(x1-x0,z1-z0);
    for(let q=r()*step;q<len;q+=step*(.35+r()*1.3)){
      const u=q/len,o=(r()-.5)*.12;grow(mix(x0,x1,u)+(z0===z1?0:o),mix(z0,z1,u)+(z0===z1?o:0),tall);
      if(r()<.35)grow(mix(x0,x1,u)+(z0===z1?.24:o),mix(z0,z1,u)+(z0===z1?o:.24),tall)
    }
  }
  // Around the lime, the stump and the log.
  for(let k=0;k<11;k++){const a=k*gold,d=.62+r()*.3;grow(lime.x+cos(a)*d,lime.z+sin(a)*d,.4)}
  for(const p of front.props)if(p.kind==='stump'||p.kind==='log'||p.kind==='dogsign'||p.kind==='lamp'&&p.z>50)for(let k=0;k<4;k++){
    const s=k%2?1:-1,t=k<2;grow(p.x+(t?s*(p.w/2+.1):(r()-.5)*p.w),p.z+(t?(r()-.5)*p.d:s*(p.d/2+.1)),.2)
  }
}

/* ---------- the street ---------- */

// Trees of the pavement: older than ours, cut high over the walkers, seen
// through the fence, so with fewer and bigger tufts.
const avenue={
  maple:{top:4.1,fork:2.45,limbs:5,rise:1.05,len:[1.15,.7],bend:.4,trunk:.07,bark:'bark',cell:'leaf',size:.8,lobes:[[0,3.7,0,.86,.72],[.16,4.35,.1,.6,.52]],ring:[4,.74,3.35,.62,.54]},
  rowan:{top:4.3,fork:2.4,limbs:5,rise:1.6,len:[1.35,.8],bend:.2,trunk:.066,bark:'grey',cell:'leaf',size:.78,lobes:[[0,3.5,0,.72,.7],[.05,4.4,.05,.56,.56]],ring:[4,.6,3.4,.56,.56]}
};
const planted=[-30.2,-25.4,-14.4,-8.4,4.4,11.8,18.2],pavementRow=68.35;
function street(ctx,still){
  const {solid,winter}=ctx;
  planted.forEach((x,i)=>{
    plantTree({x,z:pavementRow,kind:'maple',habit:avenue[i%3===1?'rowan':'maple'],free:true,thin:.36},i+60,ctx);
    // A square of soil in the paving.
    box(still,winter?0xf4f7fd:0x7a5c45,x,.012,pavementRow,.84,.03,.84);
    for(const s of [-1,1]){box(still,0xbab6ae,x+s*.45,.022,pavementRow,.07,.05,.97);box(still,0xbab6ae,x,.022,pavementRow+s*.45,.83,.05,.07)}
  })
}
function beyond(winter){
  const {cells:C,W,H}=yardPicture,pos=[],nor=[],uv=[],col=[],aux=[],idx=[],r=seed(7703);let n=0;
  const card=(cell,x,z,w,h,k=1,y=0,crop=0)=>{
    const [cx,cy,cw,ch]=C[cell],flip=r()<.5,tint=[k*(.93+r()*.12),k*(.95+r()*.08),k*(.9+r()*.12)];
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x,y+h*v,z);aux.push((u-.5)*w,0);nor.push(-.35,.85,-.4);col.push(...tint);
      uv.push((cx+5+(flip?1-u:u)*(cw-10))/W,(cy+4+(crop+(1-crop)*(1-v))*(ch-8))/H)
    }
    idx.push(n,n+1,n+2,n,n+2,n+3);n+=4
  };
  const inside=(x,z,b,m)=>x>b[0]-m&&x<b[1]+m&&z>b[2]-m&&z<b[3]+m,S=front.school;
  const free=(x,z)=>!neighbours.some(b=>b.wings.some(w=>inside(x,z,w,1.4)))&&!inside(x,z,[S.x0,S.x1,S.z0,S.z1],1)&&!front.roads.some(b=>inside(x,z,[b.x0,b.x1,b.z0,b.z1],.4));
  const tree=(x,z,s=1,fir=.1)=>{
    x+=(r()-.5)*1.2;if(!free(x,z))return;
    const k=r(),t=s*(4.4+r()*1.6);
    if(k<fir)card('fir',x,z,t*.86,t*1.06);else if(k<fir+.24)card('slim',x,z,t*1.02,t*1.12);else card('round',x,z,t*.95,t)
  };
  const shrub=(x,z,s=1)=>{x+=(r()-.5)*.5;z+=(r()-.5)*.4;if(free(x,z))card('shrub',x,z,s*(1.7+r()*.6),s*(1.05+r()*.35),1,-.05,.36)};
  const row=(put,x0,z0,x1,z1,step,s,q)=>{const m=round(hypot(x1-x0,z1-z0)/step);for(let i=0;i<=m;i++)put(mix(x0,x1,i/m),mix(z0,z1,i/m),s,q)};
  // Both sides of the street, thinning out with the distance.
  row(tree,-93,68.35,-40,68.35,7.4,.9,0);row(tree,34,68.35,93,68.35,7.4,.9,0);
  row(tree,-92,80.3,92,80.3,6.6,1,0);
  // In front of the school: a clipped hedge, limes, a few blue spruces by the doors.
  row(shrub,S.x0+1,S.z0-2.4,S.x1-1,S.z0-2.4,2.3,.9);row(tree,S.x0+3,S.z0-4,S.x1-3,S.z0-4,8.8,1.05,.3);row(tree,S.x0-3.5,S.z0-4,S.x0-3.5,S.z1,5,1.1);row(tree,S.x1+3.5,S.z0+2,S.x1+3.5,S.z1+2,5,1.1);
  // Beyond the lane and behind the car park.
  row(shrub,-41.7,11,-41.7,65,2.7,.85);row(tree,-43.4,13,-43.4,64,6.2,.95);
  row(shrub,-37.6,38,-37.6,65,2.6,.8);row(tree,-48,30,-86,34,9,1.05);row(tree,-46,56,-90,58,8.4,1);
  row(shrub,20.2,47,20.2,61,2.4,.85);row(shrub,3,62.6,18.6,62.6,2.2,.85);
  const g=new T.BufferGeometry(),f=(a,k)=>new T.BufferAttribute(new Float32Array(a),k);
  g.setAttribute('position',f(pos,3));g.setAttribute('normal',f(nor,3));g.setAttribute('uv',f(uv,2));g.setAttribute('color',f(col,3));g.setAttribute('aux',f(aux,2));g.setIndex(idx);
  return g
}

/* ---------- birds ---------- */

// Sparrows and bullfinches have the same body and two coats of paint.
const coats={
  sparrow(p,n,c,part){
    if(part==='head'){
      c.setHex(0x8e8577);
      if(p.y<.132)c.setHex(abs(p.x)>.018&&p.z>.02?0xf1e9dc:0x8f5a38);
      if(p.y<.124&&p.z>.05&&abs(p.x)<.022)c.setHex(0x2d2624);
      return
    }
    c.setHex(part==='tail'?0x6d4b34:n.y>.15&&p.y>.06?(sin(p.x*190)*sin(p.z*60)>.1?0x63492f:0x98754f):0xe0d5c4);
    if(part==='body'&&p.z>.028&&p.y>.076)c.setHex(0x3a2f2b)
  },
  bullfinch(p,n,c,part){
    if(part==='head'){c.setHex(p.y>.128||p.z>.066?0x26262e:0xee5a45);return}
    if(part==='tail'){c.setHex(p.z>-.085?0xf6f3ee:0x26262e);return}
    c.setHex(p.z<-.045&&p.y<.05?0xf3efe9:n.y>.1&&p.y>.072&&p.z<.03?0x8290a3:0xee5a45)
  }
};
function birdShape(coat){
  const m=sculpt(),part=name=>(p,n,c)=>coat(p,n,c,name);
  m.add(new T.SphereGeometry(1,10,7).scale(.05,.05,.07).rotateX(-.42).translate(0,.066,-.012),0,part('body'));
  m.add(new T.SphereGeometry(1,10,8).scale(.0385,.0365,.039).translate(0,.127,.034),0,part('head'));
  m.add(new T.BoxGeometry(.034,.009,.075,1,1,2).rotateX(-.16).translate(0,.045,-.098),0,part('tail'));
  m.add(new T.ConeGeometry(.0125,.026,5).rotateX(PI/2+.12).translate(0,.12,.081),0x4a3f3a);
  for(const s of [1,-1]){
    m.add(new T.CircleGeometry(.0085,8).rotateY(s*.95).translate(s*.0318,.1345,.0574),0x17131a);
    m.add(new T.CircleGeometry(.003,4).rotateY(s*.95).translate(s*.0332,.1375,.0592),0xffffff);
    m.add(new T.CylinderGeometry(.0035,.0035,.03,3,1,true).translate(s*.017,.012,.002),0x8a5f4c);
    m.add(new T.BoxGeometry(.012,.004,.026).translate(s*.017,.002,.009),0x8a5f4c)
  }
  return m.merge()
}
// The right wing along +X with the leading edge at +Z, slightly hollow.
function wingShape(paint){
  const m=sculpt(),edge=[[0,.024],[.05,.031],[.098,.018],[.126,-.012],[.092,-.038],[.045,-.046],[0,-.03]],pos=[.05,.009,-.006],idx=[];
  for(const [x,z] of edge)pos.push(x,-1.4*pow(max(0,x-.03),2),z);
  for(let i=0;i<edge.length;i++)idx.push(0,1+i,1+(i+1)%edge.length);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  g.setAttribute('uv',new T.Float32BufferAttribute(new Array(pos.length/3*2).fill(0),2));g.computeVertexNormals();
  m.add(g,0,paint);return m.merge()
}
const wingCoats=[(p,n,c)=>c.setHex(p.x>.08?0x55402f:p.z>.018?0xeadbc3:0x8f6a47),(p,n,c)=>c.setHex(p.x>.08||p.z<-.04?0x26262e:p.z>.02?0x6f7c90:0xe8ebf0)];

function makeBirds(root,winter,zones){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    // A mirrored wing turns its faces inside out; turn the normals along.
    s.vertexShader='attribute vec3 other;attribute float coat;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      #ifdef USE_INSTANCING
        objectNormal*=sign(dot(cross(instanceMatrix[0].xyz,instanceMatrix[1].xyz),instanceMatrix[2].xyz));
      #endif`).replace('#include <color_vertex>','#include <color_vertex>\nvColor=mix(color,other,coat);')
  };
  material.customProgramCacheKey=()=>'front-birds';
  const rnd=seed(4711),birds=[];
  zones.forEach((zone,k)=>zone.coats.forEach(coat=>{
    const i=birds.length,spot=zone.spots.filter(s=>!s.owner)[0];if(!spot)return;
    const b={i,zone,coat,spot,size:(coat?1.14:1)*(.95+rnd()*.12),x:spot.x,y:spot.y,z:spot.z,yaw:rnd()*tau,face:0,pitch:0,roll:0,open:0,beat:rnd()*9,sink:0,hop:0,
      fly:false,wait:3+rnd()*11,act:'look',timer:rnd(),t:0,T:1,ax:0,ay:0,az:0,side:0,ox:0,oz:0,tx:0,tz:0,puff:0};
    b.face=b.yaw;spot.owner=b;birds.push(b)
  }));
  const total=birds.length,pair=(a,b)=>{a.setAttribute('other',b.attributes.color);return a};
  const body=new T.InstancedMesh(pair(birdShape(coats.sparrow),birdShape(coats.bullfinch)),material,total),wing=new T.InstancedMesh(pair(wingShape(wingCoats[0]),wingShape(wingCoats[1])),material,total*2);
  body.geometry.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(birds.map(b=>b.coat)),1));
  wing.geometry.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(total*2).map((_,i)=>birds[i>>1].coat),1));
  const shade=new T.InstancedMesh(new T.CircleGeometry(1,10).rotateX(-PI/2),new T.MeshBasicMaterial({color:winter?0x3d4a70:0x2c3a22,transparent:true,opacity:.3,depthWrite:false}),total);
  const puffs=winter?null:new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xdcc7a2,transparent:true,opacity:.3,depthWrite:false}),14);
  const meshes=[body,wing,shade];if(puffs)meshes.push(puffs);
  for(const m of meshes){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m)}
  shade.renderOrder=3;if(puffs)puffs.renderOrder=4;
  const clouds=[];if(puffs)for(let i=0;i<14;i++)clouds.push({x:0,y:-1,z:0,vx:0,vz:0,age:9});
  let nextCloud=0;

  const near=(threats,x,z,d)=>{for(let i=0;i<threats.length;i++)if(hypot(threats[i].x-x,threats[i].z-z)<(i?d*.75:d))return true;return false};
  function leave(b,threats,fright){
    // Reservoir choice: no lists are made in a frame.
    let to=null,n=0;
    for(const s of b.zone.spots){
      if(s.owner||fright&&s.y<1.3||near(threats,s.x,s.z,s.y>1.4?.2:2.6))continue;
      n++;if(rnd()*n<1)to=s
    }
    if(!to){b.wait=fright?.4:2;return}
    b.spot.owner=null;to.owner=b;b.spot=to;b.fly=true;b.t=0;b.ax=b.x;b.ay=b.y;b.az=b.z;b.side=(rnd()-.5)*1.1;
    b.T=.4+hypot(to.x-b.x,to.y-b.y,to.z-b.z)/(fright?4.6:3.4)
  }
  function sit(b,dt,threats){
    const s=b.spot,low=s.y<.3;
    b.wait-=dt;b.timer-=dt;
    if(s.y<1.3&&near(threats,b.x,b.z,1.9)){leave(b,threats,true);if(b.fly)return}
    else if(b.wait<0){leave(b,threats,false);if(b.fly)return}
    if(b.timer<=0){
      const k=rnd();b.hop=0;
      if(s.kind==='dust'&&k<.72){b.act='bath';b.timer=1.1+rnd()*1.3}
      else if((low||s.kind==='seeds')&&k<.6){b.act='peck';b.timer=.5+rnd()*.7}
      else if(low&&s.kind!=='dust'&&k<.85){b.act='hop';b.timer=.34;b.ox=b.x;b.oz=b.z;const a=rnd()*tau,q=.12+rnd()*.12;b.tx=s.x+cos(a)*q;b.tz=s.z+sin(a)*q;b.face=atan2(b.tx-b.x,b.tz-b.z)}
      else{b.act='look';b.timer=.5+rnd()*1.6;b.face=b.yaw+(rnd()-.5)*(s.kind==='bough'?1:2.4)}
    }
    let pitch=0,roll=0,open=0,sink=0,y=0;
    if(b.act==='peck')pitch=.85*pow(abs(sin(b.timer*8)),1.5);
    else if(b.act==='hop'){const u=1-clamp(b.timer/.34);b.x=mix(b.ox,b.tx,u);b.z=mix(b.oz,b.tz,u);y=.05*sin(PI*u)}
    else if(b.act==='bath'){
      // Down on the belly, wings beating the dust over the back.
      const w=smooth(sin(b.timer*5+b.i)*1.6+.7);sink=.022;roll=.32*sin(b.timer*19)*w;pitch=-.12;open=.42*w;b.beat+=dt*62*w;b.face+=dt*w*.8;b.puff-=dt*w;
      if(b.puff<0&&puffs){
        b.puff=.13;const c=clouds[nextCloud=(nextCloud+1)%14],a=rnd()*tau;c.x=b.x+cos(a)*.07;c.z=b.z+sin(a)*.07;c.y=b.y+.02;c.vx=cos(a)*.16;c.vz=sin(a)*.16;c.age=0
      }
    }
    const e=1-exp(-dt*16),d=atan2(sin(b.face-b.yaw),cos(b.face-b.yaw));
    b.yaw+=d*e;b.pitch+=(pitch-b.pitch)*(1-exp(-dt*26));b.roll+=(roll-b.roll)*(1-exp(-dt*30));b.open+=(open-b.open)*(1-exp(-dt*20));b.sink+=(sink-b.sink)*e;
    b.y=s.y+y
  }
  function fly(b,dt){
    b.t=min(1,b.t+dt/b.T);
    const s=b.spot,u=b.t,k=smooth(u),dx=s.x-b.ax,dz=s.z-b.az,l=hypot(dx,dz)||1,arc=sin(PI*u),px=b.x,pz=b.z,py=b.y;
    b.x=b.ax+dx*k-dz/l*b.side*arc;b.z=b.az+dz*k+dx/l*b.side*arc;b.y=mix(b.ay,s.y,k)+(.28+.1*l)*arc;
    const vx=b.x-px,vz=b.z-pz,v=hypot(vx,vz);
    if(v>dt*.4){const d=atan2(vx,vz)-b.yaw;b.yaw+=atan2(sin(d),cos(d))*(1-exp(-dt*12))}
    // Sparrows fly in bounds: a burst of strokes, then a short glide.
    const land=smooth((u-.8)*5),burst=max(land,smooth(sin(u*b.T*9)*2+1.1));
    b.pitch+=(-.35*clamp((b.y-py)/max(dt,.001)*.4)-.5*land-b.pitch)*(1-exp(-dt*12));b.roll+=-b.roll*(1-exp(-dt*9));b.sink=0;
    b.open+=((.35+.65*burst)-b.open)*(1-exp(-dt*22));b.beat+=dt*66;
    if(u>=1){b.fly=false;b.x=s.x;b.z=s.z;b.y=s.y;b.act='look';b.timer=.3+rnd();b.face=s.face===undefined?b.yaw:s.face+(rnd()-.5)*.8;b.wait=5+rnd()*13;b.hop=0}
  }

  const B=body.instanceMatrix.array,Q=wing.instanceMatrix.array,S=shade.instanceMatrix.array,m=new Float32Array(9);
  function write(out,i,ax,ay,az,bx,by,bz,cx,cy,cz,x,y,z){
    i*=16;out[i]=ax;out[i+1]=ay;out[i+2]=az;out[i+3]=0;out[i+4]=bx;out[i+5]=by;out[i+6]=bz;out[i+7]=0;
    out[i+8]=cx;out[i+9]=cy;out[i+10]=cz;out[i+11]=0;out[i+12]=x;out[i+13]=y;out[i+14]=z;out[i+15]=1
  }
  function child(out,i,b,y0,ax,ay,az,bx,by,bz,cx,cy,cz,x,y,z){
    write(out,i,m[0]*ax+m[3]*ay+m[6]*az,m[1]*ax+m[4]*ay+m[7]*az,m[2]*ax+m[5]*ay+m[8]*az,
      m[0]*bx+m[3]*by+m[6]*bz,m[1]*bx+m[4]*by+m[7]*bz,m[2]*bx+m[5]*by+m[8]*bz,
      m[0]*cx+m[3]*cy+m[6]*cz,m[1]*cx+m[4]*cy+m[7]*cz,m[2]*cx+m[5]*cy+m[8]*cz,
      m[0]*x+m[3]*y+m[6]*z+b.x,m[1]*x+m[4]*y+m[7]*z+y0,m[2]*x+m[5]*y+m[8]*z+b.z)
  }
  function draw(b){
    const cy=cos(b.yaw),sy=sin(b.yaw),cp=cos(b.pitch),sp=sin(b.pitch),cr=cos(b.roll),sr=sin(b.roll),s=b.size,y=b.y-b.sink*s;
    m[0]=(cy*cr+sy*sp*sr)*s;m[1]=cp*sr*s;m[2]=(-sy*cr+cy*sp*sr)*s;m[3]=(-cy*sr+sy*sp*cr)*s;m[4]=cp*cr*s;m[5]=(sy*sr+cy*sp*cr)*s;m[6]=sy*cp*s;m[7]=-sp*s;m[8]=cy*cp*s;
    write(B,b.i,m[0],m[1],m[2],m[3],m[4],m[5],m[6],m[7],m[8],b.x,y,b.z);
    const o=smooth(b.open),k=1-o,flap=.95*sin(b.beat)*o+.15;
    for(let j=0;j<2;j++){
      const q=j?-1:1;
      let ux=q*cos(flap)*o-q*.2*k,uy=sin(flap)*o-.2*k,uz=-.1*o-k,vx=q*.52*k,vy=-.8*k,vz=o+.1*k,l=1/hypot(ux,uy,uz);ux*=l;uy*=l;uz*=l;
      l=ux*vx+uy*vy+uz*vz;vx-=l*ux;vy-=l*uy;vz-=l*uz;l=1/hypot(vx,vy,vz);vx*=l;vy*=l;vz*=l;
      child(Q,b.i*2+j,b,y,ux,uy,uz,q*(vy*uz-vz*uy),q*(vz*ux-vx*uz),q*(vx*uy-vy*ux),vx,vy,vz,q*(.034+.009*k),.084-.008*k,.02+.012*k)
    }
    const r=.062*s*clamp(1.1-(b.y-floorY)*.9);write(S,b.i,r,0,0,0,1,0,0,0,r*1.2,b.x,floorY+.006,b.z)
  }
  const nobody=[];
  function update(dt,t,threats){
    const h=min(dt,.1),list=threats||nobody;
    for(const b of birds){if(h>0)b.fly?fly(b,h):sit(b,h,list);draw(b)}
    if(puffs){
      const P=puffs.instanceMatrix.array;
      for(let i=0;i<clouds.length;i++){const c=clouds[i],u=clamp((c.age+=h)/.75),r=u<1?.016+.05*sin(PI*pow(u,.6)):0;c.x+=c.vx*h;c.z+=c.vz*h;c.y+=h*.1;write(P,i,r,0,0,0,r*.8,0,0,0,r,c.x,c.y,c.z)}
      puffs.instanceMatrix.needsUpdate=true
    }
    body.instanceMatrix.needsUpdate=wing.instanceMatrix.needsUpdate=shade.instanceMatrix.needsUpdate=true
  }
  update(0,0);
  return {update,birds}
}

/* ---------- all together ---------- */

export function makeFrontGreenery(season){
  const winter=season==='winter',root=new T.Group(),still=group(root);root.name='front-greenery';
  const shared={uTime:{value:0},uLevel:{value:0},uSpark:{value:0},uAge:{value:9}};
  const names={bark:0x7d5e4b,grey:0x8b7a70,birch:0xf1efe8,ink:0x3a3738,snow:0xffffff,core:0x2f6a2c,coreLight:0x5f8f35,twig:0x8a5f4e,stake:0xe2c496,stakeEnd:0xf0dcb4,tie:0x3f7fb0,
    limb:0x806e5e,dark:0x241814,nut:0xb5743c,seedDark:0x3b3230,dust:0xcfb488};
  const solid={};for(const k in names)solid[k]=mass();
  const leaves=sheet(),own=sheet(plan),ctx={leaves,own,solid,winter};
  // Trees by the paths carry their crowns over the walkers' heads.
  const lift=(h,k)=>Object.assign({},h,{limbs:winter?h.limbs:4,top:h.top+k,fork:h.fork+k*.8,lobes:h.lobes.map(([x,y,z,R,V])=>[x,y+k,z,R,V]),ring:h.ring.map((v,i)=>i===2?v+k:v)});
  const tall={maple:lift(habit.maple,.42),rowan:lift(habit.rowan,.2),birch:lift(habit.birch,.55)};
  const perches=front.trees.map((t,i)=>plantTree(Object.assign({},t,{habit:tall[t.kind],thin:.6}),i+20,ctx));
  front.bushes.forEach((b,i)=>plantBush(Object.assign({},b,{neat:b.z>39&&b.z<48||b.x===-21.4&&b.z>25}),i+80,ctx));
  const boughs=plantLime(ctx,still);
  street(ctx,still);hedges(ctx,still);front.flowerbeds.forEach((b,i)=>flowerbed(b,i,ctx,still));weeds(ctx);
  const ground=(x,z,kind)=>({x,y:floorY,z,kind});
  const bowl=d=>[[0,.12],[.2,-.12],[-.21,-.06]].map(([x,z])=>({x:d.x+x,y:.022,z:d.z+z,kind:'dust'}));
  const bough=({p})=>({x:p[0],y:p[1]-.004,z:p[2],kind:'bough'});
  if(!winter)dust.forEach((d,i)=>{solid.dust.blob([d.x,.004,d.z],.52,.02,.4,{seg:22,rings:4,lump:.16,phase:i,flat:.2,yaw:i})});
  for(const k in names)solid[k].into(still,names[k]);
  bake(still);
  const map=yardAtlas(winter);
  const mesh=(sheet,map,far)=>{const m=new T.Mesh(sheet,leafMaterial(map,shared,far));m.castShadow=m.receiveShadow=!far;root.add(m);return m};
  mesh(leaves.geometry(),map,false);mesh(own.geometry(),atlas(winter,plan),false);
  const far=mesh(beyond(winter),map,true);far.frustumCulled=false;far.renderOrder=1;
  // Around the lime, on the lawn by the short wing, and on the rowan by the corner.
  const [a,b]=dust,bed=front.flowerbeds[1];
  const birds=makeBirds(root,winter,winter?[
    {coats:[1,0,1,0],spots:[...boughs.feeder.map(p=>Object.assign({kind:'seeds'},p)),ground(feeder.x+.1,feeder.z-.25,'seeds'),ground(feeder.x-.28,feeder.z+.12,'seeds'),...boughs.slice(0,6).map(bough),ground(-21.6,55.2)]},
    {coats:[1,1],spots:[...perches[4].slice(0,5).map(bough)]},
    {coats:[0,0],spots:[ground(-6.6,43.5),ground(-3.1,44.3),...perches[5].slice(1,5).map(bough),{x:-2.6,y:.52,z:51.98,kind:'bough'}]}
  ]:[
    {coats:[0,0,0],spots:[...bowl(b),...boughs.slice(0,5).map(bough),ground(-22.2,55.3),ground(-21.4,59.4)]},
    {coats:[0,0,0,0,0],spots:[...bowl(a),ground(-6.4,43.4),ground(-2.9,44.3),ground(-8.1,43.2),...perches[5].slice(0,4).map(bough),{x:bed.x-.5,y:.172,z:bed.z+.42,kind:'bough'},{x:-2.6,y:.52,z:51.98,kind:'bough'}]}
  ]);
  return {root,birds:birds.birds,
    // `threats` is optional: [Lili, the girl, ...]; low birds make way for them.
    update(dt,t,threats){shared.uTime.value=t;birds.update(dt,t,threats)}
  }
}
