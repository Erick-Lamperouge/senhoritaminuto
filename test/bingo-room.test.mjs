import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {roomService} from '../bingo-room/service.mjs';

const print=runInNewContext(readFileSync('util/assets/bingo-print.js','utf8')+'\nBingoPrint');
const base={first:1,quantity:30,layout:'4',landscape:false,paper:'A4',margin:10,gap:4};
test('bingo paper options keep every printed card inside the selected margins',()=>{
  for(const paper of ['A3','A4','A5','letter'])for(const landscape of [true,false]){
    for(const layout of ['1','2','4','6','8','9','size']){
      const p=print.plan({...base,paper,landscape,layout,width:8.1,height:10.9},100);
      if(p.error){assert.equal(p.error,'fit');continue}
      assert.equal(p.sheets,Math.ceil(30/p.capacity));
      assert.ok(p.width>=50&&p.height>=60);
      assert.ok(p.x>=9.999&&p.y>=9.999);
      assert.ok(p.x+(p.width+p.gap)*p.cols-p.gap<=p.w-9.999);
      assert.ok(p.y+(p.height+p.gap)*p.rows-p.gap<=p.h-9.999);
    }
  }
  const p=print.plan({...base,first:5,quantity:20},30);
  assert.equal(p.sheets,5);assert.equal(p.width,93);assert.equal(p.height,136.5);
  for(const invalid of [{first:0},{first:2},{quantity:0},{quantity:2.1},{quantity:31},{gap:-1},{margin:31},{paper:'A6'},{layout:'size',width:21,height:30}])
    assert.ok(print.plan({...base,...invalid},30).error);
  for(const value of ['','João Luís','Happy 2027','Ana-Maria','São João'])assert.ok(print.validName(value));
  for(const value of ['Um dois três','123456789012345678901','<b>x</b>',' \n'])assert.ok(!print.validName(value));
});

test('the optional relay limits the API to numeric calls and opaque room credentials',async t=>{
  const store=new Map();
  const api=roomService(()=>({
    get:async id=>store.get(id)?.state,
    set:async(id,state,{ttl})=>store.set(id,{state,ttl})
  }),{interval:35,session:4000});
  const server=createServer(api);
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  t.after(()=>{server.closeAllConnections();server.close()});
  const endpoint='http://127.0.0.1:'+server.address().port;
  const send=(body,origin='https://senhoritaminuto.com.br')=>fetch(endpoint,{method:'POST',headers:{origin},body:JSON.stringify(body)});
  const owner=randomBytes(16).toString('hex'),state={round:1,calls:[],closed:false};
  assert.equal((await send({owner,state},'https://example.invalid')).status,403);
  for(const bad of [{calls:[1,1]},{calls:['5']},{calls:[-1]},{calls:[0,200]},{calls:[201]},{calls:[1.5]},{name:'person'},{round:-1}]){
    assert.equal((await send({owner,state:{...state,...bad}})).status,400);
  }
  const {id}=await (await send({owner,state})).json();
  assert.notEqual(id,owner);
  assert.equal(store.size,1);
  assert.equal([...store.values()][0].ttl,7200);
  assert.equal((await send({view:owner})).status,404);
  assert.equal((await send({view:id,state})).status,400);
  const other=await (await send({owner:id,state:{...state,calls:[88]}})).json();
  assert.notEqual(other.id,id);
  const watchers=await Promise.all([send({view:id}),send({view:id})]);
  const readers=watchers.map(r=>r.body.pipeThrough(new TextDecoderStream()).getReader());
  const receive=async expected=>{
    for(const reader of readers){
      const {value}=await reader.read();
      assert.ok(value&&!value.includes(owner));
      assert.deepEqual(JSON.parse(value),expected);
    }
  };
  await receive(state);
  state.calls.push(0,12,45);
  assert.equal((await send({owner,state})).status,200);await receive(state);
  assert.equal((await send({owner,state:{...state,calls:[1]}})).status,409);
  state.round++;state.calls=[];
  await send({owner,state});await receive(state);
  state.closed=true;
  await send({owner,state});await receive(state);
  assert.equal([...store.values()][0].ttl,300);
  assert.equal((await send({owner,state})).status,409);
});
