'use strict';
const types={
 km:['km','L','km/L',1,false],l100:['km','L','L/100 km',1,true],
 mi:['mi','gal US','mpg US',1.609344,false],uk:['mi','gal UK','mpg UK',1.609344,false]
};
const units=()=>types[el('system').value];
function duration(h){
 const total=Math.round(60*h),hr=Math.floor(total/60),m=total%60;
 return total?[hr?numberFormat(hr)+' h':'',m?m+' min':''].filter(Boolean).join(' '):'< 1 min'
}
let known=[],municipal=new Map(),loadCities,request=0,proposed='',routeNote='',previous='km';
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const aliases={'Lisbon':'Lisboa','London':'Londres','New York City':'Nova York','Munich':'Munique','Rome':'Roma','Florence':'Florença','Milan':'Milão','Venice':'Veneza','Seville':'Sevilha','Tokyo':'Tóquio','Vienna':'Viena','Brussels':'Bruxelas','Zurich':'Zurique','Mexico City':'Cidade do México'};
async function catalog(){
 const append=(s,code)=>{
  let search=plain(s);
  const alias=aliases[s.split(',')[0]];
  const label=alias&&!en?s.replace(/^[^,]+/,alias):s;
  known.push([search,alias?plain(alias):'',label]);
  if(code!==undefined)municipal.set(plain(label),code);
 };
 const data=async path=>{const response=await fetch('/util/cities/'+path+'.json');if(!response.ok)throw Error('catalog');return response.json()};
 try{
   const br=await data('br');
   br.forEach(([name],i)=>append(name+t(', Brasil',', Brazil'),i));
   suggest(el('start'));suggest(el('end'));
   const world=await data('world');world.forEach(s=>append(s));
   suggest(el('start'));suggest(el('end'));
 }catch{el('road-note').textContent=t('A lista está incompleta. Você pode digitar os lugares.','Some suggestions are unavailable. You can still type a place.')}
}
function suggest(f){
 const list=el(f.id+'-cities');list.replaceChildren();const query=plain(f.value);
 if(query.length<2)return;
 const matches=[];
 for(const [key,alias,s] of known)if(key.startsWith(query)||alias?.startsWith(query)||plain(s.slice(0,query.length+1)).startsWith(query)){
   matches.push(s);if(matches.length===18)break;
 }
 for(const s of matches)list.append(new Option(s,s));
}
el('city').addEventListener('toggle',()=>{if(el('city').open)loadCities??=catalog()});
function resetSuggestion(){
 if(proposed&&el('distance').value===proposed)el('distance').value='';
 proposed='';routeNote='';el('road-note').textContent='';request++;
}
async function route(){
 const start=el('start').value.trim(),end=el('end').value.trim(),maps=el('maps');
 maps.hidden=true;maps.removeAttribute('href');
 if(!start||!end)return;
 const a=plain(start),b=plain(end);
 if(a===b){el('road-note').textContent=t('Para um trajeto local, digite os quilômetros percorridos.','For a local trip, enter the distance manually.');return}
 const query=new URLSearchParams({api:'1',origin:start,destination:end,travelmode:'driving'});
 maps.href='https://www.google.com/maps/dir/?'+query;maps.hidden=false;
 const seq=++request;
 if(loadCities)await loadCities;
 if(seq!==request||document.body.dataset.roads!=='1'||!municipal.has(a)||!municipal.has(b))return;
 const i=municipal.get(a),j=municipal.get(b);
 try{
  const res=await fetch('/util/roads/'+Math.floor(i/32)+'.bin');
  if(!res.ok)throw Error('route');
  const buf=new DataView(await res.arrayBuffer());
  const km=buf.getUint16(2*((i%32)*municipal.size+j),true)/5;
  if(seq!==request||!km||km>10000)return;
  const [unit,,,factor]=units();
  const distance=numberFormat(km/factor,1);
  routeNote=t('Referência rodoviária de maio de 2024 entre sedes municipais. ','May 2024 road estimate between municipal centers. ')+distance+' '+unit+'. '+t('A mesma estimativa vale nos dois sentidos. Ajuste para o seu trajeto.','The same estimate is used in both directions. Adjust for your route.');
  if(!el('distance').value){proposed=distance;el('distance').value=distance;el('distance').removeAttribute('aria-invalid');el('distance-err').textContent=''}
  el('road-note').textContent=routeNote;
 }catch{if(seq===request)el('road-note').textContent=t('Informe a distância da sua rota.','Enter your route distance.')}
}
el('swap').onclick=()=>{
 const a=el('start'),b=el('end');[a.value,b.value]=[b.value,a.value];a.dispatchEvent(new Event('input',{bubbles:true}));
};
function useFuel(){
 invalidMode=true;resetErrors();
 const d=num('road'),l=num('litres');
 if(firstError){firstError.focus();return}
 const value=units()[4]?100*l/d:d/l;
 if(value<.0001||value>1000){bad('litres',t('Confira os valores.','Check both values.'));return}
 el('eff').value=numberFormat(value,4);
 el('eff').dispatchEvent(new Event('input',{bubbles:true}));
 el('measured').textContent=t('Valor preenchido. ','Value updated. ')+el('eff').value+' '+units()[2]+'.';
 el('eff').focus();
}
el('use-eff').onclick=useFuel;
el('measure').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();useFuel()}};
const tool={
 example:{distance:120,price:6,eff:12,speed:80,speed2:90,eff2:11,people:2,tolls:10,compare:true,extras:true,duration:true},
 reset(){previous='km';resetSuggestion();el('measured').textContent='';el('maps').hidden=true;el('maps').removeAttribute('href')},
 update(f){
  const [dist,amount,eff]=units();
  el('second').hidden=!el('compare').checked;
  if(f?.id==='start'||f?.id==='end'){
   resetSuggestion();suggest(f);route();
  }
  if(f?.id==='distance')proposed='';
  if(f?.id==='system'&&previous!==f.value){
    resetSuggestion();previous=f.value;
    for(const id of ['distance','road','litres','eff','price','speed','eff2','speed2'])el(id).value='';
    route();
  }
  if(['eff','litres','road','system'].includes(f?.id))el('measured').textContent='';
  for(const id of ['eff','eff2'])el(id+'-unit').textContent=eff;
  for(const id of ['speed','speed2'])el(id+'-unit').textContent=dist==='mi'?'mph':'km/h';
  for(const id of ['distance','road'])el(id+'-unit').textContent=dist;
  el('litres-unit').textContent=amount;
  el('price').labels[0].textContent=amount==='L'?t('Preço por litro','Price per liter'):t('Preço por ','Price per ')+amount;
 },
 calculate(){
  const [d,u,eu,,per100]=units();
  const dist=num('distance',{places:3})*(el('back').checked?2:1),price=num('price',{max:100000,places:4}),eff=num('eff',{max:1000});
  const tolls=num('tolls',{...optional,places:digits}),n=int('people');
  const compare=el('compare').checked;
  const speed=num('speed',{max:1000,places:2,optional:!compare});
  const v=compare?num('speed2',{max:1000,places:2}):0,other=compare?num('eff2',{max:1000}):0;
  if(compare&&speed===v&&speed)bad('speed2',t('Informe outra velocidade.','Enter a different speed.'));
  if(firstError)return;
  const fuel=x=>per100?dist*x/100:dist/x;
  const total=x=>cents(fuel(x)*price)+cents(tolls);
  const cost=total(eff);
  if(!Number.isSafeInteger(cost)||compare&&!Number.isSafeInteger(total(other))){bad('eff',t('Confira o consumo e o preço.','Check price and consumption.'));return}
  const rows=[[t('Distância','Distance'),numberFormat(dist,3)+' '+d],[t('Combustível','Fuel'),numberFormat(fuel(eff),4)+' '+u],[t('Gasto no posto','Fuel cost'),money(fuel(eff)*price)]];
  if(tolls)rows.push([t('Pedágios','Tolls'),money(tolls)]);
  const when=s=>t('Tempo a ','Time at ')+numberFormat(s)+' '+el('speed-unit').textContent;
  if(speed)rows.push([when(speed),duration(dist/speed)]);
  let note=(proposed?t('Referência de maio de 2024. ','May 2024 estimate. '):'')+numberFormat(fuel(eff),4)+' '+u+' × '+numberFormat(price,4)+' '+active+'/'+u+'.';
  if(n>1){
   const [per,extra]=equalSplit(cost,n);
   rows.push([t('Por pessoa','Per person')+' ('+n+')',per]);
   if(cost%n)note+='\n'+extra;
  }
  if(compare){
   const alt=total(other),delta=alt-cost,minutes=Math.round(60*dist/v)-Math.round(60*dist/speed);
   rows.push([t('Outra opção','Second option')+' ('+numberFormat(other,4)+' '+eu+')',money(alt/scale)],[when(v),duration(dist/v)]);
   const diff=delta?money(Math.abs(delta)/scale)+(delta>0?t(' a mais',' more'):t(' a menos',' less')):t('mesmo custo','same cost');
   const dt=minutes?duration(Math.abs(minutes)/60)+(minutes>0?t(' a mais',' more'):t(' a menos',' less')):t('mesmo tempo','same time');
   note+='\n\n'+t('Na segunda opção, ','Second option, ')+diff+t(' e ',' and ')+dt+'.';
  }
  display(el('back').checked?t('Ida e volta','Round trip'):t('Somente ida','One way'),money(cost/scale),rows,note);
 }
};
