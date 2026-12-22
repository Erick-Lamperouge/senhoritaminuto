import {author,origin,forLanguage,home,about,support,pathFor} from './editorial.mjs';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c').replaceAll('>','\\u003e');
const say=lang=>(pt,en)=>lang==='en'?en:pt;
const paras=list=>list.map(p=>`<p${p.startsWith('— ')?' class="speech"':''}>${escape(p)}</p>`).join('');
function duration(v){
 const words=[...v.texto,...(v.spoilers||[]),...(v.eSe||[])].join(' ').split(/\s+/).length;
 return Math.max(1,Math.round(words/200))+' min';
}
const date=(iso,lang)=>`<time datetime="${iso}">${new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(iso))}</time>`;
const reel=`<svg class="reel" aria-hidden="true" viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="20" cy="21" r="17"/><path d="M20 38h21"/><g fill="currentColor" stroke="none"><circle cx="20" cy="21" r="1.9"/><circle cx="20" cy="12" r="4.1"/><circle cx="20" cy="30" r="4.1"/><circle cx="11" cy="21" r="4.1"/><circle cx="29" cy="21" r="4.1"/></g></svg>`;
const heart=`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21 3.7 13A5.8 5.8 0 0 1 12 5a5.8 5.8 0 0 1 8.3 8Z"/></svg>`;
function shell({lang,kind,url,alternate,title,desc,content,index=false,article}){
 const en=lang==='en',other=en?'pt-BR':'en',t=say(lang);
 const mainUrl=origin+url,fullTitle=[title,article?.edicoes[lang].filme,'Orif'].filter(Boolean).join(' · ');
 const switcher=alternate?`<a class="language" lang="${other}" href="${alternate}" hreflang="${other}" aria-label="${t('English','Português')}">${t('EN','PT')}</a>`:'';
 const label=t('Apoiar','Support'),help=`<a class="button" href="${support(lang)}">${heart}${label}</a>`;
 const editorial=kind==='home'||kind==='review';
 const ad=editorial?`<aside hidden data-orif-ad="after-reading" aria-label="${t('Publicidade','Advertising')}"><small>${t('Publicidade','Advertising')}</small><div class="ad-space"></div></aside>`:'';
 const schema=article&&index?`<script type="application/ld+json">${json({'@context':'https://schema.org','@type':'BlogPosting',headline:title,description:desc,inLanguage:lang,author:{'@type':'Person',name:author},datePublished:article.data,mainEntityOfPage:mainUrl,isPartOf:{'@type':'Blog',name:'Orif',url:origin+home(lang)},about:{'@type':'Movie',name:article.edicoes[lang].filme}})}</script>`:'';
 return `<!doctype html>
<html lang="${lang}" data-orif="${kind}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="theme-color" content="#131222">
<title>${escape(fullTitle)}</title><meta name="description" content="${escape(desc)}">
<meta name="author" content="${author}"><meta name="robots" content="${index?'index':'noindex'},follow">
<meta name="google-adsense-account" content="ca-pub-8963434395358915">
<link rel="canonical" href="${mainUrl}">
${alternate?`<link rel="alternate" hreflang="pt-BR" href="${origin+(en?alternate:url)}"><link rel="alternate" hreflang="en" href="${origin+(en?url:alternate)}"><link rel="alternate" hreflang="x-default" href="${origin+(en?alternate:url)}">`:''}
<meta property="og:site_name" content="Orif"><meta property="og:type" content="${article?'article':'website'}">
<meta property="og:title" content="${escape(fullTitle)}"><meta property="og:description" content="${escape(desc)}"><meta property="og:url" content="${mainUrl}">
<link rel="stylesheet" href="/orif/tema.css"><link rel="icon" href="/orif/estreia.svg" type="image/svg+xml">
<link rel="stylesheet" href="/compartilhar.css">
<script defer src="/compartilhar.js"></script>
<script src="/orif/leitura.js" defer></script>${schema}
</head>
<body>
<a class="skip" href="#conteudo">${t('Pular para o conteúdo','Skip to content')}</a>
<header><div class="wrap head">
 <a class="logo" href="${home(lang)}">${reel}Orif<span>.</span></a>
 <nav aria-label="${t('Navegação','Navigation')}">
 <a href="${home(lang)}#resenhas">${t('Resenhas','Reviews')}</a>
 <a href="${about(lang)}" ${kind==='about'?'aria-current="page"':''}>${t('Sobre','About')}</a></nav>
 <div class="controls">
 <button type="button" id="theme" hidden aria-label="${t('Tema claro','Light mode')}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></svg></button>
 ${switcher}${kind==='support'?'':help}</div>
</div></header>
<main id="conteudo" class="wrap">
<a class="back" href="${kind==='home'?'/projetos/blogs/':home(lang)}"><span aria-hidden="true">←</span> ${kind==='home'?t('Rede de Blogs','Blog Network'):t('Voltar ao Orif','Back to Orif')}</a>
${content}
<div data-share-page="cinema"></div>
${ad}
</main>
<footer><div class="wrap foot"><div><a class="logo" href="${home(lang)}">Orif<span>.</span></a><p>${t('Um blog de','A blog by')} ${author}.</p></div>
<nav aria-label="${t('Rodapé','Footer')}"><a href="/projetos/blogs/">${t('Rede de Blogs','Blog Network')}</a><a href="${about(lang)}">${t('Sobre o Orif','About Orif')}</a><a href="/privacidade/">${t('Privacidade','Privacy')}</a>${kind==='support'?'':`<a href="${support(lang)}">${t('Apoiar o projeto','Support the project')}</a>`}</nav>
<p class="fine">${t('Publicação independente, sem vínculo com a Marvel ou a Disney.','Independent publication, unaffiliated with Marvel or Disney.')} <a href="/">Senhorita Minuto</a></p>
</div></footer>
</body></html>`;
}

export function cover(lang,all,index){
 const t=say(lang),posts=forLanguage(all,lang),other=t('en','pt-BR');
 const title=t('Resenhas dos filmes da Marvel','Marvel movie reviews');
 const desc=t('Resenhas independentes dos filmes da Marvel por Erick Lamperouge. Uma leitura sem spoilers e um espaço para imaginar outros desfechos.','Independent Marvel movie reviews by Erick Lamperouge. Start with a spoiler-free take, then explore other ways the story might have ended.');
 const stub=(label='ORIF')=>`<div class="stub" aria-hidden="true">${reel}<span>${label}</span><i></i></div>`;
 const cards=posts.map((r,i)=>{
   const v=r.edicoes[lang];
   return `<article class="review-card ticket" data-review data-films="${escape(Object.values(r.edicoes).map(x=>x.filme).join(' '))}">
   <div><span class="tag">${escape(v.filme)} · ${r.ano}</span>
    <h3><a class="ticket-link" href="${pathFor(lang,r)}">${escape(v.titulo)}</a></h3><p>${escape(v.chamada)}</p>
    <div class="meta">${date(r.data,lang)}<span>${duration(v)}</span><span class="line">${t('Ler resenha','Read review')} <span aria-hidden="true">→</span></span></div></div>
    ${stub(String(i+1).padStart(2,'0'))}</article>`;
 }).join('');
 const listing=posts.length?`${posts.length>1?`<div hidden id="lookup"><label for="search">${t('Buscar por filme ou título','Search films and reviews')}</label><input id="search" type="search" autocomplete="off"><p id="empty" role="status" hidden>${t('Nenhuma resenha encontrada.','No reviews found.')}</p></div>`:''}<div class="reviews">${cards}</div>`:
 `<div class="ticket">
 <div><span class="tag">${t('Em breve','Coming soon')}</span>
 <h3>${t('A primeira sessão','Opening night')}</h3>
 <p>${t('A primeira resenha ainda não saiu. Quer sugerir um filme da Marvel para a estreia?','The first review is still to come. Which Marvel movie would you like to see here first?')}</p>
 <a class="line ticket-link" href="${about(lang)}#contato">${t('Sugerir um filme','Suggest a movie')} <span aria-hidden="true">↗</span></a></div>
 ${stub()}</div>`;
 const content=`<section class="hero">
  <div class="intro"><div class="tag intro-tag">${t('Cinema','Cinema')} <span>✦</span> Marvel</div>
  <h1>${t('O filme acaba.<br><em>O “e se?” fica.</em>','The movie ends.<br><em>What if…?</em>')}</h1>
  <p>${t('Resenhas dos filmes da Marvel, com uma parte sem spoilers e outra para imaginar o que poderia ter sido diferente.','Marvel movie reviews with a spoiler-free opening and room to imagine how things could have gone differently.')}</p>
  <a class="credit" href="${about(lang)}">${t('Por','By')} <strong>${author}</strong></a></div>
  <img src="/orif/estreia.svg" alt="${t('Fachada do cinema Orif ao cair da noite.','The Orif cinema at dusk.')}" width="720" height="508" fetchpriority="high">
 </section>
 <div class="programme">
  <section id="resenhas"><h2>${t('Resenhas','Reviews')}</h2>${listing}</section>
  <section class="extra" id="depois-dos-creditos"><h2>${t('Depois dos créditos','After the credits')}</h2>
   <div class="what"><span class="tag">${t('Para conversar','Conversation starter')}</span>
   <p id="prompt" aria-live="polite" aria-atomic="true">${t('E se o vilão contasse a história, quem seria o herói?','If the villain told the story, who would be the hero?')}</p>
   <div class="conversation"><button id="another" hidden type="button" class="line"><span aria-hidden="true">↻</span> ${t('Outra pergunta','Another question')}</button>
   <button type="button" class="line" id="share-question" hidden><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="M7 10l8-4M7 14l8 4"/></svg>${t('Compartilhar pergunta','Share question')}</button></div>
   <small class="share-status" role="status" id="share-status"></small></div>
  </section>
 </div>`;
 return shell({lang,kind:'home',url:home(lang),alternate:home(other),title,desc,content,index:index&&posts.length>0});
}
export function review(lang,r,index,all=[]){
 const t=say(lang),v=r.edicoes[lang],alt=t('en','pt-BR');
 const related=forLanguage(all,lang).find(x=>x.edicoes[lang].slug!==v.slug&&x.edicoes[lang].filme===v.filme);
 const next=related?`<aside class="double"><span class="tag">${t('Na mesma sessão','Double feature')}</span><a href="${pathFor(lang,related)}">${escape(related.edicoes[lang].titulo)} <span aria-hidden="true">→</span></a></aside>`:'';
 const reveal=v.spoilers||v.eSe?`<details class="spoilers">
 <summary>${t('Continuar com spoilers','Continue with spoilers')}</summary>
 <div data-nosnippet>${v.spoilers?paras(v.spoilers):''}${v.eSe?`<h2 class="alternate">${t('E se…?','What if…?')}</h2>${paras(v.eSe)}`:''}</div></details>`:'';
 const content=`<article class="reader feature"><span class="tag">${escape(v.filme)} · ${r.ano}</span>
 <h1>${escape(v.titulo)}</h1><p class="lead">${escape(v.chamada)}</p>
 <div class="meta"><a href="${about(lang)}">${author}</a>${date(r.data,lang)}<span>${duration(v)}</span></div>
 <section><h2>${t('Sem spoilers','Spoiler-free')}</h2>${paras(v.texto)}</section>${reveal}${next}
 <div class="end"><a href="${home(lang)}#resenhas">← ${t('Todas as resenhas','All reviews')}</a>
 <a href="${about(lang)}#contato">${t('Enviar uma correção','Suggest a correction')}</a></div></article>`;
 return shell({lang,kind:'review',url:pathFor(lang,r),alternate:r.edicoes[alt]?pathFor(alt,r):null,title:v.titulo,desc:v.chamada,content,index,article:r});
}

export function aboutPage(lang,email){
 const t=say(lang),title=t('Sobre o Orif','About Orif');
 const desc=t('Quem assina, como ler sem spoilers e como sugerir um filme ou uma correção.','Who writes the reviews, how to avoid spoilers and where to suggest a movie or correction.');
 const subject=encodeURIComponent(t('Orif • Sugestão de filme','Orif • Movie suggestion'));
 const content=`<article class="reader">
 <span class="tag">${t('Crítica de cinema','Film criticism')}</span><h1>${title}</h1>
 <p class="lead">${t('Às vezes, basta mudar uma escolha de um personagem para imaginar outro filme inteiro. É dessa pergunta que nasceu o Orif.','Sometimes changing a single choice is enough to imagine an entirely different movie. That question inspired Orif.')}</p>
 <section><h2>${t('Quem assina','Byline')}</h2>
 <p>${t('As resenhas são assinadas por','Reviews are published under the name')} <strong>${author}</strong>. ${t('O Orif faz parte da Rede de Blogs da Senhorita Minuto e publica opiniões sobre filmes da Marvel. A série What If…? inspirou o nome do blog e a pergunta que acompanha cada sessão.','Orif is part of the Senhorita Minuto Blog Network and publishes opinions on Marvel films. The series What If…? inspired the name and the question behind each review.')}</p>
 <h2>${t('Como ler sem spoilers','How to avoid spoilers')}</h2>
 <p>${t('A primeira parte de cada resenha comenta o filme sem revelar as viradas. Quando houver detalhes do final ou uma versão imaginada da história, você escolhe se quer abrir essa parte.','The opening of each review leaves plot twists under wraps. When a review discusses the ending or imagines an alternative, you can choose whether to reveal that section.')}</p></section>
 <section id="contato"><h2>${t('Sugestões e correções','Suggestions and corrections')}</h2>
 <p>${t('Indique o título e o ano do filme. Para corrigir uma informação, inclua a página e, se puder, uma fonte.','Include the title and release year. For a correction, include the page and a source if possible.')}</p>
 <a class="line" href="mailto:${escape(email)}?subject=${subject}">${escape(email)} ↗</a>
 <p class="note">${t('O link abre seu aplicativo de e-mail. Só recebemos seu endereço e a mensagem se você enviar. Sugestões não viram comentários públicos.','The link opens your email app. We only receive your address and message if you send it. Suggestions do not become public comments.')}</p></section>
 <section><h2>${t('Apoio e privacidade','Support and privacy')}</h2>
 <p>${t('A leitura é gratuita. Contribuições são voluntárias e não determinam opiniões. O Orif não exibe anúncios nesta fase. O navegador pode salvar a sua escolha de tema.','Reading is free. Voluntary support does not determine opinions. Orif currently displays no advertising. Your browser can save your theme preference.')}</p>
 <div class="end"><a href="/privacidade/">${t('Privacidade do portal','Portal privacy')}</a><a href="${support(lang)}">${t('Apoiar o Orif','Support Orif')}</a></div></section>
 </article>`;
 return shell({lang,kind:'about',url:about(lang),alternate:about(t('en','pt-BR')),title,desc,content});
}
export function supportPage(lang,methods,qr){
 const t=say(lang),title=t('Apoie o Orif','Support Orif'),desc=t('O apoio é voluntário. As resenhas são gratuitas para todos.','Support is voluntary. The reviews are free for everyone.');
 const method=m=>{
  const pix=m.id==='pix',label=escape(m.label);
  let mark='';
  if(!pix){
    const {size,path}=qr(m);
    mark=`<svg class="code" data-support-qr="${m.id}" viewBox="0 0 ${size} ${size}" role="img" aria-label="QR · ${label}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
  }
  const info=pix?t('Chave de e-mail. Confira o destinatário no aplicativo do banco.','Email key. Verify the recipient in your bank app.'):m.network+(m.id==='xrp'?t(' · Sem tag de destino',' · No destination tag'):'');
  return `<details class="method" ${pix?'open':''}><summary>${label}</summary><div>${mark}<p>${escape(info)}</p>
  <code id="value-${m.id}">${escape(m.copyValue)}</code><button hidden type="button" class="copy" data-copy="${m.id}">${pix?t('Copiar chave Pix','Copy Pix key'):t('Copiar endereço','Copy address')+' '+label}</button>
  <span class="note" role="status" id="status-${m.id}"></span></div></details>`;
 };
 const content=`<article class="reader"><span class="tag">${author}</span><h1>${title}</h1><p class="lead">${desc}</p>
 ${method(methods.find(m=>m.id==='pix'))}
 <h2>${t('Criptomoedas','Cryptocurrencies')}</h2>
 <p class="note">${t('Confira a rede e o endereço antes de confirmar. Os QR Codes contêm apenas o endereço público. Nunca informe sua chave privada.','Check the network and address before confirming. The QR codes contain only the public address. Never share your private key.')}</p>
 ${['btc','xrp','eth'].map(id=>method(methods.find(m=>m.id===id))).join('')}
 <div class="end"><a href="${home(lang)}">← ${t('Voltar ao Orif','Back to Orif')}</a><a href="${about(lang)}#contato">${t('Sugerir um filme','Suggest a movie')}</a></div></article>`;
 return shell({lang,kind:'support',url:support(lang),alternate:support(t('en','pt-BR')),title,desc,content});
}
