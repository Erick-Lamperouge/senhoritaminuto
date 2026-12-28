import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,mkdirSync,copyFileSync,lstatSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {portalSitemap} from '../src/config/portal-seo.mjs';
import {withFootballBook} from './football-book.mjs';
import {withSeriesLesson} from './series-lessons.mjs';
import {integrate} from '../feedback/install.mjs';
import {crawlerRules} from './site-health.mjs';
const root=process.cwd(), core=path.join(root,'.blog-core-source'), editorial=path.join(root,'.blog-editorial-source');
const lock=JSON.parse(readFileSync('blog-engine.lock.json','utf8'));
const git=(cwd,args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const npm=(cwd,args)=>execFileSync(process.platform==='win32'?'npm.cmd':'npm',args,{cwd,stdio:'inherit'});
const blob=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
assert.ok(['public-technical-preview','publication'].includes(lock.stage));
assert.equal(lock.policy.monetization,false,'Keep third-party ads and on-site payments disabled');
assert.equal(lock.stage==='publication',lock.policy.editorialPublished);
assert.equal(git(core,['rev-parse','HEAD']),lock.core.commit);
assert.equal(git(editorial,['rev-parse','HEAD']),lock.editorial.commit);
// The checkout only materializes editorial/. Check the Git tree for local environments too.
assert.equal(git(editorial,['ls-tree','--name-only','HEAD','--','.venv']),'','Local Python environment tracked in the editorial source');
for(const [dir,scope] of [[core,'v2'],[editorial,'editorial']])assert.equal(git(dir,['status','--porcelain','--untracked-files=all','--',scope]),'','Pinned source has local changes in '+scope+'; commit them and update the lock before building');
const sourceLock=JSON.parse(readFileSync(path.join(core,'v2/content/futebolando.lock.json'),'utf8'));
assert.equal(sourceLock.repository,lock.editorial.repository);assert.equal(sourceLock.commit,lock.editorial.commit);
assert.ok(Array.isArray(sourceLock.files)&&sourceLock.files.length>=4);
for(const f of ['v2/config/futebolando.json','v2/content/articles.json','v2/content/series.json','v2/content/futebolando-migration.json'])assert.ok(sourceLock.files.some(x=>x.target===f),'Missing editorial pin: '+f);
const pinnedCatalog=JSON.parse(readFileSync(path.join(core,'v2/content/articles.json'),'utf8'));
for(const a of pinnedCatalog)if(a.media)assert.ok(sourceLock.files.some(f=>f.target==='v2/public'+a.media.path),'Missing media pin: '+a.id);
const publication=JSON.parse(readFileSync(path.join(core,'v2/content/publication.json'),'utf8'));
assert.equal(publication.mode,lock.policy.editorialPublished?'publication':'preview');
assert.equal(publication.indexingAuthorization!==null,lock.policy.indexing);
if(!lock.policy.editorialPublished){assert.equal(publication.launchAuthorization,null);assert.ok(publication.records.every(r=>r.state==='approved'),'Published articles require the publication integration');}
const seen=new Set();
for(const f of sourceLock.files){
  assert.ok(f.source.startsWith('editorial/')&&f.target.startsWith('v2/')&&!f.source.includes('..')&&!f.target.includes('..')&&!seen.has(f.target));seen.add(f.target);
  const a=readFileSync(path.join(editorial,f.source)), b=readFileSync(path.join(core,f.target));
  assert.equal(blob(a),f.blob,f.source);assert.deepEqual(a,b,f.target);assert.equal(git(core,['rev-parse',lock.core.commit+':'+f.target]),f.blob);
}
npm(root,['run','build']);
const v2=path.join(core,'v2');
npm(v2,['ci','--no-audit','--no-fund']);
npm(v2,['test']);
npm(v2,['run','build']);
execFileSync(process.execPath,['scripts/verify-seo-preview.mjs'],{cwd:v2,stdio:'inherit'});
const source=path.join(v2,'dist'), target=path.join(root,'dist');
// Add the same local sharing control only to the integrated copy of blog HTML.
function withPageShare(html){
  const assets='<link rel="stylesheet" href="/compartilhar.css"><script defer src="/compartilhar.js"></script>';
  const share='<div data-share-page="football"></div>';
  assert.ok(html.includes('</head>') && html.includes('</main>'));
  return html.replace('</head>',assets+'</head>').replace('</main>',share+'</main>');
}
function copyTree(from,to){
  assert.ok(!lstatSync(from).isSymbolicLink(),from);
  if(lstatSync(from).isDirectory()){
    mkdirSync(to,{recursive:true});for(const name of readdirSync(from))copyTree(path.join(from,name),path.join(to,name));return;
  }
  if(existsSync(to)){assert.deepEqual(readFileSync(from),readFileSync(to),'Collision: '+to);return;}
  mkdirSync(path.dirname(to),{recursive:true});
  if(from.endsWith('.html') && from.startsWith(path.join(source,'futebolando')+path.sep)){
    const page=withPageShare(readFileSync(from,'utf8'));
    const route=path.relative(source,from).split(path.sep).join('/');
    writeFileSync(to,lock.policy.editorialPublished?withSeriesLesson(withFootballBook(page,route),route):page);
  }else copyFileSync(from,to);
}
for(const name of ['futebolando','_astro','blog-font-licenses'])copyTree(path.join(source,name),path.join(target,name));
execFileSync('python3',['-B','util/build.py'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['orif/build.mjs'],{cwd:root,stdio:'inherit'});
integrate(target);
const robots=path.join(target,'robots.txt');
assert.equal(readFileSync(robots,'utf8').replaceAll('\r','').trim(),crawlerRules(false));
if(lock.policy.indexing){
  assert.ok(existsSync(path.join(target,'futebolando/sitemap.xml')));
  writeFileSync(path.join(target,'sitemap.xml'),portalSitemap());
  writeFileSync(robots,crawlerRules(true)+'\n');
}
assert.ok(!existsSync(path.join(target,'culinaria-demo')));
writeFileSync(path.join(target,'site-build.json'),JSON.stringify({portalCommit:git(root,['rev-parse','HEAD']),coreCommit:lock.core.commit,editorialCommit:lock.editorial.commit,mode:publication.mode,indexing:lock.policy.indexing},null,2)+'\n');
console.log('PASS pinned core, editorial files and collision-safe static assembly');
