'use strict';
const assert = require('node:assert/strict'), path = require('node:path');
const {pathToFileURL} = require('node:url');
if(require.main===module)(async()=>{
  const {chromium}=require(process.env.ARALVERSE_PLAYWRIGHT||'playwright');
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.ARALVERSE_BROWSER?{executablePath:process.env.ARALVERSE_BROWSER}:{})});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});page.setDefaultTimeout(14000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{if(window===top)window.mathAPangDesktop={isDesktop:true,saveNow:async()=>({ok:true}),activation:{status:async()=>({state:'trial',canPlay:true,activated:false,remainingDays:7})},updater:{info:async()=>({version:'2.0.2',configured:false,config:{autoCheck:false}}),onProgress:()=>()=>{}}};});
    await page.goto(pathToFileURL(path.resolve(process.argv[2],'game.html')).href);
    await page.waitForFunction(()=>window.AVActivation1581?.getStatus().canPlay);
    await page.locator('#avPortalStart').click();await page.locator('#mqChangeCurriculumBtn').click();
    await page.locator('#mqCurriculumTerm').selectOption('2');await page.locator('#mqCurriculumSubject').selectOption('math');
    await page.locator('#mqCurriculumTopic').selectOption('m2_subtraction');await page.locator('#mqCurriculumContinue').click();
    const movies=[];
    page.on('request',req=>{if(req.url().endsWith('.mp4'))movies.push(req.url());});
    for(const mode of ['tournament','teamTournament','pve','petFeeding','pvp','boss','bayanihanBoss','progress','rankings','tournament']){
      movies.length=0;
      const result=await page.evaluate(async mode=>{
        const frame=document.getElementById('gameFrame');
        const start=performance.now();
        if(mode==='rankings')await launchGame('tournament','rankings');
        else await launchGame(mode);
        const id=String(frame.avLaunchId);
        const pageSize=frame.srcdoc.length;
        const screen=await new Promise((resolve,reject)=>{
          function check(){
            const doc=frame.contentDocument;
            if(performance.now()-start>15000)return reject(new Error('Launch timeout '+mode));
            if(getComputedStyle(frame).visibility==='hidden')return requestAnimationFrame(check);
            if(doc?.documentElement?.dataset.avLaunch!==id || doc.readyState!=='complete'){
              return reject(new Error('Premature frame display in '+mode));
            }
            resolve(doc.querySelector('.screen.active')?.id);
          }
          check();
        });
        const ms=Math.round(performance.now()-start);
        const doc=frame.contentDocument;
        await doc.fonts.ready;
        return {screen,ms,pageSize,legacy:!!doc.getElementById('goSetup'),
          missingFonts:[...doc.fonts].filter(f=>f.status==='error').map(f=>f.family)};
      },mode);
      console.log(mode,result.pageSize,'characters,',result.ms,'ms');
      assert.ok(result.pageSize<1500000,'Avoid embedding media in mode documents');
      assert.deepEqual(result.missingFonts,[]);
      if(mode==='tournament'){
        assert.equal(result.screen,'tournamentSetup');
        assert.equal(result.legacy,false);
        assert.deepEqual(movies,[],'Both Tournament videos must stay unloaded during setup');
      }
      if(mode==='rankings')assert.equal(result.screen,'rankingsPage');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: All modes launch directly, with the current styles and local fonts.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
