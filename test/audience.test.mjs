import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {codes,formats,audienceSeed} from '../feedback/audience.mjs';
import {valid} from '../feedback/service/vote.js';

test('audience and votes use disjoint keys in the bounded write-only transport',()=>{
  const tools=JSON.parse(readFileSync('util/catalog.json','utf8'));
  const unique=new Set();
  for(const name of Object.keys(tools)){
    const key='util.'+name;
    const entries=codes({key,type:'tool'});
    assert.deepEqual(entries.slice(0,2).map(r=>r[2]),['abertura','uso']);
    assert.equal(entries.length,2+(formats[key]?.length||0));
    for(const [page,choice] of entries){
      assert.ok(page.startsWith('util.medir-'));
      assert.ok(!unique.has(page+choice));
      unique.add(page+choice);
      for(const language of ['pt','en']){
        const data={page,language,choice};
        assert.ok(valid(data));
        assert.ok(Buffer.byteLength(JSON.stringify(data))<=180);
        assert.ok(!valid({...data,contents:'private'}));
      }
    }
  }
  assert.ok(unique.has('util.medir-converter-docx-pdfresult'));
  assert.deepEqual(codes({key:'portal.privacidade',type:'portal'}),[]);
  assert.deepEqual(codes({key:'orif.home',type:'cinema'}),[['orif.medir-home','open','abertura','']]);
});
test('codes and languages come from the build catalog',()=>{
  const sql=audienceSeed(new Map([['/',{key:'portal.home',type:'portal'}],
    ['/util/en/convert/',{key:'util.converter',type:'tool'}]]));
  assert.match(sql,/portal.medir-home','en','open/);
  assert.match(sql,/portal.medir-home','pt','open/);
  assert.match(sql,/util.medir-converter-docx-pdf','en','result/);
  assert.doesNotMatch(sql,/util.medir-converter','pt'/);
  assert.throws(()=>audienceSeed(new Map([['/',{key:"portal.illegal'"}]])));
});
