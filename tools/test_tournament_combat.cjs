'use strict';
const assert = require('node:assert/strict'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const names = ['siklab','agos','bato','habagat','kidlat','alab','perlas','luntian','amihan','sinag','lakan','tala','bakun','mayari'];
const pupils = ['Juan','Maya','Leo','Lira'].map((name,i)=>({id:'elemental-'+i,name,image:''}));
const picked = ['kidlat','perlas','habagat','sinag'];
const normalSkills = ['dash','pulse','spiral','star'];
const snapshot = f => f.evaluate(()=>({side:turn,round,blue:active('blue').hp,red:active('red').hp}));
async function answer(f,yes) {
  const row = f.locator('#answers');
  const i = await row.evaluate((el,yes)=>[...el.children].findIndex(b=>(b.dataset.a===String(q.answer))===yes),yes);
  assert.ok(i>=0); await row.locator('button').nth(i).click();
}
async function frameFor(page) {
  await page.waitForFunction(()=>document.getElementById('gameFrame')?.contentWindow?.AVTournamentCombat &&
    document.getElementById('gameFrame')?.contentDocument?.readyState==='complete' &&
    !document.getElementById('gameFrame').hasAttribute('aria-busy'));
  return page.frames().find(f=>f.parentFrame());
}
async function checkTeamColors(f,team){
  const theme=await f.evaluate(()=>{
    const buttons=[...document.querySelectorAll('#answers .answer[data-a]')];
    return {panel:getComputedStyle(document.querySelector('#battle .qa')).backgroundImage,
      keys:buttons.map(b=>[getComputedStyle(b).webkitTextFillColor,getComputedStyle(b,'::before').backgroundImage])};
  });
  const red=team==='red';
  assert.ok(theme.panel.includes(red?'rgb(180, 29, 56)':'rgb(35, 39, 120)'),theme.panel);
  assert.equal(theme.keys.length,3);
  for(const [ink,arrow] of theme.keys){
    assert.equal(ink,red?'rgb(88, 14, 33)':'rgb(10, 19, 56)');
    assert.ok(arrow.includes(red?'rgb(223, 35, 62)':'rgb(30, 75, 175)'),arrow);
  }
}
async function checkArena(f) {
  const state=await f.evaluate(()=>{
    const box=selector=>document.querySelector(selector).getBoundingClientRect();
    const arena=box('#arena'), question=box('#question');
    const players=['blue','red'].map(side=>{
      const photo=box('#'+side+'Photo'), hp=box('#'+side+'Hp');
      return photo.height>=90 && photo.top>=arena.top-1 && photo.bottom<=arena.bottom+1 &&
        hp.height>0 && hp.top>=arena.top-1 && hp.bottom<=arena.bottom+1;
    });
    const buttons=[...document.querySelectorAll('#answers button')];
    const choices=buttons.length===3 && buttons.every(button=>{
      const r=button.getBoundingClientRect();
      return r.top>=question.bottom-1 && r.bottom<=innerHeight+1 &&
        button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    });
    return {height:arena.height, above:arena.bottom<=question.top+1, players, choices,
      font:parseFloat(getComputedStyle(document.getElementById('question')).fontSize)};
  });
  assert.ok(state.height>=220 && state.above, 'Schoolyard occupies space above the question: '+JSON.stringify(state));
  assert.ok(state.players.every(Boolean), 'Both fighters and HP bars are inside the schoolyard');
  assert.ok(state.choices, 'All three live answer buttons are visible and clickable');
  return state.font;
}
async function checkFullscreen(page,f) {
  // Fullscreen transitions can take longer than a live question on software-rendered CI.
  await f.evaluate(()=>stopTimer());
  const tools=page.locator('[data-projector-tools]');
  if(await tools.getAttribute('aria-expanded')!=='true')await tools.click();
  await f.locator('#fullBtn').click();
  const fullToggle=f.locator('[data-projector-toggle]');
  await fullToggle.waitFor();
  assert.equal(await fullToggle.getAttribute('aria-pressed'),'true');
  await fullToggle.click();assert.equal(await fullToggle.getAttribute('aria-pressed'),'false');
  await fullToggle.click();assert.equal(await fullToggle.getAttribute('aria-pressed'),'true');
  for(const side of ['blue','red'])assert.ok((await f.locator('#'+side+'Photo').boundingBox()).height>90);
  await f.locator('[data-projector-tools]').click();await f.locator('#fullBtn').click();
  await f.waitForFunction(()=>!document.fullscreenElement&&!window.frameElement.ownerDocument.fullscreenElement);
  await f.evaluate(()=>{if(!locked)startTimer();});
}
async function verifyVenuesAndSkills(f) {
  const result=await f.evaluate(async ids=>{
    const a=document.getElementById('arena'), savedRounds=tRounds, savedIndex=tCurrentRound;
    const venues=[];
    try {
      for(let count=2;count<=21;count++){
        tRounds=makeTournamentRounds(Array.from({length:count},(_,id)=>({id})));
        const stages=[];
        for(tCurrentRound=0;tCurrentRound<tRounds.length-1;tCurrentRound++){
          AVTournamentCombat.beginMatch('main');
          stages.push({id:a.dataset.venue,image:getComputedStyle(a).backgroundImage});
        }
        venues.push(stages);
      }
      AVTournamentCombat.beginMatch('bronze');
      if(a.dataset.venue!=='athletics-oval')throw Error('Bronze venue');
      for(const css of new Set(venues.flat().map(v=>v.image))){
        const pic=new Image();pic.src=css.match(/url\(["']?([^"')]+)/)[1];await pic.decode();
        if(pic.naturalWidth<700)throw Error('Venue failed to load '+pic.src);
      }
    } finally {tRounds=savedRounds;tCurrentRound=savedIndex;AVTournamentCombat.beginMatch('main');AVTournamentCombat.refreshHud();}
    const drawn=ids.map(id=>{
      const skill=AVTournamentFighters.signatureFor(id),canvas=document.createElement('canvas');canvas.width=380;canvas.height=155;
      const c=canvas.getContext('2d');AVTournamentSignatures.draw(c,id,.48,skill.hitAt,45,73,330,75,135,95,'#ffdf80');
      if(!c.getImageData(0,0,380,155).data.some((v,i)=>i%4===3&&v))throw Error('Empty signature '+id);
      return {name:skill.name,frame:canvas.toDataURL()};
    });
    return {venues:venues.map(s=>s.map(v=>v.id)),uniqueFrames:new Set(drawn.map(s=>s.frame)).size,names:drawn.map(s=>s.name)};
  },names);
  for(const stages of result.venues){
    assert.equal(new Set(stages).size,stages.length);
    assert.equal(stages.at(-1),'fiesta-stage');
    if(stages.length>1)assert.equal(stages.at(-2),'covered-court');
  }
  assert.equal(result.uniqueFrames,14);assert.equal(new Set(result.names).size,14);
}
async function verifyIdle(page,f,smoke) {
  const current=await snapshot(f);
  await f.waitForFunction(()=>['blue','red'].every(side=>{
    const img=document.getElementById(side+'Photo');
    return img.dataset.avArticulated === img.dataset.fighter && getComputedStyle(img).filter.includes('av-tournament-rig-');
  }));
  const boxes=await Promise.all(['blue','red'].map(side=>f.locator('#'+side+'Photo').boundingBox()));
  const before=(await page.screenshot({scale:'css'})).toString('base64');
  await page.waitForTimeout(380);
  const after=(await page.screenshot({scale:'css'})).toString('base64');
  const changes=await f.evaluate(async ({before,after,boxes})=>{
    async function pixels(encoded) {
      const im=new Image();im.src='data:image/png;base64,'+encoded;await im.decode();
      const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
      const ctx=c.getContext('2d');ctx.drawImage(im,0,0);return ctx.getImageData(0,0,c.width,c.height);
    }
    const [a,b]=await Promise.all([pixels(before),pixels(after)]);
    return boxes.map(box=>{
      const d=Math.min(box.width,box.height), x=box.x+(box.width-d)/2, y=box.y+box.height-d;
      function changed(top,bottom) {
        let total=0;
        for(let j=Math.ceil(y+d*top);j<Math.floor(y+d*bottom);j++)
          for(let i=Math.ceil(x+d*.21);i<Math.floor(x+d*.79);i++){
            const k=(j*a.width+i)*4;
            if(Math.max(...[0,1,2].map(ch=>Math.abs(a.data[k+ch]-b.data[k+ch])))>16)total++;
          }
        return total;
      }
      return {head:changed(.04,.28),cloth:changed(.36,.69),feet:changed(.945,.985),area:d*d};
    });
  },{before,after,boxes});
  for(const motion of changes){
    assert.ok(motion.head>motion.area*.0007 && motion.cloth>motion.area*.0007, 'Head and clothing visibly move: '+JSON.stringify(motion));
    assert.ok(motion.feet<=Math.max(5,motion.area*.0003), 'The boots remain planted: '+JSON.stringify(motion));
  }
  assert.deepEqual(await snapshot(f),current);
  assert.equal(await f.locator('#arena[data-skill],#arena img[data-pose]').count(),0);
  if(smoke)return;

  async function still(){
    return f.evaluate(async ()=>{
      const maps=[...document.querySelectorAll('filter[id^="av-tournament-rig-"] feImage[result=offsets]')];
      const state=maps.map(el=>el.getAttribute('href'));
      await new Promise(resolve=>setTimeout(resolve,240));
      return maps.length===2 && maps.every((el,i)=>el.getAttribute('href')===state[i]);
    });
  }
  await f.locator('#pauseBtn').click();await f.locator('#pause.show').waitFor();
  assert.ok(await still(),'Pause freezes the two current frames');await f.locator('#pauseBtn').click();
  await f.evaluate(()=>document.body.classList.add('avle-editing1580'));
  assert.ok(await still(),'Layout holds the current poses');await f.evaluate(()=>document.body.classList.remove('avle-editing1580'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await f.waitForFunction(()=>!document.querySelector('img[data-av-articulated]'));
  assert.ok(await still(),'Reduced motion keeps the original still illustrations');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await f.waitForFunction(()=>document.querySelectorAll('img[data-av-articulated]').length===2);
  await f.evaluate(()=>document.body.classList.add('fx-off'));
  await f.waitForFunction(()=>!document.querySelector('img[data-av-articulated]'));
  assert.ok(await still(),'The game effects toggle is respected');
  await f.evaluate(()=>document.body.classList.remove('fx-off'));
  await f.waitForFunction(()=>document.querySelectorAll('img[data-av-articulated]').length===2);
}
async function verifyFighters(page,smoke=false) {
  if (smoke) await page.evaluate(()=>launchGame('tournament'));
  let f=await frameFor(page);
  await f.evaluate(async people=>{
    await fetch('/api/roster/save',{method:'POST',body:JSON.stringify({roster:people})});
    await mqDiskLoadTournamentRoster();
  },pupils);
  const rosterSnapshot = () => f.evaluate(()=>roster.map(({id,name,image})=>({id,name,image})));
  const originalRoster = await rosterSnapshot();
  await f.evaluate(ids=>{
    const data=loadStudentRewards();
    ids.forEach((id,i)=>{data[id]={wins:[4,19,30,50][i],medals:0,crowns:i};});
    saveStudentRewards(data);
  },pupils.map(p=>p.id));
  const card=i=>f.locator('.t-player-card[data-student-id="elemental-'+i+'"]');
  const open=i=>card(i).getByRole('button',{name:/Pumili ng fighter/}).click();
  const gallery=()=>f.locator('#avTournamentFighters');
  assert.equal(await f.locator('#avGraphics').inputValue(),'balanced');
  if(!smoke){
    for(const preset of ['low','high','balanced']){
      await f.locator('#avGraphics').selectOption(preset);
      assert.equal(await f.evaluate(()=>ARAL_STORAGE.getItem('avTournamentGraphics200')),preset);
      assert.equal(await f.locator('html').getAttribute('data-graphics'),preset);
    }
  }
  await open(0);
  assert.equal(await gallery().locator('.av-levels [data-state=current]').textContent(),'✦Beginner · 0');
  assert.equal(await gallery().locator('.av-levels div').count(),6);
  assert.deepEqual(await gallery().locator('[data-fighter]').evaluateAll(rows=>rows.map(b=>b.dataset.fighter)),names);
  assert.deepEqual(await gallery().locator('section').evaluateAll(groups=>groups.map(g=>g.querySelectorAll('button:enabled').length)),[5,5]);
  const sheets=await gallery().locator('img').evaluateAll(async images=>Promise.all(images.map(async im=>{
    return Promise.all(['idle','cast','guard'].map(async pose=>{
      const pic=new Image();pic.src=im.src.replace('-idle.webp','-'+pose+'.webp');await pic.decode();return [pic.naturalWidth,pic.naturalHeight];
    }));
  })));
  assert.ok(sheets.flat().every(([w,h])=>w===h&&h>=360));
  if(process.env.ARALVERSE_FIGHTER_SHOTS)await page.screenshot({path:process.env.ARALVERSE_FIGHTER_SHOTS+'-gallery.png'});
  for (let i=0;i<4;i++) {
    if(i)await open(i);
    if(!smoke){
      const champions=gallery().locator('.av-crown-group');
      await gallery().locator('.av-champions').click();
      assert.equal(await champions.locator('button:enabled').count(),[0,2,2,4][i]);
      if(!i){
        await f.evaluate(()=>{
          const api=AVTournamentFighters,player=roster[0],key=api.storageKey(player.id);
          ARAL_STORAGE.setItem(key,'lakan');
          if(api.fighterFor(player,{},null).crowns)throw Error('Invalid champion selection');
          ARAL_STORAGE.removeItem(key);
        });
      }else{
        const champion=['','tala','lakan','mayari'][i];
        await champions.locator('[data-fighter="'+champion+'"]').click();
        await gallery().waitFor({state:'hidden'});await open(i);
        assert.equal(await champions.locator('[aria-pressed=true]').getAttribute('data-fighter'),champion);
      }
      await gallery().locator('.av-standard').click();
    }
    await gallery().locator('[data-fighter="'+picked[i]+'"]').click();await gallery().waitFor({state:'hidden'});
  }
  assert.deepEqual(await rosterSnapshot(),originalRoster);
  const projector=page.locator('[data-projector-toggle]');
  const wasOn=await projector.getAttribute('aria-pressed')==='true';
  if(!wasOn)await projector.click();
  if(!smoke){
    await page.evaluate(()=>launchGame('tournament'));f=await frameFor(page);
    for(let i=0;i<4;i++) {
      await open(i);
      assert.equal(await gallery().locator('[data-fighter][aria-pressed=true]').getAttribute('data-fighter'),picked[i]);
      await gallery().getByRole('button',{name:'Isara'}).click();
    }
  }
  for(let i=0;i<4;i++){await card(i).focus();await card(i).press('Enter');}
  await f.locator('#tShuffleBracket').uncheck();await f.locator('#tSeconds').selectOption('15');
  await f.locator('#tStartTournament').click();await f.locator('#tournamentBracket.active').waitFor();await f.locator('#tNextMatch').click();
  await f.locator('#battle.active[data-entrance=match]').waitFor();
  assert.equal(await f.evaluate(()=>locked&&timerInt===null),true);
  // Check the real hit target before the short entrance auto-advances, including on Windows.
  assert.equal(await f.locator('.av-entrance button').evaluate(button=>{
    const box=button.getBoundingClientRect();
    return document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)===button;
  }),true,'Laktawan is above both HP bars');
  assert.match(await f.locator('.av-duel-name.blue').textContent(),/Juan.*Rank #.*0 championships/);
  assert.match(await f.locator('.av-duel-name.red').textContent(),/Master.*Maya/);
  if(process.env.ARALVERSE_FIGHTER_SHOTS){
    await page.waitForTimeout(2020);
    await page.screenshot({path:process.env.ARALVERSE_FIGHTER_SHOTS+'-entrance.png'});
  }

  await f.locator('#battle.active #answers .answer').first().waitFor();
  for(const [side,i] of [['blue',0],['red',1]]) {
    const actor=f.locator('#'+side+'Photo');
    assert.equal(await actor.getAttribute('data-player-id'),pupils[i].id);
    assert.equal(await actor.getAttribute('data-fighter'),picked[i]);
    await actor.evaluate(im=>im.decode());assert.match(await actor.getAttribute('alt'),new RegExp(pupils[i].name));
    assert.equal(await f.locator('#'+side+'Hp').evaluate(el=>el.parentElement.getAttribute('aria-valuenow')),'100');
  }
  assert.equal(await f.locator('#answers button:visible').count(),3);
  assert.equal(await f.locator('#arena').getAttribute('data-venue'),'covered-court');
  if(process.env.ARALVERSE_FIGHTER_SHOTS)await page.screenshot({path:process.env.ARALVERSE_FIGHTER_SHOTS+'-arena.png'});
  // Enter a live match with projector mode already on, including in the packaged Windows app.
  assert.equal(await f.locator('html').evaluate(el=>el.classList.contains('av-projector')),true);
  await checkTeamColors(f,'blue');
  const large=await checkArena(f);
  const layout=await f.evaluate(()=>{
    const arena=document.getElementById('arena'),button=document.querySelector('#answers button');
    return {ratio:arena.clientHeight/innerHeight,clock:arena.querySelector('.av-clock').textContent,
      portrait:arena.querySelector('.av-portrait').src,scenery:arena.querySelector('.av-vista canvas').width,
      ink:getComputedStyle(button).webkitTextFillColor};
  });
  assert.ok(layout.ratio>.49 && layout.scenery>300 && +layout.clock>0,JSON.stringify(layout));
  assert.match(layout.portrait,/kidlat-face/);
  assert.equal(layout.ink,'rgb(10, 19, 56)');
  if(!smoke){
    const original=page.viewportSize();
    for(const viewport of [{width:1917,height:997},{width:1280,height:720}]){
      await page.setViewportSize(viewport);await checkArena(f);
    }
    await page.setViewportSize(original);
    await projector.click();assert.ok(await checkArena(f)<large,'Projector enlarges the live question');
    await projector.click();await checkArena(f);
    await page.locator('[data-projector-tools]').click();
  }
  await verifyIdle(page,f,smoke);
  if(!smoke){
    await verifyVenuesAndSkills(f);
    for(const reason of ['wrong','timeout']){
      const before=await snapshot(f);
      if(reason==='wrong')await answer(f,false);else await f.evaluate(()=>{startAt-=maxSec*1000+200;});
      await f.locator('#battleMsg').filter({hasText:reason==='wrong'?'Mali.':'Oras na.'}).waitFor();
      assert.equal(await f.locator('.av-tourney-cue').isVisible(),false);
      assert.equal(await f.locator('#arena [data-pose]').count(),0);
      await f.waitForFunction(previous=>round===previous+1,before.round);
      const after=await snapshot(f), other=before.side==='blue'?'red':'blue';
      assert.equal(after[before.side],before[before.side]-(reason==='wrong'?12:0));assert.equal(after[other],before[other]);
      assert.notEqual(after.side,before.side);
      await checkTeamColors(f,after.side);
    }
  }
  await f.evaluate(smoke=>{
    const arena=document.getElementById('arena'), events=[];
    window.testTournamentCasts=events;
    new MutationObserver(()=>{
      if(!arena.dataset.skill){arena.dataset.testEnded=String(events.length);return;}
      const buttons=[...document.querySelectorAll('#answers button')];
      events.push({skill:arena.dataset.skill,buttons:buttons.map(b=>b.dataset.a),locked:buttons.every(b=>b.disabled),
        correct:buttons.find(b=>b.classList.contains('ok'))?.dataset.a===String(q.answer),
        damage:Number(document.getElementById('battleMsg').textContent.match(/(\d+) damage/)?.[1])});
      buttons.find(b=>b.classList.contains('ok'))?.click();
      if(!smoke && events.length===1) document.getElementById('pauseBtn').click();
    }).observe(arena,{attributes:true,attributeFilter:['data-skill']});
  },smoke);
  const moves=[], correct={blue:0,red:0}, spent={blue:false,red:false};
  let held=false, banked=null, actions=0;
  while(moves.length<16){
    const before=await snapshot(f),target=before.side==='blue'?'red':'blue';
    const original=await f.locator('#answers button').evaluateAll(buttons=>buttons.map(b=>b.dataset.a));
    await answer(f,true);
    ++correct[before.side];++actions;
    const earned=correct[before.side]===3, ultimate=earned||banked===before.side;
    if(earned){
      await f.locator('#arena[data-cinematic]').waitFor();
      assert.equal(await f.evaluate(()=>locked&&timerInt===null),true);
    }
    const ready=correct[before.side]>=2&&!spent[before.side];
    if(actions>1){
      const attack=f.locator('[data-mq-action="attack"]');
      await attack.waitFor();
      const signature=await f.locator('#'+before.side+'Photo').evaluate(img=>AVTournamentFighters.signatureFor(img.dataset.fighter).name);
      assert.equal((await attack.textContent()).includes(signature),ready||ultimate);
      assert.equal((await attack.textContent()).includes('Ultimate'),ultimate);
      if(ready&&!held&&!smoke){
        held=true;await f.locator('[data-mq-action="heal"]').click();
        await f.waitForFunction(previous=>round===previous+1,before.round);
        assert.equal(await f.locator('#'+before.side+'Side .av-team-label1567').getAttribute('data-charge'),'Handa!');
        continue;
      }
      if(earned&&spent[before.side]){
        banked=before.side;
        await f.locator('[data-mq-action="heal"]').click();
        await f.waitForFunction(previous=>round===previous+1,before.round);
        assert.equal(await f.locator('#'+banked+'Side .av-team-label1567').getAttribute('data-charge'),'Ultimate!');
        if(process.env.ARALVERSE_FIGHTER_SHOTS)await page.screenshot({path:process.env.ARALVERSE_FIGHTER_SHOTS+'-transformed.png'});
        continue;
      }
      if(banked===before.side)banked=null;
      await attack.click();
    }
    const count=moves.length+1;
    await f.waitForFunction(n=>window.testTournamentCasts.length===n,count);
    const event=await f.evaluate(()=>window.testTournamentCasts.at(-1));
    assert.deepEqual(event.buttons,original);assert.ok(event.locked&&event.correct&&event.damage>0);
    if(ultimate){
      assert.equal(event.skill,'ultimate-'+await f.locator('#'+before.side+'Photo').getAttribute('data-fighter'));
      assert.equal(await f.locator('#'+before.side+'Photo').getAttribute('data-ultimate'),'true');
    }else if(ready){
      assert.equal(event.skill,'signature-'+await f.locator('#'+before.side+'Photo').getAttribute('data-fighter'));
      assert.equal(await f.locator('#'+before.side+'Side .av-team-label1567').getAttribute('data-charge'),'Nagamit');
      spent[before.side]=true;
    }else assert.ok(normalSkills.includes(event.skill));
    moves.push(event.skill);
    if(count===1&&!smoke) {
      await f.locator('#pause.show').waitFor();const frozen=await snapshot(f);
      await page.waitForTimeout(320);assert.deepEqual(await snapshot(f),frozen);
      await f.locator('#pauseBtn').click();
    }
    await f.locator('#'+before.side+'Photo[data-pose=cast]').waitFor({state:'attached'});
    if(process.env.ARALVERSE_FIGHTER_SHOTS&&!moves.slice(0,-1).includes(event.skill)){
      await page.waitForTimeout(560);await page.screenshot({path:process.env.ARALVERSE_FIGHTER_SHOTS+'-'+event.skill+'.png'});
    }
    await f.locator('#arena[data-test-ended="'+count+'"]').waitFor({state:'attached'});
    const after=await snapshot(f);assert.equal(after[target],Math.max(0,before[target]-event.damage));assert.equal(after[before.side],before[before.side]);
    if(smoke)break;
    // Give the two fighters room to finish the four ordinary skills after the special attacks.
    if(moves.filter(s=>s.startsWith('ultimate-')).length===2 && ultimate){
      await f.evaluate(()=>{active('blue').hp=100;active('red').hp=100;update();});
    }
    if(after[target]===0) {
      await f.locator('#tournamentMatchResult.active').waitFor();
      assert.match(await f.locator('#mqMatchWinnerCard .mq-match-result-status').textContent(),/Na-unlock! (Elite|Legendary)/);
      await f.locator('#mqMatchContinue').click();await f.locator('#tournamentBracket.active').waitFor();
      const id=await f.evaluate(()=>tRounds[1][0]?.id);
      assert.equal(id,pupils[before.side==='blue'?0:1].id);
      assert.equal(await f.evaluate(id=>getStudentRewards(id).medals,id),1);
      break;
    }
  }
  if(!smoke){
    const normals=moves.filter(s=>normalSkills.includes(s));
    assert.deepEqual([...new Set(normals.slice(0,4))].sort(),normalSkills);
    assert.ok(normals.every((v,i)=>!i||v!==normals[i-1]));
    assert.deepEqual(spent,{blue:true,red:true});
    assert.equal(moves.filter(s=>s.startsWith('ultimate-')).length,2);
    await f.locator('#tNextMatch').click();await f.locator('#battle.active').waitFor();
    await f.locator('.av-entrance button').click();
    await f.waitForFunction(()=>!locked);
    assert.equal(await f.locator('#bluePhoto').getAttribute('data-level'),'Mythical');
    assert.equal(await f.locator('#redPhoto').getAttribute('data-level'),'Immortal');
    assert.equal(await f.locator('#arena [data-ultimate]').count(),0);
    assert.equal(await f.locator('#bluePhoto').getAttribute('data-fighter'),'habagat');
    assert.equal(await f.locator('#redPhoto').getAttribute('data-fighter'),'sinag');
  }
  await checkFullscreen(page,f);
  if(!smoke){
    const before=await snapshot(f),side=before.side,other=side==='blue'?'red':'blue';
    assert.equal(await f.locator('#'+side+'Side .av-team-label1567').getAttribute('data-charge'),'Skill 0/2');
    await f.evaluate(()=>{mqShieldActive[turn]=true;});await answer(f,false);
    await f.waitForFunction(()=>!locked);
    assert.equal((await snapshot(f)).side,side);assert.equal((await snapshot(f))[side],before[side]-12);
    await checkTeamColors(f,side);
    await f.evaluate(()=>{active(turn).hp=5;update();});
    await answer(f,false);
    await f.locator('#tournamentMatchResult.active').waitFor();
    assert.equal((await snapshot(f))[side],0);assert.equal((await snapshot(f))[other],before[other]);
    assert.equal(await f.evaluate(side=>getStudentRewards(active(side).id).medals,other),1);
  }
  if(!wasOn)await projector.click();
}
async function verifyChampionship(page){
  await page.evaluate(()=>launchGame('tournament'));
  const f=await frameFor(page);
  await f.evaluate(async students=>{
    await fetch('/api/roster/save',{method:'POST',body:JSON.stringify({roster:students})});
    await mqDiskLoadTournamentRoster();
    const stats=loadStudentRewards();
    for(const p of students)stats[p.id]={crowns:0,medals:0,wins:0};
    saveStudentRewards(stats);
  },pupils.slice(0,2));
  for(const p of pupils.slice(0,2)){
    const card=f.locator('.t-player-card[data-student-id="'+p.id+'"]');
    await card.focus();await card.press('Enter');
  }
  await f.locator('#tShuffleBracket').uncheck();
  await f.locator('#tStartTournament').click();
  await f.locator('#tournamentBracket.active').waitFor();
  await f.locator('#tNextMatch').click();
  for(const game of [1,2]){
    await f.locator('#battle.active[data-entrance=final]').waitFor();
    await f.locator('.av-entrance button').click();await f.waitForFunction(()=>!locked);
    // End both games in favour of one pupil, even when the finalists swap sides.
    await f.evaluate(id=>{
      active(active('blue').id===id?'red':'blue').hp=0;
      update();win();
    },pupils[0].id);
    await f.locator('#tournamentMatchResult.active').waitFor();
    assert.deepEqual(await f.evaluate(ids=>ids.map(id=>getStudentRewards(id).crowns),pupils.slice(0,2).map(p=>p.id)),[game-1,0]);
    if(game===1){
      assert.equal(await f.locator('.av-crown-reward').count(),0);
      await f.locator('#mqMatchContinue').click();
    }else{
      assert.match(await f.locator('.av-crown-reward').textContent(),/Lakan at Tala/);
    }
  }
}
module.exports={verifyFighters};
if(require.main===module)(async()=>{
  const {chromium}=require(process.env.ARALVERSE_PLAYWRIGHT||'playwright');
  const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],...(process.env.ARALVERSE_BROWSER?{executablePath:process.env.ARALVERSE_BROWSER}:{})});
  try{
    const page=await browser.newPage({viewport:{width:1366,height:768}});page.setDefaultTimeout(14000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{if(window===top)window.mathAPangDesktop={isDesktop:true,saveNow:async()=>({ok:true}),activation:{status:async()=>({state:'trial',canPlay:true,activated:false,remainingDays:7})},updater:{info:async()=>({version:'2.1.0',configured:false,config:{autoCheck:false}}),onProgress:()=>()=>{}}};});
    await page.goto(pathToFileURL(path.resolve(process.argv[2],'game.html')).href);
    await page.waitForFunction(()=>window.AVActivation1581?.getStatus().canPlay);
    await page.locator('#avPortalStart').click();await page.locator('#mqChangeCurriculumBtn').click();
    await page.locator('#mqCurriculumTerm').selectOption('2');await page.locator('#mqCurriculumSubject').selectOption('math');
    await page.locator('#mqCurriculumTopic').selectOption('m2_subtraction');await page.locator('#mqCurriculumContinue').click();
    await page.locator('#modeMenu .tournament-card').click();
    await verifyFighters(page);await verifyChampionship(page);assert.deepEqual(errors,[]);
    console.log('PASS: Entrances, milestone evolution, individual streak transformations and Tournament venues for 2–21 pupils, projector layout, fourteen unique signatures, per-player charge and banking, correct-only attacks, 12 HP per wrong answer, quiet timeouts, shield and knockout scoring.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
