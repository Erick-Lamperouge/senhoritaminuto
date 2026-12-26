import {engineeringPages} from '../src/config/engineering.mjs';
import {readFileSync} from 'node:fs';
import {prepare,pathFor} from '../orif/editorial.mjs';
const read = path => JSON.parse(readFileSync(path,'utf8'));
export function buildTargets(){
  const targets = new Map();
  function add(url, key, type, problem, ideas) {
    if(!/^(portal|util|futebolando|orif)\.[a-z0-9-]{1,68}$/.test(key) || targets.has(url))
      throw new Error('Invalid or duplicate feedback page '+url);
    targets.set(url, {key, type, problem, ideas});
  }
  const generic = ['find','clarity','stuck','other'];
  const suggestions = ['feature','design','accessibility','other'];
  for (const name of ['home','blogs','scratch','fernando','jack-up','privacidade']) {
    const route=name==='home'?'/':name==='privacidade'?'/privacidade/':'/projetos/'+name+'/';
    add(route,'portal.'+name,'portal',generic,suggestions);
  }
  for (const {path,key} of engineeringPages)
    add(path,'portal.eng-'+key,key==='home'?'portal':'article',
      ['clarity','correction','stuck','other'],['topic','example','design','accessibility']);
  const tools=read('util/catalog.json');
  for(const [locale,base] of [['pt-BR','/util/'],['en','/util/en/']]){
    add(base, 'util.home','catalog',generic,suggestions);
    add(base+(locale==='en'?'support/':'apoie/'),'util.apoie','portal',generic,suggestions);
    for (const [key,tool] of Object.entries(tools)){
      const files=['converter','wordpdf','juntarpdf','comprimirpdf','pdfword','jpgpdf','pdfjpg','comprimirimagem','midia','foto','fundo','editar','heic','organizar','editor','ocr'].includes(key);
      add(base+tool[locale].slug+'/', 'util.'+key,'tool',
        files?['open','stuck','result','format','other']:['stuck','result','clarity','other'],
        ['feature','design','accessibility','example']);
    }
    const cinema = locale==='en'?'/orif/en/':'/orif/';
    for (const [key,part] of [['home',''],['support',locale==='en'?'support/':'apoie/'],['about',locale==='en'?'about/':'sobre/']])
      add(cinema+part, 'orif.'+key,'cinema',['clarity','correction','stuck','other'],['movie','topic','design','accessibility']);
  }
  for(const row of prepare(read('orif/resenhas.json'))){
    const key='orif.'+row.edicoes['pt-BR'].slug;
    for(const lang of Object.keys(row.edicoes))
      add(pathFor(lang,row),key,'cinema',['clarity','correction','stuck','other'],['movie','topic','design','accessibility']);
  }
  const inventory=read('.blog-core-source/v2/review-shots/seo-inventory.json');
  for(const {path,id,kind} of inventory.pages)
    add(path,'futebolando.'+id,kind==='article'?'article':'football',['clarity','correction','stuck','other'],['topic','example','design','accessibility']);
  return targets;
}
export function seed(targets){
  const lines = new Map();
  for(const {key,problem,ideas} of targets.values()){
    const choices = [...new Set(['ok',...problem,...ideas])];
    if(!choices.every(x=>/^[a-z]+$/.test(x)))throw new Error('Invalid choice');
    lines.set(key,"('"+key+"','{"+choices.join(',')+"}')");
  }
  return 'INSERT INTO feedback.pages (page, options) VALUES\n'+[...lines.values()].join(',\n')+
    '\nON CONFLICT (page) DO UPDATE SET options=excluded.options;\n';
}
if(process.argv.includes('--seed')) process.stdout.write(seed(buildTargets()));
