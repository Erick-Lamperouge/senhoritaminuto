'use strict';
const el=id=>document.getElementById(id),page=document.body.dataset.page,en=document.documentElement.lang==='en';
const t=(pt,eng)=>en?eng:pt,locale=t('pt-BR','en-US');
const info=el('info');
for(const id of ['help','privacy']){
 const source=el(id+'-content');
 el(id).onclick=()=>{
   el('infoTitle').textContent=source.dataset.title;
   el('infoBody').replaceChildren(source.content.cloneNode(true));
   info.showModal();
 };
}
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
