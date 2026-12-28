import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advertisingSurface,planSideRails,readiness,validateAdvertising,hasUnapprovedAdCode,RAIL_LAYOUT} from '../scripts/advertising-readiness.mjs';
import {crawlerRules,defaultChecks,feedArticles,SITE_ORIGIN} from '../scripts/site-health.mjs';
const config=()=>JSON.parse(readFileSync(new URL('../config/advertising-readiness.json',import.meta.url),'utf8'));
const context={policy:{editorialPublished:false,indexing:false,monetization:false},operator:null,publication:{mode:'preview',launchAuthorization:null,indexingAuthorization:null}};
test('only authorized releases advertise their sitemap and check both feeds',()=>{
  assert.equal(crawlerRules(false),'User-agent: *\nAllow: /ads.txt');
  assert.equal(crawlerRules(true),crawlerRules(false)+'\n\nSitemap: '+SITE_ORIGIN+'/futebolando/sitemap.xml\nSitemap: '+SITE_ORIGIN+'/util/sitemap.xml\nSitemap: '+SITE_ORIGIN+'/sitemap.xml');
  const xmlPaths=indexing=>defaultChecks({indexing}).filter(x=>x.path.endsWith('.xml')).map(x=>x.path);
  assert.deepEqual(xmlPaths(false),[]);
  assert.deepEqual(xmlPaths(true),['/sitemap.xml','/util/sitemap.xml','/futebolando/sitemap.xml','/futebolando/feed.xml','/futebolando/en/feed.xml']);
});
test('only follow unique local article links from the matching language feed',()=>{
  const feed=(locale,paths)=>'<rss version="2.0"><channel><language>'+locale+'</language>'+paths.map(x=>'<item><link>'+x+'</link></item>').join('')+'</channel></rss>';
  const pt='/futebolando/artigos/impedimento/',en='/futebolando/en/articles/offside/';
  assert.deepEqual(feedArticles(feed('pt-BR',[SITE_ORIGIN+pt]),'pt-BR'),[pt]);
  assert.deepEqual(feedArticles(feed('en',[SITE_ORIGIN+en]),'en'),[en]);
  assert.deepEqual(feedArticles(feed('en',[SITE_ORIGIN+en]),'pt-BR'),[]);
  for(const paths of [[],[SITE_ORIGIN+pt,SITE_ORIGIN+pt],[SITE_ORIGIN+en],['https://example.org'+pt],[SITE_ORIGIN+pt+'../'],[SITE_ORIGIN+pt+'?a'],[SITE_ORIGIN+'/futebolando/apoie/']]){
    assert.deepEqual(feedArticles(feed('pt-BR',paths),'pt-BR'),[]);
  }
});
test('unconfirmed placements on the current domain stay blocked when ads.txt is authorized',()=>{
  const c=config();
  c.account={siteStatus:'needs-attention',adsTxtStatus:'authorized',autoAdsDisabled:null,checkedAt:'2026-12-27'};
  const result=readiness(c,context);
  assert.equal(result.enabled,false);
  assert.equal(result.checks.adsTxtAuthorized,true);
  assert.equal(result.checks.manualPlacementConfirmed,false);
  assert.ok(result.footballBlockers.includes('manualPlacementConfirmed'));
  assert.ok(result.footballBlockers.includes('accountReady'));
});
test('verified manual units are configuration only and portal checks stay separate',()=>{
  const c=config();
  c.account.autoAdsDisabled=true;
  const result=readiness(c,context);
  assert.equal(result.enabled,false);
  assert.equal(result.checks.manualPlacementConfirmed,true);
  assert.equal(result.checks.footballUnitsConfigured,true);
  assert.equal(result.dashboardObservation.checkedAt,c.account.checkedAt);
  assert.ok(!result.footballBlockers.includes('portalMotionReviewed'));
  assert.ok(result.blockers.includes('portalMotionReviewed'));
  assert.ok(result.footballBlockers.includes('editorialReleased'));
});
test('a completed onboarding checklist does not authorize ad serving or clear ads.txt',()=>{
  const c=config();
  c.account={siteStatus:'getting-ready',adsTxtStatus:'not-found',autoAdsDisabled:true,checkedAt:'2026-12-17'};
  const result=readiness(c,context);
  assert.equal(result.enabled,false);
  assert.ok(result.footballBlockers.includes('accountReady'));
  assert.ok(result.footballBlockers.includes('adsTxtAuthorized'));
  c.account.siteStatus='ready';
  const pendingFile=readiness(c,context);
  assert.ok(!pendingFile.footballBlockers.includes('accountReady'));
  assert.ok(pendingFile.footballBlockers.includes('adsTxtAuthorized'));
});
test('authorized ads.txt still requires site approval before serving',()=>{
  const c=config();
  c.account={siteStatus:'getting-ready',adsTxtStatus:'authorized',autoAdsDisabled:true,checkedAt:'2026-12-19'};
  const result=readiness(c,context);
  assert.equal(result.enabled,false);
  assert.ok(result.footballBlockers.includes('accountReady'));
  assert.ok(!result.footballBlockers.includes('adsTxtAuthorized'));
});
test('an unknown account and missing units remain blocked even when another project has IDs',()=>{
  const c=config();
  c.account={siteStatus:null,adsTxtStatus:null,autoAdsDisabled:null,checkedAt:null};
  c.units={'football-left':null,'football-right':null,'portal-left':'1234567890','portal-right':'9876543210'};
  const result=readiness(c,context);
  assert.ok(result.footballBlockers.includes('footballUnitsConfigured'));
  assert.ok(result.footballBlockers.includes('manualPlacementConfirmed'));
  assert.equal(result.checks.portalUnitsConfigured,true);
  c.units['football-left']=c.units['portal-left'];
  assert.throws(()=>validateAdvertising(c),/distinct/);
});
test('cannot activate by editing the layout-only configuration or policy flag',()=>{
  assert.throws(()=>validateAdvertising({...config(),mode:'live'}),/cannot serve live/);
  assert.throws(()=>readiness(config(),{...context,policy:{...context.policy,monetization:true}}),/not implemented/);
});
test('account observations require dates; reject bogus publisher and unit values',()=>{
  const c=config();c.account.siteStatus='ready';c.account.checkedAt=null;assert.throws(()=>validateAdvertising(c),/date/);
  c.account.checkedAt='2026-12-11';assert.doesNotThrow(()=>validateAdvertising(c));
  c.units['football-left']='fake';assert.throws(()=>validateAdvertising(c),/unit IDs/);
  assert.throws(()=>validateAdvertising({...config(),publisher:'pub-0000000000000000'}));
});
test('publication and approved dashboard do not imply privacy, hosting or consent approval',()=>{
  const c=config();c.account={siteStatus:'ready',adsTxtStatus:'authorized',autoAdsDisabled:true,checkedAt:'2026-12-11'};
  const result=readiness(c,{...context,policy:{editorialPublished:true,indexing:true,monetization:false},publication:{mode:'publication',launchAuthorization:{},indexingAuthorization:{}}});
  assert.equal(result.enabled,false);assert.equal(result.checks.accountReady,true);assert.ok(result.blockers.includes('hostingReviewed')&&result.blockers.includes('consentReviewed')&&result.blockers.includes('portalMotionReviewed'));
});
test('only portal home and football editorial home/articles are candidates',()=>{
  for(const route of ['/futebolando/','/futebolando/en/','/futebolando/artigos/impedimento/','/futebolando/en/articles/offside/'])assert.equal(advertisingSurface(route),'football');
  assert.equal(advertisingSurface('/'),'portal');
  for(const route of ['/projetos/jack-up/','/projetos/scratch/','/projetos/fernando/','/projetos/blogs/','/privacidade/','/futebolando/apoie/','/futebolando/en/transparency/','/futebolando/series/regras/','/404/','/unknown/'])assert.equal(advertisingSurface(route),null);
});
test('football rails fit only with adequate side clearance and keep content geometry',()=>{
  const p={surface:'football',viewportWidth:1920,viewportHeight:1000,contentLeft:340,contentRight:1580,contentTop:180};
  const slots=planSideRails(p);assert.equal(slots.length,2);
  assert.equal(p.contentLeft-(slots[0].x+slots[0].width),RAIL_LAYOUT.contentGap);
  assert.equal(slots[1].x-p.contentRight,RAIL_LAYOUT.contentGap);
  assert.deepEqual(planSideRails({...p,contentLeft:100,contentRight:1820}),[]);
  assert.deepEqual(planSideRails({...p,viewportWidth:390,contentLeft:20,contentRight:370}),[]);
});
test('portal geometry reserves the mascot envelope and bottom skate corridor',()=>{
  const p={surface:'portal',viewportWidth:2560,viewportHeight:1080,contentLeft:720,contentRight:1840,contentTop:100};
  const slots=planSideRails(p);assert.equal(slots.length,2);
  assert.ok(slots[0].x>=RAIL_LAYOUT.portalEdgeReserve);
  assert.ok(slots[1].x+slots[1].width<=p.viewportWidth-RAIL_LAYOUT.portalEdgeReserve);
  assert.ok(slots[0].y+slots[0].height<=p.viewportHeight-RAIL_LAYOUT.portalBottomReserve);
  assert.deepEqual(planSideRails({...p,viewportHeight:540}),[]);
  assert.deepEqual(planSideRails({...p,viewportWidth:1920,contentLeft:400,contentRight:1520}),[]);
  assert.deepEqual(planSideRails({...p,contentLeft:NaN}),[]);
});
test('production guard catches active scripts and mock slot leakage, but allows publisher metadata',()=>{
  for(const text of ['<script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js">','<ins class="adsbygoogle">','<iframe src="https://doubleclick.net">','<div data-ad-preview>','<ins data-ad-slot="1234567890">','gtag("config")'])assert.equal(hasUnapprovedAdCode(text),true);
  assert.equal(hasUnapprovedAdCode('<meta name="google-adsense-account" content="ca-pub-8963434395358915">'),false);
});
