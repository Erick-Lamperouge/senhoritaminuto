'use strict';
// Rejection sampling avoids giving a few entries an extra chance when the range is uneven.
function pickIndex(count){
 if(!Number.isInteger(count)||count<1||count>4294967296)throw RangeError();
 const top=4294967296-4294967296%count,word=new Uint32Array(1);
 do{crypto.getRandomValues(word)}while(word[0]>=top);
 return word[0]%count;
}
function drawIndexes(total,count,unique,random=pickIndex){
 if(!Number.isInteger(total)||!Number.isInteger(count)||total<1||count<1||count>100||(unique&&count>total))throw RangeError();
 const swap=new Map(),result=[];
 for(let i=0;i<count;i++){
   const n=unique?total-i:total,j=random(n);
   result.push(swap.get(j)??j);
   if(unique)swap.set(j,swap.get(n-1)??(n-1));
 }
 return result;
}
function startDraw(){
 let mode='numbers';
 const err=el('draw-error'),draw=el('draw'),out=el('draw-result'),notice=el('draw-notice'),box=el('picked');
 function clear(){
   box.hidden=true;out.textContent=notice.textContent=err.textContent='';
 }
 function change(k){
   clear();mode=k;
   for(const b of el('draw-mode').children)b.setAttribute('aria-pressed',String(mode===b.dataset.choice));
   el('list-label').hidden=mode!=='names';el('number-range').hidden=mode!=='numbers';
   el('how-many').hidden=mode==='die'||mode==='coin';
   draw.textContent=mode==='coin'?t('Jogar moeda','Flip coin'):mode==='die'?t('Jogar dado','Roll die'):t('Sortear','Draw');
 }
 for(const b of el('draw-mode').children)b.onclick=()=>change(b.dataset.choice);
 for(const input of document.querySelectorAll('#work input,#work textarea'))input.oninput=clear;
 el('draw-clear').onclick=()=>{clear();el('names').value='';el('low').value=el('picks').value='1';el('high').value='100';el('unique').checked=true};
 draw.onclick=()=>{
   clear();
   try{
     const unique=el('unique').checked,count=el('picks').valueAsNumber;
     let result;
     if(mode==='die')result=String(pickIndex(6)+1);
     else if(mode==='coin')result=pickIndex(2)?t('Cara','Heads'):t('Coroa','Tails');
     else{
       if(!Number.isInteger(count)||count<1||count>100){err.textContent=t('Peça de 1 a 100 resultados.','Choose 1 to 100 results.');return}
       let total,choice;
       if(mode==='numbers'){
         const lo=el('low').valueAsNumber,hi=el('high').valueAsNumber;
         if(![lo,hi].every(v=>Number.isInteger(v)&&Math.abs(v)<=1e9)||lo>hi){
           err.textContent=t('Use números inteiros de −1 bilhão a 1 bilhão. O primeiro deve ser o menor ou igual.','Use whole numbers from −1 billion to 1 billion, smallest first.');return
         }
         total=hi-lo+1;choice=i=>lo+i;
       }else{
         let names=el('names').value.normalize('NFC').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
         if(unique)names=[...new Map(names.map(x=>[x.toLocaleLowerCase(locale),x])).values()];
         if(!names.length){err.textContent=t('Digite um nome por linha.','Enter a name on each line.');return}
         total=names.length;choice=i=>names[i];
       }
       if(unique&&count>total){err.textContent=t('Sem repetir, o máximo de resultados é ','Without repeats, the maximum count is ')+total+'.';return}
       result=drawIndexes(total,count,unique).map(choice).join(' · ');
     }
     box.hidden=false;out.textContent=result;
   }catch{err.textContent=t('Seu navegador não conseguiu sortear.','This browser could not complete the draw.')}
 };
 el('draw-copy').onclick=()=>copyText(out.textContent,out,notice);
}
if(page==='sorteio')startDraw();
