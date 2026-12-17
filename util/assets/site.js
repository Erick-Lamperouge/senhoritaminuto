'use strict';
const el=id=>document.getElementById(id),page=document.body.dataset.page,en=document.documentElement.lang==='en';
const t=(pt,eng)=>en?eng:pt,locale=t('pt-BR','en-US');
const info=el('info');
function show(title,ps){
 el('infoTitle').textContent=title;
 el('infoBody').replaceChildren(...ps.map(line=>node('p','',line)));info.showModal()
}
el('help').onclick=()=>show(t('Como usar','How to use'),[
 t('Escolha uma ferramenta. Use A+ e A− para ajustar o texto. O link EN abre esta página em inglês.','Pick a tool. Use A+ or A− to adjust text size. PT opens this page in Portuguese.'),
 t('Para testar uma calculadora, toque em “Usar exemplo”. Altere os números ou toque em “Limpar”. A moeda escolhida identifica os valores, sem fazer câmbio. Use vírgula para decimais.','Try an example, change the numbers or tap Clear. Currency labels set the unit without converting exchange rates. Use a decimal point.'),
 t('No conversor, escolha os arquivos antes de selecionar o formato. O arquivo original fica intacto.','In the converter, choose files first, then the output. The original stays intact.'),
 t('O apoio ao projeto é opcional. Você pode usar tudo sem contribuir.','Support is optional. All tools work without a contribution.')
]);
el('privacy').onclick=()=>show(t('Seus dados e arquivos','Your data and files'),[
 t('O navegador faz as contas e converte seus arquivos. As ferramentas não enviam os arquivos ou valores digitados ao servidor.','Your browser runs the calculations and converts files. The tools do not upload your files or the numbers you type.'),
 t('As sugestões de cidades usam listas do próprio site. Quando há estimativa rodoviária, o navegador pode baixar um grupo de rotas brasileiras do site. Abrir o link do Maps compartilha os lugares com o Google.','Suggestions come from city lists on this site. Distance estimates can load a group of Brazilian routes from this site. Opening Maps shares your chosen places with Google.'),
 t('Lembramos suas preferências de exibição e moeda no navegador. A hospedagem pode manter registros técnicos de acesso. O botão Limpar não apaga as cópias que você baixou.','The browser remembers display and currency preferences. Hosting may keep technical access logs. Clear does not delete copies you downloaded.')
]);
info.addEventListener('click',e=>{if(e.target===info){
  const b=info.getBoundingClientRect(); if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)info.close()
}});
let level=0;
try{level=Number(localStorage.getItem('mu-texto'))||0}catch{}
function font(size,save){
  level=Math.max(-1,Math.min(3,Math.round(size)));
  document.documentElement.style.fontSize=(100+level*10)+'%';
  document.documentElement.classList.toggle('large',level>0);
  el('less').disabled=level<=-1;el('more').disabled=level>=3;
  if(save)try{localStorage.setItem('mu-texto',String(level))}catch{}
}
font(level,false);el('less').onclick=()=>font(level-1,true);el('more').onclick=()=>font(level+1,true);
function clearAnswer(){
  el('waiting').hidden=false;el('copy').hidden=true;
  el('output').replaceChildren();el('copied').textContent='';
}
function reveal(){
  el('waiting').hidden=true;
  el('answer').focus({preventScroll:true});
  const rect=el('answer').getBoundingClientRect();
  if(rect.top<0||rect.bottom>innerHeight)el('answer').scrollIntoView({block:'start'});
}
function node(tag,cls,txt){
  const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n;
}
async function copyText(value,source,notice){
 try{await navigator.clipboard.writeText(value);notice.textContent=t('Copiado.','Copied.')}
 catch{const r=document.createRange();r.selectNodeContents(source);const s=window.getSelection();s.removeAllRanges();s.addRange(r);notice.textContent=t('Copie o texto selecionado.','Copy the highlighted text.')}
}
for(const b of document.querySelectorAll('[data-copy]'))b.onclick=()=>{
 const field=el('pay-'+b.dataset.copy);copyText(field.textContent,field,b.nextElementSibling)
};
