'use strict';
const units={g:['kg',.001],kg:['kg',1],oz:['kg',.028349523125],lb:['kg',.45359237],ml:['L',.001],l:['L',1],un:[t('unidade','item'),1]};
const tool={
 example:{ap:14,aq:800,bp:19,bq:1.2,au:'g',bu:'kg'},
 calculate(){
  const product=k=>{
    const [unit,factor]=units[el(k+'u').value];
    const price=num(k+'p',{places:digits,max:1e7});
    const size=num(k+'q',{places:el(k+'u').value==='un'?0:4});
    const count=int(k+'n',10000),discount=num(k+'d',{...optional,places:2,max:100});
    return {unit,price:price*(100-discount)/100/(size*factor*count)};
  };
  const a=product('a'),b=product('b');
  if(a.unit!==b.unit)bad('bu',t('Use duas medidas de peso, de volume ou de unidades.','Compare two weights, two volumes or two item counts.'));
  if(firstError)return;
  const d=Math.abs(a.price-b.price),high=Math.max(a.price,b.price);
  const percent=high?100*d/high:0,win=a.price<b.price?'A':'B',tie=percent<1e-8;
  const showRate=v=>v>0&&v<1/scale?fmt.formatToParts(1).find(p=>p.type==='currency').value+' '+(v<1e-8?'< '+numberFormat(1e-8,8):numberFormat(v,8)):money(v);
  const label=t('Embalagem ','Pack '),u=a.unit;
  const rows=[[label+'A',showRate(a.price)+' / '+u],[label+'B',showRate(b.price)+' / '+u]];
  if(!tie)rows.push([t('Economia por ','Savings per ')+u,showRate(d)]);
  const pc=percent<.01?'< '+numberFormat(.01):percent>99.99&&percent<100?'> '+numberFormat(99.99):numberFormat(percent);
  display(t('Melhor preço por ','Best price per ')+u,tie?t('Empate','Tie'):label+win,rows,tie?t('Mesmo preço para quantidades iguais.','Both cost the same for the same quantity.'):t('Economia de ','Savings of ')+pc+'% '+t('para a mesma quantidade.','for the same quantity.'));
 }
};
