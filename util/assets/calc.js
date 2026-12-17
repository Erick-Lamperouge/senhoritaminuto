'use strict';
const work=el('work'),currency=el('currency'),live=page==='conta';
let firstError=null,example=false,resultText='',invalidMode=true;
let active=t('BRL','USD');
try{const code=localStorage.getItem('mu-currency');if(Array.from(currency.options).some(x=>x.value===code))active=code}catch{}
const numberFormat=(v,max=2,min=0)=>v.toLocaleString(locale,{maximumFractionDigits:max,minimumFractionDigits:min});
const moneyPrinter=()=>new Intl.NumberFormat(locale,{style:'currency',currency:active});
let fmt=moneyPrinter(),digits=fmt.resolvedOptions().maximumFractionDigits,scale=10**digits;
function applyCurrency(){
 currency.value=active;
 fmt=moneyPrinter();digits=fmt.resolvedOptions().maximumFractionDigits;scale=10**digits;
 const sign=fmt.formatToParts(1).find(x=>x.type==='currency').value;
 for(const u of document.querySelectorAll('[data-money]'))u.textContent=sign;
}
applyCurrency();
function cents(n){return Math.round((n+Number.EPSILON*Math.max(1,n))*scale)}
function money(n){return n>0&&cents(n)===0?'< '+fmt.format(1/scale):fmt.format(n)}
function read(value){
 let s=value.trim();
 if(en)s=s.replace(/[,.]/g,c=>c===','?'.':',');
 if(/^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d+)?$/.test(s))return Number(s.replaceAll('.','').replace(',','.'));
 if(!/^(?:\d+(?:[,.]\d+)?|[,.]\d+)$/.test(s))return NaN;
 return Number(s.replace(',','.'));
}
function resetErrors(){
 firstError=null;
 for(const f of work.querySelectorAll('[aria-invalid]')){f.removeAttribute('aria-invalid');el(f.id+'-err').textContent=''}
}
function bad(id,msg){
 const f=el(id);f.setAttribute('aria-invalid','true');el(id+'-err').textContent=msg;
 if(!firstError)firstError=f;
 if(invalidMode)for(let p=f.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
}
function num(id,{max=1e6,places=4,zero=false,optional=false}={}){
 const f=el(id),s=f.value.trim();
 if(optional&&!s)return 0;
 const v=read(s);
 if(!s)bad(id,t('Preencha este campo.','Fill in this field.'));
 else if(!Number.isFinite(v))bad(id,t('Use um número, como 12,50.','Enter a number, such as 12.50.'));
 else if(!zero&&v===0)bad(id,t('Use um valor acima de zero.','Enter a value above zero.'));
 else if(v>max)bad(id,t('Máximo de ','Maximum ')+numberFormat(max)+'.');
 else if((!places&&!Number.isInteger(v))||Math.abs(Math.round(v*10**places)/10**places-v)>1e-9||(v>0&&v<10**(-places)))bad(id,!places?t('Use um número inteiro.','Use a whole number.'):t('Casas decimais permitidas até ','Maximum decimal places ')+places+'.');
 return v;
}
const optional={zero:true,optional:true};
const int=(id,max=100000)=>num(id,{max,places:0});
function display(label,main,rows,note='',compact=null){
 const start=example?t('Exemplo · ','Example · '):'';
 const fragment=document.createDocumentFragment();const dl=node('dl','','');
 for(const [k,v] of rows){const r=node('div','resultrow','');r.append(node('dt','',k),node('dd','',v));dl.append(r)}
 fragment.append(node('h2','label',start+label),node('p','big',main),dl);
 if(note)fragment.append(node('p','explain',note));
 resultText=[start+label+' — '+main,...rows.map(r=>r.join(' — ')),note].filter(Boolean).join('\n');
 el('waiting').hidden=true;el('output').replaceChildren(fragment);el('copy').hidden=false;
 if(live){
  el('live').replaceChildren(node('span','',start+label),node('b','',main));
  if(compact)el('live').append(compact);
 }else reveal();
}
function equalSplit(total,n){
 const low=Math.floor(total/n),extra=total%n;
 const cost=k=>money(k/scale);
 if(!extra)return [cost(low),t('O total fecha sem centavos restantes.','All shares add up to the total.')];
 const part=(q,v)=>numberFormat(q)+(q===1?t(' pessoa paga ',' person pays '):t(' pessoas pagam ',' people pay '))+cost(v)+(q===1?'':t(' cada',' each'));
 return [cost(low)+t(' ou ',' or ')+cost(low+1),part(extra,low+1)+t(' e ',' and ')+part(n-extra,low)+'.'];
}
function run(auto=false){
 invalidMode=!auto;resetErrors();clearAnswer();if(live)el('live').replaceChildren();
 if(auto&&(!el('amount').value.trim()||!el('people').value.trim()))return;
 tool.calculate();
 if(!auto&&firstError)firstError.focus();
}
function clearState(){
 resetErrors();example=false;clearAnswer();resultText='';if(live)el('live').replaceChildren();
 for(const d of work.querySelectorAll('details'))d.open=false;
}
function restore(){
 for(const f of work.elements){
  if(f.tagName==='SELECT')f.selectedIndex=Math.max(0,Array.from(f.options).findIndex(o=>o.defaultSelected));
  else if(f.type==='checkbox')f.checked=f.defaultChecked;
  else if(f.tagName==='INPUT')f.value=f.defaultValue;
 }
 applyCurrency();clearState();tool.reset?.();tool.update?.();
}
work.addEventListener('reset',e=>{e.preventDefault();restore()});
work.addEventListener('submit',e=>{e.preventDefault();run()});
work.addEventListener('input',e=>{
 const f=e.target;
 if(f.id==='currency'){active=f.value;applyCurrency();try{localStorage.setItem('mu-currency',active)}catch{}}
 example=false;clearAnswer();resetErrors();tool.update?.(f);
 if(live)run(true);
});
el('example').onclick=()=>{
 restore();
 for(const [key,v] of Object.entries(tool.example)){
  const f=el(key);
  if(f.type==='checkbox')f.checked=v;
  else if(f.tagName==='DETAILS')f.open=true;
  else f.value=typeof v==='number'?String(v).replace('.',t(',','.')):v;
 }
 example=true;tool.update?.();run();
};
el('copy').onclick=()=>copyText(resultText,el('output'),el('copied'));
window.addEventListener('pageshow',()=>{tool.update?.();if(live)run(true)});
