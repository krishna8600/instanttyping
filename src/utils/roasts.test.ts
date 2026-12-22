import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseRunRoast, chooseRoast, personality} from './roasts.ts';
const run = {netWpm:60, incorrectChars:2, accuracy:95, keyMistakes:{}};
for (const [id, patch, pb, retries, hour] of [
  ['slow',{netWpm:44,incorrectChars:10},false,0,11],
  ['almost',{accuracy:99},false,0,11],
  ['restarts',{},false,3,11],
  ['fast',{netWpm:120},false,0,11],
  ['perfect',{accuracy:100,incorrectChars:0},false,0,11],
  ['key',{keyMistakes:{r:{errors:3}}},false,0,11],
  ['night',{},false,0,0],
  ['record',{},true,0,11],
] as const) {
  test('Dash selects '+id,()=>{
    for(const mode of ['mixed','savage'] as const){
      const first = chooseRoast(mode,{...run,...patch},pb,retries,hour,[])!;
      assert.equal(first.id,id);
      if(id==='key') assert.equal(first.params.key,'R');
      assert.notEqual(chooseRoast(mode,{...run,...patch},pb,retries,hour,first.history)?.id,id);
    }
  });
}
test('Exam and practice defaults and legacy settings',()=>{
  assert.equal(personality(null,true),'off');
  assert.equal(personality(null,false),'savage');
  for (const saved of ['off','friendly','savage','mixed']) assert.equal(personality(saved,false),saved);
  assert.equal(personality('on',false),'mixed');
  assert.equal(personality('off',false),'off');
  assert.equal(chooseRoast('off',run,true,4,1,[]),null);
});
test('Friendly stays gentle and Savage excludes family and dating',()=>{
  for (const mode of ['friendly','savage','mixed'] as const) {
    let history:string[]=[];
    for(let i=0;i<40;i++){
      const next=chooseRoast(mode,run,false,0,4,history,()=>0)!;
      assert.ok(!history.slice(mode==='friendly'?-4:-8).includes(next.id));
      assert.match(next.id,mode==='friendly'?/^kind/:mode==='savage'?/^(dash|savage)/:/^(dash|savage|family|dating)/);
      history=next.history;
    }
  }
});

test('Mixed distributes eligible categories and excludes recent or unearned reactions', () => {
  const counts: Record<string, number> = {};
  for (let i = 0; i < 100; i++) {
    const random = () => (i + .5) / 100;
    const first = chooseRunRoast('mixed',run,true,0,11,[],random)!;
    const category = first.id.replace(/[0-9]+$/, '');
    counts[category] = (counts[category] || 0) + 1;
    const next = chooseRunRoast('mixed',run,false,0,11,first.history,random)!;
    assert.notEqual(next.id, first.id);
    assert.ok(!['record','dating6','family4'].includes(next.id));
  }
  assert.deepEqual(counts,{record:35,dash:30,savage:15,family:10,dating:10});
});
