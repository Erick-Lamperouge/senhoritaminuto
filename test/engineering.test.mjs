import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {copy} from '../src/config/engineering-guides.mjs';
import {engineeringPages} from '../src/config/engineering.mjs';
import {portalSitemap} from '../src/config/portal-seo.mjs';
import {availableBlogs} from '../src/config/blog-catalog.mjs';
test('Engineering has distinct Portuguese and English guides and real reciprocal links',()=>{
  const sitemap=portalSitemap();
  const entry=availableBlogs.find(blog=>blog.id==='engenharia');
  assert.equal(entry.href,'/engenharia/');assert.equal(entry.englishHref,'/engenharia/en/');
  assert.equal(engineeringPages.length,8);
  assert.equal(new Set(engineeringPages.map(row=>row.path)).size,engineeringPages.length);
  for(const row of engineeringPages){
    const other=engineeringPages.find(s=>s.path===row.other);
    assert.equal(other.other,row.path);assert.equal(row.key,other.key);
    const guide=copy[row.lang][row.key];
    assert.notEqual(guide.title,copy[other.lang][row.key].title);
    assert.equal(sitemap.split('.br'+row.path+'</loc>').length,2);
    if(row.key!=='home'){
      assert.ok(guide.ask.length>50&&guide.parts.length>=3);
      assert.ok(guide.parts.every(([heading,...lines])=>heading&&lines.length>0));
    }
  }
});
test('Only the free samples and public worksheets ship with Engineering',()=>{
  const files=readdirSync('public/engenharia',{recursive:true}).map(p=>p.replaceAll('\\','/'));
  assert.deepEqual(files.filter(p=>p.endsWith('.pdf')).sort(),['amostra-o-que-ficou-de-fora.pdf','amostra-reforma-do-banheiro.pdf','en/renovation-checklist.pdf','ficha-de-reforma.pdf']);
  for(const [file,pages] of [['amostra-o-que-ficou-de-fora.pdf',6],['amostra-reforma-do-banheiro.pdf',8]]){
    const sample=readFileSync('public/engenharia/'+file).toString('latin1');
    assert.ok(sample.startsWith('%PDF-'));
    assert.equal((sample.match(/\/Type\s*\/Page\b/g)??[]).length,pages);
    assert.ok(sample.includes('/AcroForm')&&!sample.includes('/JavaScript'));
  }
  for(const name of ['capa-livro','capa-guia','capa-banheiro','capa-guia-banheiro']){
    const cover=readFileSync('public/engenharia/'+name+'.webp');
    assert.equal(cover.subarray(8,12).toString(),'WEBP');
  }
  for(const scene of ['casa','apartamento']){
    for(const size of ['', '-960']){
      const art=readFileSync('public/engenharia/projeto-'+scene+size+'.webp');
      assert.equal(art.subarray(8,12).toString(),'WEBP');
      assert.ok(art.length<(size?120000:350000));
    }
  }
  for(const path of ['ficha-de-reforma.pdf','en/renovation-checklist.pdf']){
    const pdf=readFileSync('public/engenharia/'+path);
    assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
    assert.ok(pdf.includes('/AcroForm')&&!pdf.includes('/JavaScript'));
  }
});
