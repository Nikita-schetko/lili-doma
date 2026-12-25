// The windows of the flat show the street of the yard: the same side, the same height, the same
// places. Who comes by down there is checked too, and what the pictures weigh.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {anchor,eyeOf,leanOf,horizonOf,pane,rows,toFlat} from '../src/street-frame.js';
import {makeStreetLife,lawn,sizes,sees,ways} from '../src/street-life.js';
import {album,family,pictures} from '../build.mjs';
import {house,home} from '../src/yard/layout.js';
import {cars,kadjar,west} from '../src/yard/front.js';

const near=(a,b,e=1e-9)=>assert(Math.abs(a-b)<e,a+' is not '+b);
// Usual places of the lens: the nursery, the living room, the balcony, right behind the glass.
const lenses=[{x:8.15,y:1.43,z:-1.4},{x:-.6,y:1.43,z:-1.4},{x:4.4,y:1.43,z:-3.4},{x:8.15,y:1.43,z:-2.9},{x:4.4,y:.95,z:-4.2}];
// How a lens that looks along the flat sees a place of the yard: right, up, distance.
const seen=(p,x,y,z,lean)=>{const q=toFlat(rows(p,lean),x,y,z),d=p.z-q.z;return {right:(q.x-p.x)/d,up:(q.y-p.y)/d,far:d}};

// ---- The 4th floor, and nothing is moved nearer or lower
assert.equal(anchor.high,house.base+house.floor*3);
for(const p of lenses){
  const e=eyeOf(p);near(e.y,anchor.high+p.y);
  assert(e.y>8.5&&e.y<9.8,'the lens is about nine metres above the yard');
  // The horizon is at the height of the eye, and so is the 4th floor of the house across.
  for(const x of [-30,-62,-300])near(seen(p,x,e.y,-10,0).up,0);
  const floor=house.base+house.floor*3;assert(e.y>floor&&e.y<floor+house.floor,'the lens is level with the 4th floor across');
  // One metre is one metre: distances are those of the yard.
  for(const [x,y,z] of [[kadjar.x,0,kadjar.z],[-62,8,5],[-45,0,-18]]){
    const a=toFlat(rows(p,0),x,y,z);near(Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z),Math.hypot(x-e.x,y-e.y,z-e.z))
  }
  // The only help is the tilt: everything goes up by the same angle, upright stays upright.
  const lean=leanOf(p);assert(lean>=0&&lean<.5);
  for(const [x,y,z] of [[kadjar.x,0,kadjar.z],[-62,14,5],[-45,0,-18]]){
    const a=seen(p,x,y,z,0),b=seen(p,x,y,z);near(b.right,a.right);near(b.far,a.far);near(b.up-a.up,lean)
  }
}

// ---- The horizon on the panes. No map that leans against the glass: from the usual places of the
// rooms it lies at 55–75 % of the pane, above it the house across, below it playground and lawn.
{
  const at=(y,z)=>horizonOf({x:0,y,z});
  // The lenses of Lili and the cats (1.43) and of the girl (1.82), from the door to a metre and
  // a half before the sill, as they stand in the game.
  for(const y of [1.43,1.5,1.63,1.82])for(let z=4.4;z>-1.6;z-=.1)assert(at(y,z)>.55&&at(y,z)<=.75,'horizon '+at(y,z)+' at '+y+', '+z);
  // Close to the sill one leans over a little, but the storeys across stay in the picture.
  for(const y of [1.43,1.82])for(let z=-1.6;z>-2.9;z-=.1)assert(at(y,z)>=.735&&at(y,z)<.86);
  // A lens near the floor finds more sky, a raised one looks farther down.
  assert(at(.95,-1.4)<at(1.43,-1.4)-.15&&at(2.25,-1.4)>at(1.43,-1.4));
  // Nothing jumps: neither when one walks nor when the lens goes up and down, not even at the glass.
  for(let y=.7;y<2.4;y+=.05)for(let z=4.4;z>-6.4;z-=.05){
    const a=leanOf({x:0,y,z});assert(a>=0&&a<=.42);
    assert(Math.abs(leanOf({x:0,y,z:z-.02})-a)<.012,'the picture jumps at '+z);assert(Math.abs(leanOf({x:0,y:y+.02,z})-a)<.02,'the picture jumps at height '+y)
  }
  // On the pane: where a place of the yard is seen, across and above the sill.
  const on=(p,x,y,z)=>{const q=seen(p,x,y,z),d=p.z-pane.z;return {x:p.x+q.right*d,up:p.y+q.up*d-pane.y}};
  // Friends on the lawn: from every place at a window there is one that the lens sees past the pots
  // and the hero himself, and in the middle of the room at least their heads look over the sill.
  for(const [y,back] of [[1.43,2.42],[1.82,2.5]])for(const [xs,z0] of [[[7.4,7.8,8.15,8.5,8.9],-4.1],[[-.5,-.1,.3,.7,1],-4.1],[[4,4.4,4.8],-3.4]])for(const x of xs)for(let z=z0;z>-4.8;z-=.1)
    assert(lawn.some(q=>sees(q,eyeOf({x,y,z:z+back}),{x,z})),'nobody to be seen from '+x+', '+z);
  for(const q of lawn.slice(0,3))for(const h in sizes)for(const p of [{x:8.15,y:1.43,z:-.9},{x:.2,y:1.43,z:-.9}])assert(on(p,q[0],(h==='girl'?1.3:.7)*sizes[h],q[1]).up>.1,h+' is under the sill');
  // From the middle of a room the neighbour walks along the house across, all of him above the sill.
  const far=ways.find(w=>w.slot===6);for(const z of [-.4,-.9])assert(on({x:8.15,y:1.43,z},far.x,0,-14).up>.02)
}

// ---- What is to the left in the yard is to the left in the window
for(const p of lenses){
  const e=eyeOf(p),place=q=>seen(p,q.x,0,q.z);
  // Out of the window one looks to the street side, −x; there −z is to the right.
  assert(seen(p,-60,0,e.z).far>0&&seen(p,-12,0,e.z).far<0);
  const row=cars.filter(c=>c.x===kadjar.x).concat(kadjar).sort((a,b)=>b.z-a.z).map(place);
  for(let i=1;i<row.length;i++)assert(row[i].right>row[i-1].right,'the cars stand in the same order');
}
// The balcony with the geraniums is the balcony of the flat, and the Kadjar stands before it.
{
  const p=lenses[2],k=seen(p,kadjar.x,kadjar.h,kadjar.z);
  assert(home.z<-9&&home.z>-11.4&&Math.abs(home.z-anchor.yard)<1.2);
  assert(Math.abs(k.right)<.12,'the Kadjar is right in front of the balcony');
  assert(k.up<-.2,'and clearly below');
  assert(anchor.x<west.x1&&anchor.x>kadjar.x)
}
// Near things pass by in front of the far ones when somebody walks along the window.
{
  const a=lenses[0],b={...a,x:a.x+.6},move=(x,z)=>seen(b,x,0,z).right-seen(a,x,0,z).right;
  assert(move(kadjar.x,-11)<move(-45,-11)*2&&move(-45,-11)<move(-62,-11)&&move(-62,-11)<move(-300,-11)&&move(-300,-11)<0)
}

// ---- The pictures: both seasons with everything, light enough. There is a made-up set and, at the
// family's, one with its own numbers; the game shows a copy of one of them, see build.mjs.
const at=path=>new URL('../'+path,import.meta.url),real=family().houses,sets=album().endsWith('/art/street/')?['art/street/']:['art/street/','private/street/'];
for(const name of pictures){const copy=at((/js$/.test(name)?'src/':'public/')+name);if(existsSync(copy))assert(readFileSync(copy).equals(readFileSync(album()+name)),name+' in the game is not that of the set in force: npm run build')}
const {shapes:made}=await import('../art/street/street-shapes.js');
for(const jpg of sets){
  const {shapes,stamps}=await import(at(jpg+'street-shapes.js'));
  // In the family's older set the houses are still called by the number that is painted on them.
  const called=(n,part)=>{const old='house-'+real[n]+part;return jpg!=='art/street/'&&shapes.summer.some(q=>q.id===old)?old:'house-'+n+part};
  for(const season of ['summer','winter']){
    const have=shapes[season].map(q=>q.id);
    assert.equal(createHash('md5').update(readFileSync(at(jpg+'street-'+season+'.jpg'))).digest('hex').slice(0,8),stamps[season],'the picture and its shapes come from different runs of scripts/street-photo.mjs');
    for(const id of ['far-west','woods','ground',called('10','-low'),'grove-far','grove-north','round','slim','fir','shrub','wood','bush',called('3','-back-low'),'playground','arbour','kadjar-l','kadjar-n','kadjar-r','logan-r','tree-r','girl2','dog1','cat1','red1','pair3','bird1','fly1'])assert(have.includes(id),jpg+season+' has no '+id);
    // Far trees are cards of the yard, not pictures drawn out over the ground, each
    // with a picture, a size and a place on the street side, the farther ones first.
    const groves=shapes[season].filter(q=>q.trees),leaf=shapes[season].filter(q=>q.leaf);let count=0;
    for(const q of groves){
      assert(q.trees.length&&q.trees.length%9===0,q.id);let last=1e9;
      for(let i=0;i<q.trees.length;i+=9){
        const [k,x,z,w,h]=q.trees.slice(i,i+9),far=Math.hypot(x/100+16.5,z/100+9.5);count++;
        assert(leaf[k>>1]&&leaf[k>>1].id!=='wood'&&w>40&&h>60&&w<900&&h<900&&x<-1700,q.id+' '+i);assert(far<=last+.02,'the farthest tree is drawn first');last=far
      }
    }
    assert(count>150,count+' trees');assert.equal(leaf[leaf.length-1].id,'wood');
    assert.equal(shapes[season].find(q=>q.id==='woods').ring.length%6,0);
    // Every point of a picture is where the thing stands: the Kadjar is on its place. (The clear
    // rim of the picture may dip a little into the ground.)
    for(const id of ['kadjar-l','kadjar-n','kadjar-r']){
      const v=shapes[season].find(q=>q.id===id).v;
      for(let i=0;i<v.length;i+=3){assert(Math.abs(v[i]/100-kadjar.x)<2.7&&Math.abs(v[i+2]/100-kadjar.z)<1.6,id+' is somewhere else');assert(v[i+1]>-60&&v[i+1]<200)}
    }
  }
  const weight=['summer','winter'].reduce((n,s)=>n+statSync(at(jpg+'street-'+s+'.jpg')).size,0);
  assert(weight<450*1024,'the pictures weigh '+Math.round(weight/1024)+' KB');
}
// They may be asked for by a guest who only watches, and they are packed.
for(const [file,list] of [['../middleware.js',/viewerPaths = new Set\(\[([\s\S]*?)\]\)/],['../scripts/pack.py',/ASSETS = \{([\s\S]*?)\}/]]){
  const text=list.exec(readFileSync(new URL(file,import.meta.url),'utf8'))[1];
  for(const s of ['summer','winter'])assert(text.includes('/street-'+s+'.jpg\''),file+' does not know '+s)
}
// One world, one season: the flat asks the yard.
assert(/world\.street\.follow\(outing\.season\)/.test(readFileSync(new URL('../src/main.js',import.meta.url),'utf8')));

// ---- Who comes by
let n=7;const random=()=>(n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296;
const sills=[{x:-.6,z:-5.4},{x:8.15,z:-5.4}],eye=eyeOf(lenses[2]);
const bodies={cat:{x:8.1,z:-4.4},red:{x:0,z:0},girl:{x:8,z:-4,wave:0}};let out=[],home4=['girl','cat'];
const flat=()=>({mode:'free',p:{x:8,z:-4.5},bark:0,house:{hero:'girl',here:h=>home4.includes(h),body:h=>bodies[h],crew:{view:()=>['girl','dog','cat','red'].map(hero=>({hero,inside:out.includes(hero)}))}}});
function watch(life,s,seconds,each){for(let t=0;t<seconds;t+=1/30)each(life.update(1/30,s,eye),t)}
{
  const life=makeStreetLife({sills,random}),kinds=new Set();let before='';
  watch(life,flat(),600,list=>{
    const kind=life.guest();if(kind)kinds.add(kind);before=kind;
    assert(list.filter((q,i)=>q.on>0&&(i===0||i>3)).length<=1,'one small thing at a time');
    for(const q of list)if(q.on>0){assert(q.on<=1&&Number.isFinite(q.x+q.y+q.z)&&made.summer.some(p=>p.id===q.cell),q.cell);assert.equal(q.flat,kind==='sill')}
    for(let i=1;i<4;i++)assert(!list[i].on,'nobody is out, nobody is seen')
  });
  assert.deepEqual([...kinds].sort(),['fly','sill','walk']);
  // Without a cat at the window no pigeon comes to the sill.
  home4=['girl'];const alone=makeStreetLife({sills,random}),seen4=new Set();watch(alone,flat(),400,()=>seen4.add(alone.guest()));assert(!seen4.has('sill')&&seen4.has('walk'));home4=['girl','cat'];
  // Less motion: no birds.
  const calm=makeStreetLife({sills,random,reduced:true}),slow=new Set();watch(calm,flat(),400,()=>slow.add(calm.guest()));assert(!slow.has('sill')&&!slow.has('fly'))
}
{
  // Friends stand on the lawn only while they are out, wave now and then, and wave back.
  const life=makeStreetLife({sills,random}),s=flat();out=['dog','red'];
  let list=null,waves=0,was=false;const up=()=>list.some((q,i)=>i>0&&i<4&&q.on>0&&/^(girl[12]|dog1|cat1|red1)$/.test(q.cell));
  watch(life,s,2,l=>{list=l});
  assert.equal([1,2,3].filter(i=>list[i].on===1).length,2);
  const at=q=>lawn.findIndex(p=>p[0]===q.x&&p[1]===q.z);
  assert(at(list[1])>=0&&at(list[2])>=0&&at(list[1])!==at(list[2]),'everybody has a place of his own');assert.deepEqual([list[1],list[2]].map(q=>q.cell.slice(0,3)).sort(),['dog','red']);
  watch(life,s,60,l=>{list=l;const w=up();if(w&&!was)waves++;was=w});assert(waves>=4,'they wave now and then');
  while(up())life.update(1/30,s,eye);
  let asked=0,answer=0;bodies.girl.wave=1;watch(life,s,1.2,(l,t)=>{list=l;asked=t;if(up()&&!answer)answer=t});bodies.girl.wave=0;
  assert(answer>0&&answer<1.1,'they answer a wave at once');
  // Called from any window: he hops over to where one sees him, never through the air for long.
  for(const [x,z] of [[8.15,-4.6],[8.8,-4.6],[7.5,-4.6],[-.4,-4.6],[.6,-4.6],[4.4,-5]]){
    out=['dog'];s.p={x,z};const from=eyeOf({x,y:1.43,z:z+2.42});for(let t=0;t<4;t+=1/30)life.update(1/30,s,from);
    bodies.girl.wave=1;let last=null,waved=false;
    for(let t=0;t<3;t+=1/30){const q=life.update(1/30,s,from)[1];if(last)assert(Math.hypot(q.x-last.x,q.z-last.z)<.2,'he does not jump');last={x:q.x,z:q.z};assert(q.y<.5);if(t>1&&q.cell==='dog1')waved=true;if(t>1.2)bodies.girl.wave=0}
    assert(waved&&sees([last.x,last.z],from,s.p),'he is not to be seen from '+x+', '+z)
  }
  s.p={x:8,z:-4.5};out=['dog','red'];watch(life,s,2,l=>{list=l});
  out=[];watch(life,s,2,l=>{list=l});assert(!list[1].on&&!list[2].on,'they have gone in');
  // All four seats taken: the three friends fit.
  out=['dog','cat','red'];watch(life,s,2,l=>{list=l});assert.equal([1,2,3].filter(i=>list[i].on).length,3);
  s.mode='menu';assert(life.update(1/30,s,eye).every(q=>!q.on),'nobody in the menu')
}
console.log('PASS the street behind the windows');
