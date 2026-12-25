'use strict';
(() => {
  const key='sm.semContagem';
  const signal=()=>navigator.globalPrivacyControl===true || navigator.doNotTrack==='1' || window.doNotTrack==='1';
  function enabled(){
    try {return !signal() && localStorage.getItem(key)!=='1'}
    catch {return false}
  }

  // No measurements from the page where the visitor can opt out.
  const settings=document.getElementById('sm-count-settings');
  if(settings){
    const box=settings.querySelector('input');
    const message=settings.querySelector('[data-unavailable]');
    function sync(){
      box.checked=enabled();
      box.disabled=signal();
      try {localStorage.getItem(key)} catch {box.disabled=true}
      message.hidden=!box.disabled;
    }
    box.addEventListener('change',()=>{
      try {
        if(box.checked)localStorage.removeItem(key);
        else localStorage.setItem(key,'1');
      } catch {
        sync();
        box.disabled=true;
        message.hidden=false;
        return;
      }
      sync();
    });
    sync();
    settings.hidden=false;
    window.addEventListener('storage',sync);
    window.addEventListener('pageshow',sync);
    return;
  }

  if(location.origin!=='https://senhoritaminuto.com.br' || window.self!==window.top ||
    navigator.webdriver || !enabled())return;
  const {code,formats}=document.currentScript.dataset;
  const widget=document.querySelector('[data-sm-vote]');
  if(!code || !widget || code!==widget.dataset.page.replace('.', '.medir-'))return;
  const url=widget.dataset.endpoint;
  if(url!=='https://senhorita-minuto-avaliacoes.vercel.app/api/voto')return;
  const allowed=new Set(formats.split(' ').filter(Boolean));
  const language=()=>document.documentElement.lang.toLowerCase().startsWith('en')?'en':'pt';
  function send(page,choice){
    if(!enabled())return;
    // Fire and forget, never retry. No form fields, address, files, IDs or cookies.
    try {
      fetch(url,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
        cache:'no-store',keepalive:true,headers:{'Content-Type':'application/json'},
        body:JSON.stringify({page,language:language(),choice})}).catch(()=>{});
    } catch {}
  }
  let opened=false,used=false;
  function openPage(){
    if(opened || document.prerendering || document.visibilityState!=='visible')return;
    opened=true;
    document.removeEventListener('visibilitychange',openPage);
    send(code,'open');
  }
  function start(){
    if(used)return;
    openPage();
    used=true;
    send(code,'feature');
  }
  function ready(){
    document.addEventListener('visibilitychange',openPage);
    openPage();
    const work=document.getElementById('work');
    if(widget.dataset.kind!=='tool' || !work)return;
    // One use per opened tool. Navigation, feedback and the help dialog are outside #work.
    const input=e=>{
      if(!e.isTrusted || used)return;
      if(allowed.size && !e.target.matches('input[type=file]'))return;
      if(e.target.matches('input,select,textarea'))start();
    };
    work.addEventListener('input',input,true);
    work.addEventListener('change',input,true);
    work.addEventListener('drop',e=>{if(e.isTrusted && e.dataTransfer?.types.includes('Files'))start()},true);
    work.addEventListener('click',e=>{
      if(e.isTrusted && !used && e.target.closest('button:is(#go,#draw,#start,#equals,[data-key],#bg-draw,#bg-print,#bg-to-proof,[data-number],[data-max],[data-theme],#media-run,#make-photo,#read,#save,#swap-units,[data-pair])'))start();
    },true);
    if(allowed.size)document.addEventListener('sm:arquivo-pronto',e=>{
      if(!allowed.has(e.detail))return;
      start();
      send(code+'-'+e.detail,'result');
    });
  }
  // Wait for the portal's saved language to be applied.
  if(document.readyState==='complete')ready();
  else document.addEventListener('DOMContentLoaded',()=>setTimeout(ready,0),{once:true});
})();
