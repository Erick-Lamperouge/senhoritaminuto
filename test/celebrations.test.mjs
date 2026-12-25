import test from 'node:test';
import assert from 'node:assert/strict';
import {celebrations, celebrationFor} from '../src/scripts/mascot/celebrations.js';
import {makeHat} from '../src/scripts/mascot/holiday-art.js';

test('only December 25 wears the Santa hat, including at both ends of the day', () => {
  for (let year=2000;year<=2199;year++) {
    assert.equal(celebrationFor(new Date(year,11,24,23,59,59,999)),null);
    assert.equal(celebrationFor(new Date(year,11,25,0,0,0)),'natal');
    assert.equal(celebrationFor(new Date(year,11,25,23,59,59,999)),'natal');
    assert.equal(celebrationFor(new Date(year,11,26,0,0,0)),null);
    assert.equal(celebrationFor(new Date(year,11,31,23,59,59)),'virada');
    assert.equal(celebrationFor(new Date(year+1,0,1)),'ano');
    assert.equal(celebrationFor(new Date(year+1,0,2)),null);
  }
});

test('every day in a full year matches the intended Brazilian calendar', () => {
  const days={
    101:'ano',214:'carnaval',215:'carnaval',216:'carnaval',217:'carnaval',
    308:'mulher',405:'pascoa',501:'trabalho',510:'maes',612:'namorados',
    623:'junina',624:'junina',713:'rock',720:'amigo',809:'pais',907:'brasil',
    1012:'criancas',1015:'professores',1031:'bruxas',1120:'consciencia',1225:'natal',1231:'virada',
  };
  assert.deepEqual(new Set(Object.values(days)), new Set(Object.keys(celebrations)));
  for(let i=1;i<=365;i++){
    const date=new Date(2026,0,i,12);
    assert.equal(celebrationFor(date), days[(date.getMonth()+1)*100+date.getDate()]??null, date.toString());
  }
});

test('Easter, Carnival and second Sundays follow their own year and local dates', () => {
  for(const [year,month,day] of [[2024,3,31],[2025,4,20],[2027,3,28],[2028,4,16],[2038,4,25],[2100,3,28]]){
    const at=offset=>celebrationFor(new Date(year,month-1,day+offset,12));
    assert.equal(at(0),'pascoa');
    assert.equal(at(-1),null);
    assert.equal(at(1),null);
    assert.equal(at(-51),null);
    for(let i=-50;i<=-47;i++)assert.equal(at(i),year===2038&&i===-48?'mulher':'carnaval');
    assert.equal(at(-46),null);
  }
  for(const [y,m,d,id] of [[2027,5,9,'maes'],[2027,8,8,'pais'],[2028,5,14,'maes'],[2028,8,13,'pais']]){
    const at=offset=>celebrationFor(new Date(y,m-1,d+offset));
    assert.equal(at(0),id);
    for(const offset of [-7,-1,1,7])assert.notEqual(at(offset),id);
  }
});

test('all 18 accessories have their own drawing, description and three different lines per language',()=>{
  const art=new Set(), lines=new Set();
  const doc={createElementNS(ns,tag){
    assert.equal(ns,'http://www.w3.org/2000/svg');
    assert.ok(['g','path'].includes(tag));
    return {paths:[],setAttribute(key,value){this[key]=value},append(path){this.paths.push(path)}};
  }};
  for(const [id,entry] of Object.entries(celebrations)){
    const hat=makeHat(doc,id);
    assert.ok(hat.paths.length>0);
    for(const path of hat.paths){
      assert.match(path.fill,/^#[a-f0-9]{6}$/i);
      assert.match(path.d,/^M[\d\sMmHhVvZz.\-]+$/);
    }
    art.add(JSON.stringify(hat.paths));
    for(const lang of ['pt','en']){
      const [description,...replies]=entry[lang];
      assert.ok(description.length>4);
      assert.equal(replies.length,3);
      for(const line of replies){
        assert.ok(line.length>0&&line.length<96,id+' '+lang);
        assert.ok(!lines.has(line),line);
        lines.add(line);
      }
    }
  }
  assert.equal(art.size,18);
  assert.equal(lines.size,108);
});
