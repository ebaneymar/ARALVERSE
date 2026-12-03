'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {_electron:electron}=require('./windows/node_modules/playwright');
(async()=>{
 const stage=path.resolve(process.argv[2]),temporary=fs.mkdtempSync(path.join(os.tmpdir(),'aral-pet-native-')),folder=path.join(temporary,'ARALVERSE');let running;
 try{
  fs.cpSync(path.join(stage,'dist/win-unpacked'),folder,{recursive:true});
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  running=await electron.launch({executablePath:path.join(folder,'ARALVERSE.exe'),env,timeout:90000});
  const page=await running.firstWindow();await page.waitForFunction(()=>window.AVActivation1581?.getStatus().canPlay,null,{timeout:60000});
  await page.evaluate(()=>{
   ARAL_STORAGE.setItem('mqCurriculumSelectionV190',JSON.stringify({term:'2',subject:'math',topic:'m2_subtraction'}));
   const api=AVQuestionEditor1551;api.importQuestions(api.currentSelection(),[{rowNumber:2,fields:{prompt:'Native feeding question: 7 - 2 = ?',choices:['5','4','6'],correct:0,context:''}}]);
   return launchGame('petFeeding');
  });
  await page.waitForFunction(()=>document.getElementById('gameFrame').contentWindow?.AVPetFeeding1582);
  const frame=page.frames().find(f=>f.parentFrame());await frame.evaluate(()=>AVSinglePlayerQuestions1582.setSource('edited'));
  await frame.locator('#petStart').click();await frame.waitForSelector('body[data-phase=question]');
  assert.equal(await frame.locator('#petQuestion').textContent(),'Native feeding question: 7 - 2 = ?');
  const answerIndex=await frame.locator('#petAnswers button').evaluateAll(buttons=>buttons.findIndex(button=>button.dataset.choice==='5'));
  await frame.locator('#petQuestion').click();await page.keyboard.press('abc'[answerIndex]);
  await frame.waitForFunction(()=>AVPetFeeding1582.getState().feeds===1);
  assert.equal(await frame.locator('#petHungerText').textContent(),'80 / 100');
  assert.ok(await frame.locator('#petHeroImage').evaluate(image=>image.complete&&image.naturalHeight>image.naturalWidth));
  assert.ok(await frame.locator('#petFoodBowl img').evaluate(image=>image.complete&&image.naturalWidth>0));
  await frame.locator('#petFonts').click();await frame.locator('#petFont-family').selectOption('century');
  await frame.locator('#petFont-question').fill('42');await frame.locator('#petFontSave').click();
  await frame.locator('#petFontDialog').waitFor({state:'hidden'});
  await frame.locator('#petQuestion').click();await page.keyboard.press('Enter');
  assert.equal(await frame.evaluate(()=>AVPetFeeding1582.getState().phase),'question','Enter advances in the real Windows app');
  const questionBefore=await frame.locator('#petQuestionArea').boundingBox(),backgroundBefore=await frame.locator('#petArena').boundingBox();
  await page.locator('#avleLauncher1580').click();await frame.locator('.avle-toolbar select').selectOption('#petArena');
  const backgroundHeight=frame.locator('[data-field=h]');await backgroundHeight.fill(String(Math.round(backgroundBefore.height+30)));await backgroundHeight.press('Tab');
  assert.ok(Math.abs((await frame.locator('#petQuestionArea').boundingBox()).y-questionBefore.y)<2,'Resizing the background does not move the question panel in the Windows app');
  await frame.locator('[data-action=save]').click();
  await page.locator('#avleLauncher1580').click();await frame.locator('[data-action=pick]').click();
  const bowl=await frame.locator('#petFoodBowl').boundingBox();await page.mouse.click(bowl.x+bowl.width/2,bowl.y+bowl.height/2);
  assert.equal(await frame.locator('.avle-toolbar select').inputValue(),'#petFoodBowl','Pick object selects the food bowl in the real Windows app');
  await frame.locator('[data-action=hide]').click();await frame.locator('[data-action=save]').click();
  assert.equal(await frame.locator('#petFoodBowl').isVisible(),false,'Hide object works in the real Windows app');
  const batch=await page.evaluate(()=>{
   const api=AVQuestionEditor1551,lesson=api.currentSelection();
   api.importQuestions(lesson,[1,2].map(i=>({rowNumber:i+1,fields:{prompt:'Native bulk deletion '+i,choices:['5','4','6'],correct:0,context:''}})));
   const ids=api.allRows(lesson).filter(row=>row.kind==='manual'&&row.data.prompt.startsWith('Native bulk deletion')).map(row=>row.id);
   return api.deleteQuestions(lesson,ids);
  });
  assert.equal(batch.deleted,2,'A batch deletes imported questions through the Windows storage bridge');
  await page.evaluate(()=>{
   const api=AVQuestionEditor1551,lesson=api.currentSelection();
   api.importQuestions(lesson,[1,2].map(i=>({rowNumber:i+1,fields:{prompt:'Native ordered question '+i,choices:['5','4','6'],correct:0,context:'',hint:'Bumilang nang paatras.'}})));
   const last=api.allRows(lesson).find(row=>row.data.prompt==='Native ordered question 2');
   api.moveQuestion(lesson,last.id,-1);api.moveQuestion(lesson,last.id,-1);
  });
  await frame.locator('#petHome').click();await frame.locator('#petHints').check();await frame.locator('#petStart').click();
  assert.equal(await frame.locator('#petQuestion').textContent(),'Native ordered question 2','A new Windows activity starts from the saved first question');
  await page.locator('[data-projector-toggle]').click();
  assert.equal(await frame.locator('#petFonts').isVisible(),false);
  await frame.locator('#petAnswers [data-choice="4"]').click();
  assert.equal(await frame.locator('#petFeedback').textContent(),'Pahiwatig: Bumilang nang paatras.');
  assert.equal(await frame.locator('#petAnswers .correct').count(),0);
  await frame.locator('#petNext').click();
  for(let feed=1;feed<=5;feed++){
    await frame.locator('#petAnswers [data-choice="5"]').click();
    await frame.waitForFunction(count=>AVPetFeeding1582.getState().feeds===count,feed);
    if(feed<5)await frame.locator('#petNext').click();
  }
  assert.equal(await frame.locator('#petSceneCanvas').getAttribute('data-celebration'),'puppy');
  await frame.locator('#petReview').click();
  assert.equal(await frame.locator('#petReviewPrompt').textContent(),'Native ordered question 2');
  assert.equal(await frame.locator('#petReviewAnswer').isVisible(),false);
  await frame.locator('#petReviewReveal').click();assert.ok(await frame.locator('#petReviewAnswer').isVisible());
  await frame.locator('#petReviewClose').click();
  await page.evaluate(()=>mathAPangDesktop.saveNow());
  const saved=JSON.parse(fs.readFileSync(path.join(folder,'Data/ARALVERSE_Data.json'),'utf8'));
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avQuestionEditorV1')&&value.includes('Native feeding question')),'Imported questions reach the real desktop save file');
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avQuestionEditorV1')&&!value.includes('Native bulk deletion')),'Batch deletion reaches the real desktop save file while retaining the activity question');
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avQuestionEditorV1')&&JSON.parse(value).lessons['2|math|m2_subtraction'].manual[0].data.prompt==='Native ordered question 2'),'Question order reaches the real desktop save file');
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avPetFeedingFontsV1')&&JSON.parse(value).question===42),'Font preferences reach the real desktop save file');
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avManualLayouts1580')&&value.includes('#petArena')),'Independent object layouts reach the real desktop save file');
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avManualLayouts1580')&&JSON.parse(value)['petFeeding:petGame']?.items['#petFoodBowl']?.hidden===true),'Hidden object state reaches the real desktop save file');
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avClassroomProjector1593')&&value==='on'));
  assert.ok(Object.entries(saved.localStorage).some(([key,value])=>key.endsWith('avPetFeedingPreferencesV1')&&JSON.parse(value).hints===true));
  await page.locator('[data-projector-tools]').click();await frame.locator('#petHome').click();
  for(const [pet,food] of [['owl','pet-cricket-leaf-1594'],['carabao','pet-grass-1594']]){
    await frame.locator('.pet-choice[data-pet='+pet+']').click();await frame.locator('#petStart').click();
    assert.equal(await frame.locator('#petFoodBowl img').getAttribute('src'),'assets/'+food+'.webp');
    await frame.locator('#petFoodBowl img').evaluate(img=>img.decode());await frame.locator('#petHome').click();
  }
  await page.locator('[data-projector-toggle]').click();
  await require('./test_tournament_faces.cjs').verifyTournament(page);
  await require('./test_tournament_combat.cjs').verifyFighters(page,true);
  await page.evaluate(()=>launchGame('bayanihanBoss'));
  await require('./test_bayanihan_boss.cjs').verifyAnimatedEncounter(page,2);
  await running.close();running=null;
  console.log('PASS: real Windows EXE opens, feeds/grows, uses saved question order, layouts, fonts and bulk deletion, shows projector and clues, celebrates, reviews, persists teacher preferences and plays the animated school boss encounter.');
 }finally{
  if(running)await running.close().catch(()=>{});
  // Windows may retain a short-lived handle after Electron has exited.
  // Cleanup must not replace the result of the actual application assertions.
  try{fs.rmSync(temporary,{recursive:true,force:true,maxRetries:10,retryDelay:150})}
  catch(error){if(['EPERM','EBUSY','ENOTEMPTY'].includes(error.code))console.warn('Windows is still releasing the temporary test folder; runner cleanup will remove it.');else throw error}
 }
})().catch(error=>{console.error(error);process.exitCode=1});
