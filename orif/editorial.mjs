// Only the public byline belongs in the published edition.
export const author='Erick Lamperouge';
export const origin='https://senhoritaminuto.com.br';
export const editions=['pt-BR','en'];
export const home=lang=>lang==='en'?'/orif/en/':'/orif/';
export const about=lang=>home(lang)+(lang==='en'?'about/':'sobre/');
export const support=lang=>home(lang)+(lang==='en'?'support/':'apoie/');
export const pathFor=(lang,r)=>home(lang)+(lang==='en'?'reviews/':'resenhas/')+r.edicoes[lang].slug+'/';
const valid=(test,why)=>{if(!test)throw new Error('Orif • '+why)};
const plain=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=6000&&!/[\u0000-\u001f]/u.test(x);
const textList=v=>Array.isArray(v)&&v.length>0&&v.every(plain);
function fields(obj,names){
 valid(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>names.includes(k)),'Campo não previsto no formato público');
}
export function prepare(data,now=new Date().toISOString().slice(0,10)){
  fields(data,['indexar','resenhas']);
  valid(typeof data.indexar==='boolean'&&Array.isArray(data.resenhas),'Arquivo de resenhas inválido');
  const seen=new Set(),out=[];
  for(const r of data.resenhas){
    fields(r,['aprovada','ano','data','edicoes']);
    valid(r.aprovada===true,'Mantenha rascunhos fora do repositório público');
    valid(Number.isInteger(r.ano)&&r.ano>=1888&&r.ano<=Number(now.slice(0,4))+1,'Ano inválido');
    valid(/^\d{4}-\d\d-\d\d$/.test(r.data)&&Number.isFinite(Date.parse(r.data))&&new Date(r.data).toISOString().slice(0,10)===r.data&&r.data<=now,'Data de publicação inválida');
    fields(r.edicoes,editions);
    valid(r.edicoes['pt-BR'],'A primeira edição deve estar em português');
    for(const [lang,v] of Object.entries(r.edicoes)){
      fields(v,['slug','filme','titulo','chamada','texto','spoilers','eSe']);
      valid(plain(v.slug)&&v.slug.length<=96&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug),'URL inválida');
      valid(plain(v.filme)&&plain(v.titulo)&&plain(v.chamada)&&v.chamada.length<=420&&textList(v.texto),'Filme, título, chamada e texto obrigatórios');
      valid(v.spoilers===undefined||textList(v.spoilers),'Verifique o trecho com spoilers');
      valid(v.eSe===undefined||textList(v.eSe),'Verifique a hipótese final');
      const url=pathFor(lang,r);
      valid(!seen.has(url),'Resenha repetida');seen.add(url);
    }
    out.push(r);
  }
  valid(out.length||!data.indexar,'A capa vazia não entra nos buscadores');
  return out.sort((a,b)=>b.data.localeCompare(a.data));
}
export const forLanguage=(rows,lang)=>rows.filter(r=>r.edicoes[lang]);

