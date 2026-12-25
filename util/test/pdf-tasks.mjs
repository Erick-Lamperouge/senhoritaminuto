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
  const run=async()=>{
    await p.click('#go');
    const link=p.locator('#output a[download]');
    await link.waitFor();
    assert.match(await link.getAttribute('href'),/^blob:/);
    const [download]=await Promise.all([p.waitForEvent('download'),link.click()]);
    const bytes=readFileSync(await download.path());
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
    assert.equal(await p.locator('a[download]').count(),0);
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
    console.log('PASS '+lang+' | DOCX, preview, merge order, invalid and oversized batches, two compression levels');
  }
}
