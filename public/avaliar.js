(() => {
  'use strict';
  const root=document.querySelector('[data-sm-vote]');
  if (!root) return;
  const {page,kind,endpoint,contact}=root.dataset;
  const $=part=>root.querySelector('[data-part="'+part+'"]');
  const actions=$('actions'), prompt=$('prompt'), hint=$('hint'), email=$('email');
  const words={
    tool:['Conseguiu fazer o que precisava?','Did the tool work for you?'],
    portal:['Encontrou o que procurava?','Did you find what you needed?'],
    catalog:['Achou a ferramenta que queria?','Did you find the tool you wanted?'],
    football:['Encontrou o que queria ler?','Did you find what you wanted to read?'],
    article:['Este guia ajudou você?','Was this guide helpful?'],
    cinema:['Gostou do que viu no Orif?','Did you enjoy Orif?'],
    title:['Sua opinião','Your feedback'], ok:['Sim','Yes'], no:['Não','No'],
    suggest:['Sugerir melhoria','Suggest an improvement'],back:['Voltar','Back'],
    problem:['O que aconteceu?','What happened?'], ideas:['O que podemos melhorar?','What could we improve?'],
    open:['O arquivo não abriu','File would not open'],stuck:['Travou','It froze'],
    format:['Faltou um formato','Missing format'],result:['Resultado incorreto','Wrong result'],
    clarity:['Fiquei com dúvida','Unclear instructions'],find:['Difícil de achar','Hard to find'],
    other:['Outro motivo','Another reason'],feature:['Nova função','New feature'],
    design:['Visual da página','Page design'], accessibility:['Acessibilidade','Accessibility'],
    example:['Mais exemplos','More examples'], correction:['Encontrei um erro','I spotted an error'],
    topic:['Novo assunto','New topic'],movie:['Sugerir um filme','Suggest a film'],
    private:['Só contamos os votos.','We only count votes.'],
    file:['Só contamos os votos. Seu arquivo fica no aparelho.','We only count votes. Files stay on your device.'],
    mail:['Detalhar por e-mail','Add details by email'],notice:['Privacidade','Privacy'],
    sending:['Enviando sua avaliação…','Sending your feedback…'],
    done:['Valeu pela ajuda!','Thanks for helping!'],
    received:['Voto registrado. Se quiser, conte mais por e-mail.','Vote recorded. You can add details by email.'],
    error:['Não conseguimos confirmar seu voto.','We couldn’t confirm your vote.'],
    failed:['Você pode tentar de novo ou escrever por e-mail.','Try again or send us an email.'],
    retry:['Tentar de novo','Try again'], skip:['Cancelar','Cancel'],
    description:['O envio é opcional. Não inclua documentos ou dados pessoais.','Sending is optional. Please leave out documents and personal details.']
  };
  const lang=()=>document.documentElement.lang.startsWith('en')?'en':'pt';
  const t=k=>words[k][lang()==='en'?1:0];
  let view='start',choice='',locked=false;
  const icons={
    ok:'M5 12l4.5 4.5L19 7',no:'M6 6l12 12M18 6L6 18',
    suggest:'M8 16c0-4-3-4-3-8a7 7 0 0 1 14 0c0 4-3 4-3 8ZM9 19h6m-5 3h4',
    back:'M19 12H5m6-6-6 6 6 6'
  };
  function button(id,fn){
    const b=document.createElement('button');
    b.type='button'; b.dataset.voteOption=id;
    if(icons[id]){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const path=document.createElementNS(svg.namespaceURI,'path');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      path.setAttribute('d',icons[id]);svg.append(path);b.append(svg);
    }
    b.append(document.createTextNode(t(id)));b.addEventListener('click',fn);actions.append(b);
  }
  function show(state,focus=false){
    view=state; actions.replaceChildren();
    $('label').textContent=t('title');
    $('privacy').textContent=t('notice');
    const subject=['Senhorita Minuto',page,lang(),choice].filter(Boolean).join(' • ');
    email.href='mailto:'+contact+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(t('description')+'\n\n');
    email.textContent=t('mail');
    hint.textContent=t(kind==='tool'?'file':'private');
    prompt.textContent=t(state==='start'?kind:state);
    if(state==='start'){
      button('ok',()=>send('ok'));
      button('no',()=>show('problem',true));
      button('suggest',()=>show('ideas',true));
    }else if(state==='problem'||state==='ideas'){
      for(const id of root.dataset[state].split(',')) button(id,()=>send(id));
      button('back',reset);
    }else if(state==='error'){
      hint.textContent=t('failed');button('retry',()=>send(choice));button('skip',reset);
    }else if(state==='done') hint.textContent=t('received');
    if(focus)(actions.querySelector('button')||prompt).focus({preventScroll:true});
  }
  function reset(){choice='';show('start',true);}
  async function send(id){
    if(locked || view==='done') return;
    locked=true;choice=id;
    const vote=JSON.stringify({page,language:lang(),choice});
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    show('sending',true);
    try{
      const result=await fetch(endpoint,{method:'POST',body:vote,headers:{'Content-Type':'application/json'},
        mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:controller.signal});
      show(result.status===204?'done':'error',document.activeElement===prompt);
    }catch{show('error',document.activeElement===prompt);}
    finally{clearTimeout(timeout);locked=false;}
  }
  show(view);root.hidden=false;
  window.addEventListener('sm:language-changed',()=>show(view));
})();
