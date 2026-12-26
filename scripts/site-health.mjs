/** Read-only HTTP checks. No account credentials, writes to the site, or paid services. */
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { SITE_ORIGIN, PORTAL_PATHS, portalSitemap, orifPaths, portalCanonical } from '../src/config/portal-seo.mjs';
import {engineeringPages} from '../src/config/engineering.mjs';
import catalog from '../util/catalog.json' with {type:'json'};

const utilityRoutes = ['pt-BR','en'].map(lang=>({
  lang, prefix:lang==='en'?'en/':'', support:lang==='en'?'support/':'apoie/',
  tools:Object.values(catalog).map(item=>item[lang].slug+'/')
}));

export { SITE_ORIGIN };
export const ADSENSE_PUBLISHER = 'pub-8963434395358915';
const ROOT = fileURLToPath(new URL('../', import.meta.url));

export function crawlerRules(indexing) {
  const base='User-agent: *\nAllow: /ads.txt';
  return indexing ? base+'\n\nSitemap: '+SITE_ORIGIN+'/futebolando/sitemap.xml\nSitemap: '+SITE_ORIGIN+'/util/sitemap.xml\nSitemap: '+SITE_ORIGIN+'/sitemap.xml' : base;
}

// Parse only the exact, locally generated RSS item links. Never visit arbitrary feed URLs.
export function feedArticles(xml, language) {
  const items=xml.split('<item>').slice(1);
  const prefix=SITE_ORIGIN+(language==='pt-BR'?'/futebolando/artigos/':'/futebolando/en/articles/');
  if(!xml.includes('<rss ')||!xml.includes('<language>'+language+'</language>')||
      !xml.trim().endsWith('</rss>')||!items.length||items.length>30) return [];
  const links=items.map(item=>item.split('</item>')[0].match(/<link>([^<]+)<\/link>/)?.[1]);
  if(new Set(links).size!==links.length||links.some(link=>!link?.startsWith(prefix)||!/^[a-z0-9-]+\/$/.test(link.slice(prefix.length)))) return [];
  return links.map(link=>link.slice(SITE_ORIGIN.length));
}

export async function fetchText(url, { timeoutMs = 12000, maxBytes = 2_000_000, accept = 'text/html,text/plain,application/xml,application/rss+xml,application/atom+xml;q=0.9',redirect='follow' } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const started = Date.now();
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect,
      headers: { 'user-agent': 'Futebolando-Maintenance/1.0 (+https://senhoritaminuto.com.br/futebolando/transparencia/)', accept },
    });
    let bytes = 0;
    let text = '';
    const decoder = new TextDecoder();
    for await (const chunk of response.body ?? []) {
      bytes += chunk.byteLength;
      if (bytes > maxBytes) { controller.abort(); throw new Error('response_too_large'); }
      text += decoder.decode(chunk, { stream: true });
    }
    text += decoder.decode();
    return { status: response.status, url: response.url, location: response.headers.get('location'), contentType: response.headers.get('content-type') ?? '', text, bytes, elapsedMs: Date.now() - started };
  } catch (error) {
    if (controller.signal.aborted && error.message !== 'response_too_large') throw new Error('request_timeout');
    throw error;
  } finally { clearTimeout(timeout); }
}

function attribute(tag, name) {
  return tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i'))?.[2] ?? null;
}

export function defaultChecks(policy) {
  const network=['data-network-home','data-network-catalog','data-street="football"'];
  const cover=[...network,'data-season-result="2026"','datetime="2026-12-02"','Flamengo','Chapecoense','data-cover-article','class="street-scene"','class="street-menu"'];
  const contact=['mailto:geymison.erick@ufpe.br','Erick Lamperouge',...network];
  const project=['data-sm-clock','data-sm-space="portal"'];
  const support=['data-financial-support','geymison.erick@ufpe.br','data-xrp-tag="none"','data-support-qr="btc"','data-support-qr="eth"','data-support-qr="xrp"'];
  const checks = [
    { path: '/', kind: 'html', publisherMeta: true, markers: ['Senhorita Minuto','href="/util/converter/"','application/ld+json','/util/','data-sm-clock','data-sm-space="home"'] },
    ...[['scratch','scratchCat'],['fernando','fernandoInline'],['jack-up','jack-character']].map(([slug,mascot])=>({
      path:'/projetos/'+slug+'/',kind:'html',markers:[...project,'id="'+mascot+'"','id="mascotButton"']
    })),
    { path: '/projetos/blogs/', kind: 'html', markers: [...project,'id="archive-character"','/futebolando/','/orif/','/orif/en/'] },
    { path: '/privacidade/', kind: 'html', markers: [...project,'data-portal-privacy','name="google-adsense-account"'] },
    { path: '/futebolando/', kind: 'html', blog: true, publisherMeta: true, markers:[...cover,'Outras leituras','Classificação final','Ver os 20 clubes'], language: 'pt-BR' },
    { path: '/futebolando/en/', kind: 'html', blog: true, publisherMeta: true, markers:[...cover,'More to read','Final standings','See all 20 teams'], language: 'en' },
    { path: '/futebolando/transparencia/', markers: contact, kind: 'html', blog: true, language: 'pt-BR' },
    { path: '/futebolando/en/transparency/', markers: contact, kind: 'html', blog: true, language: 'en' },
    { path: '/futebolando/apoie/', markers: support, kind: 'html', blog: true, language: 'pt-BR' },
    { path: '/futebolando/en/support/', markers: support, kind: 'html', blog: true, language: 'en' },
    { path: '/googleb2ff2a35af2be8d3.html', kind: 'search-console' },
    { path: '/ads.txt', kind: 'ads' },
    { path: '/robots.txt', kind: 'robots' },
    { path: '/site-build.json', kind: 'build' },
    { path: '/__site_health_missing_page__/', kind: 'missing', status: 404 },
  ];
  for (const {lang,prefix,tools,support} of utilityRoutes){
    const base='/util/'+prefix;
    for(const name of ['',...tools,support]){
      const markers=['Minuto Útil','Erick Lamperouge','href="'+SITE_ORIGIN+base+name+'"','data-share-page','/compartilhar.js'];
      if(!name) markers.push(...project,'trena-character','mascotButton','data-utility-language');
      else markers.push('id="help-content"','id="privacy-content"');
      if(name==='converter/') markers.push('Converter Arquivos | Senhorita Minuto','Como converter Word em PDF');
      if(name==='convert/') markers.push('Convert Files | Senhorita Minuto','How to convert Word to PDF');
      if(name===support) markers.push('data-support-qr="xrp"','data-copy="pix"');
      else markers.push('data-util-ad');
      checks.push({path:base+name,kind:'html',language:lang,markers});
    }
  }
  for(const [language,base,pages] of [['pt-BR','/orif/',['','sobre/','apoie/']],['en','/orif/en/',['','about/','support/']]]){
    for(const sub of pages)checks.push({path:base+sub,kind:'html',language,publisherMeta:true,markers:['Orif','Erick Lamperouge','href="'+SITE_ORIGIN+base+sub+'"',...(!sub?['data-orif-ad','id="resenhas"']:sub==='apoie/'||sub==='support/'?['data-support-qr="btc"','data-support-qr="eth"','data-support-qr="xrp"','data-copy="pix"']:['/privacidade/'])]});
  }
  for(const row of engineeringPages) checks.push({
    path:row.path,kind:'html',language:row.lang==='en'?'en':'pt-BR',publisherMeta:true,
    markers:['data-engineering="'+row.key+'"','id="ficha"','href="'+row.other+'"','name="robots" content="index,follow"','rel="canonical" href="'+SITE_ORIGIN+row.path+'"']
  });
  if (policy.indexing) for (const path of orifPaths()) {
    const markers = ['name="robots" content="index,follow"','rel="canonical" href="'+SITE_ORIGIN+path+'"'];
    const cover = checks.find(spec=>spec.path===path);
    if (cover) cover.markers.push(...markers,'data-review');
    else checks.push({path,kind:'html',language:path.startsWith('/orif/en/')?'en':'pt-BR',publisherMeta:true,
      markers:[...markers,'data-orif="review"','"@type":"BlogPosting"','Erick Lamperouge']});
  }
  if (policy.indexing) checks.push(
    { path: '/sitemap.xml', kind:'portal-map' },
    { path: '/util/sitemap.xml', kind:'utilities-map' },
    { path: '/futebolando/sitemap.xml', kind: 'sitemap' },
    { path: '/futebolando/feed.xml', kind: 'rss', language:'pt-BR' },
    { path: '/futebolando/en/feed.xml', kind: 'rss', language:'en' }
  );
  return checks;
}

function inspect(spec, response, { origin, policy, publisher, expectedBuild = {} }) {
  const problems = [];
  // Never follow an HTTP redirect blindly. The separate HTTPS probe verifies its exact target.
  if (spec.httpEntry && [301,302,307,308].includes(response.status)) {
    return response.location === origin + '/ads.txt' ? [] : ['Redirecionamento HTTP incorreto para ads.txt'];
  }
  if (response.status !== (spec.status ?? 200)) problems.push(`HTTP ${response.status}; esperado ${spec.status ?? 200}`);
  const expectedOrigin = spec.httpEntry ? new URL(spec.path).origin : origin;
  if (new URL(response.url).origin !== expectedOrigin) problems.push('Redirecionamento para outro domínio');
  if (spec.kind === 'missing') return problems;
  if (spec.kind === 'search-console') {
    if (response.url !== origin + spec.path || response.text.trim() !== 'google-site-verification: ' + spec.path.slice(1)) {
      problems.push('Arquivo de verificação do Search Console ausente, redirecionado ou inválido');
    }
    return problems;
  }
  if (spec.kind === 'robots') {
    if (response.text.replaceAll('\r','').trim() !== crawlerRules(policy.indexing)) problems.push('Revisar acesso a /ads.txt e indicação do sitemap em robots.txt');
    if (!/text\/plain/i.test(response.contentType)) problems.push('robots.txt sem Content-Type text/plain');
    return problems;
  }
  if (spec.kind === 'build') {
    let build;
    try { build = JSON.parse(response.text); } catch { problems.push('Metadados de versão não são JSON válido'); return problems; }
    if (!build || typeof build !== 'object' || Array.isArray(build)) { problems.push('Metadados de versão inválidos'); return problems; }
    if (!/application\/json/i.test(response.contentType)) problems.push('Metadados de versão sem Content-Type application/json');
    for (const field of ['portalCommit', 'coreCommit', 'editorialCommit']) {
      if (typeof build[field] !== 'string' || !/^[a-f0-9]{40}$/i.test(build[field])) problems.push(`${field} inválido`);
      if (expectedBuild[field] && build[field] !== expectedBuild[field]) problems.push(`${field} publicado diferente do esperado`);
    }
    if (build.mode !== (policy.editorialPublished ? 'publication' : 'preview')) problems.push('Modo editorial publicado diferente da política');
    if (build.indexing !== Boolean(policy.indexing)) problems.push('Indexação publicada diferente da política');
    return problems;
  }
  if (spec.kind === 'ads') {
    const entries = response.text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
    if (entries.length !== 1 || entries[0] !== `google.com, ${publisher}, DIRECT, f08c47fec0942fa0`) problems.push('ads.txt diferente do publisher confirmado');
    if (!/text\/plain/i.test(response.contentType)) problems.push('ads.txt sem Content-Type text/plain');
    return problems;
  }
  if (spec.kind==='utilities-map') {
    for(const {prefix,tools} of utilityRoutes)for(const name of ['',...tools]){
      const path=prefix+name;
      if(!response.text.includes('<loc>'+SITE_ORIGIN+'/util/'+path+'</loc>'))problems.push('Sitemap do Minuto Útil incompleto');
    }
    return problems;
  }
  if (spec.kind === 'portal-map') {
    if (response.text.trim() !== portalSitemap().trim()) problems.push('Mapa do portal divergente');
    return problems;
  }
  if (spec.kind === 'sitemap') {
    if (!/<urlset\b/i.test(response.text) || !response.text.includes(`${SITE_ORIGIN}/futebolando/`)) problems.push('Sitemap ausente ou inesperado');
    return problems;
  }
  if (spec.kind === 'rss') {
    if(!feedArticles(response.text,spec.language).length) problems.push('Feed RSS incompleto ou com URLs inesperadas');
    return problems;
  }
  if (!/text\/html/i.test(response.contentType) || !/<html\b/i.test(response.text)) problems.push('Resposta não é página HTML');
  if (spec.publisherMeta) {
    const tags=(response.text.match(/<meta\b[^>]*>/gi) ?? []).filter(tag=>attribute(tag,'name')==='google-adsense-account');
    if (tags.length!==1 || attribute(tags[0],'content')!=='ca-'+publisher) problems.push('Metatag do AdSense ausente, duplicada ou incompatível');
  }
  for (const marker of spec.markers ?? []) if (!response.text.includes(marker)) problems.push(`Conteúdo esperado ausente: ${marker}`);
  if (spec.language && attribute(response.text.match(/<html\b[^>]*>/i)?.[0] ?? '', 'lang') !== spec.language) problems.push('Idioma da página incorreto');
  if (spec.blog || portalCanonical(spec.path) || spec.path.startsWith('/util/')) {
    const links = (response.text.match(/<link\b[^>]*>/gi) ?? []).filter(tag => attribute(tag, 'rel') === 'canonical');
    if (links.length !== 1 || attribute(links[0], 'href') !== SITE_ORIGIN + spec.path) problems.push('URL canonical incorreta');
    if (policy.indexing && PORTAL_PATHS.includes(spec.path) && /<meta\b[^>]*\bnoindex\b/i.test(response.text)) problems.push('Portal com noindex');
  }
  if (spec.blog) {
    const robots = (response.text.match(/<meta\b[^>]*>/gi) ?? []).find(tag => attribute(tag, 'name')?.toLowerCase() === 'robots');
    const noindex = /(?:^|[\s,])noindex(?:$|[\s,])/i.test(attribute(robots ?? '', 'content') ?? '');
    if (!policy.indexing && !noindex) problems.push('noindex ausente na fase sem indexação');
    if (policy.indexing && attribute(robots ?? '', 'content')!=='index,follow') problems.push('Indexação sem index,follow');
    if (policy.editorialPublished && !response.text.includes('data-publication-mode="published"')) problems.push('Página ainda em prévia');
    if (spec.article && !response.text.includes('application/ld+json')) problems.push('Artigo sem dados estruturados');
  }
  // The account-verification meta tag is deliberately allowed; it loads no advertisement.
  if (!policy.monetization && /adsbygoogle|<script\b[^>]*\bsrc\s*=\s*["'][^"']*(?:googlesyndication\.com|googletagmanager\.com|google-analytics\.com)|\b(?:gtag|fbq)\s*\(/i.test(response.text)) problems.push('Script de anúncios ou rastreamento inesperado');
  return problems;
}

export async function runHealth({ origin = SITE_ORIGIN, policy = { editorialPublished: false, indexing: false, monetization: false }, publisher = ADSENSE_PUBLISHER, expectedBuild = {}, checks, timeoutMs = 12000 } = {}) {
  const base = new URL(origin);
  if (base.username || base.password || base.pathname !== '/' || !['http:', 'https:'].includes(base.protocol)) throw new Error('Origem inválida');
  if (!checks) {
    checks=defaultChecks(policy);
    if (base.origin===SITE_ORIGIN) checks.push({path: SITE_ORIGIN.replace('https:', 'http:')+'/ads.txt', kind:'ads', httpEntry:true});
  }
  const checkedAt = new Date().toISOString();
  const results = [], linkedArticles=new Map();
  let sitemap='';
  // Bounded batches avoid sending a burst of all requests to the same origin.
  for (let offset = 0; offset < checks.length; offset += 3) {
    results.push(...await Promise.all(checks.slice(offset, offset + 3).map(async spec => {
      const url = new URL(spec.path, base).href;
      try {
        const response = await fetchText(url, { timeoutMs, redirect: spec.kind==='ads'||spec.kind==='robots' ? 'manual' : 'follow' });
        const problems = inspect(spec, response, { origin: base.origin, policy, publisher, expectedBuild });
        if(!problems.length&&policy.indexing){
          if(spec.kind==='sitemap') sitemap=response.text;
          if(spec.kind==='rss') for(const path of feedArticles(response.text,spec.language)) linkedArticles.set(path,spec.language);
        }
        return { path: spec.path, status: response.status, elapsedMs: response.elapsedMs, ok: problems.length === 0, problems };
      } catch (error) {
        return { path: spec.path, status: null, ok: false, problems: [error.message === 'request_timeout' ? 'Tempo limite excedido' : error.message === 'response_too_large' ? 'Resposta maior que o limite' : 'Falha de rede ao consultar a página'] };
      }
    })));
  }
  if (linkedArticles.size) {
    const pages=Array.from(linkedArticles,([path,language])=>({path,language,kind:'html',blog:true,article:true,publisherMeta:true})).sort((a,b)=>a.path.localeCompare(b.path));
    const articles=await runHealth({origin,policy,publisher,checks:pages,timeoutMs});
    for(const item of articles.results){
      if(!sitemap.includes('<loc>'+SITE_ORIGIN+item.path+'</loc>')) {
        item.problems.push('Artigo do RSS ausente no sitemap');
        item.ok=false;
      }
      results.push(item);
    }
  }
  return { schemaVersion: 1, checkedAt, origin: base.origin, expectedBuild, policy: { editorialPublished: Boolean(policy.editorialPublished), indexing: Boolean(policy.indexing), monetization: Boolean(policy.monetization) }, ok: results.every(result => result.ok), results };
}

const md = value => String(value).replace(/[|\r\n]/g, ' ').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function renderHealth(report) {
  return `# Verificação HTTP do Futebolando\n\nConsulta: ${report.checkedAt} (UTC).\n\nResultado: **${report.ok ? 'OK' : 'PRECISA DE ATENÇÃO'}**. Isso verifica disponibilidade e sinais publicados, não aprovação do AdSense nem revisão editorial.\n\n| Rota | HTTP | Resultado | Observação |\n| --- | --- | --- | --- |\n${report.results.map(result => `| ${md(result.path)} | ${result.status ?? '—'} | ${result.ok ? 'OK' : 'FALHA'} | ${md(result.problems.join('; ') || `${result.elapsedMs} ms`)} |`).join('\n')}\n`;
}

export async function selfTest() {
  const assert = await import('node:assert/strict');
  const { createServer } = await import('node:http');
  const build = { portalCommit: '1'.repeat(40), coreCommit: '2'.repeat(40), editorialCommit: '3'.repeat(40), mode: 'preview', indexing: false };
  const server = createServer((request, response) => {
    if (request.url === '/slow') return;
    if (request.url === '/absent') { response.writeHead(404, { 'content-type': 'text/html' }); response.end('<html>Ausente</html>'); return; }
    if (request.url === '/ads.txt' || request.url === '/bad-ads.txt') {
      response.writeHead(200, { 'content-type': 'text/plain' });
      response.end(request.url === '/ads.txt' ? `google.com, ${ADSENSE_PUBLISHER}, DIRECT, f08c47fec0942fa0\n` : 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n'); return;
    }
    if (request.url === '/login') { response.writeHead(200, { 'content-type': 'text/html' }); response.end('<html>Entrar</html>'); return; }
    if (request.url === '/site-build.json' || request.url === '/stale-build.json' || request.url === '/invalid-build.json') {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(request.url === '/invalid-build.json' ? '<html>Erro</html>' : JSON.stringify(request.url === '/stale-build.json' ? { ...build, coreCommit: '4'.repeat(40) } : build)); return;
    }
    response.writeHead(200, { 'content-type': 'text/html' }); response.end('<html lang="pt-BR"><head><link rel="canonical" href="https://senhoritaminuto.com.br/"></head>Senhorita Minuto</html>');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const expectedBuild = { coreCommit: build.coreCommit, editorialCommit: build.editorialCommit };
    const report = await runHealth({ origin, timeoutMs: 150, expectedBuild, checks: [
      { path: '/', kind: 'html', markers: ['Senhorita Minuto'] },
      { path: '/ads.txt', kind: 'ads' },
      { path: '/absent', kind: 'missing', status: 404 },
      { path: '/absent', kind: 'html' },
      { path: '/slow', kind: 'html' },
      { path: '/bad-ads.txt', kind: 'ads' },
      { path: '/login', kind: 'html', markers: ['Senhorita Minuto'] },
      { path: '/site-build.json', kind: 'build' },
      { path: '/stale-build.json', kind: 'build' },
      { path: '/invalid-build.json', kind: 'build' },
    ] });
    assert.deepEqual(report.results.map(result => result.ok), [true, true, true, false, false, false, false, true, false, false]);
    assert.equal(report.ok, false);
    assert.ok(report.results[4].problems.includes('Tempo limite excedido'));
    assert.ok(report.results[5].problems.includes('ads.txt diferente do publisher confirmado'));
    assert.ok(report.results[8].problems.includes('coreCommit publicado diferente do esperado'));
    const stalePortal = await runHealth({ origin, expectedBuild: { ...expectedBuild, portalCommit: '5'.repeat(40) }, checks: [{ path: '/site-build.json', kind: 'build' }] });
    assert.equal(stalePortal.ok, false);
    assert.ok(stalePortal.results[0].problems.includes('portalCommit publicado diferente do esperado'));
    const page = { status: 200, url: SITE_ORIGIN + '/futebolando/', contentType: 'text/html', text: `<html lang="pt-BR"><head><link rel="canonical" href="${SITE_ORIGIN}/futebolando/"><meta name="robots" content="noindex,nofollow"><meta name="google-adsense-account" content="ca-${ADSENSE_PUBLISHER}"></head></html>` };
    const spec = { path: '/futebolando/', kind: 'html', blog: true, language: 'pt-BR' };
    const options = { origin: SITE_ORIGIN, policy: { indexing: false, monetization: false }, publisher: ADSENSE_PUBLISHER };
    const httpAds={path:'http://senhoritaminuto.com.br/ads.txt',kind:'ads',httpEntry:true};
    const direct={url:httpAds.path,status:200,contentType:'text/plain',text:`google.com, ${ADSENSE_PUBLISHER}, DIRECT, f08c47fec0942fa0\n`};
    assert.deepEqual(inspect(httpAds,direct,options),[]);
    assert.deepEqual(inspect(httpAds,{status:301,location:SITE_ORIGIN+'/ads.txt'},options),[]);
    for(const location of [null,'https://example.org/ads.txt',SITE_ORIGIN+'/',httpAds.path]){
      assert.ok(inspect(httpAds,{status:301,location},options).length);
    }
    const rootMap = {path:'/sitemap.xml',kind:'portal-map'};
    const xml = {status:200,url:SITE_ORIGIN+rootMap.path,text:portalSitemap()};
    assert.deepEqual(inspect(rootMap,xml,options),[]);
    assert.ok(inspect(rootMap,{...xml,text:xml.text.replace('/projetos/scratch/','/orif/')},options).length);
    const google = defaultChecks(options.policy).find(item => item.kind === 'search-console');
    const verification = {status:200,url:SITE_ORIGIN+google.path,text:'google-site-verification: '+google.path.slice(1)};
    assert.deepEqual(inspect(google,verification,options),[]);
    assert.ok(inspect(google,{...verification,text:'<html>not found</html>'},options).length);
    assert.ok(inspect(google,{...verification,url:SITE_ORIGIN+'/'},options).length);
    const rules={path:'/robots.txt',kind:'robots'};
    const robots={...direct,url:SITE_ORIGIN+rules.path,text:'User-agent: *\r\nAllow: /ads.txt\r\n'};
    assert.deepEqual(inspect(rules,robots,options),[]);
    assert.ok(inspect(rules,{...robots,text:'User-agent: *\nDisallow: /ads.txt'},options).length);
    const withMeta={...spec,publisherMeta:true};
    assert.deepEqual(inspect(withMeta,page,options),[]);
    assert.ok(inspect(withMeta,{...page,text:page.text.replace(ADSENSE_PUBLISHER,'pub-0000000000000000')},options).length);
    assert.ok(inspect(withMeta,{...page,text:page.text+page.text},options).length);
    assert.deepEqual(inspect(spec, page, options), []);
    assert.ok(inspect(spec, { ...page, text: page.text.replace('noindex,nofollow', 'index,follow') }, options).includes('noindex ausente na fase sem indexação'));
    assert.ok(inspect(spec, { ...page, text: page.text + '<script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"></script>' }, options).includes('Script de anúncios ou rastreamento inesperado'));
    console.log('PASS site-health: HTTP válido, 404 real, 404 inesperado, timeout, publisher incorreto, HTML inesperado, política, metatag sem anúncio, commits fixados e versão antiga do deploy.');
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
}

async function main() {
  if (process.argv.includes('--self-test')) return selfTest();
  const valueAfter = flag => { const index = process.argv.indexOf(flag); if (index < 0) return undefined; const value = process.argv[index + 1]; if (!value || value.startsWith('--')) throw new Error(`Valor ausente para ${flag}`); return value; };
  const lock = JSON.parse(await readFile(path.join(ROOT, 'blog-engine.lock.json'), 'utf8'));
  const expectedCommit = valueAfter('--expected-commit');
  if (expectedCommit && !/^[a-f0-9]{40}$/i.test(expectedCommit)) throw new Error('--expected-commit exige o SHA completo de 40 caracteres');
  const expectedBuild = { coreCommit: lock.core.commit, editorialCommit: lock.editorial.commit, ...(expectedCommit ? { portalCommit: expectedCommit } : {}) };
  const report = await runHealth({ origin: valueAfter('--base-url') ?? SITE_ORIGIN, policy: lock.policy, expectedBuild });
  // Observe alternate addresses, without following redirects or treating a 200 as HTTPS enforcement.
  if (report.origin === SITE_ORIGIN) {
    report.converterEntries = [];
    const preferred=SITE_ORIGIN+'/util/converter/';
    for (const url of [preferred.replace('https:', 'http:'), preferred.slice(0,-1)]) {
      try {
        const r=await fetchText(url,{redirect:'manual'});
        const destination=r.location ? new URL(r.location,url).href : null;
        report.converterEntries.push({url,status:r.status,redirectsToPreferred:destination===preferred && [301,302,307,308].includes(r.status)});
      } catch { report.converterEntries.push({url,status:null,redirectsToPreferred:false}); }
    }
    console.log('Converter entry checks',JSON.stringify(report.converterEntries));
  }
  const directory = path.resolve(valueAfter('--out-dir') ?? 'maintenance-reports');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'site-health.json'), JSON.stringify(report, null, 2) + '\n');
  const summary = renderHealth(report) + (report.converterEntries?.length ?
    '\n## Entradas alternativas do conversor\n\n'+report.converterEntries.map(r=>
      '- '+md(r.url)+' · HTTP '+(r.status??'indisponível')+' · '+(r.redirectsToPreferred?'Redireciona para o endereço HTTPS canônico':'Sem redirecionamento direto confirmado')
    ).join('\n')+'\n':'');
  await writeFile(path.join(directory, 'site-health.md'), summary);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  console.log(`${report.ok ? 'PASS' : 'FAIL'} site-health: ${report.results.filter(result => result.ok).length}/${report.results.length} verificações. Relatório: ${directory}`);
  if (!report.ok) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(error => { console.error('Não foi possível executar o monitor:', error.message); process.exitCode = 1; });
