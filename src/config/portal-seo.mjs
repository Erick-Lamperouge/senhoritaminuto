import {engineeringPages} from './engineering.mjs';
import orif from '../../orif/resenhas.json' with {type:'json'};
import {editions,prepare,home,pathFor,forLanguage} from '../../orif/editorial.mjs';

export const SITE_ORIGIN = 'https://senhoritaminuto.com.br';

// Separate collections maintain their own discovery and publication rules.
export const PORTAL_PATHS = Object.freeze([
  '/', '/projetos/scratch/', '/projetos/fernando/', '/projetos/jack-up/', '/projetos/blogs/'
]);

export function portalCanonical(pathname) {
  const route = pathname.replace(/\/+$/, '') + '/';
  return PORTAL_PATHS.includes(route) || route === '/privacidade/' ? SITE_ORIGIN + route : null;
}

// Include a language only after its first approved review is released for discovery.
export function orifPaths(data=orif) {
  if (!data.indexar) return [];
  const rows = prepare(data);
  return editions.flatMap(lang => {
    const posts = forLanguage(rows,lang);
    return posts.length ? [home(lang), ...posts.map(row=>pathFor(lang,row))] : [];
  });
}

export function portalSitemap() {
  const entries = [...PORTAL_PATHS, ...orifPaths(), ...engineeringPages.map(page=>page.path)].map(route => '  <url><loc>' + SITE_ORIGIN + route + '</loc></url>');
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries,
    '</urlset>', ''].join('\n');
}
