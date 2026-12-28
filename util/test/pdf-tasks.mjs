import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Called inside the portal test's isolated browser. Its route handler blocks network writes.
export async function checkPdfTasks(p,origin,docx,scan){
  const catalog=JSON.parse(readFileSync('util/catalog.json','utf8'));
  const pdf=async width=>{
    const doc=await PDFLib.PDFDocument.create();
    doc.addPage([width,500]).drawText('Test');
    return {name:'page-'+width+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};
  };
  const a=await pdf(240),b=await pdf(340);
  const downloadBytes=async(ext)=>{
    await p.click('#go');
    const link=p.locator('#output a[download]');
    await link.waitFor();
    assert.ok((await link.getAttribute('download')).endsWith('.'+ext));
    assert.match(await link.getAttribute('href'),/^blob:/);
    const [download]=await Promise.all([p.waitForEvent('download'),link.click()]);
    return readFileSync(await download.path());
  };
  const run=async()=>{
    const bytes=await downloadBytes('pdf');
    const file=await PDFLib.PDFDocument.load(bytes);
    await p.click('.preview-toggle');
    await p.waitForSelector('#output canvas[aria-label]');
    return {bytes,file};
  };
  for(const [lang,prefix] of [['pt-BR','/util/'],['en','/util/en/']]){
    const route=key=>prefix+catalog[key][lang].slug+'/';
    await p.setViewportSize({width:lang==='en'?1280:320,height:850});
    const open=async key=>{
      await p.goto(origin+route(key));
      assert.equal(await p.locator('h1').innerText(),catalog[key][lang].title);
      assert.equal(await p.locator('#format,.modes').count(),0);
      assert.ok(await p.isHidden('#go'));
      assert.equal(await p.locator('.pdf-related a[href="'+route('converter')+'"]').count(),1);
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    };
    await open('wordpdf');
    await p.setInputFiles('#files',a);
    assert.ok(await p.isVisible('#failure'));
    // Rejecting a file must never emit a result. Only the two bundled examples remain.
    const sampleLanguage=lang==='en'?'en':'pt';
    const expectedSamples=['a','b'].map(id=>'/util/exemplos/'+sampleLanguage+'-cv-'+id+'.docx');
    assert.equal(await p.locator('#output a[download]').count(),0);
    assert.deepEqual(await p.locator('a[download]').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),expectedSamples);
    for(const href of expectedSamples){
      const [sample]=await Promise.all([p.waitForEvent('download'),p.click('.practice a[download][href="'+href+'"]')]);
      assert.deepEqual(readFileSync(await sample.path()),readFileSync('util/assets/'+href.slice('/util/'.length)));
    }
    await p.setInputFiles('#files',{name:'cv.docx',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',buffer:docx});
    assert.ok((await run()).file.getPageCount()>=1);
    await p.click('#work button[type=reset]');
    assert.ok(await p.isHidden('#answer'));
    assert.equal(await p.locator('#output a').count(),0);
    await p.click('#sample');
    assert.equal((await run()).file.getPageCount(),1);
    await open('juntarpdf');
    await p.setInputFiles('#files',a);
    assert.ok(await p.isDisabled('#go'));
    await p.setInputFiles('#files',b);
    await p.click('.pdf-item:first-of-type button:first-of-type');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    assert.deepEqual((await run()).file.getPages().map(x=>x.getWidth()),[340,240]);
    await p.locator('.pdf-item').last().locator('button').last().click();
    assert.ok(await p.isDisabled('#go'));
    assert.ok(await p.isHidden('#answer'));
    await p.setInputFiles('#files',Array(10).fill(a));
    assert.ok(await p.isVisible('#failure'));
    assert.equal(await p.locator('.pdf-item').count(),1);
    await open('comprimirpdf');
    await p.setInputFiles('#files',a);
    await p.click('#go');
    await p.locator('#failure').waitFor();
    assert.equal(await p.locator('#answer a[download]').count(),0);
    await p.setInputFiles('#files',{...a,buffer:scan});
    const balanced=await run();
    assert.ok(balanced.bytes.length<scan.length);
    assert.match(await p.locator('#output .explain').innerText(),/%/);
    await p.selectOption('#level','strong');
    assert.ok(await p.isHidden('#answer'));
    const strong=await run();
    assert.ok(strong.bytes.length<scan.length);
    assert.equal(strong.file.getPageCount(),1);
    await open('pdfword');
    const rejected=async()=>{
      await p.click('#go');
      await p.waitForFunction(()=>document.querySelector('#failure').textContent.trim().length>0);
      assert.equal(await p.locator('#output a[download]').count(),0);
    };
    await p.setInputFiles('#files',{...a,buffer:scan});
    await rejected();
    await p.setInputFiles('#files',a);
    const wordBytes=await downloadBytes('docx');
    assert.ok(wordBytes.includes(Buffer.from('word/document.xml')));
    assert.match(await p.innerText('.pdf-text'),/Test/);
    await p.setInputFiles('#files',{...b,buffer:Buffer.from('not a PDF')});
    await rejected();
    await open('jpgpdf');
    const photo=async (width,height,type)=>{
      const data=await p.evaluate(([w,h,mime])=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const ctx=c.getContext('2d'),pixels=ctx.createImageData(w,h);
        let seed=241;
        for(let i=0;i<pixels.data.length;i+=4){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          pixels.data[i]=seed>>>24;pixels.data[i+1]=seed>>>16&255;pixels.data[i+2]=seed>>>8&255;pixels.data[i+3]=255;
        }
        ctx.putImageData(pixels,0,0);
        return c.toDataURL('image/'+mime,.94).split(',')[1];
      },[width,height,type]);
      return {name:'image.'+type,mimeType:'image/'+type,buffer:Buffer.from(data,'base64')};
    };
    const landscape=await photo(720,480,'jpeg'),portrait=await photo(100,200,'png');
    await p.setInputFiles('#files',landscape);
    await p.setInputFiles('#files',portrait);
    await p.click('.pdf-item:first-of-type button:first-of-type');
    const album=(await run()).file;
    assert.deepEqual(album.getPages().map(pg=>pg.getWidth()>pg.getHeight()),[false,true]);
    await open('pdfjpg');
    await p.setInputFiles('#files',{...a,buffer:Buffer.from(await album.save())});
    await p.fill('#page-number','3');await rejected();
    await p.fill('#page-number','2');
    const jpg=await downloadBytes('jpg');
    assert.deepEqual([...jpg.subarray(0,3)],[255,216,255]);
    await p.waitForFunction(()=>document.querySelector('.pdf-sample')?.naturalWidth>0);
    assert.ok(await p.locator('.pdf-sample').evaluate(img=>img.naturalWidth>img.naturalHeight));
    await p.selectOption('#pages','all');
    assert.ok(await p.isHidden('#page-number')&&await p.isHidden('#answer'));
    const zip=await downloadBytes('zip');
    for(const name of ['page-001.jpg','page-002.jpg'])assert.ok(zip.includes(Buffer.from(name)));
    assert.equal(zip.readUInt16LE(zip.length-12),2);
    await open('comprimirimagem');
    await p.setInputFiles('#files',landscape);
    assert.ok((await downloadBytes('jpg')).length<landscape.buffer.length);
    await p.selectOption('#size-goal','100');
    assert.ok((await downloadBytes('jpg')).length<=100000);
    await p.selectOption('#size-goal','custom');
    await p.fill('#goal-kb','10');await rejected();
    await p.fill('#goal-kb','40');
    assert.ok((await downloadBytes('jpg')).length<=40000);
    await p.click('#work button[type=reset]');
    assert.ok(await p.isHidden('#goal-kb')&&await p.isHidden('#answer'));
    await p.setInputFiles('#files',await photo(240,160,'webp'));
    assert.ok((await downloadBytes('jpg')).length>100);
    await p.setInputFiles('#files',{...landscape,buffer:Buffer.from('wrong format')});
    await rejected();
    const tooLarge=Buffer.from(portrait.buffer.subarray(0,32));
    tooLarge.writeUInt32BE(17000,16);
    await p.setInputFiles('#files',{...portrait,buffer:tooLarge});
    await rejected();
    assert.match(await p.innerText('#failure'),/32 megapixels/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    console.log('PASS '+lang+' | seven file tools, previews, ordering, ZIP, compression limits and file checks');
  }
}
