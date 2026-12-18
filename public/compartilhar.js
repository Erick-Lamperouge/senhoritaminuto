/* All pages share a public link. File inputs, results and URL parameters stay private. */
(() => {
  'use strict';
  const t = (pt, en) => document.documentElement.lang.startsWith('en') ? en : pt;

  function pageLink() {
    const canonical = document.querySelector('link[rel="canonical"]');
    const url = new URL(canonical?.href || location.href);
    url.search = '';
    url.hash = '';
    return {title: document.title, url: url.href};
  }

  async function share(data, status) {
    status.textContent = '';
    try {
      if (typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(data))) {
        await navigator.share(data);
        return;
      }
    } catch (error) {
      // Cancelling the sheet must never modify the clipboard.
      if (error.name === 'AbortError') return;
    }
    const value = data.text ? data.text + ' ' + data.url : data.url;
    try {
      await navigator.clipboard.writeText(value);
      status.textContent = data.text
        ? t('Pergunta e link copiados.', 'Question and link copied.')
        : t('Link copiado. Cole onde quiser.', 'Link copied. Paste it anywhere.');
    } catch {
      const field = document.createElement('input');
      field.readOnly = true;
      field.value = value;
      field.setAttribute('aria-label', t('Link para copiar', 'Link to copy'));
      status.textContent = t('Copie o link abaixo.', 'Copy the link below.');
      status.append(field);
      field.focus();
      field.select();
    }
  }

  for (const area of document.querySelectorAll('[data-share-page]')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sm-share';
    const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    mark.setAttribute('viewBox', '0 0 24 24');
    mark.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(mark.namespaceURI, 'path');
    line.setAttribute('d', 'M8 10.5 16 6m-8 7.5 8 4.5M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm14-7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm0 14a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z');
    mark.append(line);
    const label = document.createElement('span');
    const localize = () => {
      label.textContent = t('Compartilhar', 'Share');
      button.setAttribute('aria-label', t('Compartilhar link da página', 'Share page link'));
    };
    localize();
    new MutationObserver(localize).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    const status = document.createElement('small');
    status.setAttribute('role', 'status');
    button.append(mark, label);
    button.addEventListener('click', () => share(pageLink(), status));
    area.append(button, status);
  }

  // Orif also offers seven predefined conversation starters.
  const question = document.querySelector('#share-question');
  if (question) {
    question.hidden = false;
    question.addEventListener('click', () => {
      const id = question.dataset.question;
      if (!/^[1-7]$/.test(id)) return;
      share({
        title:'Orif',
        text:document.getElementById('prompt').textContent,
        url:location.origin + location.pathname + '#pergunta-' + id
      }, document.getElementById('share-status'));
    });
  }
})();
