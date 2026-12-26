// The row of big buttons and the finger on the picture, as the games of the yard and of the flat get them, and the
// circles of ../src/twirl.js. The page itself: tests/pads.cjs.
import assert from 'node:assert/strict';
import {makeTwirl} from '../src/twirl.js';
import {makeGames} from '../src/yard/games.js';
import {makeHomeGames} from '../src/home/games.js';
const {PI,sin,cos,abs}=Math;

// ---- Circles, wherever, however big and crooked
const draw=(n,way,{x=200,y=300,rx=60,ry=60,steps=40,shake=0,drift=0}={})=>{
  const t=makeTwirl();let sum=0;t.down(x+rx,y);
  for(let i=1;i<=n*steps;i++){const a=i/steps*2*PI*way;sum+=t.move(x+rx*cos(a)+drift*i+shake*sin(i*7.3),y+ry*sin(a)+shake*cos(i*5.1))}
  assert(abs(sum-t.turns)<1e-9);return sum/(2*PI)
};
assert(abs(draw(3,1)-3)<.1&&abs(draw(3,-1)+3)<.1,'a clean circle');
assert(abs(draw(4,1,{rx:120,ry:45})-4)<.15,'a flat one');assert(abs(draw(4,1,{rx:70,ry:70,shake:2,drift:.6})-4)<.5,'a shaky one that wanders');
assert(abs(draw(5,1,{rx:28,ry:28,steps:18})-5)<.4,'a small quick one');
{const t=makeTwirl();t.down(0,0);let s=0;for(let i=1;i<200;i++)s+=t.move(100*(i%2?1:0),i*.2);assert(abs(s)<.2,'a scratch is no circle');t.up();assert.equal(t.move(500,500),0)}
{const t=makeTwirl();t.down(0,0);let s=0;for(let i=1;i<100;i++)s+=t.move(i*9,0);assert.equal(s,0)}

// ---- Who gets the finger: the game that is busy and wants it, and he keeps it until it goes up
function toy(name,log){return ()=>{const now={on:false,want:true},g={now,busy:()=>now.on,pads:()=>now.on?{list:[{id:'a',icon:'heart',label:'А'},{id:'b',icon:'heart',label:'Б'}],down:i=>log.push(name+' down '+i)}:null,
  finger(phase,q){log.push(name+' '+phase+(q?' '+q.x:''));return phase===0?now.want:phase===2&&q.travel<8}};return g}}
function check(G,find){
  const {games,log}=G,a=find('one').now,b=find('two').now;
  assert.equal(games.pads(),null);assert.equal(games.finger(0,{x:1}),false);assert.deepEqual(log,[],'nobody is busy');
  b.on=true;assert.equal(games.pads().list.length,2);games.pads().down(1);assert.deepEqual(log.splice(0),['two down 1']);
  assert.equal(games.finger(0,{x:1}),true);games.finger(1,{x:2});a.on=true;games.finger(1,{x:3});assert.equal(games.finger(2,{x:4,travel:40}),false);assert.equal(games.finger(1,{x:5}),false);
  assert.deepEqual(log.splice(0),['two 0 1','two 1 2','two 1 3','two 2 4'],'another game has got his finger');
  a.on=false;games.finger(0,{x:1});assert.equal(games.finger(2,{x:1,travel:2}),true);log.length=0;
  b.want=false;assert.equal(games.finger(0,{x:1}),false);assert.equal(games.finger(1,{x:2}),false);assert.deepEqual(log.splice(0),['two 0 1'])
}
{
  const log=[],body=(x,z)=>({x,y:0,z,heading:0,speed:0,pace:0}),walk={who:'dog',skin:'cat',girl:body(0,0),dog:body(1,0),cat:body(2,0),mate:body(3,0),tom:{},time:0,away:()=>false};
  const games=makeGames({walk,nav:null,season:'summer',keep:{watch(){},get:()=>0,has:()=>false,add(){}},games:[['one',toy('one',log)],['two',toy('two',log)]]});check({games,log},games.find)
}
{
  const log=[],b={x:0,y:.018,z:0,heading:0,speed:0,pace:0,floor:.018,air:false,v:0},host={me:()=>'dog',body:h=>h==='dog'?b:null,here:h=>h==='dog',live:h=>h==='dog',mine:h=>h==='dog',other:()=>false,free:()=>true,nav:{valid:()=>true,move:()=>.018,path:()=>[]},room:()=>'hall',roomOf:()=>'hall',go(){},halt(){},film:()=>false};
  const games=makeHomeGames({host,keep:{watch(){},get:()=>0,has:()=>false,add(){}},games:[['one',toy('one',log)],['two',toy('two',log)]]});check({games,log},games.find)
}
console.log('PASS · the row of buttons and the finger on the picture go to the right game, circles count and scratches do not');
