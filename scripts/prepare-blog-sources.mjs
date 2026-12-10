import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const lock=JSON.parse(readFileSync(path.join(root,'blog-engine.lock.json'),'utf8'));
const git=(cwd,args)=>execFileSync('git',args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
for(const [key,repository,folder,scope] of [['core','Erick-Lamperouge/estrutura-dos-blogs','.blog-core-source','v2'],['editorial','Erick-Lamperouge/futebolando','.blog-editorial-source','editorial']]){
  const pin=lock[key];
  if(pin?.repository!==repository||!(/^[a-f0-9]{40}$/).test(pin.commit))throw Error('Invalid '+key+' pin');
  const dir=path.join(root,folder);
  if(!existsSync(dir)){
    git(root,['clone','--filter=blob:none','--no-checkout','https://github.com/'+repository+'.git',folder]);
    git(dir,['sparse-checkout','init','--cone']);git(dir,['sparse-checkout','set',scope]);
  }else{
    const actual=git(dir,['remote','get-url','origin']);
    if(actual!=='https://github.com/'+repository+'.git')throw Error('Unexpected origin in '+folder);
    if(git(dir,['status','--porcelain']))throw Error('Local changes in '+folder+'; preserve or commit them before preparing another pin');
  }
  try{git(dir,['cat-file','-e',pin.commit+'^{commit}']);}catch{git(dir,['fetch','--depth=1','origin',pin.commit]);}
  git(dir,['checkout','--detach',pin.commit]);
  if(git(dir,['rev-parse','HEAD'])!==pin.commit)throw Error('Checkout did not match '+key);
  console.log('Prepared '+key+' '+pin.commit.slice(0,12));
}
