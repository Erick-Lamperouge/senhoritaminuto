import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepare,pathFor,author,editions,home,forLanguage} from '../orif/editorial.mjs';
import {cover,review} from '../orif/views.mjs';
import {orifPaths,portalSitemap} from '../src/config/portal-seo.mjs';
import {availableBlogs} from '../src/config/blog-catalog.mjs';

function record(){
 return {aprovada:true,data:'2026-01-01',ano:2025,edicoes:{'pt-BR':{slug:'filme-teste',filme:'Filme de teste',titulo:'A & B',chamada:'Teste sem revelações.',texto:['<script>alert(0)</script>'],spoilers:['Trecho reservado.'],eSe:['Uma hipótese.']}}};
}
test('Orif uses its own routes and distinct catalog label',()=>{
 const entry=availableBlogs.find(b=>b.id==='orif');
 assert.equal(entry.href,home('pt-BR'));assert.equal(entry.englishHref,home('en'));assert.equal(entry.icon,'cinema');assert.notEqual(entry.openKey,'blogs.open');
 const data=JSON.parse(readFileSync('orif/resenhas.json'));
 const rows=prepare(data);assert.equal(entry.status,rows.length?'published':'preview');
});
test('no blank reviews, empty index, invented count or ad code at opening',()=>{
 for(const l of editions){
   const h=cover(l,[],false);
   assert.match(h,/noindex,follow/);
   assert.ok(h.includes(author)&&h.includes('id="another"'));
   assert.ok(h.includes('<aside hidden data-orif-ad='));
   assert.doesNotMatch(h,/BlogPosting|<article |<iframe|adsbygoogle|data-review|data-copy/);
 }
 assert.throws(()=>prepare({indexar:true,resenhas:[]}));
});
test('validate publication, byline, fields, dates, duplicates, slugs and drafts before rendering',()=>{
 for(const change of [x=>x.aprovada=false,x=>x.autor='Test',x=>x.data='2999-04-23',x=>x.data='2025-02-31',x=>x.edicoes['pt-BR'].slug='../teste',x=>x.edicoes['pt-BR'].texto=[],x=>delete x.edicoes['pt-BR']]){
   const r=record();change(r);assert.throws(()=>prepare({indexar:false,resenhas:[r]}));
 }
 assert.throws(()=>prepare({indexar:false,resenhas:[record(),record()]}));
});
test('review byline, spoiler boundary, plain text escaping, publication opt-in and actual translations only',()=>{
 const r=record(),data={indexar:false,resenhas:[r]};
 const list=prepare(data);
 assert.equal(forLanguage(list,'en').length,0);
 assert.ok(cover('pt-BR',list,false).includes(pathFor('pt-BR',r)));
 assert.ok(!cover('en',list,false).includes(pathFor('pt-BR',r)));
 const h=review('pt-BR',r,false);
 assert.doesNotMatch(h,/hreflang=|<script>alert|BlogPosting|<details[^>]*\bopen/);
 assert.match(h,/&lt;script&gt;/);
 assert.ok(!h.split('<details')[0].includes('Trecho reservado.'));
 assert.match(h,/<details class="spoilers">[\s\S]*Trecho reservado\.[\s\S]*Uma hipótese\.[\s\S]*<\/details>/);
 r.edicoes.en={...r.edicoes['pt-BR'],slug:'test-movie'};
 const published=review('pt-BR',prepare({...data,indexar:true})[0],true);
 assert.match(published,/hreflang="en" href="https:\/\/senhoritaminuto\.com\.br\/orif\/en\/reviews\/test-movie\//);
 const schema=JSON.parse(published.match(/application\/ld\+json">([^<]+)</)[1]);
 assert.equal(schema.author.name,author);assert.equal(schema['@type'],'BlogPosting');
 assert.doesNotMatch(JSON.stringify(schema),/Trecho reservado|Uma hipótese/);
});


test('only approved and released language editions can appear in the sitemap',()=>{
 const r=record(),data={indexar:false,resenhas:[r]};
 assert.deepEqual(orifPaths(data),[]);
 data.indexar=true;
 assert.deepEqual(orifPaths(data),[home('pt-BR'),pathFor('pt-BR',r)]);
 r.edicoes.en={...r.edicoes['pt-BR'],slug:'movie'};
 assert.deepEqual(orifPaths(data),[home('pt-BR'),pathFor('pt-BR',r),home('en'),pathFor('en',r)]);
 r.aprovada=false;
 assert.throws(()=>orifPaths(data));
 const urls=orifPaths();
 assert.equal(new Set(urls).size,urls.length);
 const map=portalSitemap();
 for(const path of urls)assert.ok(map.includes('https://senhoritaminuto.com.br'+path+'</loc>'));
 assert.doesNotMatch(map,/\/orif\/(?:en\/)?(?:about|support|sobre|apoie)\//);
});
test('related reviews stay in the current language and all plot details stay behind the spoiler gate',()=>{
 const a=record(),b=record();
 b.edicoes['pt-BR'].slug='outra-leitura';
 a.edicoes.en={...a.edicoes['pt-BR'],slug:'movie'};
 const rows=prepare({indexar:true,resenhas:[a,b]});
 const page=review('pt-BR',a,true,rows);
 assert.ok(page.includes('href="'+pathFor('pt-BR',b)+'"'));
 assert.match(page,/<div data-nosnippet>[\s\S]*Trecho reservado\.[\s\S]*Uma hipótese\.[\s\S]*<\/div><\/details>/);
 assert.ok(!review('en',a,true,rows).includes(pathFor('pt-BR',b)));
 assert.ok(!cover('pt-BR',rows,true).includes('Trecho reservado'));
});
