import {buildTargets} from './targets.mjs';

// Only the codes below can be sent for a completed file operation.
// They come from the conversion engine, never from filenames or form values.
export const formats = {
  'util.converter': [
    'docx-pdf','docx-txt','txt-pdf','txt-docx','xlsx-pdf','xlsx-csv','csv-xlsx','csv-pdf',
    'image-pdf','image-small','image-jpg','image-png','image-webp',
    'pdf-merge','pdf-docx','pdf-xlsx','pdf-csv','pdf-reduce','pdf-extract',
    'pdf-jpg','pdf-png','pdf-webp','pdf-jpgzip','pdf-pngzip','pdf-txt'
  ],
  'util.wordpdf':['docx-pdf'], 'util.juntarpdf':['pdf-merge'], 'util.comprimirpdf':['pdf-reduce'],
  'util.pdfword':['pdf-docx'], 'util.jpgpdf':['image-pdf'], 'util.pdfjpg':['pdf-jpg','pdf-jpgzip'],
  'util.comprimirimagem':['image-small'],
  'util.midia':['mp3','mp4','webm'], 'util.foto':['jpg','png','webp'],
  'util.fundo':['png'], 'util.editar':['pdf'], 'util.heic':['jpg','png'],
  'util.organizar':['pdf'], 'util.editor':['jpg','png'], 'util.ocr':['txt']
};

export function codes({key,type}){
  if(key==='portal.privacidade')return [];
  const id=key.replace('.', '.medir-');
  const rows=[[id,'open','abertura','']];
  if(type==='tool')rows.push([id,'feature','uso','']);
  for(const format of formats[key]||[])rows.push([id+'-'+format,'result','conclusao',format]);
  return rows;
}

export function audienceSeed(targets){
  const lines=new Set();
  for(const [route,target] of targets){
    const languages=target.key.startsWith('portal.')?['pt','en']:[route.includes('/en/')?'en':'pt'];
    for(const lang of languages)for(const [code,action,event,format] of codes(target)){
      const fields=[code,lang,action,target.key,event,format];
      if(!fields.every(x=>/^[a-z0-9.-]*$/.test(x)))throw Error('Invalid metric code');
      lines.add("('"+fields.join("','")+"')");
    }
  }
  return 'INSERT INTO audience.codes (code,language,action,page,event,format) VALUES\n'+
    [...lines].join(',\n')+'\nON CONFLICT (code,language,action) DO NOTHING;\n';
}
if(process.argv.includes('--audience-seed'))process.stdout.write(audienceSeed(buildTargets()));
