'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:8765/';
async function loaded(page){await page.waitForFunction(()=>typeof state!=='undefined'&&!!state&&typeof courses!=='undefined'&&courses.length===318,{},{timeout:20000});}
async function run(browser,device){
 const context=await browser.newContext({viewport:device.viewport,hasTouch:true,isMobile:true,locale:'fr-FR'});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 try{
  await page.goto(base);await loaded(page);
  await page.locator('nav [data-route="settings"]').click();
  await page.getByRole('button',{name:'Recommencer depuis le début'}).waitFor();
  await page.evaluate(()=>{
   const s=study(),f=free();f.language='fr';state.voice.settings.frRate=.83;
   const b=ItaliaFree.build(s,studyDay(),courses,'new');if(!b)throw Error('No lesson available');
   s.active=b;if(!save())throw Error('Initial save failed');
   localStorage.setItem(KEY+':pilot23:v1',JSON.stringify(ItaliaPilotCore.fresh()));
   localStorage.setItem(KEY+':adaptive24:v1',JSON.stringify(ItaliaAdaptive.fresh()));
  });
  const old=await page.evaluate(()=>({key:KEY,pilot:localStorage.getItem(KEY+':pilot23:v1'),adapt:localStorage.getItem(KEY+':adaptive24:v1')}));
  await Promise.all([page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),page.getByRole('button',{name:'Recommencer depuis le début'}).click()]);
  await loaded(page);
  const fresh=await page.evaluate(oldKey=>({id:localProfileScope.active,key:KEY,active:state.study.active,completed:ItaliaFree.completionIndex(state.study).size,next:ItaliaFree.nextLesson(state.study,courses)?.id,rate:state.voice.settings.frRate,language:free().language,pilot:localStorage.getItem(KEY+':pilot23:v1'),adapt:localStorage.getItem(KEY+':adaptive24:v1'),old:JSON.parse(localStorage.getItem(oldKey)),oldPilot:localStorage.getItem(oldKey+':pilot23:v1'),oldAdapt:localStorage.getItem(oldKey+':adaptive24:v1')}),old.key);
  assert.notEqual(fresh.id,'legacy');assert.notEqual(fresh.key,old.key);
  assert.equal(fresh.active,null);assert.equal(fresh.completed,0);assert.equal(fresh.next,'A1-001');assert.equal(fresh.rate,.83);assert.equal(fresh.language,'fr');assert.equal(fresh.pilot,null);assert.equal(fresh.adapt,null);
  assert.ok(fresh.old.study.active);assert.equal(fresh.oldPilot,old.pilot);assert.equal(fresh.oldAdapt,old.adapt);
  await page.locator('nav [data-route="settings"]').click();
  await page.locator('#local-profile-choice').selectOption('legacy');
  await Promise.all([page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),page.getByRole('button',{name:'Reprendre le parcours sélectionné'}).click()]);
  await loaded(page);
  const restored=await page.evaluate(()=>({key:KEY,active:state.study.active?.lessonId,pilot:localStorage.getItem(KEY+':pilot23:v1'),adapt:localStorage.getItem(KEY+':adaptive24:v1')}));
  assert.equal(restored.key,old.key);assert.equal(restored.active,'A1-001');assert.equal(restored.pilot,old.pilot);assert.equal(restored.adapt,old.adapt);
  assert.deepEqual(errors,[]);
  console.log('PASS '+device.name+' : redémarrage A1-001, réglages conservés, ancien parcours restauré');
 }finally{await context.close();}
}
(async()=>{const browser=await chromium.launch();try{await run(browser,{name:'Chromium téléphone tactile émulé',viewport:{width:393,height:873}});await run(browser,{name:'Chromium tablette tactile émulée',viewport:{width:1024,height:768}});}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
