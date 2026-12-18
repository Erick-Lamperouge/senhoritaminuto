import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script=readFileSync('src/scripts/home-clock.js','utf8');
function clock(h,m=0,s=0){
  const events={},timers=new Map(),dataset={};
  let now=new Date(2026,11,18,h,m,s).getTime(),id=0;
  class LocalDate extends Date{
    constructor(...args){super(...(args.length?args:[now]))}
  }
  const on=(event,run)=>{events[event]=run};
  const document={documentElement:{dataset},hidden:false,addEventListener:on};
  runInNewContext(script,{
    document,window:{addEventListener:on},Date:LocalDate,
    setTimeout(fn,delay){timers.set(++id,{fn,delay});return id},
    clearTimeout(key){timers.delete(key)}
  });
  return {dataset,events,timers,document,
    advance(ms){now+=ms},
    next(){
      assert.equal(timers.size,1);
      const [key,task]=timers.entries().next().value;
      timers.delete(key);now+=task.delay;task.fn();return task.delay;
    }
  };
}

test('the four skies match the local clock and change at each boundary, including midnight',()=>{
  const periods=['lua','recife','bussola','jade'];
  for(let i=0;i<24;i++){
    const c=clock(i,59,59);
    assert.equal(c.dataset.smCover,periods[Math.floor(i/6)]);
    if(i%6===5){
      assert.equal(c.next(),1000);
      assert.equal(c.dataset.smCover,periods[(1+Math.floor(i/6))%4]);
    }
  }
});
test('a hidden tab sleeps and resumes with one timer at the correct local period',()=>{
  const c=clock(11,30);
  c.document.hidden=true;c.events.visibilitychange();
  assert.equal(c.timers.size,0);
  c.advance(7*3600000);c.document.hidden=false;c.events.visibilitychange();
  assert.equal(c.dataset.smCover,'jade');
  c.events.pagehide();assert.equal(c.timers.size,0);
  c.advance(8*3600000);c.events.pageshow();c.events.focus();
  assert.equal(c.dataset.smCover,'lua');assert.equal(c.timers.size,1);
});
test('all eight backgrounds are local, noninteractive and contain no external content',()=>{
  for(const sky of ['lua','recife','bussola','jade'])for(const size of ['','-celular']){
    const svg=readFileSync('public/assets/ceus/'+sky+size+'.svg','utf8');
    assert.match(svg,/^<svg /);
    assert.doesNotMatch(svg,/<script|<foreignObject|<image\b|href=|url\(\s*[^#]|\bon\w+=/i);
  }
});
