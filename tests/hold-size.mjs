// Safari must not enlarge the page (src/hold-size.js): quick taps, a pinch, an old Safari, and the way back out.
import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {holdSize} from '../src/hold-size.js';

globalThis.MouseEvent=class{constructor(type,o){Object.assign(this,{type},o)}};
function page({safari=true,none=true,view=true}={}){
  const on={},classes=new Set(),p={clicks:[],width:820,at:null};
  const add=(name,fn,o)=>{(on[name]=on[name]||[]).push(fn);if(name==='touchstart')assert(o.passive,'touchstart would hold up scrolling');else if(name!=='resize')assert(o.passive===false,name+' cannot be stopped')};
  const element=(name,tag='BUTTON')=>{const e={name,tagName:tag,disabled:false,focused:0,closest:()=>e,contains:o=>o===e||o.parent===e,focus(){e.focused++},dispatchEvent:c=>p.clicks.push([name,c])};return e};
  const doc={addEventListener:add,elementFromPoint:()=>p.at,documentElement:{clientWidth:820,classList:{contains:c=>classes.has(c),toggle:(c,is)=>is?classes.add(c):classes.delete(c)}}};
  const win={document:doc,ontouchstart:null,CSS:{supports:()=>none},get innerWidth(){return p.width}};
  if(safari)win.ongesturestart=null;if(view)win.visualViewport={get width(){return p.width},addEventListener:(n,fn)=>{p.resized=fn}};
  p.enlarged=holdSize(win);p.on=on;p.classes=classes;p.bark=element('bark');p.jump=element('jump');p.at=p.bark;p.element=element;
  p.send=(name,e)=>{let stopped=!!e.defaultPrevented;const event=Object.assign({cancelable:true,preventDefault(){stopped=true;this.defaultPrevented=true}},e);for(const fn of on[name]||[])fn(event);return stopped};
  // One finger down at `t`, up again after `held` ms. Says whether Safari was kept from it.
  p.tap=(t,o={})=>{const {target=p.bark,x=100,y=100,held=60,dx=0,others=0,...more}=o,id=t,touch=(a,b)=>[{identifier:id,clientX:a,clientY:b}];
    p.send('touchstart',{target,timeStamp:t,touches:{length:1+others},changedTouches:touch(x,y)});return p.send('touchend',{target,timeStamp:t+held,touches:{length:others},changedTouches:touch(x+dx,y),...more})};
  return p
}
const names=p=>p.clicks.map(c=>c[0]).join(' ');

{const p=page();assert.equal(p.tap(1000),false,'the first tap is Safari\'s');
  for(let i=1;i<8;i++)assert.equal(p.tap(1000+i*150),true,'quick tap '+i+' reached Safari');
  assert.equal(p.clicks.length,7,'a quick tap was lost or counted twice');const c=p.clicks[0][1];assert(c.type==='click'&&c.bubbles&&c.cancelable&&c.clientX===100)}
{const p=page();p.tap(1000);assert.equal(p.tap(1700),false,'a slow second tap is Safari\'s');assert.equal(p.tap(1900,{x:300}),false,'another place is another tap');
  assert.equal(p.tap(2100,{x:300,dx:40}),false,'a finger that slides makes no tap');assert.equal(p.tap(2300,{x:300}),false,'and what follows it is a first one');
  assert.equal(p.tap(2450,{x:300,others:1}),false,'the other hand holds the stick');assert.equal(names(p),'')}
// Safari makes no click of a slow press: a button gets it here, once, the floor does not, and a finger that slid away or a game that holds the button neither.
{const p=page(),floor=p.element('floor','CANVAS');floor.closest=()=>null;assert.equal(p.tap(1000,{held:1600}),true,'a slow thumb is lost');assert.equal(p.tap(4000,{held:750}),true);assert.equal(names(p),'bark bark');
  p.at=floor;assert.equal(p.tap(7000,{held:1600,target:floor}),false,'the floor has its own long finger');p.at=p.bark;assert.equal(p.tap(9000,{held:1600,dx:40}),false);assert.equal(p.tap(12000,{held:1600,defaultPrevented:true}),true);assert.equal(p.tap(15000,{held:1600,others:1}),false,'the other hand holds the stick');assert.equal(names(p),'bark bark')}
{const p=page();p.tap(1000);assert.equal(p.tap(1150,{defaultPrevented:true}),true);assert.equal(names(p),'','the yard has made that click already');
  p.at=p.jump;assert.equal(p.tap(1300),true);assert.equal(names(p),'','the button is gone, and what lies beneath was tapped');
  p.at=null;assert.equal(p.tap(1450),true);p.at=p.bark;p.bark.disabled=true;assert.equal(p.tap(1600),true);assert.equal(names(p),'','a button that is off was tapped');
  p.bark.disabled=false;p.at={parent:p.bark,name:'icon',dispatchEvent:c=>p.clicks.push(['icon',c])};p.tap(1750);assert.equal(names(p),'icon')}
{const p=page(),field=p.element('name','INPUT');p.at=field;p.tap(1000,{target:field});p.tap(1150,{target:field});assert.equal(field.focused,1)}
for(const none of [true,false])for(const view of [true,false]){
  const p=page({none,view}),two={target:p.bark,touches:{length:2},changedTouches:[{}]};
  assert.equal(p.send('gesturestart',{}),true);assert.equal(p.send('gesturechange',{}),true);assert.equal(p.send('touchmove',two),!none,'only an old Safari needs that');assert.equal(p.send('touchmove',{...two,touches:{length:1}}),false,'one finger scrolls');
  // Grown all the same: nothing holds the fingers until it is small again.
  p.width=512;if(view)p.resized();else p.send('touchstart',{target:p.bark,timeStamp:1,...two});assert(p.enlarged()&&p.classes.has('enlarged'));
  assert.equal(p.send('gesturestart',{}),false);assert.equal(p.send('touchmove',two),false);p.tap(5000);assert.equal(p.tap(5150),false);assert.equal(names(p),'');
  p.width=820;p.send('touchstart',{target:p.bark,timeStamp:6000,...two});assert(!p.enlarged()&&!p.classes.has('enlarged'));assert.equal(p.send('gesturestart',{}),true)}
{const p=page({safari:false});assert.deepEqual(p.on,{},'another browser is touched as well');assert.equal(p.enlarged(),false)}

// Nowhere may a pinch be allowed again: `auto` and `manipulation` stand only before the word that forbids it.
const files=['public/style.css','public/races.css'];for(const d of ['src','src/yard','src/yard/play','src/home'])for(const f of readdirSync(d))if(/\.js$/.test(f)&&f!=='hold-size.js')files.push(d+'/'+f);
for(const f of files){const text=readFileSync(f,'utf8');for(const m of text.matchAll(/touch-action:\s*(auto|manipulation)([^;}]*)([;}]\s*(touch-action:(none|pan-[xy][^;}]*))?)/g)){
  const line=text.slice(text.lastIndexOf('\n',m.index)+1,m.index);assert(m[1]==='auto'&&line.startsWith('.enlarged')||m[1]==='manipulation'&&m[4],f+': a pinch enlarges the page at «'+text.slice(m.index-60,m.index+40)+'»')}}
assert(existsSync('src/hold-size.js'));
console.log('PASS · the page keeps its size: quick taps, a pinch, an old Safari, and the way back')
