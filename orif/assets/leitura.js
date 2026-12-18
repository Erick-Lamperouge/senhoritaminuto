'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const en=document.documentElement.lang==='en',t=(pt,eng)=>en?eng:pt;
 const theme=el('theme');
 const change=light=>{
   document.documentElement.dataset.theme=light?'light':'dark';
   theme.setAttribute('aria-pressed',String(light));
 };
 let light=false;
 try{light=localStorage.getItem('sm-blog-theme:orif')==='light'}catch{}
 change(light);theme.hidden=false;
 theme.onclick=()=>{
  light=!light;change(light);
  try{localStorage.setItem('sm-blog-theme:orif',light?'light':'dark')}catch{}
 };
 const button=el('another');
 if(button){
   const prompt=el('prompt'),ideas=[prompt.textContent,
    t('Qual coadjuvante merecia contar a própria versão dos fatos?','Which supporting character deserves to tell their side of the story?'),
    t('E se o herói tivesse dito “não” na primeira cena?','What if the hero had said no in the opening scene?'),
    t('Que cena você manteria se o filme tivesse só dez minutos?','Which scene would you keep if the film lasted only ten minutes?'),
    t('Se a última cena virasse a primeira, o que mudaria?','What would change if the last scene came first?'),
    t('Se o protagonista perdesse os poderes, como resolveria o conflito?','If the lead lost their powers, how would they resolve the conflict?'),
    t('Qual escolha do herói você defenderia numa conversa com o vilão?','Which choice would you defend in a conversation with the villain?')
   ];
   const share=el('share-question'),status=el('share-status');
   const match=location.hash.match(/^#pergunta-([1-7])$/);
   let i=match?Number(match[1])-1:0;
   const show=()=>{prompt.textContent=ideas[i];status.textContent=''};
   show();
   if(match)el('depois-dos-creditos').scrollIntoView({block:'center'});
   button.hidden=false;
   button.onclick=()=>{i=(i+1)%ideas.length;show()};
   share.hidden=false;
   share.onclick=async()=>{
     const text=ideas[i],url=location.origin+location.pathname+'#pergunta-'+(i+1);
     status.textContent='';
     if(typeof navigator.share==='function'){
       try{await navigator.share({title:'Orif',text,url});return}
       catch(e){if(e.name==='AbortError')return}
     }
     const value=text+' '+url;
     try{await navigator.clipboard.writeText(value);status.textContent=t('Pergunta e link copiados.','Question and link copied.')}
     catch{status.textContent=value;const r=document.createRange();r.selectNodeContents(status);const a=window.getSelection();a.removeAllRanges();a.addRange(r)}
   };
 }
 for(const b of document.querySelectorAll('[data-copy]')){
  b.hidden=false;
  b.onclick=async()=>{
    const id=b.dataset.copy,val=el('value-'+id),output=el('status-'+id);
    try{await navigator.clipboard.writeText(val.textContent);output.textContent=t('Copiado.','Copied.')}
    catch{const r=document.createRange();r.selectNodeContents(val);const s=window.getSelection();s.removeAllRanges();s.addRange(r);output.textContent=t('Copie o texto selecionado.','Copy the selected text.')}
  };
 }
 const search=el('search');
 if(search){
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const cards=[...document.querySelectorAll('[data-review]')];
  el('lookup').hidden=false;
  search.oninput=()=>{
   const words=normalize(search.value).split(/\s+/);
   for(const card of cards)card.hidden=!words.every(w=>normalize(card.textContent).includes(w));
   el('empty').hidden=cards.some(c=>!c.hidden);
  };
 }
})();

