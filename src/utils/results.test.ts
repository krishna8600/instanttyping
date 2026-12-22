import test from 'node:test';
import assert from 'node:assert/strict';
import { setSoundTheme, getSoundTheme, initAudioFromStorage } from './audio.ts';
import { calculateMetrics, calculateInstantaneousWpm, finalSample } from './metrics.ts';

test('each sound selection survives synchronous UI resync on the first click', t => {
  const events = new EventTarget();
  const values = new Map<string,string>();
  const original = ['window','localStorage'].map(k => Object.getOwnPropertyDescriptor(globalThis,k));
  t.after(() => ['window','localStorage'].forEach((k,i) => {
    if (original[i]) Object.defineProperty(globalThis,k,original[i]!);
    else Reflect.deleteProperty(globalThis,k);
  }));
  Object.defineProperty(globalThis,'window',{configurable:true,value:Object.assign(events,{clearTimeout})});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>values.get(key) ?? null,
    setItem:(key:string,value:string)=>values.set(key,value)
  }});
  const observed:string[]=[];
  events.addEventListener('instanttyping:audioupdate',()=>{
    initAudioFromStorage();
    observed.push(getSoundTheme());
  });
  const themes = ['nature','piano','classic_piano','thock','tactile','nature'] as const;
  for(const theme of themes) setSoundTheme(theme);
  assert.deepEqual(observed,themes);
});

test('fast samples are uncapped and include the final partial second',()=>{
  assert.equal(calculateInstantaneousWpm(32),384);
  const peak = finalSample(240,24,48,2.5);
  assert.equal(peak,352);
  assert.ok(peak >= calculateMetrics(48,0,2.5).netWpm);
});
test('steadiness needs at least two samples with measurable speed',()=>{
  for(const series of [[],[50],[0,0]]) assert.equal(calculateMetrics(5,0,1,series).consistency,null);
  assert.equal(calculateMetrics(10,0,2,[60,60]).consistency,100);
  assert.equal(calculateMetrics(10,0,2,[0,120]).consistency,0);
});
