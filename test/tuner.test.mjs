import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const T=runInNewContext(readFileSync('util/assets/tuner-core.js','utf8')+'\nMinutoTuning');
const strings=T.targets('violao',0);
const codes=items=>items.map(s=>T.code(s.m,s.flat)).join(' ');

// Hand-checked sounding pitches, always from string/course 1 upward.
// Each subsequent pitch in a double course is the octave string.
const expected={
  violao:[
    'E4 B3 G3 D3 A2 E2','E4 B3 G3 D3 A2 D2','E♭4 B♭3 G♭3 D♭3 A♭2 E♭2',
    'D4 A3 G3 D3 A2 D2','D4 B3 G3 D3 G2 D2','D4 A3 F♯3 D3 A2 D2',
    'E4 B3 G3 D3 A2 E2 C2','E4 B3 G3 D3 A2 E2 B1','E4 B3 G3 G4 D3 D4 A2 A3 E2 E3'
  ],
  guitarra:[
    'E4 B3 G3 D3 A2 E2','E4 B3 G3 D3 A2 D2','E♭4 B♭3 G♭3 D♭3 A♭2 E♭2',
    'D4 A3 F3 C3 G2 C2','E4 B3 G3 D3 A2 E2 B1'
  ],
  baixo:['G2 D2 A1 E1','G2 D2 A1 E1 B0','C3 G2 D2 A1 E1 B0','G2 D2 A1 D1'],
  ukulele:['A4 E4 C4 G4','A4 E4 C4 G3','E4 B3 G3 D3'],
  cavaquinho:['D5 B4 G4 D4','E5 B4 G4 D4'],
  viola:['D4 A3 F♯3 F♯4 D3 D4 A2 A3','E4 B3 G♯3 G♯4 E3 E4 B2 B3'],
  bandolim:['E5 A4 D4 G3'],violino:['E5 A4 D4 G3'],arco:['A4 D4 G3 C3'],
  cello:['A3 D3 G2 C2'],acustico:['G2 D2 A1 E1'],banjo:['D4 B3 G3 D3 G4'],livre:['']
};

test('all 31 tunings follow string numbers, including reentrant strings and octave pairs',()=>{
  assert.equal(Object.keys(T.library)[0],'violao');
  assert.deepEqual(Object.keys(T.library),Object.keys(expected));
  for(const [key,list] of Object.entries(T.library)){
    assert.equal(list.length,expected[key].length);
    for(const [i,[pt,en,raw]] of list.entries()){
      assert.ok(pt&&en);
      const targets=T.targets(key,i);
      assert.equal(codes(targets),expected[key][i],key+' '+pt);
      if(key==='livre')continue;
      const count=raw.split(' ').length;
      assert.equal(targets[0].number,1);
      assert.equal(targets.at(-1).number,count);
      assert.equal(T.sequence(targets).split('–').length,count);
      for(const s of targets){
        const pitch=T.code(s.m,s.flat).replace('♯','#').replace('♭','b');
        assert.ok(raw.split(' ').at(-s.number).split('/').includes(pitch));
        assert.ok(Math.abs(T.match(T.hz(s.m),targets,null).cents)<.001);
      }
      const reverse=T.ordered(targets,true);
      assert.equal(reverse[0].number,count);
      assert.equal(reverse.at(-1).number,1);
      assert.equal(T.sequence(targets,true),T.sequence(targets).split('–').reverse().join('–'));
      assert.equal(codes(targets),expected[key][i]);
    }
  }
});
test('names match the guitar buttons and a reversed pair keeps both string roles',()=>{
  assert.equal(T.sequence(strings),'Mi–Si–Sol–Ré–Lá–Mi');
  assert.equal(T.sequence(strings,true),'Mi–Lá–Ré–Sol–Si–Mi');
  assert.equal(T.sequence(strings,false,true),'E–B–G–D–A–E');
  assert.equal(T.sequence(T.targets('violao',2)),'Mi♭–Si♭–Sol♭–Ré♭–Lá♭–Mi♭');
  assert.equal(T.sequence(T.targets('viola',0)),'Ré–Lá–Fá♯–Ré–Lá');
  assert.equal(codes(T.ordered(T.targets('violao',8),true)),'E2 E3 A2 A3 D3 D4 G3 G4 B3 E4');
});
test('pitch direction, fixed string and A4 reference',()=>{
  assert.equal(T.match(82.41,strings,null).index,5);
  assert.equal(T.match(329.63,strings,null).index,0);
  assert.equal(T.match(108,strings,null).index,4);
  assert.ok(T.match(108,strings,4).cents<0);
  assert.ok(T.match(112,strings,4).cents>0);
  assert.ok(T.match(110,strings,5).cents>490);
  assert.equal(T.match(432,[],null,432).m,69);
  assert.equal(T.match(108,strings,4,432).cents,0);
  assert.equal(T.hz(69,442),442);
});
test('local pitch detector rejects silence and noise and follows simulated open strings',()=>{
  for(const rate of [16000,44100,48000,96000]){
    const {measure,frameSize}=T.detector(rate);
    assert.ok(frameSize<=32768);
    const frame=new Float32Array(frameSize);
    assert.equal(measure(frame),null);
    assert.equal(measure(frame.fill(.01)),null);
    let seed=811;
    for(let i=0;i<frameSize;i++)frame[i]=((seed=seed*16807%2147483647)/2147483647-.5)*.08;
    assert.equal(measure(frame),null);
    for(const m of [23,28,36,40,45,50,55,59,64,69,76,84]){
      for(const pluck of [true,false]){
        const f=T.hz(m,pluck?440:432);
        for(let i=0;i<frameSize;i++){
          const x=2*Math.PI*i*f/rate;
          frame[i]=pluck ? .5*(.35*Math.sin(x)+.45*Math.sin(2*x)+.2*Math.sin(3*x))*Math.exp(-4*i/rate) : .3*Math.sin(x);
        }
        const v=measure(frame);
        assert.ok(Math.abs(1200*Math.log2(v/f))<4,rate+' Hz, '+T.code(m)+', got '+v);
      }
    }
  }
});
