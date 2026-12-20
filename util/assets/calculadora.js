'use strict';
// Small expression grammar. Every operation is explicit, including unary minus and postfix %.
function solve(expression,radians=false){
 const tokens=expression.toLowerCase().replaceAll('−','-').replaceAll('×','*').replaceAll('÷','/').replaceAll(',','.').replaceAll('√','sqrt').match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[^\s]/g)||[];
 const fail=()=>{throw Error('expression')};
 const valid=n=>Number.isFinite(n)?n:fail();
 if(!tokens.length||tokens.length>160)fail();
 const angle=x=>radians?x:Math.PI*(x%360)/180;
 const operations={sqrt:Math.sqrt,ln:Math.log,log:Math.log10,abs:Math.abs,
   sin:x=>Math.sin(angle(x)),cos:x=>Math.cos(angle(x)),
   tan:x=>Math.abs(Math.cos(angle(x)))<1e-14?fail():Math.tan(angle(x))};
 let i=0;
 function term(){
   const token=tokens[i++];
   if(token==='-'||token==='+')return (token==='-'?-1:1)*expr(3);
   if(token==='π'||token==='pi')return Math.PI;
   if(token==='e')return Math.E;
   const fn=Object.hasOwn(operations,token);
   if(fn||token==='('){
     if(fn&&tokens[i++]!=='(')fail();
     const a=expr(0);
     if(tokens[i++]!==')')fail();
     return fn?valid(operations[token](a)):a;
   }
   return valid(Number(token));
 }
 function expr(min){
   let a=term();
   while(i<tokens.length){
     if(tokens[i]==='%'){i++;a/=100;continue}
     const op=tokens[i],prec=op==='^'?4:op==='*'||op==='/'?2:op==='+'||op==='-'?1:-1;
     if(prec<min)break;
     i++;
     const b=expr(op==='^'?prec:prec+1);
     a=valid(op==='+'?a+b:op==='-'?a-b:op==='*'?a*b:op==='/'?a/b:a**b);
   }
   return a;
 }
 const answer=expr(0);
 if(i!==tokens.length)fail();
 return valid(answer);
}
function startCalculator(){
 const field=el('expression'),out=el('sum'),copy=el('math-copy'),history=el('history'),notice=el('math-notice');
 let answer='';
 function clear(){
   answer='';copy.disabled=true;out.textContent='0';out.className='';notice.textContent='';
 }
 function run(){
   try{
     const source=field.value.trim(),n=solve(source,el('angle').value==='rad');
     answer=String(Number(n.toPrecision(13))).replace('.',t(',','.'));
     out.textContent=answer;out.className='';notice.textContent='';copy.disabled=false;
     const button=node('button','',source+' = '+answer);
     button.type='button';button.onclick=()=>{field.value=source;clear();field.focus()};
     const item=node('li','','');item.append(button);history.prepend(item);el('past').hidden=false;
     if(history.children.length>10)history.lastChild.remove();
   }catch{
     clear();out.className='problem';
     out.textContent=t('Confira a conta, os parênteses e se a operação é possível.','Check your expression, parentheses and whether the operation is defined.');
   }
 }
 function press(key){
   const unary=['√','x²','1/x','ln','log','sin','cos','tan','abs'].includes(key);
   if(answer&&(['+','−','×','÷','^','%'].includes(key)||unary)){field.value=answer;field.setSelectionRange(answer.length,answer.length)}
   else if(answer&&key!=='⌫')field.value='';
   clear();
   if(key==='C'){field.value='';return}
   let a=field.selectionStart,b=field.selectionEnd,v=field.value;
   let insert=key,move=0;
   if(key==='⌫'){if(a===b)a=Math.max(0,a-1);insert=''}
   else if(unary){
     if(a===b&&b===v.length&&v&&!/[+×÷^*/(−-]$/.test(v))a=0;
     const selected=v.slice(a,b),fn=key==='√'?'sqrt':key;
     insert=key==='x²'?'('+selected+')^2':key==='1/x'?'1/('+selected+')':fn+'('+selected+')';
     if(!selected)move=key==='x²'?3:1;
   }
   if(v.length-(b-a)+insert.length>field.maxLength)return;
   field.setRangeText(insert,a,b,'end');
   field.setSelectionRange(a+insert.length-move,a+insert.length-move);
   field.scrollLeft=field.scrollWidth;
 }
 for(const button of document.querySelectorAll('[data-key]')){
   button.onclick=()=>press(button.dataset.key);
   button.onmousedown=e=>e.preventDefault();
 }
 field.oninput=clear;el('angle').onchange=clear;
 field.onkeydown=e=>{if(e.key==='Enter'||e.key==='='){e.preventDefault();run()}if(e.key==='Escape')press('C')};
 el('equals').onclick=run;
 el('erase').onclick=()=>{history.replaceChildren();el('past').hidden=true};
 copy.onclick=()=>copyText(answer,out,notice);
}
startCalculator();
