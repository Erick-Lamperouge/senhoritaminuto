/** Internal readiness and geometry contract. There is deliberately no live ad renderer. */
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {crawlerRules} from './site-health.mjs';

export const EXPECTED_PUBLISHER='pub-8963434395358915';
export const UNIT_NAMES=Object.freeze(['football-left','football-right','portal-left','portal-right']);
const exactKeys=(object,keys)=>object&&typeof object==='object'&&!Array.isArray(object)&&Object.keys(object).sort().join('|')===[...keys].sort().join('|');
const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const reviewEvidence=value=>value===null||(exactKeys(value,['date','reference'])&&date(value.date)&&typeof value.reference==='string'&&value.reference.trim().length>0&&value.reference.length<=160&&!/[\r\n<>]/.test(value.reference));

export function validateAdvertising(config){
  assert.ok(exactKeys(config,['version','mode','provider','publisher','account','review','units']),'Unknown advertising fields');
  assert.equal(config.version,1);
  assert.equal(config.mode,'layout-review-only','This version cannot serve live ads');
  assert.equal(config.provider,'google-adsense');
  assert.equal(config.publisher,EXPECTED_PUBLISHER,'Publisher must match confirmed ads.txt');
  assert.ok(exactKeys(config.account,['siteStatus','adsTxtStatus','autoAdsDisabled','checkedAt']));
  const a=config.account;
  assert.ok([null,'requires-review','getting-ready','needs-attention','ready'].includes(a.siteStatus));
  assert.ok([null,'not-found','unauthorized','authorized','not-applicable'].includes(a.adsTxtStatus));
  assert.ok([null,false,true].includes(a.autoAdsDisabled));
  assert.ok(a.checkedAt===null||date(a.checkedAt));
  if(a.siteStatus!==null||a.adsTxtStatus!==null||a.autoAdsDisabled!==null)assert.ok(date(a.checkedAt),'Account observations require date and genuine dashboard evidence');
  assert.ok(exactKeys(config.review,['privacy','consent','hosting','portalMotion']));
  assert.ok(Object.values(config.review).every(reviewEvidence),'Reviews must have a dated, non-sensitive reference');
  assert.ok(exactKeys(config.units,UNIT_NAMES));
  assert.ok(Object.values(config.units).every(value=>value===null||typeof value==='string'&&/^\d{10}$/.test(value)),'Ad unit IDs must come from the account');
  const known=Object.values(config.units).filter(Boolean);
  assert.equal(new Set(known).size,known.length,'Separate ad units must have distinct IDs');
  return config;
}

export function readiness(config,{policy,operator,publication}){
  validateAdvertising(config);
  assert.equal(policy.monetization,false,'Advertising activation is not implemented in this version');
  const a=config.account,r=config.review;
  const checks={
    accountReady:a.siteStatus==='ready',
    adsTxtAuthorized:a.adsTxtStatus==='authorized'||a.adsTxtStatus==='not-applicable',
    manualPlacementConfirmed:a.autoAdsDisabled===true,
    privacyReviewed:r.privacy!==null,
    consentReviewed:r.consent!==null,
    hostingReviewed:r.hosting!==null,
    operatorConfirmed:operator!==null&&operator?.contactVerified===true,
    editorialReleased:policy.editorialPublished===true&&publication?.mode==='publication'&&publication.launchAuthorization!==null,
    indexingAuthorized:policy.indexing===true&&publication?.indexingAuthorization!==null,
    footballUnitsConfigured:UNIT_NAMES.slice(0,2).every(name=>config.units[name]!==null),
    portalUnitsConfigured:UNIT_NAMES.slice(2).every(name=>config.units[name]!==null),
    portalMotionReviewed:r.portalMotion!==null,
  };
  const blockers=Object.keys(checks).filter(key=>!checks[key]);
  return {mode:config.mode,enabled:false,checks,blockers,
    // Portal motion tests and separate portal units do not gate a football-only release.
    footballBlockers:blockers.filter(key=>!['portalMotionReviewed','portalUnitsConfigured'].includes(key)),
    dashboardObservation:{...a},notes:[
    'The publisher meta tag and ads.txt are verification signals, not AdSense approval.',
    'The current release contains no ad renderer or Google requests.',
    'Even if these records are later completed, a separately reviewed activation change is required.'
  ]};
}

/** Explicit allowlist; game pages, project subpages, support, transparency, series and errors are excluded. */
export function advertisingSurface(route){
  if(route==='/')return 'portal';
  if(route==='/futebolando/'||route==='/futebolando/en/'||/^\/futebolando\/(?:artigos|en\/articles)\/[a-z0-9-]+\/$/.test(route))return 'football';
  return null;
}

/** Non-sticky, document-positioned layout study. Never reduces the actual article width.
 * The portal reserve includes the edge lane and an extra speech/visitor envelope;
 * its static result is NOT a proof that moving mascots cannot collide with ads.
 */
export const RAIL_LAYOUT=Object.freeze({width:160,footballHeight:600,portalHeight:250,contentGap:48,outerGap:24,portalEdgeReserve:420,portalBottomReserve:240,minimumFootballWidth:1440,minimumPortalWidth:2400});
export function planSideRails({surface,viewportWidth,viewportHeight,contentLeft,contentRight,contentTop}){
  const p=RAIL_LAYOUT;
  if(!['football','portal'].includes(surface)||![viewportWidth,viewportHeight,contentLeft,contentRight,contentTop].every(Number.isFinite))return [];
  if(viewportWidth<=0||viewportHeight<=0||contentLeft<0||contentRight>viewportWidth||contentRight<=contentLeft||contentTop<0)return [];
  const portal=surface==='portal',width=p.width,height=portal?p.portalHeight:p.footballHeight;
  if(viewportWidth<(portal?p.minimumPortalWidth:p.minimumFootballWidth))return [];
  const inset=portal?p.portalEdgeReserve:p.outerGap;
  const left=contentLeft-p.contentGap-width,right=contentRight+p.contentGap;
  const top=Math.ceil(contentTop+32);
  if(left<inset||right+width>viewportWidth-inset)return [];
  if(portal&&top+height>viewportHeight-p.portalBottomReserve)return [];
  return [{id:surface+'-left',x:left,y:top,width,height},{id:surface+'-right',x:right,y:top,width,height}];
}

const read=(root,file)=>readFileSync(path.join(root,file),'utf8');
const json=(root,file)=>JSON.parse(read(root,file));
const walk=directory=>readdirSync(directory,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(directory,entry.name)):[path.join(directory,entry.name)]);
const networkMarkers=/adsbygoogle|googlesyndication\.com|doubleclick\.net|googleadservices\.com|googletagmanager\.com|google-analytics\.com|\b(?:gtag|fbq)\s*\(|\bdata-ad-preview\b|\bdata-ad-slot\s*=/i;
export function hasUnapprovedAdCode(text){return networkMarkers.test(text);}
export function checkAdvertisingBuild(root=process.cwd()){
  const config=validateAdvertising(json(root,'config/advertising-readiness.json'));
  const lock=json(root,'blog-engine.lock.json');
  const profile=json(root,'.blog-core-source/v2/config/futebolando-trust.json');
  const publication=json(root,'.blog-core-source/v2/content/publication.json');
  assert.equal(profile.services.ads,false,'Blog privacy notice must remain consistent with no advertising');
  assert.equal(json(root,'.blog-core-source/v2/config/futebolando.json').monetization.adsense.enabled,false);
  assert.equal(read(root,'dist/ads.txt').trim(),'google.com, '+config.publisher+', DIRECT, f08c47fec0942fa0');
  assert.equal(read(root,'dist/robots.txt').replaceAll('\r','').trim(),crawlerRules(lock.policy.indexing),'Review crawler rules before changing robots.txt');
  const relevant=walk(path.join(root,'dist')).filter(file=>/\.(?:html|js|mjs|css)$/i.test(file));
  const pages=relevant.filter(file=>file.endsWith('.html'));
  assert.ok(pages.length>0,'Missing integrated build');
  for(const file of relevant)assert.ok(!hasUnapprovedAdCode(readFileSync(file,'utf8')),'Unexpected advertising/tracking or test placeholder in '+path.relative(root,file));
  const meta='ca-'+config.publisher;
  for(const file of ['dist/index.html','dist/futebolando/index.html','dist/futebolando/en/index.html','dist/privacidade/index.html']){
    const html=read(root,file);assert.ok(html.includes('name="google-adsense-account"')&&html.includes(meta),file+': publisher meta tag');
  }
  const privacy=read(root,'dist/privacidade/index.html');
  assert.ok(privacy.includes('data-portal-privacy')&&!privacy.includes('id="mascotButton"')&&!privacy.includes('<iframe'));
  for(const file of ['dist/index.html','dist/projetos/blogs/index.html','dist/projetos/scratch/index.html','dist/projetos/jack-up/index.html','dist/projetos/fernando/index.html'])
    assert.ok(read(root,file).includes('href="/privacidade/"'),file+': privacy navigation missing');
  const report=readiness(config,{policy:lock.policy,operator:profile.operator,publication});
  return {...report,checkedAt:new Date().toISOString(),publisher:config.publisher,filesScanned:relevant.length,pagesScanned:pages.length,portalCommit:json(root,'dist/site-build.json').portalCommit};
}

if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  const result=checkAdvertisingBuild();
  mkdirSync('review-shots',{recursive:true});
  writeFileSync('review-shots/advertising-readiness.json',JSON.stringify(result,null,2)+'\n');
  console.log('PASS advertising guard: '+result.pagesScanned+' HTML pages, '+result.filesScanned+' HTML/CSS/JS files; zero active ads or preview placeholders; '+result.blockers.length+' activation gates pending');
}
