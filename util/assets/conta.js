'use strict';
// Largest remainders allocate every minor currency unit. Ties keep input order.
function allocate(total,weights){
 const sum=weights.reduce((a,b)=>a+b,0);
 const sorted=weights.map((w,id)=>({id,value:Math.floor(total*w/sum),remainder:(total*w)%sum}));
 let spare=total-sorted.reduce((a,b)=>a+b.value,0);
 sorted.sort((a,b)=>b.remainder-a.remainder||a.id-b.id);
 for(let i=0;i<spare;i++)sorted[i].value++;
 return sorted.sort((a,b)=>a.id-b.id).map(x=>x.value);
}
const tool={
 example:{amount:100,people:3},
 reset(){el('parts').replaceChildren()},
 update(){
  for(const b of work.querySelectorAll('[data-tip]'))b.setAttribute('aria-pressed',String(Number(b.dataset.tip)===read(el('tip').value||'0')));
  const n=read(el('people').value),parts=el('parts'),on=el('weighted').checked;
  el('weights').hidden=!on||!Number.isInteger(n)||n<1||n>50;
  if(el('weights').hidden)return;
  while(parts.children.length>n)parts.lastElementChild.remove();
  while(parts.children.length<n){
   const i=parts.children.length+1,id='part'+i,block=node('div','field','');
   const label=node('label','',t('Pessoa ','Person ')+i);label.htmlFor=id;
   const row=node('div','inputbox',''),input=document.createElement('input');
   input.id=id;input.type='text';input.inputMode='decimal';input.maxLength=8;input.defaultValue='1';input.setAttribute('aria-describedby',id+'-err');
   const err=node('small','err','');err.id=id+'-err';row.append(input);block.append(label,row,err);parts.append(block)
  }
 },
 calculate(){
  const base=cents(num('amount',{places:digits,max:1e7})),weighted=el('weighted').checked,n=int('people',weighted?50:100000);
  const tip=num('tip',{...optional,max:100,places:2});
  if(firstError)return;
  const service=Math.round(base*Math.round(tip*100)/10000),total=base+service;
  const rows=[[t('Conta','Bill'),money(base/scale)],[t('Gorjeta','Tip')+' ('+numberFormat(tip)+'%)',money(service/scale)],[t('Total','Total'),money(total/scale)]];
  if(!weighted){
   const [value,note]=equalSplit(total,n);
   display(t('Por pessoa','Per person'),value,rows,note,node('p','',note));return;
  }
  const weights=Array.from({length:n},(_,i)=>Math.round(num('part'+(i+1),{max:1000,places:2})*100));
  if(firstError)return;
  const shares=allocate(total,weights),group=node('div','','');
  shares.forEach((v,i)=>{
   const name=t('Pessoa ','Person ')+(i+1),cost=money(v/scale);
   rows.push([name,cost]);const item=node('div','compact','');item.append(node('span','',name),node('strong','',cost));group.append(item);
  });
  display(t('Total com gorjeta','Total with tip'),money(total/scale),rows,t('A divisão usa os pesos informados e distribui o arredondamento.','Shares use the weights above and include the rounding adjustment.'),group);
 }
};
for(const b of work.querySelectorAll('[data-tip]'))b.onclick=()=>{el('tip').value=b.dataset.tip;el('tip').dispatchEvent(new Event('input',{bubbles:true}))};
el('output').setAttribute('aria-live','off');
