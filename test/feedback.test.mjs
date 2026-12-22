import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,valid} from '../feedback/service/vote.js';

const site='https://senhoritaminuto.com.br', value={page:'util.converter',language:'pt',choice:'ok'};
function req(data=value,method='POST',origin=site,content='application/json'){
  return new Request('https://example.test/api/voto',{method,headers:{Origin:origin,'Content-Type':content},
   body:method==='POST'?JSON.stringify(data):undefined});
}

test('a vote is a small, fixed selection. No user input, address or metadata',async()=>{
 const calls=[];const handle=createHandler(async v=>{calls.push(v);return true});
 for (const bad of [{...value,text:'private'}, { ...value,filename:'file.pdf'}, { ...value,page:'https://test.invalid/'},{ ...value,choice:'ok-other'}, {...value,language:'xx'},null,[value],{...value,page:'util.'+'a'.repeat(190)}]){
   assert.ok(!valid(bad));assert.ok((await handle(req(bad))).status>=400);
 }
 assert.equal((await handle(req(value,'POST','https://other.test'))).status,403);
 assert.equal((await handle(req(value,'POST',site,'text/plain'))).status,415);
 assert.equal((await handle(req(value,'GET'))).status,405);
 const cors=await handle(req(value,'OPTIONS'));assert.equal(cors.status,204);
 assert.equal(cors.headers.get('access-control-allow-origin'),site);
 assert.equal(calls.length,0);
 const sent=await handle(req());assert.equal(sent.status,204);assert.equal(await sent.text(),'');
 assert.equal(sent.headers.get('set-cookie'),null);assert.deepEqual(calls,[value]);
});
test('storage errors never turn into success, limit bursts without saving addresses',async()=>{
 const down=createHandler(()=>{throw new Error('internal')});
 const failure=await down(req());assert.equal(failure.status,503);assert.equal(await failure.text(),'');
 assert.equal((await createHandler(()=>false)(req())).status,422);
 let time=0;const handle=createHandler(()=>true,()=>time);
 for(let i=0;i<120;i++) assert.equal((await handle(req())).status,204);
 assert.equal((await handle(req())).status,429);time+=60000;assert.equal((await handle(req())).status,204);
});
