export const SITE_ORIGIN = 'https://senhoritaminuto.com.br';

// Separate collections maintain their own discovery and publication rules.
export const PORTAL_PATHS = Object.freeze([
  '/', '/projetos/scratch/', '/projetos/fernando/', '/projetos/jack-up/', '/projetos/blogs/'
]);

export function portalCanonical(pathname) {
  const route = pathname.replace(/\/+$/, '') + '/';
  return PORTAL_PATHS.includes(route) || route === '/privacidade/' ? SITE_ORIGIN + route : null;
}

export function portalSitemap() {
  const entries = PORTAL_PATHS.map(route => '  <url><loc>' + portalCanonical(route) + '</loc></url>');
  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries,
    '</urlset>', ''].join('\n');
}
