'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

const encounters = [
  {name:'Basura Boy', move:'Buhawi ng Basura', counter:'Walis Ipoipo', count:17, hits:3},
  {name:'Bully Boy', move:'Suntok ng Panunukso', counter:'Kalasag ng Kabaitan', count:12, hits:2},
  {name:'Ingay Girl', move:'Sigaw-Sabog', counter:'Alon ng Katahimikan', count:3, hits:1}
];

async function verifyArenaView(frame) {
  const result = await frame.locator('#battleArena').evaluate(arena => {
    const box = arena.getBoundingClientRect(), canvas = arena.querySelector('canvas').getBoundingClientRect();
    const field = arena.querySelector('#fightField').getBoundingClientRect();
    const answers = arena.querySelector('#answers'), choices = [...answers.children];
    const inside = r => r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 &&
      r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    return {
      fills: [box,canvas].every(r => Math.abs(r.width-innerWidth) < 2 && Math.abs(r.height-innerHeight) < 2 && inside(r)),
      fighters: field.height > innerHeight * 0.49,
      question: inside(arena.querySelector('#questionPrompt').getBoundingClientRect()),
      choices: choices.length >= 2 && answers.scrollHeight <= answers.clientHeight + 2 &&
        choices.every(choice => inside(choice.getBoundingClientRect()))
    };
  });
  assert.deepEqual(result,{fills:true, fighters:true, question:true, choices:true});
}

async function verifyAnimatedEncounter(page, index) {
  const frame = page.frameLocator('#gameFrame');
  const el = id => frame.locator('#' + id);
  const spec = encounters[index];
  await el('bossChoices').locator('label').filter({hasText:spec.name}).click();
  await el('classSize').fill('21');
  await el('difficulty').selectOption('3');
  await frame.locator('#questionTools select').selectOption('builtin');
  await el('start').click();
  await frame.locator('#arenaCanvas.art-ready').waitFor();
  const hp = () => el('bossHp').evaluate(bar => bar.value);
  assert.equal(await hp(), 630);
  assert.equal(await el('battleTitle').innerText(), spec.name);
  assert.equal(await el('bossMove').textContent(), spec.move);
  assert.equal(await el('equippedSkill').innerText(), spec.counter);
  const firstPrompt = await el('questionPrompt').innerText();
  const originalChoices = await frame.locator('#answers .answer > span:nth-child(2)').allTextContents();
  await verifyArenaView(frame);
  if (index === 0) {
    const menu = el('arenaTools').locator('summary');
    await menu.click();
    await el('largerBoss').click();
    assert.equal(await el('bossScale').innerText(), '122%');
    await el('smallerBoss').click(); await el('smallerBoss').click();
    assert.equal(await el('bossScale').innerText(), '78%');
    assert.equal(await el('smallerBoss').isDisabled(), true);
    await el('largerBoss').click();
    await frame.getByRole('button', {name:/Alon ng Katahimikan/}).click();
    assert.equal(await el('equippedSkill').innerText(), 'Alon ng Katahimikan');
    await frame.getByRole('button', {name:/Walis Ipoipo/}).click();
    await el('focusArena').click();
    await frame.locator('#focusArena[aria-pressed="true"]').waitFor({state:'attached'});
    await verifyArenaView(frame);
    await menu.click();
    assert.equal(await frame.locator('[data-projector-controls-slot] [data-projector-toggle]').isVisible(),true);
    await el('focusArena').click();
    await frame.locator('#focusArena[aria-pressed="false"]').waitFor({state:'attached'});
  }

  // Use two frames of the actual rendered scene to catch any animation while pupils think.
  await el('fightField').evaluate(() => document.fonts.ready.then(() =>
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
  const still = await el('fightField').screenshot();
  await el('answers').locator('li').first().click();
  await page.keyboard.press('A');
  await el('replayFight').evaluate(button => button.click());
  await el('tally').evaluate(form => form.requestSubmit());
  await page.waitForTimeout(240);
  assert.ok(still.equals(await el('fightField').screenshot()), 'Both fighters wait for confirmed correct answers');
  assert.equal(await el('fightCue').isVisible(), false);
  assert.equal(await el('skipFight').isVisible(), false);
  assert.equal(await hp(),630);

  await el('reveal').click();
  const key = await frame.locator('#answers .is-key .letter').innerText();
  await el('correctCount').fill(String(spec.count));
  assert.equal(await el('fightCue').isVisible(), false);
  assert.equal(await el('skipFight').isVisible(), false);
  assert.equal(await hp(),630);
  await el('attack').click();
  assert.equal(await el('cueName').innerText(), spec.move);
  await el('tally').evaluate(form => form.requestSubmit());
  await verifyArenaView(frame);
  await el('cueName').filter({hasText:spec.counter}).waitFor();
  assert.equal(await frame.locator('#answers .is-key .letter').innerText(),key);
  assert.deepEqual(await frame.locator('#answers .answer > span:nth-child(2)').allTextContents(),originalChoices);
  const damage = spec.count * 10;
  const finalCue = spec.hits > 1 ? spec.hits+'-hit combo · '+damage+' damage' : damage+' damage';
  await el('cueName').filter({hasText:finalCue}).waitFor();
  await el('next').waitFor();
  assert.equal(await hp(),630-damage);
  assert.equal(await el('questionPrompt').innerText(),firstPrompt);
  assert.match(await el('feedback').innerText(),new RegExp(damage+' damage'));
  if (index === 0) {
    await el('replayFight').click();
    assert.equal(await el('cueName').innerText(), spec.move);
    assert.equal(await hp(),630-damage);
    await el('skipFight').click(); await el('next').click();
    assert.equal(await el('replayFight').isVisible(),false);
    await el('replayFight').evaluate(button => button.click());
    assert.equal(await el('fightCue').isVisible(),false);
    assert.equal(await el('reveal').isVisible(),true);
    assert.equal(await hp(),630-damage);
  }
}

module.exports = {verifyAnimatedEncounter};

if (require.main === module) (async () => {
  const {chromium} = require(process.env.ARALVERSE_PLAYWRIGHT || 'playwright');
  const browser = await chromium.launch({
    headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'],
    ...(process.env.ARALVERSE_BROWSER ? {executablePath: process.env.ARALVERSE_BROWSER} : {})
  });
  try {
    const page = await browser.newPage({viewport: {width: 1366, height: 768}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      if (window !== window.top) return;
      window.mathAPangDesktop = {
        isDesktop: true, saveNow: async () => ({ok: true}),
        activation: {status: async () => ({
          state: 'trial', canPlay: true, activated: false, remainingDays: 7,
          deviceCode: 'AV-00000000-00000000-00000000-00000000', trialEndsAt: Date.now() + 604800000
        })},
        updater: {info: async () => ({version: '1.5.100', configured: false, config: {autoCheck: false}}), onProgress: () => () => {}}
      };
    });
    const url = pathToFileURL(path.resolve(process.argv[2], 'game.html')).href;
    await page.goto(url);
    await page.waitForFunction(() => window.AVActivation1581?.getStatus().canPlay);
    await page.locator('#avPortalStart').click();
    await page.locator('#mqChangeCurriculumBtn').click();
    await page.locator('#mqCurriculumTerm').selectOption('2');
    await page.locator('#mqCurriculumSubject').selectOption('math');
    await page.locator('#mqCurriculumTopic').selectOption('m2_subtraction');
    await page.locator('#mqCurriculumContinue').click();
    const frame = page.frameLocator('#gameFrame');
    const modesButton = page.getByRole('button', {name: /GAME MODES/});
    async function openBoss() {
      await page.locator('#bayanihanBossMode').click();
      await frame.locator('#questionTools select').waitFor();
      assert.match(await page.locator('#modeLabel').innerText(), /BAYANIHAN BOSS/i);
    }
    const hp = () => frame.locator('#bossHp').evaluate(bar => bar.value);
    const size = frame.locator('#classSize'), count = frame.locator('#correctCount');
    const start = frame.locator('#start'), reveal = frame.locator('#reveal'), next = frame.locator('#next');
    await openBoss();
    await size.fill('0'); await start.click();
    assert.equal(await frame.locator('#setupError').isVisible(), true);
    await size.fill('4'); await start.click();
    assert.equal(await hp(), 200, 'Medium takes five whole-class hits');
    assert.ok(await frame.locator('#questionPrompt').innerText());
    assert.ok(await frame.locator('#answers li').count() >= 3);
    assert.equal(await frame.locator('#bossSprite').evaluate(image => image.complete && image.naturalWidth > 0), true);
    const projector = page.locator('[data-projector-toggle]');
    const fontSize = () => frame.locator('#questionPrompt').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
    const regular = await fontSize(); await projector.click();
    assert.ok(await fontSize() > regular, 'The actual projector control enlarges the projected question');
    await projector.click();
    await modesButton.click();

    const prompts = ['May 8 mangga. Ibinigay ang 3. Ilan ang natira?', 'May 9 na saging. Kinuha ang 2. Ilan ang natira?'];
    await page.evaluate(prompts => {
      const api = window.AVQuestionEditor1551;
      api.importQuestions(api.currentSelection(), prompts.map((prompt, i) => ({
        rowNumber: i + 2, fields: {prompt, choices: i ? ['5', '6', '7'] : ['4', '5', '6'], correct: i ? 2 : 1, context: i ? '9 − 2' : '8 − 3'}
      })));
    }, prompts);
    await openBoss();
    assert.equal(await size.inputValue(), '4', 'A returning teacher can reuse or change attendance');
    await frame.locator('#questionTools select').selectOption('edited');
    await frame.locator('#difficulty').selectOption('3');
    await start.click();
    assert.equal(await hp(), 120);
    for (const viewport of [{width:1842,height:920}, {width:1024,height:600}]) {
      await page.setViewportSize(viewport);
      await projector.click(); await verifyArenaView(frame);
      await projector.click(); await verifyArenaView(frame);
    }
    await page.setViewportSize({width:1366,height:768});
    for (const [index, correct] of [0, 1, 4, 4, 4].entries()) {
      assert.equal(await frame.locator('#questionPrompt').innerText(), prompts[index % 2], 'Imported questions follow the saved order');
      assert.deepEqual(await frame.locator('#answers .letter').allTextContents(), ['A', 'B', 'C']);
      assert.equal(await frame.locator('#answers .is-key').count(), 0);
      assert.equal(await count.isVisible(), false);
      const before = await hp();
      await frame.locator('#answers .answer').first().click(); await page.keyboard.press('B');
      assert.equal(await hp(), before, 'Raised answers are scored only by the teacher’s tally');
      await reveal.click();
      assert.equal(await frame.locator('.is-key .letter').innerText(), index % 2 ? 'C' : 'B');
      if (index === 0) {
        for (const invalid of ['', '-1', '1.5', '5']) {
          await count.fill(invalid); await frame.locator('#attack').click();
          assert.equal(await count.getAttribute('aria-invalid'), 'true');
          assert.equal(await hp(), before);
          assert.equal(await next.isVisible(), false);
          assert.equal(await frame.locator('#fightCue').isVisible(), false);
        }
      }
      await count.fill(String(correct));
      assert.match(await frame.locator('#damagePreview').innerText(), new RegExp('= ' + correct * 10 + ' damage'));
      await count.press('Enter');
      await frame.locator('#tally').evaluate(form => form.requestSubmit());
      if (correct > 0) {
        await frame.getByRole('button', {name:'Tapusin ang galaw'}).click();
      } else {
        assert.equal(await next.isVisible(),true);
        for (const id of ['fightCue','skipFight','replayFight']) assert.equal(await frame.locator('#'+id).isVisible(),false);
        assert.equal(await hp(),before,'Zero correct advances quietly at the same HP');
      }
      assert.equal(await hp(), Math.max(0, before - correct * 10), 'Every correct pupil deals ten HP, with a floor of zero');
      assert.equal(await frame.locator('#feedback').innerText(), correct + ' sa 4 ang tama · ' + correct * 10 + ' damage!');
      await frame.locator('#tally').evaluate(form => form.requestSubmit());
      assert.equal(await hp(), Math.max(0, before - correct * 10), 'A second submission cannot deal another hit');
      assert.equal(await frame.locator('#questionPrompt').innerText(), prompts[index % 2], 'The teacher controls when to advance');
      await next.click();
    }
    assert.equal(await frame.locator('#resultTitle').innerText(), 'Panalo ang klase!');
    assert.match(await frame.locator('#summary').innerText(), /13 tamang sagot sa 5 tanong/);
    await frame.locator('#again').click();
    await frame.locator('#difficulty').selectOption('7'); await size.fill('20'); await start.click();
    assert.equal(await hp(), 1400);
    assert.equal(await frame.locator('#questionPrompt').innerText(), prompts[0], 'A second battle starts at the first imported question');
    await reveal.click(); await count.fill('12');
    assert.match(await frame.locator('#damagePreview').innerText(), /12 × 10 = 120 damage/);
    if (process.env.ARALVERSE_BAYANIHAN_SCREENSHOT) await page.screenshot({path: process.env.ARALVERSE_BAYANIHAN_SCREENSHOT});
    await frame.locator('#attack').click();
    await frame.getByRole('button', {name:'Tapusin ang galaw'}).click();
    assert.equal(await hp(), 1280);
    for (let i = 0; i < encounters.length; i++) {
      await modesButton.click(); await openBoss(); await verifyAnimatedEncounter(page, i);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: actual offline launcher, curriculum, projector, imported questions, teacher reveal, validated counts, proportional damage, double submission, victory, replay, all three school bosses, named counters, full-screen questions and choices, still fighters before scoring and quiet zero rounds.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
