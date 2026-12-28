import {engineeringPages} from '../src/config/engineering.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildTargets} from '../feedback/targets.mjs';
import {codes} from '../feedback/audience.mjs';
import {valid as validPayload} from '../feedback/service/vote.js';
import {publicationPlan} from '../.blog-core-source/v2/src/lib/publication-plan.mjs';
import {articleListing} from '../.blog-core-source/v2/src/lib/articles.mjs';
import {rankHighlights} from '../.blog-core-source/v2/src/lib/highlights.mjs';
import {PORTAL_PATHS,portalSitemap,portalCanonical} from '../src/config/portal-seo.mjs';
import {withSeasonResult} from '../.blog-core-source/v2/src/lib/brasileirao-2026.mjs';
import {sportsView} from '../.blog-core-source/v2/src/lib/sports-centre.mjs';
const read=p=>readFileSync(p), text=p=>readFileSync(p,'utf8');
const lock=JSON.parse(text('blog-engine.lock.json'));
const inventory=JSON.parse(text('.blog-core-source/v2/review-shots/seo-inventory.json'));
const live=lock.policy.editorialPublished;
const catalog=JSON.parse(text('.blog-core-source/v2/content/articles.json'));
const profile=JSON.parse(text('.blog-core-source/v2/config/futebolando-trust.json'));
const support=JSON.parse(text('.blog-core-source/v2/config/futebolando-support.json'));
const expectedPages=new Map(inventory.pages.map(p=>[path.join('dist',p.path,'index.html'),p]));
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);
const check=(name,fn)=>{fn();console.log('PASS '+name)};
check('portal source protection',()=>{
 const changes=execFileSync('git',['diff','--name-only',lock.portalBaseline,'HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 const allow=new Set(['scripts/topic-interest.mjs','test/topic-interest.test.mjs','docs/OPERACAO-20261217.md','.gitignore','package.json','blog-engine.lock.json','scripts/check-blog-integration.mjs','scripts/build-blog-bundle.mjs','scripts/test-blog-portal-browser.mjs','.github/workflows/blog-integration-ci.yml','.github/workflows/deploy.yml','docs/BLOG-INTEGRATION.md','src/pages/index.astro','src/pages/projetos/blogs.astro','src/components/ArchiveMascot.astro','src/scripts/i18n.js','src/styles/blog-catalog.css','src/components/BlogSelector.astro','src/components/CatalogIcon.astro','src/config/blog-catalog.mjs','src/scripts/blog-selector.mjs','src/scripts/mascot.js','src/scripts/mascot/portals.js','test/portfolio.test.mjs','docs/PORTFOLIO-AUDIT.md','README.md','TESTE-REGRESSAO.md','src/components/JackMascot.astro','src/pages/projetos/jack-up.astro','src/styles/project-mascot.css','src/scripts/mascot/project-dialogue.js','src/scripts/mascot/timers.js','test/mascot.test.mjs','scripts/check-public-surface.mjs','docs/SECURITY.md','src/scripts/mascot/speech.js','src/components/ScratchCat.astro','src/components/FernandoInline.astro','src/components/FernandoTribute.astro','src/pages/projetos/scratch.astro','src/scripts/mascot/progress.js','src/scripts/mascot/audio.js','src/config/portfolio.mjs','src/scripts/portfolio-search.mjs','src/components/ProjectEmbed.astro','src/scripts/mascot/project-scenes.js','docs/MASCOT-SCENES.md','src/layouts/BaseLayout.astro','src/components/Header.astro','src/components/ProjectCard.astro','src/components/SiteFooter.astro','src/components/ExternalArrow.astro','src/styles/editorial-layout.css','src/pages/projetos/fernando.astro','docs/EDITORIAL-DESIGN.md','src/styles/mascot.css','src/scripts/mascot/flight.js','test/mascot-motion.test.mjs','scripts/test-mascot-transitions.mjs','public/ads.txt','scripts/read-blog-pins.mjs','scripts/prepare-blog-sources.mjs','scripts/site-health.mjs','scripts/editorial-watch.mjs','config/editorial-sources.json','.github/workflows/site-maintenance.yml','docs/OPERACAO-FUTEBOLANDO.md','docs/FECHAMENTO-20261210.md','wrangler.jsonc','src/pages/404.astro','package-lock.json','src/scripts/mascot/interaction.js','test/mascot-interaction.test.mjs','docs/MASCOT-AUDIT-20261211.md','public/assets/props/scratch-portal.png','public/assets/props/scratch-wand.png','config/advertising-readiness.json','scripts/advertising-readiness.mjs','scripts/test-advertising-layout.mjs','test/advertising-readiness.test.mjs','src/pages/privacidade.astro','docs/ADSENSE-READINESS.md']);
 for(const file of ['public/avaliar.css','public/avaliar.js','feedback/config.json','feedback/schema.sql','feedback/targets.mjs','feedback/install.mjs',
   'feedback/service/api/voto.js','feedback/service/vote.js','feedback/service/package.json','feedback/service/package-lock.json','feedback/service/public/robots.txt','feedback/service/vercel.json',
   'feedback/README.md','test/feedback.test.mjs','scripts/test-feedback.mjs'])allow.add(file);
 allow.add('src/config/portal-seo.mjs');
 for(const file of ['scripts/football-book.mjs','public/livros/futebolando.css',
  'public/livros/futebolando-pt.jpg','public/livros/futebolando-en.jpg'])allow.add(file);
 allow.add('public/robots.txt');
 for(const file of ['src/pages/engenharia/[...page].astro','src/config/engineering.mjs','src/config/engineering-guides.mjs',
  'src/styles/engineering.css','public/engenharia/planta.svg','public/engenharia/marca.svg',
  'public/engenharia/sala.webp','public/engenharia/sala-768.webp','public/engenharia/inter-ofl.txt',
  'public/engenharia/inter-regular.woff2','public/engenharia/inter-bold.woff2',
  'public/engenharia/projeto-casa.webp','public/engenharia/projeto-apartamento.webp',
  'public/engenharia/projeto-casa-960.webp','public/engenharia/projeto-apartamento-960.webp',
  'public/engenharia/capa-livro.webp','public/engenharia/capa-guia.webp',
  'public/engenharia/amostra-o-que-ficou-de-fora.pdf','public/engenharia/amostra-reforma-do-banheiro.pdf',
  'public/engenharia/capa-banheiro.webp','public/engenharia/capa-guia-banheiro.webp',
  'src/components/EngineeringFigure.astro','public/engenharia/ficha-de-reforma.pdf',
  'public/engenharia/en/renovation-checklist.pdf','test/engineering.test.mjs'])allow.add(file);
 for(const file of ['util/pdf_tasks.py','util/assets/pdf-tasks.js','util/test/pdf-tasks.mjs'])allow.add(file);
 for(const file of ['util/tuner.py','util/assets/afinador.js','util/assets/tuner-core.js','util/assets/afinador.css','util/test/tuner.mjs','test/tuner.test.mjs'])allow.add(file);
 for(const file of ['feedback/audience.mjs','feedback/audience.sql','public/audiencia.js',
   'test/audience.test.mjs','scripts/test-audience.mjs'])allow.add(file);
 allow.add('public/googleb2ff2a35af2be8d3.html');
 for (const file of [
  "orif/README.md", "orif/build.mjs", "orif/views.mjs", "orif/editorial.mjs", "orif/resenhas.json", "orif/assets/estreia.svg",
  "orif/assets/tema.css", "orif/assets/leitura.js", "orif/browser.mjs", "test/orif.test.mjs",
  "src/pages/util/index.astro", "src/pages/util/en/index.astro", "src/components/UtilityPortal.astro",
  "src/styles/home-cover.css", "src/scripts/home-clock.js", "test/home-clock.test.mjs", "src/components/PortalSky.astro",
  "public/assets/ceus/jade.svg", "public/assets/ceus/jade-celular.svg",
  "public/assets/ceus/bussola.svg", "public/assets/ceus/bussola-celular.svg",
  "public/assets/ceus/recife.svg", "public/assets/ceus/recife-celular.svg",
  "public/assets/ceus/lua.svg", "public/assets/ceus/lua-celular.svg",
  "public/compartilhar.js", "public/compartilhar.css", "util/instructions.py", "util/catalog.json",
  "util/README.md",
  "util/assets/art/conta.svg",
  "util/assets/art/converter.svg",
  "util/assets/art/energia.svg",
  "util/assets/art/minuto.svg",
  "util/assets/art/precos.svg",
  "util/assets/art/trena.svg",
  "util/assets/art/trena.webp",
  "util/assets/art/senhorita-minuto.svg",
  "util/assets/art/viagem.svg",
  "util/assets/calc.js",
  "util/assets/cities/br.json",
  "util/assets/cities/world.json",
  "util/assets/conta.js",
  "util/assets/convert.js",
  "util/assets/converter.css",
  "util/assets/word.js",
  "util/assets/sheets.js",
  "util/assets/art/origami.webp",
  "util/assets/art/roteiro.webp",
  "util/assets/art/mercado.webp",
  "util/assets/art/calendario.webp",
  "util/assets/art/escrita.webp",
  "util/assets/art/calculo.webp",
  "util/assets/paper.css",
  "util/extras.py",
  "package-lock.json",
  "util/suite.py",
  "util/assets/art/leitura.webp",
  "util/assets/art/papeis.webp",
  "util/assets/art/recorte.webp",
  "util/assets/imagens.js",
  "util/assets/leitura.js",
  "util/assets/paginas.js",
  "util/assets/recorte-worker.js",
  "util/assets/recorte.js",
  "util/assets/studio.css",
  "util/assets/studio.js",
  "util/onnx-license.txt",
  "util/studio.py",
  "util/assets/art/estudio.webp",
  "util/assets/art/medidas.webp",
  "util/assets/suite.css",
  "util/assets/relogio.css",
  "util/assets/relogio.js",
  "src/scripts/mascot/celebrations.js", "src/scripts/mascot/holiday-art.js",
  "test/celebrations.test.mjs",
  "util/assets/calculadora.js",
  "util/assets/unidades.js",
  "util/assets/sorteio.js",
  "bingo-room/config.json", "bingo-room/service.mjs", "bingo-room/vercel.json", "bingo-room/package.json", "bingo-room/api/room.mjs",
  "test/bingo-room.test.mjs", "util/assets/bingo-live.js", "util/bingo.py", "util/assets/bingo-engine.js", "util/assets/bingo-print.js", "util/assets/bingo.js", "util/assets/bingo.css", "util/assets/art/bingo.svg",
  "util/assets/foto.js",
  "util/assets/midia.js",
  "util/assets/everyday.js",
  "util/assets/lib/qrcode.js",
  "util/assets/documents.js",
  "util/assets/energia.js",
  "util/assets/fonts/dm-sans-400.woff",
  "util/assets/fonts/dm-sans-700.woff",
  "util/assets/fonts/dm-sans-LICENSE.txt",
  "util/assets/fonts/fraunces-700.woff",
  "util/assets/fonts/fraunces-LICENSE.txt",
  "util/assets/formats.js",
  "util/assets/lib/LICENSES.txt",
  "util/assets/lib/PDFJS-LICENSE.txt",
  "util/assets/lib/pdf.js",
  "util/assets/lib/pdf.min.mjs",
  "util/assets/lib/pdf.worker.min.mjs",
  "util/assets/municipios-license.txt",
  "util/assets/portal.css",
  "util/assets/precos.js",
  "util/assets/site.js",
  "util/assets/style.css",
  "util/assets/viagem.js",
  "util/build.py",
  "util/roads.py",
  "util/test/browser.mjs",
  "src/components/ToolboxMascot.astro",
  "test/util.test.mjs"
]) allow.add(file);
 for(const file of [
  "public/match-study.css",
  "scripts/series-lessons.mjs",
  "util/assets/exemplos/en-a.pdf",
  "util/assets/exemplos/en-b.pdf",
  "util/assets/exemplos/en-cv-a.docx",
  "util/assets/exemplos/en-cv-b.docx",
  "util/assets/exemplos/en-foto.jpg",
  "util/assets/exemplos/en-scan.pdf",
  "util/assets/exemplos/pt-a.pdf",
  "util/assets/exemplos/pt-b.pdf",
  "util/assets/exemplos/pt-cv-a.docx",
  "util/assets/exemplos/pt-cv-b.docx",
  "util/assets/exemplos/pt-foto.jpg",
  "util/assets/exemplos/pt-scan.pdf",
  "util/assets/practice.css",
  "util/practice.py"
])allow.add(file);
 assert.ok(changes.every(p=>allow.has(p)),'Unexpected paths: '+changes.filter(p=>!allow.has(p)).join(', '));
});
check('Orif article data and date checks stay out of the browser bundle',()=>{
 const sample=JSON.parse(text('orif/resenhas.json')).resenhas.flatMap(r=>Object.values(r.edicoes))
   .flatMap(v=>v.spoilers??[]).find(p=>p.length>45);
 for(const file of walk('dist/_astro').filter(f=>f.endsWith('.js'))){
   const js=text(file);
   assert.ok(!js.includes('Data de publicação inválida')&&(!sample||!js.includes(sample)),file);
 }
});
check('each public portal page and converter has one canonical URL',()=>{
 assert.equal(existsSync('dist/sitemap.xml'),lock.policy.indexing);
 if(lock.policy.indexing)assert.equal(text('dist/sitemap.xml'),portalSitemap());
 const home=text('dist/index.html');
 assert.ok(home.includes('href="/util/converter/"')&&home.includes('"@type":"WebSite"'));
 for(const route of [...PORTAL_PATHS,'/privacidade/','/util/','/util/en/','/util/converter/','/util/en/convert/']){
  const html=text(path.join('dist',route,'index.html'));
  const links=(html.match(/<link\b[^>]*>/gi)??[]).filter(link=>link.includes('rel="canonical"'));
  assert.equal(links.length,1,route);
  assert.ok(links[0].includes('href="'+(portalCanonical(route)??'https://senhoritaminuto.com.br'+route)+'"'),route);
  if(route.endsWith('/converter/')||route.endsWith('/convert/')){
   const en=route.startsWith('/util/en/');
   assert.ok(html.includes(en?'How to convert Word to PDF':'Como converter Word em PDF'));
   assert.ok(html.includes((en?'Convert Files':'Converter Arquivos')+' | Senhorita Minuto</title>'));
   assert.equal((html.match(/<h1\b/g)||[]).length,1);
   assert.ok(html.includes('<h1 id="convert-title">'+(en?'Convert Files':'Converter Arquivos')+'</h1>'));
   assert.ok(html.includes(en?'How do I convert PDF to Excel or CSV?':'Como converter PDF em Excel ou CSV?'));
   assert.ok(html.includes(en?'Headers and footers are omitted':'Cabeçalhos e rodapés ficam de fora'));
   assert.ok(html.includes('data-mode="excel"')&&html.includes('.xlsx')&&html.includes('.csv'));
   const limitation='100 MB';
   assert.ok(html.includes('id="file-limit" data-mb="100"')&&html.includes('800 kB')&&html.includes('2 MB'));
   assert.ok(html.indexOf(limitation)>=0&&html.indexOf(limitation)<html.indexOf('id="files"'));
   assert.ok(text('dist/util/converter.css').includes('/util/art/origami.webp')&&existsSync('dist/util/art/origami.webp'));
   for(const asset of ['word.js','converter.css','sheets.js'])assert.ok(html.includes('/util/'+asset)&&existsSync('dist/util/'+asset));
  }
 }
});
check('original routes and mascot preserved',()=>{for(const p of ['dist/index.html','dist/projetos/scratch/index.html','dist/projetos/fernando/index.html','dist/projetos/jack-up/index.html']){const s=text(p);assert.ok(s.includes('id="mascotButton"'),p);assert.ok(!s.includes('class="blog"'),p);}});
check('project mascots stay in their own halls',()=>{
 const main=text('dist/index.html');
 assert.ok(main.includes('id="mascotButton"')&&!main.includes('data-sm-project-mascot')&&!main.includes('trena.svg')&&!main.includes('trena.webp'));
 for (const prefix of ['dist/util/','dist/util/en/']){
   const html=text(prefix+'index.html');
   for(const marker of ['id="mascotButton"','id="trena-character"','/util/art/trena.webp','data-utility-language=','data-util-ad='])assert.ok(html.includes(marker),marker);
 }
 for(const file of walk('dist/util').filter(f=>f.endsWith('.html')&&!['dist/util/index.html','dist/util/en/index.html'].includes(f))){
   const html=text(file);assert.ok(!html.includes('trena-character')&&!html.includes('mascotButton'),file);
 }
});
check('one local clock per portal page and distinct product identities',()=>{
 const portalPages=['dist/index.html','dist/404.html','dist/privacidade/index.html','dist/util/index.html','dist/util/en/index.html',
   ...walk('dist/projetos').filter(file=>file.endsWith('.html'))];
 for(const file of portalPages){
   const html=text(file);
   assert.equal((html.match(/<script\b[^>]*\bdata-sm-clock\b/g)||[]).length,1,file);
   assert.ok(html.includes('data-sm-space="'+(file==='dist/index.html'?'home':'portal')+'"'),file);
 }
 for(const file of ['dist/futebolando','dist/orif','dist/util','dist/engenharia'].flatMap(walk).filter(f=>f.endsWith('.html')&&!portalPages.includes(f))){
   const html=text(file);
   assert.doesNotMatch(html,/data-sm-(?:space|clock)|id="mascotButton"/,file);
   if(file.startsWith('dist/futebolando/')){
     if(live){
       assert.ok(html.includes('data-street="football"')&&html.includes('class="street-menu"'),file);
       assert.ok(html.includes('class="street-support"')&&html.includes('id="blog-theme"'),file);
     }
     const targets=[html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0]];
     if(html.includes('data-trust-page'))targets.push(html.match(/<section id="about">[\s\S]*?<\/section>/)?.[0]);
     for(const region of targets){
       assert.ok(region?.includes('data-network-path'),file);
       assert.match(region,/<a\b[^>]*href="\/"[^>]*data-network-home[^>]*>[^<]*Senhorita Minuto/,file);
       assert.match(region,/<a\b[^>]*href="\/projetos\/blogs\/"[^>]*data-network-catalog/,file);
     }
   }else assert.ok(!html.includes('data-street="football"'),file);
 }
});
check('scoped feedback, email and minimal network permissions',()=>{
 const {endpoint,audience}=JSON.parse(text('feedback/config.json'));
 const targets=buildTargets();
 const pages=walk('dist').filter(p=>p.endsWith('/index.html'));
 assert.equal(targets.size,pages.length);
 for(const [route,{key,type}] of targets){
   const html=text(path.join('dist',route,'index.html'));
   assert.equal(html.split('src="/audiencia.js"').length-1,endpoint&&audience?1:0,route);
   assert.ok(!key.includes('.medir-'),route);
   if(endpoint&&audience){
     if(type==='tool')assert.ok(html.includes('id="work"'),route);
     for(const [page,choice,,format] of codes({key,type})){
       const body={page,choice,language:route.includes('/en/')?'en':'pt'};
       assert.ok(validPayload(body)&&Buffer.byteLength(JSON.stringify(body))<=180,route);
       if(!format)assert.ok(html.includes('data-code="'+page+'"'),route);
       else assert.ok(html.match(/data-formats="([^"]+)"/)?.[1].split(' ').includes(format),route);
     }
     if(key==='portal.privacidade')assert.ok(html.includes('id="sm-count-settings"')&&html.includes('data-code=""'));
     if(key==='futebolando.transparency')assert.ok(html.includes('/privacidade/#audiencia')&&!/métricas de audiência|first-party audience analytics/.test(html));
   }
   assert.equal((html.match(/data-sm-vote/g)||[]).length,endpoint?1:0,route);
   assert.equal(html.split('src="/avaliar.js"').length-1,endpoint?1:0,route);
   assert.ok(html.includes('mailto:'+profile.operator.contactEmail),route);
   if(endpoint) {
     assert.ok(html.includes('data-page="'+key+'"'),route);
     if(html.includes('Content-Security-Policy'))assert.ok(html.includes(endpoint+';'),route);
   }
 }
});
check('share links and scoped instructions',()=>{
 for(const file of ['dist/index.html',...['dist/orif','dist/util','dist/futebolando','dist/engenharia'].flatMap(walk).filter(p=>p.endsWith('.html'))]){
   const html=text(file);
   assert.equal((html.match(/data-share-page\b/g)||[]).length,1,file);
   assert.equal((html.match(/src="\/compartilhar\.js"/g)||[]).length,1,file);
   if(!html.includes('id="help-content"'))continue;
   assert.ok(html.includes('id="privacy-content"'),file);
   if(!html.includes('data-page="viagem"'))assert.doesNotMatch(html,/Google Maps|rotas brasileiras|Brazilian routes/,file);
   if(html.includes('data-page="converter"'))assert.doesNotMatch(html,/moeda|currency|calculadora|calculator/i,file);
 }
});
check('direct PDF tasks in Portuguese and English have independent tools and reciprocal links',()=>{
 const domain='https://senhoritaminuto.com.br';
 const entries=JSON.parse(text('util/catalog.json'));
 const map=text('dist/util/sitemap.xml');
 const titles=new Set(),descriptions=new Set();
 for(const key of ['wordpdf','juntarpdf','comprimirpdf','pdfword','jpgpdf','pdfjpg','comprimirimagem']){
   const pt='/util/'+entries[key]['pt-BR'].slug+'/',en='/util/en/'+entries[key].en.slug+'/';
   for(const [route,lang,other,base] of [[pt,'pt-BR',en,'/util/converter/'],[en,'en',pt,'/util/en/convert/']]){
     const h=text('dist'+route+'index.html');
     assert.equal((h.match(/<h1\b/g)||[]).length,1,route);
     assert.equal((h.match(/rel="canonical"/g)||[]).length,1,route);
     assert.ok(h.includes('rel="canonical" href="'+domain+route+'"'));
     for(const [language,target] of [['pt-BR',pt],['en',en],['x-default',pt]])
       assert.ok(h.includes('hreflang="'+language+'" href="'+domain+target+'"'),route);
     assert.ok(h.includes('href="'+other+'"')&&h.includes('id="files"')&&h.includes('src="/util/pdf-tasks.js"'));
     assert.ok(!h.includes('http-equiv="refresh"')&&!h.includes('noindex')&&h.includes('content="index,follow"'));
     assert.ok(text('dist'+base+'index.html').includes('href="'+route+'"'));
     assert.equal(map.split('<loc>'+domain+route+'</loc>').length,2);
     const ld=JSON.parse(h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
     assert.equal(ld.url,domain+route);assert.equal(ld.inLanguage,lang);
     assert.equal(ld.isAccessibleForFree,true);assert.equal(ld['@type'],'WebApplication');
     assert.equal(ld.description,entries[key][lang].searchDescription);
     titles.add(ld.name);descriptions.add(ld.description);
   }
 }
 assert.equal(titles.size,14);assert.equal(descriptions.size,14);
});
check('thirty-one utilities share a complete public index and local scripts',()=>{
 const tools=Object.entries(JSON.parse(text('util/catalog.json')));
 assert.equal(tools.length,31);
 const map=text('dist/util/sitemap.xml');
 for(const [lang,prefix] of [['pt-BR','/util/'],['en','/util/en/']]){
   const home=text('dist'+prefix+'index.html');
   for(const [key,entry] of tools){
     const route=prefix+entry[lang].slug+'/';
     const html=text('dist'+route+'index.html');
     assert.ok(home.includes('href="'+route+'"')&&map.includes('<loc>https://senhoritaminuto.com.br'+route+'</loc>'),route);
     assert.equal(html.includes('wasm-unsafe-eval'),['midia','heic','fundo','ocr'].includes(key));
     assert.equal(html.includes('id="clock-mode"'),key==='relogio');
     assert.ok(html.includes('data-portal-invite'),route);
     for(const [,src] of html.matchAll(/<script[^>]* src="([^"]+)"/g))assert.ok(src.startsWith('/')&&existsSync('dist'+src),route+' '+src);
   }
 }
 for(const item of ['mediabunny.mjs','mp3.mjs','media-licenses.txt','studio-licenses.txt','u2netp.onnx','ort-wasm-simd-threaded.wasm','heic-to.min.js','tesseract.min.js','eng.traineddata.gz','por.traineddata.gz'])assert.ok(existsSync('dist/util/lib/'+item));
});
check('Jack mascot present',()=>{const h=text('dist/projetos/jack-up/index.html');assert.ok(h.includes('id="jack-character"')&&h.includes('id="mascotButton"')&&h.includes('data-mascot-species="alligator"'));assert.ok(!h.includes('id="archive-character"'));assert.ok(!h.includes('data-mascot-motion')&&!h.includes('project-scene-controls'));assert.ok(h.includes('jack-crutch')&&h.includes('jack-ball')&&h.includes('jack-cap')&&h.includes('project-speech'));});
check('catalog and project search',()=>{const h=text('dist/index.html'),c=text('dist/projetos/blogs/index.html');for(const token of ['id="project-search"','href="/projetos/blogs/"'])assert.ok(h.includes(token));for(const token of ['id="archive-character"','id="blog-search"','href="/orif/"','href="/orif/en/"','href="/futebolando/"','href="/futebolando/en/"'])assert.ok(c.includes(token));assert.ok(c.includes('id="mascotButton"'));assert.ok(c.includes('id="selector-stage"'));assert.ok(!c.includes('data-mascot-motion')&&!c.includes('project-scene-controls'));assert.ok(c.includes('data-character-role="minute-brother"')&&c.includes('archive-legs-seated')&&c.includes('archive-files')&&c.includes('project-speech'));assert.ok(!c.includes('href="/culinaria/"')&&c.includes('href="/engenharia/"')&&c.includes('href="/engenharia/en/"'));});
check('localized book offers link only to the matching Hotmart listing',()=>{
 const offers = new Map([
   ['dist/engenharia/index.html',[['D109208132T','R$ 29,90'],['C109233827I','R$ 39,90'],['H109233897N','R$ 54,90']]],
   ['dist/engenharia/en/index.html',[['D109208132T','R$29.90'],['C109233827I','R$39.90'],['H109233897N','R$54.90']]],
   ...(live ? [['dist/futebolando/index.html',[['G109218415F','R$ 19,90']]],
              ['dist/futebolando/en/index.html',[['G109218415F','R$19.90']]]] : [])
 ]);
 for(const file of [...walk('dist/engenharia'),...walk('dist/futebolando')].filter(f=>f.endsWith('.html'))){
   const h=text(file);
   const links=h.match(/<a\b[^>]*href="https:\/\/go\.hotmart\.com\/[^"]*"[^>]*>/g)??[];
   const expected=offers.get(file)??[];
   assert.equal(links.length,expected.length,file);
   if(!offers.has(file))continue;
   for(const [code,price] of expected){
     const link=links.find(a=>a.includes('href="https://go.hotmart.com/'+code+'"'));
     assert.ok(link, file+' '+code);
     assert.ok(link.includes('rel="noopener noreferrer"')&&link.includes('target="_blank"'),file);
     assert.ok(h.split(link)[1].split('</a>')[0].includes(price),file+' '+price);
   }
   if(file.startsWith('dist/futebolando/')){
     const cover='/livros/futebolando-'+(file.includes('/en/')?'en':'pt')+'.jpg';
     assert.ok(h.includes('src="'+cover+'"')&&existsSync('dist'+cover),file);
     assert.ok(h.indexOf('id="lances"')<h.indexOf('id="livro"')&&h.indexOf('id="livro"')<h.indexOf('id="agenda"'),file);
   }else assert.doesNotMatch(h,/vendas ainda não começaram|Sales have not opened/i);
   offers.delete(file);
 }
 assert.equal(offers.size,0);
});
check('engineering guides, translations and free worksheets',()=>{
 const sheets=walk('dist/engenharia').filter(file=>file.endsWith('.pdf')).sort();
 assert.deepEqual(sheets,['dist/engenharia/amostra-o-que-ficou-de-fora.pdf','dist/engenharia/amostra-reforma-do-banheiro.pdf','dist/engenharia/en/renovation-checklist.pdf','dist/engenharia/ficha-de-reforma.pdf']);
 for(const {path:route,other,lang,key} of engineeringPages){
   const h=text(path.join('dist',route,'index.html'));
   assert.equal((h.match(/<h1\b/g)??[]).length,1);
   assert.ok(h.includes('data-engineering="'+key+'"') && h.includes('href="'+other+'"'),route);
   assert.ok(h.includes('rel="canonical" href="https://senhoritaminuto.com.br'+route+'"'),route);
   assert.ok(h.includes('content="index,follow"')&&h.includes('hreflang="pt-BR"')&&h.includes('hreflang="en"'),route);
   const pdf=lang==='en'?'/engenharia/en/renovation-checklist.pdf':'/engenharia/ficha-de-reforma.pdf';
   assert.ok(h.includes('href="'+pdf+'"')&&read(path.join('dist',pdf)).subarray(0,5).toString()==='%PDF-',route);
   const downloads=h.match(/<a\b[^>]*\bdownload\b[^>]*>/g)??[];
   assert.equal(downloads.length,key==='home'?2:1,route);
   assert.ok(downloads.every(a=>a.includes('href="'+pdf+'"')),route);
   assert.ok(h.includes('class="caution-mark"')&&h.includes('#livros"'),route);
   assert.ok(h.includes('class="wrap safety"') && h.includes('data-share-page'),route);
   if(key!=='home'){
     assert.ok(h.includes('"@type":"BlogPosting"')&&h.includes('id="ask"'),route);
     assert.ok(h.includes('class="calculation"')&&h.includes('id="copy"'),route);
     for(const [,id] of h.matchAll(/href="#(parte-\d+|pergunta)"/g))assert.ok(h.includes('id="'+id+'"'),route);
   }else{
     assert.ok(h.includes('id="project-view"')&&h.includes('fetchpriority="high"'),route);
     for(const scene of ['casa','apartamento']){
       assert.ok(h.includes('data-project="'+scene+'"')&&h.includes('data-'+scene+'="/engenharia/projeto-'+scene+'"'),route);
       for(const variant of ['','-960'])assert.ok(existsSync('dist/engenharia/projeto-'+scene+variant+'.webp'));
     }
     assert.ok(h.includes('id="livros"')&&h.includes('id="indice-livro"')&&h.includes('id="indice-guia"'),route);
     assert.ok(h.includes('href="/engenharia/amostra-o-que-ficou-de-fora.pdf"'),route);
     assert.ok(h.includes('href="/engenharia/amostra-reforma-do-banheiro.pdf"'),route);
     for(const id of ['orcamentos','banheiro','combo','indice-banheiro','indice-guia-banheiro']){
       assert.equal(h.split('id="'+id+'"').length,2,route+' '+id);
       assert.ok(h.includes('href="#'+id+'"'),route+' '+id);
     }
     assert.ok(h.includes(lang==='en'?'Save R$14.90':'Economize R$ 14,90'),route);
   }
   for(const match of h.matchAll(/(?:href|src)="(\/engenharia\/[^"#]*)"/g)){
     const p=path.join('dist',match[1]);assert.ok(existsSync(p),p);
   }
 }
});
check('domain and original public assets',()=>{
 for(const f of walk('public')){
  const rel=path.relative('public',f);
  const original=read(f);
  const expected=rel==='robots.txt'&&lock.policy.indexing
   ? Buffer.concat([original,Buffer.from('\nSitemap: https://senhoritaminuto.com.br/futebolando/sitemap.xml\nSitemap: https://senhoritaminuto.com.br/util/sitemap.xml\nSitemap: https://senhoritaminuto.com.br/sitemap.xml\n')])
   : original;
  assert.deepEqual(read(path.join('dist',rel)),expected,rel);
 }
 assert.equal(text('dist/CNAME').trim(),'senhoritaminuto.com.br');
});
check('football routes match inventory',()=>{const pages=walk('dist/futebolando').filter(f=>f.endsWith('.html'));assert.deepEqual([...pages].sort(),[...expectedPages.keys()].sort());for(const p of pages){const h=text(p);assert.ok(h.includes(expectedPages.get(p).robots)&&h.includes('class="blog"'),p);for(const token of ['id="mascotButton"','id="archive-character"','id="jack-character"','class="mascot-zone"','/assets/characters/','adsbygoogle','googletagmanager.com','pagead2.googlesyndication.com'])assert.ok(!h.includes(token),p+': '+token);}});
check('both languages and all articles present',()=>{const visibleIds=new Set(inventory.pages.filter(p=>p.kind==='article').map(p=>p.id));const a=catalog.filter(a=>visibleIds.has(a.id));assert.ok(a.length>0);for(const article of a)for(const [locale,ed] of Object.entries(article.editions)){const route=locale==='en'?'en/articles':'artigos';const h=text('dist/futebolando/'+route+'/'+ed.slug+'/index.html');assert.ok(h.includes('lang="'+locale+'"'));if(profile.operator){assert.ok(h.includes('data-feedback="'+article.id+'"'));for(const kind of ['useful','unclear','correction','topic'])assert.ok(h.includes('Futebolando%20FB1%20'+article.id+'%20'+locale+'%20'+kind),route+': '+kind);}}assert.ok(text('dist/futebolando/index.html').includes('href="/futebolando/en/"'));assert.ok(text('dist/futebolando/en/index.html').includes('href="/futebolando/"'));});
check('no unrelated blog or active monetization',()=>{assert.ok(!existsSync('dist/culinaria-demo'));assert.equal(text('dist/ads.txt').trim(),'google.com, pub-8963434395358915, DIRECT, f08c47fec0942fa0');for(const n of ['barlow-condensed','source-serif-4','inter'])assert.ok(read('dist/blog-font-licenses/'+n+'.txt').length>100);});
check('local Astro assets and football links resolve',()=>{for(const f of walk('dist').filter(f=>f.endsWith('.html'))){const h=text(f);for(const m of h.matchAll(/(?:src|href)="(\/(?:_astro|futebolando|projetos\/blogs)\/[^"?#]*)(?:[?#][^"]*)?"/g)){const p=path.join('dist',m[1].slice(1));assert.ok(existsSync(p)||existsSync(path.join(p,'index.html')),f+': '+m[1]);}}});
check('SEO matches the authorized publication state',()=>{
 const pages=walk('dist/futebolando').filter(f=>f.endsWith('.html'));
 const byUrl=new Map();
 const tags=(h,t)=>[...h.matchAll(new RegExp('<'+t+'\\b[^>]*>','gi'))].map(m=>Object.fromEntries([...m[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map(a=>[a[1],a[2]])));
 for(const file of pages){
  const h=text(file),head=h.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1];assert.ok(head,file);
  const canonical='https://senhoritaminuto.com.br/'+file.replace(/^dist\//,'').replace(/index\.html$/,'');
  const links=tags(head,'link'),meta=tags(head,'meta'),alternates=links.filter(x=>x.rel==='alternate'&&x.hreflang);
  assert.deepEqual(links.filter(x=>x.rel==='canonical').map(x=>x.href),[canonical],file);
  assert.deepEqual(alternates.map(a=>({locale:a.hreflang,href:a.href})),expectedPages.get(file).alternates);
  assert.deepEqual(meta.filter(x=>x.name==='robots').map(x=>x.content),[expectedPages.get(file).robots]);
  assert.equal(meta.find(x=>x.property==='og:url')?.content,canonical);
  const publishedArticle=live&&expectedPages.get(file).kind==='article';assert.equal(head.includes('application/ld+json'),publishedArticle);assert.equal(head.includes('article:published_time'),publishedArticle);
  assert.ok(!byUrl.has(canonical));byUrl.set(canonical,alternates);
 }
 for(const [url,links] of byUrl)for(const alt of links){assert.ok(byUrl.get(alt.href)?.some(a=>a.href===url),'Unreciprocal language alternate '+url);}
 assert.equal(existsSync('dist/futebolando/sitemap.xml'),lock.policy.indexing);
});
check('trust and privacy notice in both languages',()=>{
 for(const [p,locale] of [['dist/futebolando/transparencia/index.html','pt-BR'],['dist/futebolando/en/transparency/index.html','en']]){
  const h=text(p);assert.ok(h.includes('data-trust-page')&&h.includes('lang="'+locale+'"'));assert.equal(h.includes('data-contact-pending'),profile.operator===null);assert.equal(h.includes('href="mailto:'),profile.operator!==null);assert.ok(!/<form\b|<iframe\b|googletagmanager\.com|adsbygoogle/i.test(h));
 }
 for(const p of expectedPages.keys())assert.ok(text(p).includes('data-trust-link'),p);
});
check('sports snapshots and highlights are clearly labelled and isolated',()=>{
 const asOf=new Date().toISOString().slice(0,10);
 const config=JSON.parse(text('.blog-core-source/v2/config/futebolando.json'));
 const series=JSON.parse(text('.blog-core-source/v2/content/series.json'));
 const ledger=JSON.parse(text('.blog-core-source/v2/content/publication.json'));
 const audience=JSON.parse(text('.blog-core-source/v2/content/audience-views.json'));
 const plan=publicationPlan(config,catalog,series,ledger,{asOf,readMedia:p=>read('.blog-core-source/v2/public'+p)});
 const competitions=sportsView(JSON.parse(text('.blog-core-source/v2/content/football-centre.json')),asOf);
 assert.equal(plan.live,live);
 for(const [p,locale] of [['dist/futebolando/index.html','pt-BR'],['dist/futebolando/en/index.html','en']]){
  const h=text(p),en=locale==='en';
  const highlights=rankHighlights(articleListing(config,plan.articles,locale),{blog:config.slug,locale,records:plan.records,live:plan.live,audience,asOf});
  assert.ok(h.includes('data-highlight-mode="'+highlights.mode+'"')&&h.includes('data-football-centre'),p);
  assert.ok(!h.includes('googletagmanager.com'),p);
  const panels=new Map([...h.matchAll(/<section\b[^>]*data-competition="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)].map(m=>[m[1],m[2]]));
  assert.deepEqual([...panels.keys()],competitions.map(c=>c.id),p+' competitions');
  for(const c of competitions){
   const panel=panels.get(c.id);
   const display=withSeasonResult(c,asOf);
   if(display.seasonResult){
    assert.equal(c.id,'brasileirao');
    assert.ok(panel.includes('data-season-result="2026"') && panel.includes('datetime="2026-12-02"'));
    assert.ok(panel.includes('href="'+display.resultsSource+'"'));
    assert.equal(panel.match(/<p\b[^>]*\bdata-sports-status\b[^>]*>([\s\S]*?)<\/p>/)?.[1],en?'Final standings':'Classificação final');
    assert.ok(!panel.includes('261/380')&&!panel.includes('data-fixture-date')&&!panel.includes('data-sports-expiry'));
    const body=panel.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/)?.[1]??'';
    const rows=Array.from(body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g),row=>
      Array.from(row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g),cell=>cell[1].replace(/<[^>]+>/g,'').trim()));
    assert.equal(rows.length,20);
    assert.deepEqual(rows,display.tables[0].rows.map(r=>[r.rank,r.name,r.p,r.w,r.d,r.l,r.gd,r.pts].map(String)));
    assert.equal(rows[0][1],'Flamengo');
    assert.equal(rows[0][7],'82');
    continue;
   }
   const status=c.fresh?(en?'Calculated table':'Tabela calculada'):c.mode==='archive'?(c.complete?(c.kind==='national'?(en?'Complete group-stage archive':'Arquivo completo da fase de grupos'):(en?'Historical data':'Dados históricos')):(en?'Partial archive — not the current league table':'Arquivo parcial — não é a classificação atual')):(en?'The current snapshot has expired. Consult the official source.':'A atualização venceu. Consulte a fonte oficial.');
   assert.equal(panel.match(/<p\b[^>]*\bdata-sports-status\b[^>]*>([\s\S]*?)<\/p>/)?.[1],status,p+': '+c.id+' status');
   assert.ok(panel.includes('datetime="'+c.coverageThrough+'"')&&panel.includes(c.source.license),p+': '+c.id+' coverage/license');
   const hrefs=new Set([...panel.matchAll(/href="([^"]*)"/g)].map(m=>m[1].replaceAll('&amp;','&').replaceAll('&quot;','"')));
   for(const url of [c.officialUrl,c.agendaUrl,c.source.url,c.source.licenseUrl])assert.ok(hrefs.has(url),p+': '+c.id+' source link');
   assert.deepEqual([...panel.matchAll(/data-fixture-date="([^"]+)"/g)].map(m=>m[1]),c.upcoming.map(m=>m.date),p+': '+c.id+' verified upcoming fixtures');
   for(const expiry of [c.tableExpiresAt,c.upcoming.length?c.agendaExpiresAt:null].filter(Boolean))assert.ok(panel.includes('data-sports-expiry="'+expiry+'"'),p+': '+c.id+' expiry');
  }
 }
 for(const p of ['dist/index.html','dist/projetos/blogs/index.html','dist/projetos/jack-up/index.html','dist/projetos/scratch/index.html','dist/projetos/fernando/index.html'])assert.ok(!text(p).includes('data-football-centre'),p);
});
check('semantic palette scoped to Futebolando',()=>{
 for(const p of expectedPages.keys()){const h=text(p);assert.ok(h.includes('data-color-system="editorial"'),p);assert.ok(h.includes('--blog-light-tone-bronze:#805522')&&h.includes('--blog-dark-tone-plum:#C7B4DF'),p);}
 for(const p of ['dist/index.html','dist/projetos/blogs/index.html','dist/projetos/jack-up/index.html','dist/projetos/scratch/index.html','dist/projetos/fernando/index.html'])assert.ok(!text(p).includes('data-color-system="editorial"'),p);
 for(const [p,tone] of [['artigos/impedimento','steel'],['artigos/real-madrid-historia','bronze'],['artigos/libertadores-formato','wine'],['artigos/xg-gols-esperados','plum']])if(existsSync('dist/futebolando/'+p+'/index.html'))assert.ok(text('dist/futebolando/'+p+'/index.html').includes('class="article-page" data-tone="'+tone+'"'),p);
});
check('voluntary support and account verification are truthful',()=>{
 for(const p of ['dist/futebolando/apoie/index.html','dist/futebolando/en/support/index.html']){
  const h=text(p);
  for(const method of support.methods){
    assert.ok(h.includes('data-support-method="'+method.id+'"'),p);
    if(method.kind!=='external')assert.ok(h.includes('>'+method.copyValue+'</textarea>'),p+' '+method.id+' copy value');
    if(method.kind==='crypto')assert.ok(h.includes('data-support-qr="'+method.id+'"')&&h.includes(method.network),p+' '+method.id+' QR/network');
  }
  assert.ok(h.includes('data-support-page')&&h.includes('support-share-url'));assert.equal(h.includes('data-financial-support'),support.methods.length>0);assert.ok(!h.includes('chave-pix-exemplo')&&!h.includes('bc1qEXEMPLO'));assert.ok(h.includes('name="google-adsense-account" content="ca-pub-8963434395358915"'));
 }
 for(const p of expectedPages.keys())assert.ok(text(p).includes('data-support-link'),p);
 const build=JSON.parse(text('dist/site-build.json'));assert.equal(build.coreCommit,lock.core.commit);assert.equal(build.editorialCommit,lock.editorial.commit);assert.equal(build.mode,live?'publication':'preview');
});

check('worked examples have unique titles, local sample files and a return to each tool',()=>{
  const titles=new Set(),files=new Set();
  const catalog=Object.values(JSON.parse(text('util/catalog.json')));
  for(const [lang,prefix,short] of [['pt-BR','/util/','pt'],['en','/util/en/','en']]){
    for(const row of catalog){
      const url=prefix+row[lang].slug+'/';
      const html=text('dist'+url+'index.html');
      const example=html.match(/<section id="exemplo-pratico"[^>]*>([\s\S]+?)<\/section>/)?.[1];
      assert.ok(example&&example.includes('href="#work"')&&html.includes('id="work"'),url);
      const heading=example.match(/<h2 id="practice-heading">([^<]+)<\/h2>/)?.[1];
      assert.ok(heading&&!titles.has(heading),url);
      titles.add(heading);
      for (const [,link] of example.matchAll(/<a download href="([^"]+)"/g)){
        assert.ok(link.startsWith('/util/exemplos/'+short+'-'),link);
        assert.ok(read('dist'+link).length>0,link);
        files.add(link);
      }
    }
  }
  assert.equal(files.size,12);
  assert.ok(text('dist/privacidade/index.html').includes('id="contato"'));
  assert.ok(text('dist/index.html').includes('id="leituras"'));
});
check('football reading series keep the playable exercises and every listed episode opens',()=>{
  const headings=new Set();
  for(const prefix of ['','en/']){
    for(const section of ['','clubs/','competitions/','tactics/','numbers/',prefix?'laws-of-the-game/':'regras-do-jogo/']){
      const path='dist/futebolando/'+prefix+'series/'+section+'index.html';
      const html=text(path);
      const title=html.match(/<h2 id="lance">([^<]+)<\/h2>/)?.[1];
      assert.ok(title&&!headings.has(title)&&html.includes('<details><summary>'),path);
      headings.add(title);
      if(!section)continue;
      const list=html.match(/<ol class="series-episodes">([\s\S]+?)<\/ol>/)?.[1];
      assert.ok(list&&list.includes('<li>'),path);
      for(const [,item] of list.matchAll(/<li>([\s\S]*?)<\/li>/g)){
        const link=item.match(/href="(\/futebolando\/[^"]+)"/)?.[1];
        assert.ok(link&&existsSync('dist'+link+'index.html'),path);
      }
    }
  }
});
console.log('Integration groups passed');
