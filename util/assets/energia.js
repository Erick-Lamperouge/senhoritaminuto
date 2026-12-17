'use strict';
const tool={
 example:{watts:1500,hours:0,mins:20,days:30,rate:.95},
 update(){
   const k=el('kind').value;
   for(const [id,type] of [['power','w'],['measured-kwh','kwh'],['va','va']])el(id).hidden=k!==type;
   el('time').hidden=k==='kwh';
 },
 calculate(){
  const k=el('kind').value,days=int('days',3660),rate=num('rate',{places:8,max:10000});
  let use,power=0,time=0;
  if(k==='kwh')use=num('kwh');
  else{
   if(k==='w')power=num('watts',{max:1e8});
   else power=num('volts',{max:1000})*num('amps',{max:10000})*num('pf',{max:1});
   const h=num('hours',{...optional,places:0,max:24}),m=num('mins',{...optional,places:0,max:59});
   time=h+m/60;
   if(!firstError&&(time<=0||time>24))bad('hours',t('O tempo diário deve ficar entre 1 minuto e 24 horas.','Daily use must be between 1 minute and 24 hours.'));
   use=power/1000*time*days;
  }
  if(firstError)return;
  const rows=[[t('Consumo','Energy'),numberFormat(use,6)+' kWh'],[t('Custo por dia','Daily cost'),money(use*rate/days)]];
  if(k!=='kwh')rows.push([t('Potência','Power'),numberFormat(power,4)+' W'],[t('Tempo total','Total time'),numberFormat(time*days,3)+' h']);
  if(k==='va')rows.push([t('Cálculo','Formula'),'V × A × '+t('fator de potência','power factor')]);
  display(t('Custo em ','Cost over ')+numberFormat(days)+(days===1?t(' dia',' day'):t(' dias',' days')),money(use*rate),rows,
    numberFormat(use,6)+' kWh × '+numberFormat(rate,8)+' '+active+'/kWh. '+t('Estimativa sem cobranças fixas.','Estimated cost, excluding fixed charges.'));
 }
};
