import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const T=runInNewContext(readFileSync('util/assets/tuner-core.js','utf8')+'\nMinutoTuning');
const strings=T.targets('violao',0);
const names=(instrument,index=0)=>T.targets(instrument,index).map(s=>T.code(s.m)).join(' ');

test('guitar is the default, with both octaves, courses, and alternate tunings',()=>{
  assert.equal(Object.keys(T.library)[0],'violao');
  assert.equal(Object.keys(T.library).length,13);
  assert.equal(names('violao'),'E2 A2 D3 G3 B3 E4');
  assert.equal(names('violao',1),'D2 A2 D3 G3 B3 E4');
  assert.equal(names('violao',6),'C2 E2 A2 D3 G3 B3 E4');
  assert.equal(names('violao',8),'E2 E3 A2 A3 D3 D4 G3 G4 B3 E4');
  assert.equal(names('viola'),'A2 A3 D3 D4 F♯3 F♯4 A3 D4');
  assert.equal(names('cavaquinho'),'D4 G4 B4 D5');
  assert.equal(names('ukulele'),'G4 C4 E4 A4');
  assert.equal(names('baixo',1),'B0 E1 A1 D2 G2');
  assert.equal(names('livre'),'');
  for(const [key,list] of Object.entries(T.library)){
    for(const [i,[pt,en,raw]] of list.entries()){
      assert.ok(pt&&en);
      for(const s of T.targets(key,i)){
        const pitch=T.code(s.m).replace('♯','#');
        assert.ok(raw.split(' ').at(-s.number).split('/').includes(pitch));
        assert.ok(Math.abs(T.match(T.hz(s.m),T.targets(key,i),null).cents)<.001);
      }
    }
  }
});
test('pitch direction, fixed string and A4 reference',()=>{
  assert.equal(T.match(82.41,strings,null).index,0);
  assert.equal(T.match(329.63,strings,null).index,5);
  assert.equal(T.match(108,strings,null).index,1);
  assert.ok(T.match(108,strings,1).cents<0);
  assert.ok(T.match(112,strings,1).cents>0);
  assert.ok(T.match(110,strings,0).cents>490);
  assert.equal(T.match(432,[],null,432).m,69);
  assert.equal(T.match(108,strings,1,432).cents,0);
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
