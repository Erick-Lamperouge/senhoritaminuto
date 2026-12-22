import {readFileSync,writeFileSync,mkdirSync,cpSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {editions,author,home,support,about,prepare,forLanguage,pathFor,origin} from './editorial.mjs';
import {cover,aboutPage,supportPage,review} from './views.mjs';
import {checkedCode,validateSupport} from '../.blog-core-source/v2/src/lib/support.mjs';

const read=name=>JSON.parse(readFileSync(name,'utf8'));
const pinned=name=>read('.blog-core-source/v2/config/futebolando-'+name+'.json');
const {operator}=pinned('trust');
const {methods}=validateSupport({slug:'futebolando'},pinned('support'));
assert.equal(operator.name,author);
assert.ok(operator.contactVerified&&/^[\w.+-]+@[\w.-]+$/.test(operator.contactEmail));
assert.deepEqual(methods.map(x=>x.id).sort(),['btc','eth','pix','xrp']);
assert.ok(methods.every(m=>m.recipient===author));
assert.equal(read('config/advertising-readiness.json').mode,'layout-review-only');
assert.equal(read('blog-engine.lock.json').policy.monetization,false);
const data=read('orif/resenhas.json'),rows=prepare(data),dest=resolve('dist/orif');
assert.ok(!existsSync(dest),'Orif requires a fresh build');
cpSync('orif/assets',dest,{recursive:true});
const generated=new Map();
function save(path,html){
 assert.ok(path.startsWith('/orif/')&&!path.includes('..')&&!generated.has(path));
 assert.ok(html.includes('href="'+origin+path+'"')&&html.includes('name="author" content="'+author+'"'));
 assert.ok(!/adsbygoogle|google-analytics|googlesyndication|<iframe|data-ad-slot|<script [^>]*src="https?:/.test(html));
 assert.ok(!html.includes('data-orif-ad')||html.includes('<aside hidden data-orif-ad'));
 assert.equal((html.match(/<h1>/g)||[]).length,1);
 generated.set(path,html);
}
for(const lang of editions){
 save(home(lang),cover(lang,rows,data.indexar));
 save(about(lang),aboutPage(lang,operator.contactEmail));
 save(support(lang),supportPage(lang,methods,checkedCode));
 for(const r of forLanguage(rows,lang))save(pathFor(lang,r),review(lang,r,data.indexar,rows));
}
for(const [path,html] of generated){
 const dir=resolve('dist',path.slice(1));
 for(const [,link] of html.matchAll(/href="(\/orif\/[^"#]*\/|\/orif\/)(?:#[^"]*)?"/g))assert.ok(generated.has(link),link);
 if(!data.indexar)assert.ok(html.includes('content="noindex,follow"'));
 mkdirSync(dir,{recursive:true});
 writeFileSync(resolve(dir,'index.html'),html+'\n',{flag:'wx'});
}
console.log('PASS Orif | pages',generated.size,'| reviews',rows.length,'| index',data.indexar,'| support verified, no active ads');
