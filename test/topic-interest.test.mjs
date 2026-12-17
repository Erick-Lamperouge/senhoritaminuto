import {test} from 'node:test';
import assert from 'node:assert/strict';
import {topics,dates,compareDays,rejectReason,survey,renderSurvey} from '../scripts/topic-interest.mjs';
const now='2026-03-02T23:59:59Z',days=dates(now);
function fixture(title,start=10,end=20){
 return days.map((date,i)=>({project:'pt.wikipedia',article:title.replaceAll(' ','_'),agent:'user',access:'all-access',granularity:'daily',timestamp:date+'00',views:i<7?start:end}));
}
test('adjacent UTC weeks, calendar boundaries and zero denominators',()=>{
 assert.equal(days.at(-1),'20260228');
 assert.equal(dates('2024-03-02').at(-1),'20240229');
 assert.equal(dates('2027-01-02').at(-1),'20261231');
 assert.deepEqual(compareDays(fixture('A').reverse(),days,'A'),{current:140,previous:70,delta:70,percent:100});
 assert.equal(compareDays(fixture('A',0),days,'A').percent,null);
});
test('no stale, duplicated, partial, synthetic or bot days in a live ranking',()=>{
 const ok=fixture('A');
 assert.equal(compareDays(ok.slice(1),days,'A'),null);
 for(const patch of [{views:-1},{views:1.2},{timestamp:ok[1].timestamp},{timestamp:'2020010100'},{article:'B'},{agent:'spider'},{project:'en.wikipedia.org'}]){
  assert.equal(compareDays([{...ok[0],...patch},...ok.slice(1)],days,'A'),null);
 }
});
test('data unavailable is separate from zero, rate limit stops subsequent fetches',async()=>{
 let calls=0;
 const result=await survey(now,{pause:async()=>{},read:async(url,opts)=>{
  assert.match(url,/^https:\/\/wikimedia\.org\/api\/rest_v1\//);assert.equal(opts.redirect,'error');
  calls++;
  if(calls===3)return {status:429};
  const items=fixture(topics[calls-1][1],calls===1?15:1000,calls===1?100:1010);
  return {status:200,text:JSON.stringify({items})};
 }});
 assert.equal(calls,3);assert.equal(result.rows.at(-1).reason,'paused');
 assert.equal(result.popular[0],topics[1][0]);assert.equal(result.rising[0],topics[0][0]);
 assert.ok(renderSurvey(result).includes('http_429'));
});
test('upstream error never becomes a claim about audience',async()=>{
 const result=await survey(now,{pause:async()=>{},read:async()=>{throw Error('offline')}});
 assert.equal(result.popular.length,0);assert.equal(result.rising.length,0);
 assert.ok(renderSurvey(result).includes('sem dados suficientes'));
});

test('accept the API project code and its domain, keep all other scopes out',()=>{
 const name='Seleção Brasileira de Futebol',rows=fixture(name);
 for(const project of ['pt.wikipedia','pt.wikipedia.org']){
  const sample=rows.map(day=>({...day,article:day.article.normalize('NFD'),project}));
  assert.equal(rejectReason(sample,days,name),null);
  assert.equal(compareDays(sample,days,name).current,140);
 }
 assert.equal(rejectReason([{...rows[0],project:'en.wikipedia'},...rows.slice(1)],days,name),'wrong_project');
 assert.equal(rejectReason(rows.slice(1),days,name),'partial_period');
 assert.equal(rejectReason(rows,days,'Outro'),'wrong_title');
});
