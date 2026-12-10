import {readFileSync} from 'node:fs';
const lock=JSON.parse(readFileSync(new URL('../blog-engine.lock.json',import.meta.url),'utf8'));
for(const [key,repository] of [['core','Erick-Lamperouge/estrutura-dos-blogs'],['editorial','Erick-Lamperouge/futebolando']]){
  if(lock[key]?.repository!==repository||!(/^[a-f0-9]{40}$/).test(lock[key]?.commit??''))throw Error('Invalid immutable '+key+' pin');
  console.log(key+'_repository='+repository);
  console.log(key+'_ref='+lock[key].commit);
}
