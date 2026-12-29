import assert from 'node:assert/strict';
import {clockCount,clockExtra} from '../src/study-clocks.js';

const durations={'час':60,'два часа':120,'полтора часа':90,'полчаса':30};
const read=([h,m])=>{
  assert(Number.isInteger(h)&&h>0&&h<=12);
  assert(Number.isInteger(m)&&m>=0&&m<60&&m%5===0);
  return h%12*60+m
};
const known=new Set();
for(const [id,counts] of [['clock',[24,48,96]],['minutes',[96,576,1152]]]){
  for(const level of [1,2,3]){
    const count=clockCount(id,level),places=[0,0,0,0];
    assert.equal(count,counts[level-1]);
    let forward=0,backward=0;
    for(let seed=0;seed<count;seed++){
      const q=clockExtra(id,level,seed);
      assert.deepEqual(q,clockExtra(id,level,seed));
      assert.equal(q.topic,id);assert.equal(q.level,level);assert.equal(q.kind,'clock');assert.equal(q.text,'');
      const now=read(q.pic.clock),key=q.ask+'/'+now;
      assert(!known.has(key),key);known.add(key);
      const repeat=clockExtra(id,level,seed+count);
      assert.equal(repeat.ask,q.ask);assert.deepEqual(repeat.pic,q.pic);
      // Read the printed question, work one minute at a time, independently of the generator.
      const match=q.ask.match(/^Что покажут часы через (.+)\?$/)||q.ask.match(/^Что показывали часы (.+) назад\?$/);
      assert(match,key);
      const span=match[1],minutes=durations[span]||Number(span.replace(/ минут$/,'')),sign=q.ask.includes('через')?1:-1;
      assert(Number.isInteger(minutes)&&minutes>0&&minutes<=120);
      let result=now;
      for(let i=0;i<minutes;i++){
        result+=sign;
        if(result===720){result=0;forward++}
        if(result<0){result=719;backward++}
      }
      assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);
      for(const s of q.options){
        assert.match(s,/^(?:[1-9]|1[0-2]):[0-5]\d$/);
        const x=read(s.split(':').map(Number));
        assert.equal(x===result,s===q.answer,key);
        if(id==='clock')assert.equal(x%(level===1?60:30),0)
      }
      assert(q.options.includes(q.answer));places[q.options.indexOf(q.answer)]++;
      assert(q.steps.length>=2&&q.steps.length<=3);
      assert.equal(read(q.steps[0].clock),now);
      for(const step of q.steps){
        assert(step.text.length<30&&['h','m'].includes(step.hand));
        read(step.clock)
      }
      if(minutes>60)assert.equal(read(q.steps[1].clock),(now+720+sign*60)%720);
      assert.equal(read(q.steps[q.steps.length-1].clock),result,key)
    }
    assert(forward&&backward);
    assert(places.every(n=>n*4===count))
  }
}
console.log('PASS · '+known.size+' different questions with clocks, both ways through twelve')
