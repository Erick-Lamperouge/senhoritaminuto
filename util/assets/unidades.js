'use strict';
// Each factor is the size of one unit in the group's reference unit.
const groups=[
 ['Peso','Weight', [['kg','Quilograma','Kilogram',1],['g','Grama','Gram',.001],['mg','Miligrama','Milligram',.000001],['t','Tonelada','Metric ton',1000],['lb','Libra','Pound',.45359237],['oz','Onça','Ounce',.028349523125],['st','Stone','Stone',6.35029318]]],
 ['Comprimento','Length',[['m','Metro','Meter',1],['km','Quilômetro','Kilometer',1000],['cm','Centímetro','Centimeter',.01],['mm','Milímetro','Millimeter',.001],['in','Polegada','Inch',.0254],['ft','Pé','Foot',.3048],['yd','Jarda','Yard',.9144],['mi','Milha','Mile',1609.344],['nmi','Milha náutica','Nautical mile',1852]]],
 ['Temperatura','Temperature',[['°C','Celsius','Celsius',1],['°F','Fahrenheit','Fahrenheit',1],['K','Kelvin','Kelvin',1]]],
 ['Volume','Volume',[['L','Litro','Liter',1],['mL','Mililitro','Milliliter',.001],['m³','Metro cúbico','Cubic meter',1000],['gal US','Galão americano','US gallon',3.785411784],['gal imp','Galão imperial','Imperial gallon',4.54609],['fl oz US','Onça líquida americana','US fluid ounce',.0295735295625]]],
 ['Área','Area',[['m²','Metro quadrado','Square meter',1],['km²','Quilômetro quadrado','Square kilometer',1e6],['cm²','Centímetro quadrado','Square centimeter',.0001],['ft²','Pé quadrado','Square foot',.09290304],['ha','Hectare','Hectare',10000],['ac','Acre','Acre',4046.8564224]]],
 ['Tempo','Time',[['h','Hora','Hour',3600],['min','Minuto','Minute',60],['s','Segundo','Second',1],['ms','Milissegundo','Millisecond',.001],['d','Dia','Day',86400],['sem','Semana','Week',604800]]],
 ['Velocidade','Speed',[['km/h','Quilômetros por hora','Kilometers per hour',1],['mph','Milhas por hora','Miles per hour',1.609344],['m/s','Metros por segundo','Meters per second',3.6],['kn','Nó','Knot',1.852]]],
 ['Armazenamento','Data storage',[['MB','Megabyte','Megabyte',1e6],['GB','Gigabyte','Gigabyte',1e9],['B','Byte','Byte',1],['kB','Quilobyte','Kilobyte',1e3],['TB','Terabyte','Terabyte',1e12],['KiB','Kibibyte','Kibibyte',1024],['MiB','Mebibyte','Mebibyte',1024**2],['GiB','Gibibyte','Gibibyte',1024**3],['TiB','Tebibyte','Tebibyte',1024**4]]]
];
function convertUnit(kind,from,to,value){
 if(kind===2){
   const c=from==='°F'?(value-32)*5/9:from==='K'?value-273.15:value;
   if(c < -273.15-1e-10)return null;
   if(to==='K'&&Math.abs(c+273.15)<1e-10)return 0;
   return from===to?value:to==='°F'?c*9/5+32:to==='K'?c+273.15:c;
 }
 const factor=unit=>groups[kind][2].find(u=>u[0]===unit)[3];
 return value*(factor(from)/factor(to));
}
function startUnits(){
 const group=el('category'),a=el('from-unit'),b=el('to-unit'),input=el('amount'),out=el('converted'),copy=el('unit-copy');
 const quick=[[0,'lb','kg'],[1,'in','cm'],[2,'°F','°C'],[1,'mi','km'],[3,'L','mL']];
 const format=value=>value.toLocaleString(locale,{maximumSignificantDigits:12,notation:Math.abs(value)>=1e13||Math.abs(value)>0&&Math.abs(value)<1e-8?'scientific':'standard'});
 const symbol=u=>en&&u==='sem'?'wk':u;
 groups.forEach(([pt,eng],i)=>group.add(new Option(t(pt,eng),String(i))));
 function show(){
   el('unit-notice').textContent='';
   const raw=input.value.trim().replace(',','.'),n=Number(raw);
   copy.disabled=true;el('source-amount').textContent='';
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw)||!Number.isFinite(n)){
     out.textContent=t('Digite um valor sem separar os milhares.','Type a number without thousands separators.');return;
   }
   const result=convertUnit(+group.value,a.value,b.value,n);
   if(result===null){out.textContent=t('Temperatura abaixo do zero absoluto.','Temperature below absolute zero.');return}
   el('source-amount').textContent=format(n)+' '+symbol(a.value)+' =';
   out.textContent=format(result)+' '+symbol(b.value);copy.disabled=false;
 }
 function set(index,x,y){
   group.value=String(index);
   const options=groups[index][2];
   for(const select of [a,b]){
     select.replaceChildren();
     for(const [id,pt,eng] of options)select.add(new Option(symbol(id)+' · '+t(pt,eng),id));
   }
   a.value=x||options[0][0];b.value=y||options[1][0];show();
 }
 el('swap-units').onclick=()=>{const old=a.value;a.value=b.value;b.value=old;show()};
 for(const button of el('common').children)button.onclick=()=>set(...quick[+button.dataset.pair]);
 group.onchange=()=>set(+group.value);a.onchange=b.onchange=input.oninput=show;
 copy.onclick=()=>copyText(out.textContent,out,el('unit-notice'));set(...quick[0]);
}
startUnits();
