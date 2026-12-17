/** Source discovery only: no article body is copied, no story is approved or published. */
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import {survey,renderSurvey} from './topic-interest.mjs';
import { fetchText } from './site-health.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const MAX_ITEMS = 5;
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, 'i'))?.[2] ?? null;
const unescape = value => String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(?:amp|lt|gt|quot|apos|#39|#x[0-9a-f]+|#\d+);/gi, entity => {
  const named = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'" };
  if (named[entity.toLowerCase()]) return named[entity.toLowerCase()];
  const number = entity.toLowerCase().startsWith('&#x') ? parseInt(entity.slice(3, -1), 16) : parseInt(entity.slice(2, -1), 10);
  return Number.isInteger(number) && number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : '';
});
const clean = value => unescape(value).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
const markdown = value => String(value).replace(/([\\`*_[\]{}<>|])/g, '\\$1').replace(/[\r\n]/g, ' ');
const markdownUrl = value => String(value).replace(/[()]/g, character => encodeURIComponent(character));

function officialUrl(value, source, base = source.url) {
  try {
    const url = new URL(unescape(value), base);
    if (url.protocol !== 'https:' || url.username || url.password || !source.allowedHosts.includes(url.hostname)) return null;
    url.hash = '';
    return url.href;
  } catch { return null; }
}

export function advertisedFeed(html, source) {
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if (!/(?:^|\s)alternate(?:$|\s)/i.test(attr(tag, 'rel') ?? '')) continue;
    if (!/^application\/(?:rss|atom)\+xml$/i.test(attr(tag, 'type') ?? '')) continue;
    const href = attr(tag, 'href');
    if (!href) continue;
    const url = officialUrl(href, source);
    if (url) return url;
  }
  return null;
}

export function articleLinks(html, source) {
  const found = new Map();
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const url = officialUrl(attr(match[1], 'href') ?? '', source);
    if (!url || url === source.url) continue;
    const parsed = new URL(url);
    if (!source.articlePathPrefixes.some(prefix => parsed.pathname.startsWith(prefix) && parsed.pathname.length > prefix.length)) continue;
    const title = clean(match[2]);
    if (title.length < 25) continue;
    found.set(url, { title, url, publishedAt: null, origin: 'official-page-link', review: 'not-reviewed' });
    if (found.size === MAX_ITEMS) break;
  }
  return [...found.values()];
}

export function feedItems(xml, source, observedAt = new Date().toISOString()) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('feed_unsupported_entities');
  if (!/<(?:rss|feed)(?:\s|>)/i.test(xml)) throw new Error('not_a_supported_feed');
  const tagValue = (content, tag) => content.match(new RegExp(`<(?:[\\w-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w-]+:)?${tag}>`, 'i'))?.[1] ?? '';
  const found = new Map();
  for (const match of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const body = match[2];
    let rawLink = clean(tagValue(body, 'link'));
    if (!rawLink) {
      const links = body.match(/<link\b[^>]*>/gi) ?? [];
      const link = links.find(tag => !attr(tag, 'rel') || attr(tag, 'rel') === 'alternate');
      rawLink = attr(link ?? '', 'href') ?? '';
    }
    if (!rawLink) continue;
    const url = officialUrl(rawLink, source);
    const title = clean(tagValue(body, 'title'));
    if (!url || !title) continue;
    const rawDate = clean(tagValue(body, 'pubDate') || tagValue(body, 'published'));
    const timestamp = Date.parse(rawDate);
    // Feed update time and HTTP Last-Modified are not publication dates.
    const publishedAt = Number.isFinite(timestamp) && timestamp <= Date.parse(observedAt) ? new Date(timestamp).toISOString() : null;
    found.set(url, { title, url, publishedAt, origin: 'official-feed', review: 'not-reviewed' });
    if (found.size === MAX_ITEMS) break;
  }
  return [...found.values()];
}

export async function checkSource(source) {
  const checkedAt = new Date().toISOString();
  const result = { id: source.id, name: source.name, url: source.url, checkedAt, available: false, httpStatus: null, feedUrl: null, feedStatus: 'not-found', latestFeedPublication: null, items: [], questions: source.researchQuestions, notes: [] };
  if (!officialUrl(source.url, source)) throw new Error(`Fonte inválida: ${source.id}`);
  try {
    const page = await fetchText(source.url, { maxBytes: 2_000_000 });
    result.httpStatus = page.status;
    if (page.status !== 200 || !officialUrl(page.url, source)) {
      result.notes.push('Página indisponível para consulta automática; conferir diretamente no navegador.');
      return result;
    }
    result.available = true;
    result.items = articleLinks(page.text, source);
    const feedUrl = source.feedUrl ? officialUrl(source.feedUrl, source) : advertisedFeed(page.text, source);
    if (source.feedUrl && !feedUrl) throw new Error('invalid_feed_url');
    if (feedUrl) {
      result.feedUrl = feedUrl;
      try {
        const feed = await fetchText(feedUrl, { maxBytes: 1_000_000 });
        if (feed.status !== 200 || !officialUrl(feed.url, source)) throw new Error('feed_unavailable');
        const items = feedItems(feed.text, source, checkedAt);
        result.feedStatus = 'read';
        result.items = items;
        result.latestFeedPublication = items.map(item => item.publishedAt).filter(Boolean).sort().at(-1) ?? null;
      } catch { result.feedStatus = 'unavailable'; result.notes.push('Feed anunciado não pôde ser lido; links da página mantidos para consulta.'); }
    } else {
      result.notes.push('Nenhum feed oficial utilizável foi cadastrado ou anunciado na página consultada.');
    }
    if (!result.items.length) result.notes.push('Nenhum link de matéria foi extraído; a página pode depender de JavaScript. Acesse a fonte diretamente.');
  } catch (error) {
    result.notes.push(error.message === 'request_timeout' ? 'Tempo limite na consulta; tente novamente ou consulte no navegador.' : 'Consulta automática incompleta; confira a fonte no navegador.');
  }
  return result;
}

export function renderWatch(report) {
  let text = `# Radar de fontes do Futebolando\n\nGerado em ${report.checkedAt} (UTC).\n\n**Este relatório reúne fontes e pistas para apuração. Não redige, revisa, aprova ou publica matérias.** Os links podem ser antigos; a posição na página não prova recência. As perguntas abaixo são sugestões de investigação, sem fatos novos afirmados.\n\n`;
  for (const source of report.sources) {
    text += `## ${markdown(source.name)}\n\n[Consultar a fonte oficial](${markdownUrl(source.url)}) · HTTP ${source.httpStatus ?? 'sem resposta'} · consulta ${source.checkedAt}.\n\n`;
    if (source.latestFeedPublication) text += `Data de publicação mais recente entre os itens lidos no feed: ${source.latestFeedPublication}. É a data informada pela fonte, ainda sujeita à apuração.\n\n`;
    else text += 'Data da publicação mais recente: **não verificada**. A hora desta coleta não é a data de uma notícia.\n\n';
    if (source.items.length) {
      text += 'Links encontrados, ainda sem revisão editorial:\n\n';
      text += source.items.map(item => `- [${markdown(item.title)}](${markdownUrl(item.url)})${item.publishedAt ? ` — data no feed: ${item.publishedAt}` : ''}`).join('\n') + '\n\n';
    }
    text += 'Perguntas para escolher uma pauta:\n\n' + source.questions.map(question => `- ${markdown(question)}`).join('\n') + '\n\n';
    for (const note of source.notes) text += `${markdown(note)}\n\n`;
  }
  return text + '## Próximo passo\n\nEscolher uma pauta útil, abrir as fontes, verificar data e versão, comparar evidências e redigir texto original. Só então revisar e autorizar a publicação. Não reutilizar imagens, tabelas ou textos integrais por estarem acessíveis na internet.\n';
}

async function selfTest() {
  const assert = await import('node:assert/strict');
  const source = { url: 'https://official.example/news/', allowedHosts: ['official.example'], articlePathPrefixes: ['/news/'] };
  assert.equal(advertisedFeed('<link rel="alternate" type="application/rss+xml" href="/updates.xml">', source), 'https://official.example/updates.xml');
  assert.equal(advertisedFeed('<link rel="alternate" type="application/rss+xml" href="https://unrelated.example/feed">', source), null);
  assert.equal(advertisedFeed('<link rel="alternate" type="application/rss+xml">', source), null);
  assert.equal(advertisedFeed('<html>Sem feed</html>', source), null);
  const links = articleLinks('<a href="/news/change/">Uma alteração oficial que merece apuração</a><a href="https://unrelated.example/news/a">Notícia externa que não deve entrar na fila</a>', source);
  assert.equal(links.length, 1); assert.equal(links[0].publishedAt, null);
  const xml = '<rss><channel><item><title>Comunicado &amp; regra</title><link>https://official.example/news/change/</link><pubDate>Wed, 09 Dec 2026 12:00:00 GMT</pubDate><description>Texto integral não deve sair</description></item><item><title>Sem data publicada</title><link>https://official.example/news/second/</link><updated>2026-12-09T14:00:00Z</updated></item></channel></rss>';
  const items = feedItems(xml, source, '2026-12-10T12:00:00Z');
  assert.equal(items[0].publishedAt, '2026-12-09T12:00:00.000Z');
  assert.equal(items[0].title, 'Comunicado & regra');
  assert.equal(items[1].publishedAt, null);
  assert.ok(!JSON.stringify(items).includes('Texto integral'));
  const atom = '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Pauta Atom</title><link rel="alternate" href="https://official.example/news/atom/"/><published>2026-12-09T12:00:00Z</published></entry></feed>';
  assert.equal(feedItems(atom, source, '2026-12-10T12:00:00Z')[0].publishedAt, '2026-12-09T12:00:00.000Z');
  assert.deepEqual(feedItems('<rss><channel><item><title>Sem URL publicada</title></item></channel></rss>', source), []);
  assert.throws(() => feedItems('<html>Não é feed</html>', source));
  assert.throws(() => feedItems('<!DOCTYPE rss><rss></rss>', source));
  console.log('PASS editorial-watch: feed anunciado, domínio oficial, ausência de feed, links, data explícita, sem corpo de artigo e rejeição de XML inseguro.');
}

async function main() {
  if (process.argv.includes('--self-test')) return selfTest();
  const manifest = JSON.parse(await readFile(path.join(ROOT, 'config/editorial-sources.json'), 'utf8'));
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.sources) || manifest.sources.length > 20) throw new Error('Manifesto de fontes inválido');
  const results = [];
  for (let offset = 0; offset < manifest.sources.length; offset += 3) results.push(...await Promise.all(manifest.sources.slice(offset, offset + 3).map(checkSource)));
  const report = { schemaVersion: 1, checkedAt: new Date().toISOString(), mode: 'research-leads-only', automatedPublishing: false, sources: results };
  const index = process.argv.indexOf('--out-dir');
  const directory = path.resolve(index < 0 ? 'maintenance-reports' : process.argv[index + 1]);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, 'editorial-watch.json'), JSON.stringify(report, null, 2) + '\n');
  const summary = renderWatch(report);
  await writeFile(path.join(directory, 'editorial-watch.md'), summary);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  console.log(`INFO editorial-watch: ${results.filter(source => source.available).length}/${results.length} fontes acessíveis; ${results.reduce((count, source) => count + source.items.length, 0)} pistas. Relatório: ${directory}`);
  const interest=await survey(report.checkedAt);
  const brief=renderSurvey(interest);
  await writeFile(path.join(directory,'topic-interest.json'),JSON.stringify(interest,null,2)+'\n');
  await writeFile(path.join(directory,'topic-interest.md'),brief);
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,'\n'+brief+'\n');
  console.log('INFO topic-interest: '+interest.rows.filter(r=>r.counts).length+'/'+interest.rows.length+' séries completas. Fonte externa, sem métricas individuais.');
  // A source's robots protection or outage is advisory, not an outage of our own site.
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(error => { console.error('Não foi possível gerar o radar:', error.message); process.exitCode = 1; });
