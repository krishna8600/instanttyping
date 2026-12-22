import test from 'node:test';
import assert from 'node:assert/strict';
import { previewSound, setSoundTheme, getSoundTheme, initAudioFromStorage } from './audio.ts';
import { blockedInsertion, qualifies, calculatorValues, previousDelta, calculateMetrics, calculateInstantaneousWpm, finalSample } from './metrics.ts';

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
  const themes = ['nature','piano','classic_piano','mechanical','nature'] as const;
  for(const theme of themes) setSoundTheme(theme);
  assert.deepEqual(observed,themes);
  for (const legacy of ['thock','tactile']) {
    values.set('ptt_sound_theme', legacy);
    initAudioFromStorage();
    assert.equal(getSoundTheme(), 'mechanical');
    assert.equal(values.get('ptt_sound_theme'), 'mechanical');
  }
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

test('auditions leave the chosen typing preset unchanged without audio support', () => {
  const selected = getSoundTheme();
  for (const theme of ['nature','piano','classic_piano','mechanical'] as const) {
    previewSound(theme);
    assert.equal(getSoundTheme(), selected);
  }
});

test('only the latest comparable completed run supplies the WPM delta', () => {
  const history = [{netWpm:98},{comparisonKey:'30-de',netWpm:99},
    {comparisonKey:'60-en',netWpm:60},{comparisonKey:'60-en',netWpm:70}];
  assert.equal(previousDelta('60-en',66,history),6);
  assert.equal(previousDelta('60-en',55,history),-5);
  assert.equal(previousDelta('60-en',60,history),0);
  assert.equal(previousDelta('30-en',66,history),null);
  assert.equal(previousDelta(undefined,66,history),null);
});

test('typing accepts individual keys and composition but rejects paste, drops and bulk replacements', () => {
  for (const type of ['insertFromPaste','insertFromDrop','insertFromPasteAsQuotation']) {
    assert.equal(blockedInsertion(type,null), true);
  }
  assert.ok(blockedInsertion('insertText','one two three'));
  assert.ok(blockedInsertion('insertReplacementText','words'));
  assert.equal(blockedInsertion('insertText','é'),false);
  assert.equal(blockedInsertion('insertCompositionText','入力'),false);
});

test('awards require enough time or words and at least 70 percent accuracy', () => {
  assert.equal(qualifies(1,10,40,0),false);
  assert.equal(qualifies(14.99,24,50,0),false);
  assert.equal(qualifies(15,1,7,3),true);
  assert.equal(qualifies(10,25,100,0),true);
  assert.equal(qualifies(60,25,25,75),false);
  assert.equal(qualifies(60,0,0,0),false);
});

test('calculator preserves decimal time and handles invalid or excessive input', () => {
  const calc = (min:string,sec='0') => calculatorValues('300','0',min,sec).score?.netWpm;
  assert.equal(calc('1.5'),40);
  assert.equal(calc('0.5'),120);
  assert.equal(calc('', '30'),120);
  assert.equal(calc('1','30.0'),40);
  for (const value of ['0','-1','','bad','Infinity']) assert.equal(calc(value),undefined);
  assert.equal(calc('1','-1'),undefined);
  const excess = calculatorValues('300','301','1','');
  assert.ok(excess.excess);
  assert.equal(excess.score?.netWpm,0);
});
