import assert from 'node:assert/strict';

// Keep the book in the portal edition, outside the challenge and its saved state.
export function withFootballBook(html, route) {
  if (route !== 'futebolando/index.html' && route !== 'futebolando/en/index.html') return html;
  const en = route === 'futebolando/en/index.html';
  const t = (pt, english) => en ? english : pt;
  const anchor = '<section id="agenda"';
  const reader = html.indexOf('id="lances"');
  assert.ok(reader >= 0 && html.indexOf(anchor) > reader && !html.includes('id="livro"'), route);
  const offer = `<aside class="playbook" id="livro" aria-labelledby="playbook-title">
    <img src="/livros/futebolando-${en ? 'en' : 'pt'}.jpg" width="320" height="504" alt="" loading="lazy" decoding="async">
    <div class="playbook-intro">
      <p class="playbook-author">${t('Guia de bolso', 'Pocket guide')} · Erick Santos</p>
      <h2 id="playbook-title">${t('Antes de a bola chegar', 'Before the Ball Arrives')}</h2>
    </div>
    <p class="playbook-copy">${t(
      'Escolha a jogada em 24 lances ilustrados e vire a página para conferir a resposta. Uma compra inclui os três PDFs, em português, inglês e espanhol.',
      'Choose your move in 24 illustrated plays, then turn the page to see the answer. One purchase includes all three PDFs in English, Portuguese and Spanish.'
    )}</p>
    <a href="https://go.hotmart.com/G109218415F" target="_blank" rel="noopener noreferrer" hreflang="pt-BR">
      ${t('Comprar na Hotmart', 'Buy on Hotmart')} <span>${t('R$ 19,90', 'R$19.90')}</span>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16 16 4M5 4h11v11"/></svg>
    </a>
  </aside>`;
  return html.replace('</head>', '<link rel="stylesheet" href="/livros/futebolando.css"></head>')
    .replace(anchor, () => offer + anchor);
}
