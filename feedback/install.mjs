import {readFileSync, writeFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {buildTargets} from './targets.mjs';
const read=path=>readFileSync(path,'utf8');
const config=JSON.parse(read('feedback/config.json'));
const {contactEmail:contact}=JSON.parse(read('.blog-core-source/v2/config/futebolando-trust.json')).operator;
assert.match(contact,/^[a-zA-Z0-9._+-]+@[a-z0-9.-]+$/);

export function integrate(output='dist',endpoint=config.endpoint){
  // The counter is opt-in at deployment. A build with no backend offers email only.
  const active=Boolean(endpoint);
  if(active) assert.equal(endpoint,'https://senhorita-minuto-avaliacoes.vercel.app/api/voto','Use only the verified production counter');
  const targets=buildTargets();
  for (const [route,{key,type,problem,ideas}] of targets) {
    const file=join(output,route,'index.html');
    assert.ok(existsSync(file),route);
    let html=read(file);
    const en=route.includes('/en/');
    const t=(pt,english)=>en?english:pt;
    const tone=key.split('.')[0];
    const address='mailto:'+contact+'?subject='+encodeURIComponent('Senhorita Minuto • '+key+' • '+(en?'en':'pt'));
    const privacy=tone==='futebolando'?t('/futebolando/transparencia/#privacy','/futebolando/en/transparency/#privacy'):'/privacidade/#avaliacoes';
    assert.ok(!html.includes('data-sm-vote')&&html.includes('</main>')&&html.includes('</head>'),route);
    const email='<a data-part="email" href="'+address+'">'+t('Detalhar por e-mail','Add details by email')+'</a>';
    const fallback=html.includes('href="mailto:'+contact)?'':'<div class="sm-vote-contact"><a href="'+address+'">'+t('Enviar uma sugestão por e-mail','Share feedback by email')+'</a></div>';
    const slot=active?`<section class="sm-vote" data-sm-vote data-page="${key}" data-tone="${tone}" data-kind="${type}" data-contact="${contact}" data-endpoint="${endpoint}" data-problem="${problem}" data-ideas="${ideas}" aria-labelledby="sm-vote-question" hidden>
      <span data-part="label"></span><h2 tabindex="-1" id="sm-vote-question" data-part="prompt" aria-live="polite"></h2>
      <div data-part="actions" role="group" aria-labelledby="sm-vote-question"></div>
      <div class="sm-vote-foot"><span data-part="hint"></span>${email}<a data-part="privacy" href="${privacy}">${t('Privacidade','Privacy')}</a></div>
    </section><noscript>${fallback}</noscript>`:fallback;
    html=html.replace('</head>','<link rel="stylesheet" href="/avaliar.css">'+(active?'<script defer src="/avaliar.js"></script>':'')+'</head>');
    if(active && html.includes('Content-Security-Policy')){
      const room=key==='util.bingo' && html.includes("connect-src 'self' https://senhorita-minuto-bingo.vercel.app/api/room;")
        ?' https://senhorita-minuto-bingo.vercel.app/api/room':'';
      const before=tone==='orif'?"connect-src 'none';":"connect-src 'self'"+room+";";
      assert.ok(html.includes(before),route+' CSP');
      html=html.replace(before,"connect-src "+(tone==='orif'?'':"'self' ")+endpoint+room+';');
    }
    if(active && tone==='util' && html.includes('id="privacy-content"')){
      html=html.replace(/(<template id="privacy-content"[^>]*>)/,'$1<p>'+t(
        'Ao avaliar, você envia a opção escolhida, a identificação da página e o idioma. A Vercel e o Neon podem manter registros técnicos de acesso.',
        'Voting sends your selection, page identifier and language. Vercel and Neon may retain technical access logs.')+'</p>');
    }
    // Preserve article-specific FB1 mail links and the original subject lines.
    if(type==='article'){
      const old=html.match(/<section class="reader" data-feedback="[^"]+"[^>]*>[\s\S]*?<\/section>/)?.[0];
      assert.ok(old,route);
      if(active) html=html.replace(old,()=>slot+'<details class="sm-vote-mail"><summary>'+t('Escrever para a redação por assunto','Email the editors by topic')+'</summary>'+old+'</details>');
    }else{
      const pos=html.indexOf('</main>');
      html=html.slice(0,pos)+slot+html.slice(pos);
    }
    if(active && key==='futebolando.transparency'){
      const section=html.match(/<section id="privacy" data-feedback-privacy[^>]*><h2[^>]*>[^<]*<\/h2>/)?.[0];
      assert.ok(section,route);
      html=html.replace(section,section+'<p>'+t(
        'Na avaliação rápida, somamos apenas votos por dia, página, idioma e opção. O e-mail é um canal opcional e separado. A Vercel e o Neon processam os votos e podem manter registros técnicos de acesso.',
        'Quick feedback is tallied by day, page, language and choice. Email is a separate, optional channel. Vercel and Neon process votes and may keep technical access logs.')+' <a href="/privacidade/#avaliacoes">'+t('Como funciona','How it works')+'</a></p>');
    }
    writeFileSync(file,html);
  }
  console.log('PASS feedback on '+targets.size+' portal, tool and blog pages ('+(active?'votes and email':'email only')+')');
}
