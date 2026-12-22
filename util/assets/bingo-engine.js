'use strict';
// The invitation describes the cards only. Calls use fresh randomness from the picker.
const BingoModel=(()=>{
 const themes=['natal','ano','junina','festa','pascoa','carnaval','amor','classico'];
 const rules=['line','full','corners'];
 const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const size=c=>5*c.rows-(c.free?1:0);

 function combinations(n,k){
   if(!integer(n,1,200)||!integer(k,0,n))return 0n;
   let result=1n;
   for(let i=1;i<=Math.min(k,n-k);i++)result=result*BigInt(n-i+1)/BigInt(i);
   return result;
 }
 function limit(c){
   const available=combinations(c.max,size(c));
   return Number(available>100n?100n:available);
 }
 function valid(c){
   return !!c&&themes.includes(c.theme)&&rules.includes(c.rule)&&integer(c.rows,3,5)
     &&typeof c.free==='boolean'&&(!c.free||c.rows===5)&&integer(c.max,size(c),200)
     &&integer(c.count,1,limit(c))&&typeof c.seed==='string'&&/^[a-f0-9]{32}$/.test(c.seed);
 }
 function seed(){
   return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
 }
 // sfc32 is used solely for reproducible card layouts across devices.
 function generator(hex){
   let [a,b,c,d]=hex.match(/.{8}/g).map(x=>parseInt(x,16));
   function next(){
     const out=(a+b+d)|0;
     d=(d+1)|0;
     a=b^(b>>>9);
     b=c+(c<<3)|0;
     c=((c<<21|c>>>11)+out)|0;
     return out>>>0;
   }
   for(let i=0;i<16;i++)next();
   return total=>{
     if(total===1n)return 0n;
     const bits=(total-1n).toString(2).length;
     const mask=(1n<<BigInt(bits))-1n;
     let value;
     do{
       value=0n;
       for(let i=0;i<bits;i+=32)value=value<<32n|BigInt(next());
       value&=mask;
     }while(value>=total);
     return value;
   };
 }
 // Lexicographic unranking. Skip all sets that contain a given first number
 // at once, without materializing even the smallest deck of combinations.
 function unrank(rank,n,k){
   const card=[];
   let total=combinations(n,k);
   for(let i=1;k;i++,n--){
     const include=total*BigInt(k)/BigInt(n);
     if(rank<include){
       card.push(i);
       total=include;
       k--;
     }else{
       rank-=include;
       total-=include;
     }
   }
   return card;
 }
 function pack(c){
   if(!valid(c))throw RangeError('Invalid bingo settings');
   const pick=generator(c.seed),k=size(c),swaps=new Map(),cards=[];
   let left=combinations(c.max,k);
   // A sparse Fisher-Yates sample of distinct ranks also works at the exact limit.
   while(cards.length<c.count){
     const j=pick(left);
     const card=unrank(swaps.get(j)??j,c.max,k);
     left--;
     swaps.set(j,swaps.get(left)??left);
     for(let i=k-1;i>0;i--){
       const pos=Number(pick(BigInt(i+1)));
       [card[i],card[pos]]=[card[pos],card[i]];
     }
     if(c.free)card.splice(12,0,0);
     cards.push(card);
   }
   return cards;
 }
 function wins(card,marked,rule){
   const hit=i=>card[i]===0||marked.has(card[i]);
   const n=card.length;
   if(rule==='full')return card.every((_,i)=>hit(i));
   if(rule==='corners')return [0,4,n-5,n-1].every(hit);
   if(rule!=='line')return false;
   for(let r=0;r<n;r+=5)if([0,1,2,3,4].every(i=>hit(i+r)))return true;
   for(let c=0;c<5;c++){
     let i=c;
     while(i<n&&hit(i))i+=5;
     if(i>=n)return true;
   }
   return n===25&&([0,6,12,18,24].every(hit)||[4,8,12,16,20].every(hit));
 }
 function draw(max,called,random=pickIndex){
   const bag=Array.from({length:max},(_,i)=>i+1).filter(x=>!called.has(x));
   return bag.length?bag[random(bag.length)]:null;
 }
 function invite(c,id=0){
   if(!valid(c)||!integer(id,0,c.count))throw RangeError('Invalid invitation');
   return ['#b1',c.seed,c.theme,c.rows,+c.free,c.max,c.count,c.rule,id].join('.');
 }
 function read(hash){
   if(typeof hash!=='string'||hash.length>90)return null;
   const [version,seed,theme,rows,free,max,count,rule,num]=hash.split('.');
   const c={seed,theme,rows:+rows,free:free==='1',max:+max,count:+count,rule};
   const id=+num;
   if(version!=='#b1'||!valid(c)||!integer(id,0,c.count)||invite(c,id)!==hash)return null;
   return {c,id};
 }
 return {themes,rules,size,combinations,limit,valid,seed,pack,wins,draw,invite,read};
})();
