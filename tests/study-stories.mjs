// Read the numbers back from the child's question, then check the pictures,
// cookie explanation and the answer independently of the generator's expr.
import assert from 'node:assert/strict';
import {itemOf} from '../src/study-art.js';
import {storyExtra} from '../src/study-stories.js';
import {choose,plusSteps,minusSteps,many,dice} from '../src/study-topics.js';

const helpers={choose,plusSteps,minusSteps,many,dice},all=new Set();
for(const id of ['story','story2'])for(let level=1;level<=3;level++){
  const seen=new Set(),two=id==='story2',faces=new Set(),items=new Set(),places=new Set();
  for(let seed=0;seed<10000;seed++){
    const t=storyExtra(id,level,seed,helpers);
    if(seed%173===0)assert.deepEqual(t,storyExtra(id,level,seed,helpers));
    const {words,options,steps,answer,pic:{rows}}=t;
    assert.equal(t.topic,id);assert.equal(t.level,level);assert.equal(t.kind,'story');
    assert(words.length<=105&&words.endsWith('?')&&!/[a-zA-Z]|  /.test(words),words);
    const n=words.match(/\d+/g).map(Number);
    assert.equal(n.length,two?3:2,words);
    assert.deepEqual(rows.map(r=>r.n),n,words);
    faces.add(rows[0].who);items.add(rows[0].item);
    assert(rows.every(r=>r.item===rows[0].item&&itemOf[r.item]),words);
    let value=n[0],expr=String(value);
    for(let i=1;i<n.length;i++){
      const sign=rows[i].sign;
      assert(sign==='+'||sign==='−',words);
      value+=sign==='+'?n[i]:-n[i];expr+=(sign==='+'?'+':'-')+n[i]
    }
    assert.equal(t.expr,expr,words);assert.equal(String(value),answer,words);
    assert.equal(options.length,4);assert.equal(new Set(options).size,4);
    assert(options.includes(answer));places.add(options.indexOf(answer));
    assert(options.every((v,i)=>/^\d+$/.test(v)&&+v<=100&&(!i||+v>+options[i-1])),words);
    let total=n[0],op=0;
    assert(steps.length<=9,words);
    for(const step of steps){
      assert(step.text.length<62,step.text);
      if(step.from===undefined){
        if(op===1)assert.equal(total,n[0]+(rows[1].sign==='+'?n[1]:-n[1]),words);
        op++;continue
      }
      assert.equal(step.from,total,words);
      const delta=step.add||step.take;
      assert(delta>0&&!(step.add&&step.take),words);
      assert.equal(step.add?'+':'−',rows[op].sign,words);
      total+=step.add||-step.take;
      assert(total>=0&&total<=100,words);
      assert.equal(step.text,step.from+' '+rows[op].sign+' '+delta+' = '+total,words)
    }
    assert.equal(op,n.length-1);assert.equal(total,value,words);
    seen.add(words);all.add(words)
  }
  assert.equal(places.size,4);assert.equal(faces.size,4);assert.equal(items.size,6);
  assert(seen.size>=(two?[2000,9000,9000]:[600,3000,9000])[level-1],id+' '+level+' '+seen.size)
}
console.log('PASS · 60,000 story codes, '+all.size+' distinct questions')
