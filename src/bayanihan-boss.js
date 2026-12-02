(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const questions = window.AVSinglePlayerQuestions1582;
  const damagePerPupil = 10;
  const sizeKey = 'avBayanihanClassSize';
  const sizeField = byId('classSize');
  const countField = byId('correctCount');
  let battle = null;
  let layoutOpen = false;
  const arena = window.AVBayanihanArena;
  // The desktop launcher opens a local srcdoc. Its parent can present the frame in full screen.
  const frame = window.frameElement;
  const fullscreenTarget = frame?.ownerDocument.fullscreenEnabled ? frame : document.documentElement;
  const fullscreenDocument = fullscreenTarget.ownerDocument;
  const scales = [0.78, 1, 1.22];
  let selectedBoss = 0, selectedSkill = 0, scaleIndex = 1;
  const selected = () => arena.bosses[selectedBoss];

  function showCue(kind, move, tone = 'ally') {
    byId('fightCue').hidden = !move;
    byId('cueKind').textContent = kind;
    byId('cueName').textContent = move;
    byId('fightCue').dataset.tone = tone;
  }

  function paintControls() {
    const phase = battle?.phase;
    const playing = phase === 'fighting';
    byId('bossScale').value = Math.round(scales[scaleIndex] * 100) + '%';
    byId('smallerBoss').disabled = scaleIndex === 0;
    byId('largerBoss').disabled = scaleIndex === scales.length - 1;
    byId('reveal').hidden = phase !== 'question';
    byId('tally').hidden = phase !== 'count';
    countField.disabled = phase !== 'count';
    byId('attack').disabled = phase !== 'count';
    byId('attack').textContent = phase === 'count' && countValue() === 0 ? 'Itala ang 0' : 'Ilapat ang atake';
    byId('next').hidden = phase !== 'scored';
    byId('next').textContent = battle?.hp === 0 ? 'Tingnan ang resulta' : 'Susunod na tanong';
    byId('skipFight').hidden = !playing;
    byId('replayFight').hidden = phase !== 'scored' || !battle?.exchange;
    byId('classSkills').querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === selectedSkill));
      button.disabled = playing || phase === 'scored';
    });
    byId('equippedSkill').textContent = arena.skills[selectedSkill].name;
  }

  function selectBoss(index) {
    selectedBoss = index;
    selectedSkill = index;
    const boss = selected();
    for (const id of ['setupBossSprite','bossSprite','resultSprite']) {
      const pose = id === 'resultSprite' ? 'guard' : 'idle';
      byId(id).src = arena.artDirectory + boss.id + '-' + pose + '.webp';
    }
    byId('setupBossName').textContent = 'Si ' + boss.name;
    byId('setupBossMove').textContent = boss.skill;
    byId('battleTitle').textContent = boss.name;
    byId('bossMove').textContent = boss.skill;
    byId('arenaCanvas').setAttribute('aria-label', 'Bituin ng Klase laban kay ' + boss.name + ' sa bakuran ng paaralan');
    byId('victoryMessage').textContent = boss.clear;
    arena.setFighters(selectedBoss, selectedSkill);
    paintControls();
  }

  function buildPickers() {
    arena.bosses.forEach((boss, index) => {
      const label = document.createElement('label');
      label.className = 'boss-choice';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'boss';
      radio.value = boss.id;
      radio.checked = index === selectedBoss;
      radio.addEventListener('change', () => {
        if (!layoutOpen && !battle && radio.checked) selectBoss(index);
      });
      const face = document.createElement('img');
      face.src = arena.artDirectory + boss.id + '-idle.webp';
      face.alt = '';
      const tile = document.createElement('span');
      tile.append(face, document.createTextNode(boss.name));
      label.append(radio, tile);
      byId('bossChoices').append(label);
    });
    const icons = ['➴', '♥', '◎'];
    arena.skills.forEach((skill, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      const icon = document.createElement('span');
      icon.textContent = icons[index];
      icon.setAttribute('aria-hidden', 'true');
      button.append(icon, document.createTextNode(skill.name));
      button.addEventListener('click', () => {
        if (layoutOpen || !['question', 'count'].includes(battle?.phase)) return;
        selectedSkill = index;
        arena.setFighters(selectedBoss, selectedSkill);
        paintControls();
      });
      byId('classSkills').append(button);
    });
    selectBoss(selectedBoss);
  }

  function syncFullscreen() {
    const fullscreen = fullscreenDocument.fullscreenElement === fullscreenTarget;
    const button = byId('focusArena');
    button.hidden = !fullscreenDocument.fullscreenEnabled && !fullscreen;
    button.setAttribute('aria-pressed', String(fullscreen));
    button.textContent = fullscreen ? 'Lumabas sa buong screen' : 'Buong screen';
  }

  function changeScale(delta) {
    if (layoutOpen) return;
    scaleIndex = Math.max(0, Math.min(scales.length - 1, scaleIndex + delta));
    arena.setSize(scales[scaleIndex]);
    byId('battleArena').style.setProperty('--boss-scale', scales[scaleIndex]);
    paintControls();
  }

  function suggestedSize() {
    try {
      const saved = Number(window.ARAL_STORAGE.getItem(sizeKey));
      if (Number.isSafeInteger(saved) && saved > 0) return saved;
      for (const key of ['mathquest_html_roster_v3','mathquest_tournament_roster_v2','mathquest_tournament_roster_v3','mqExtra']) {
        const roster = JSON.parse(window.ARAL_STORAGE.getItem(key) || '[]');
        if (Array.isArray(roster) && roster.length) {
          const ids = new Set(roster.filter(player => player && player.id != null).map(player => String(player.id)));
          if (ids.size) return ids.size;
        }
      }
    } catch (_) { /* The teacher can enter attendance when storage is unavailable. */ }
    return '';
  }

  function show(screen) {
    document.querySelectorAll('.screen').forEach(element => {
      element.hidden = element.id !== screen;
      element.classList.toggle('active', element.id === screen);
    });
    document.body.classList.toggle('in-battle', screen === 'game');
    arena.setVisible(screen === 'game');
    window.scrollTo(0, 0);
  }

  function readQuestion() {
    const question = questions.next(() => window.MQCurriculum.generate());
    const choices = [...new Set(question.choices.map(String))];
    const key = choices.indexOf(String(question.answer));
    if (choices.length < 2 || key < 0) throw Error('Walang kumpletong pagpipilian para sa tanong na ito.');
    return {question, choices, key};
  }

  function paintHealth(value = battle.hp) {
    byId('bossHp').max = battle.maxHp;
    byId('bossHp').value = value;
    byId('hpText').textContent = value + ' / ' + battle.maxHp + ' HP';
  }

  function renderRound(card) {
    battle.card = card;
    battle.round++;
    battle.phase = 'question';
    battle.exchange = null;
    const {question, choices} = card;
    byId('roundLabel').textContent = 'Tanong ' + battle.round + ' · ' + battle.size + ' mag-aaral';
    byId('questionPrompt').textContent = question.prompt;
    const visual = byId('equation');
    if (question.avQETeacher || questions.source() === 'edited') {
      visual.textContent = question.display || '';
    } else {
      // Built-in curriculum visuals include number arrays and directional maps.
      visual.innerHTML = question.display || '';
    }
    const tiles = choices.map((value, index) => {
      const tile = document.createElement('li');
      tile.className = 'answer';
      const letter = document.createElement('span');
      letter.className = 'letter';
      letter.textContent = String.fromCharCode(65 + index);
      const text = document.createElement('span');
      text.textContent = value;
      tile.append(letter, text);
      return tile;
    });
    const answers = byId('answers');
    answers.style.setProperty('--answer-columns', Math.min(choices.length, 4));
    answers.style.setProperty('--small-answer-columns', Math.min(choices.length, 2));
    answers.replaceChildren(...tiles);
    answers.scrollTop = 0;
    byId('promptScroll').scrollTop = 0;
    byId('feedback').textContent = 'Itaas ang titik ng inyong sagot.';
    countField.value = '';
    countField.removeAttribute('aria-invalid');
    byId('damagePreview').textContent = '';
    byId('roundError').textContent = '';
    byId('exchangeCount').hidden = true;
    showCue('', '');
    arena.setVictory(false);
    paintControls();
    byId('questionPrompt').focus({preventScroll: true});
  }

  function start(event) {
    event.preventDefault();
    if (battle || layoutOpen) return;
    const size = sizeField.valueAsNumber;
    const maxHp = size * damagePerPupil * Number(byId('difficulty').value);
    if (!Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(maxHp)) {
      byId('setupError').textContent = 'Ilagay ang bilang ng mga batang sasagot, mula sa isa pataas.';
      sizeField.focus();
      return;
    }
    if (!questions.ready()) return;
    questions.begin();
    let first;
    try { first = readQuestion(); }
    catch (error) { byId('setupError').textContent = error.message; return; }
    try { window.ARAL_STORAGE.setItem(sizeKey, String(size)); } catch (_) {}
    battle = {size, maxHp, hp: maxHp, round: 0, totalCorrect: 0, phase: 'question', card: null};
    countField.max = String(size);
    byId('countRange').textContent = 'sa ' + size;
    byId('setupError').textContent = '';
    show('game');
    paintHealth();
    renderRound(first);
  }

  function reveal() {
    if (layoutOpen || battle?.phase !== 'question') return;
    battle.phase = 'count';
    const {key} = battle.card;
    const tile = byId('answers').children[key];
    tile.classList.add('is-key');
    const mark = document.createElement('span');
    mark.className = 'check';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = '✓';
    tile.append(mark);
    byId('feedback').textContent = 'Tamang sagot · ' + String.fromCharCode(65 + key);
    paintControls();
    countField.focus({preventScroll:true});
  }

  function countValue() {
    const count = countField.valueAsNumber;
    return Number.isInteger(count) && count >= 0 && count <= battle.size ? count : null;
  }

  function showPreview() {
    if (battle?.phase !== 'count') return;
    const count = countValue();
    byId('damagePreview').textContent = count === null ? '' : count + ' × ' + damagePerPupil + ' = ' + count * damagePerPupil + ' damage';
    countField.removeAttribute('aria-invalid');
    byId('roundError').textContent = '';
    paintControls();
  }

  function finishScoring() {
    battle.phase = 'scored';
    byId('exchangeCount').hidden = true;
    paintHealth();
    arena.setVictory(battle.hp === 0);
    showCue(battle.hp === 0 ? 'Panalo ang klase' : '', battle.hp === 0 ? selected().clear : '');
    paintControls();
    byId('next').focus({preventScroll:true});
  }

  function playScoredExchange(replay) {
    const current = battle;
    // Only a confirmed positive tally can create an exchange for this question.
    if (layoutOpen || current?.phase !== 'scored' || !current.exchange) return;
    const exchange = current.exchange;
    current.phase = 'fighting';
    byId('arenaTools').open = false;
    byId('exchangeCount').textContent = (replay ? 'Ulit · ' : '') + exchange.correct + ' sa ' + current.size + ' ang tama';
    byId('exchangeCount').hidden = false;
    paintControls();
    byId('skipFight').focus({preventScroll:true});
    const complete = () => {
      if (battle === current && current.phase === 'fighting') finishScoring();
    };
    if (!arena.play({
      ...exchange, size:current.size, onCue:showCue,
      onHealth:value => { if (!replay) paintHealth(value); },
      onDone:complete
    })) complete();
  }

  function applyAttack(event) {
    event.preventDefault();
    if (layoutOpen || battle?.phase !== 'count') return;
    const count = countValue();
    if (count === null) {
      byId('roundError').textContent = 'Maglagay ng buong bilang mula 0 hanggang ' + battle.size + '.';
      countField.setAttribute('aria-invalid', 'true');
      countField.focus();
      return;
    }
    byId('roundError').textContent = '';
    const from = battle.hp;
    const damage = count * damagePerPupil;
    battle.hp = Math.max(0, from - damage);
    battle.totalCorrect += count;
    byId('feedback').textContent = count + ' sa ' + battle.size + ' ang tama · ' + damage + ' damage!';
    if (count === 0) {
      finishScoring();
      return;
    }
    battle.exchange = {correct:count, damage, from, to:battle.hp};
    battle.phase = 'scored';
    playScoredExchange(false);
  }

  function advance() {
    if (layoutOpen || battle?.phase !== 'scored') return;
    if (battle.hp === 0) {
      battle.phase = 'finished';
      byId('summary').textContent = 'Nakakuha ang klase ng ' + battle.totalCorrect + ' tamang sagot sa ' + battle.round + ' tanong.';
      show('result');
      byId('resultTitle').focus();
      return;
    }
    try { renderRound(readQuestion()); }
    catch (error) { byId('roundError').textContent = error.message; }
  }

  buildPickers();
  sizeField.value = suggestedSize();
  byId('lesson').textContent = window.MQCurriculum.statusText();
  questions.bind(byId('questionTools'), 'Mga tanong para sa klase');
  byId('setupForm').addEventListener('submit', start);
  byId('reveal').addEventListener('click', reveal);
  countField.addEventListener('input', showPreview);
  byId('tally').addEventListener('submit', applyAttack);
  byId('next').addEventListener('click', advance);
  byId('smallerBoss').addEventListener('click', () => changeScale(-1));
  byId('largerBoss').addEventListener('click', () => changeScale(1));
  byId('sound').addEventListener('click', () => {
    if (layoutOpen) return;
    const enabled = arena.toggleSound();
    byId('sound').setAttribute('aria-pressed', String(enabled));
    byId('sound').textContent = 'Tunog ' + (enabled ? 'on' : 'off');
  });
  const tools = byId('arenaTools');
  document.addEventListener('pointerdown', event => {
    if (tools.open && !tools.contains(event.target)) tools.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && tools.open) {
      tools.open = false;
      tools.querySelector('summary').focus({preventScroll:true});
    }
  });
  byId('focusArena').addEventListener('click', async () => {
    if (layoutOpen || !battle) return;
    tools.open = false;
    try {
      if (fullscreenDocument.fullscreenElement === fullscreenTarget) await fullscreenDocument.exitFullscreen();
      else await fullscreenTarget.requestFullscreen();
    } catch {
      byId('roundError').textContent = 'Hindi mabuksan ang buong screen sa window na ito.';
    }
    syncFullscreen();
  });
  fullscreenDocument.addEventListener('fullscreenchange', syncFullscreen);
  window.addEventListener('pagehide', () => fullscreenDocument.removeEventListener('fullscreenchange', syncFullscreen), {once:true});
  syncFullscreen();
  byId('skipFight').addEventListener('click', () => {
    if (!layoutOpen && battle?.phase === 'fighting') arena.finish();
  });
  byId('replayFight').addEventListener('click', () => playScoredExchange(true));
  byId('again').addEventListener('click', () => {
    if (layoutOpen || battle?.phase !== 'finished') return;
    battle = null;
    selectBoss(selectedBoss);
    show('setup');
    sizeField.focus();
  });
  window.AVLayoutSession1580 = {
    begin() { layoutOpen = true; arena.setPaused(true); },
    end() { layoutOpen = false; arena.setPaused(false); }
  };
})();
