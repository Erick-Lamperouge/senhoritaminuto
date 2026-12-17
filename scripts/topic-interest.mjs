/** Public Wikimedia counts only. Server-side maintenance, no visitor requests. */
import {setTimeout as delay} from 'node:timers/promises';
import {fetchText} from './site-health.mjs';

export const topics=[
 ['Brasileirão','Campeonato Brasileiro de Futebol'],
 ['Libertadores','Copa Libertadores da América'],
 ['Copa do Brasil','Copa do Brasil de Futebol'],
 ['Champions League','Liga dos Campeões da UEFA'],
 ['Copa do Mundo','Copa do Mundo FIFA'],
 ['Seleção Brasileira','Seleção Brasileira de Futebol'],
 ['Flamengo','Clube de Regatas do Flamengo'],
 ['Corinthians','Sport Club Corinthians Paulista'],
 ['Palmeiras','Sociedade Esportiva Palmeiras'],
 ['Barcelona','Futbol Club Barcelona'],
 ['Real Madrid','Real Madrid Club de Fútbol']
];
const day=86400000;
const fmt=t=>new Date(t).toISOString().slice(0,10).replaceAll('-','');
export function dates(now){
 const end=Date.parse(new Date(now).toISOString().slice(0,10)+'T00:00:00Z')-2*day;
 return Array.from({length:14},(_,i)=>fmt(end-(13-i)*day));
}
// The API accepts the hostname and returns its project code without ".org".
export function rejectReason(items,days,title){
 if(!Array.isArray(items)||items.length!==14)return 'partial_period';
 const present=new Set();
 for(const item of items){
   if(!item||!['pt.wikipedia','pt.wikipedia.org'].includes(item.project))return 'wrong_project';
   if(item.agent!=='user'||item.access!=='all-access'||item.granularity!=='daily')return 'wrong_scope';
   if(typeof item.article!=='string'||item.article.normalize('NFC').replaceAll('_',' ')!==title)return 'wrong_title';
   if(typeof item.timestamp!=='string'||!/^\d{8}00$/.test(item.timestamp))return 'invalid_timestamp';
   if(!Number.isSafeInteger(item.views)||item.views<0||item.views>1e10)return 'invalid_views';
   present.add(item.timestamp.slice(0,8));
 }
 return days.every(d=>present.has(d))?null:'wrong_period';
}
export function compareDays(items,days,title){
 if(rejectReason(items,days,title))return null;
 const values=new Map(items.map(item=>[item.timestamp.slice(0,8),item.views]));
 const sum=offset=>days.slice(offset,offset+7).reduce((s,d)=>s+values.get(d),0);
 const previous=sum(0),current=sum(7),delta=current-previous;
 return {previous,current,delta,percent:previous===0?null:Math.round(1000*delta/previous)/10};
}
export async function survey(now,{read=fetchText,pause=delay}={}){
 const days=dates(now),rows=[];
 let suspended=false;
 for(const [topic,title] of topics){
   const base='https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/pt.wikipedia.org/all-access/user/';
   const url=base+encodeURIComponent(title.replaceAll(' ','_'))+'/daily/'+days[0]+'/'+days.at(-1);
   const row={topic,title,url,counts:null,reason:null};
   rows.push(row);
   if(suspended){row.reason='paused';continue}
   try{
     if(rows.length>1)await pause(1000);
     const res=await read(url,{timeoutMs:6500,maxBytes:48000,accept:'application/json',redirect:'error'});
     if([403,429,503].includes(res.status))suspended=true;
     if(res.status!==200){row.reason='http_'+res.status;continue}
     const {items}=JSON.parse(res.text);
     row.reason=rejectReason(items,days,title);
     if(!row.reason)row.counts=compareDays(items,days,title);
   }catch{row.reason='unavailable'}
 }
 const valid=rows.filter(x=>x.counts);
 const popular=[...valid].filter(x=>x.counts.current>0).sort((a,b)=>b.counts.current-a.counts.current||a.topic.localeCompare(b.topic));
 const rising=[...valid].filter(x=>x.counts.delta>0).sort((a,b)=>b.counts.delta-a.counts.delta||b.counts.current-a.counts.current);
 return {schemaVersion:1,scope:'pt.wikipedia.org user views only',checkedAt:new Date(now).toISOString(),days,rows,
  popular:popular.slice(0,3).map(x=>x.topic),rising:rising.slice(0,3).map(x=>x.topic)};
}
export function renderSurvey({days,rows,popular,rising}){
 const format=d=>d.slice(6)+'/'+d.slice(4,6)+'/'+d.slice(0,4);
 const eligible=rows.filter(x=>x.counts).length;
 const lines=['## Futebolando · interesse em temas de futebol','',
  'Visualizações de artigos na Wikipédia em português, conforme a [API de métricas da Wikimedia](https://doc.wikimedia.org/generated-data-platform/aqs/analytics-api/). Cada link abaixo abre os dados de origem.',
  'A amostra serve para sugerir pautas. Não mede acessos ao Futebolando, receita ou intenção de compra. Os dias usam UTC e há dois dias de defasagem.','',
  'Período de '+format(days[7])+' a '+format(days[13])+' comparado com '+format(days[0])+' a '+format(days[6])+'. Séries completas em '+eligible+' de '+rows.length+' temas.','',
  '**Maior volume** · '+(popular.join(' · ')||'sem dados suficientes'),
  '**Maior aumento absoluto** · '+(rising.join(' · ')||(eligible?'nenhum aumento observado':'sem dados suficientes')),'',
  '| Tema | 7 dias anteriores | 7 dias recentes | Diferença | Variação |','|---|---:|---:|---:|---:|'];
 for(const r of rows){
  const c=r.counts;
  lines.push('| ['+r.topic+']('+r.url+') | '+(c?[c.previous,c.current,c.delta,c.percent===null?'sem base':String(c.percent).replace('.',',')+'%'].join(' | '):'— | — | — | '+r.reason)+' |');
 }
 lines.push('','Confirmar a atualidade nas fontes oficiais e procurar lacunas no catálogo antes de escrever. As séries ausentes ficam fora da comparação.','');
 return lines.join('\n');
}
