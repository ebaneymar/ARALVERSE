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
  const scales = [0.78, 1, 1.22];
  let selectedBoss = 0, selectedSkill = 0, scaleIndex = 1;
  let playing = false, expanded = false, restoreReadingView = false;
  const selected = () => arena.bosses[selectedBoss];

  function showCue(kind, move, tone = 'ally') {
    byId('fightCue').hidden = !move;
    byId('cueKind').textContent = kind;
    byId('cueName').textContent = move;
    byId('fightCue').dataset.tone = tone;
  }

  function paintControls() {
    byId('bossScale').value = Math.round(scales[scaleIndex] * 100) + '%';
    byId('smallerBoss').disabled = scaleIndex === 0;
    byId('largerBoss').disabled = scaleIndex === scales.length - 1;
    byId('demo').textContent = playing ? 'Tapusin ang galaw' : 'Demo ng laban';
    byId('demo').disabled = !playing && battle?.hp === 0;
    byId('focusArena').setAttribute('aria-pressed', String(expanded));
    byId('focusArena').textContent = expanded ? 'Ibalik ang tanong' : 'Buong arena';
    const canAttack = battle?.phase === 'count' && countValue() !== null;
    const canAdvance = battle?.phase === 'scored';
    byId('arenaAction').hidden = !expanded || playing || !(canAttack || canAdvance);
    byId('arenaAction').textContent = canAdvance ? byId('next').textContent : 'Ilapat ang atake';
    byId('classSkills').querySelectorAll('button').forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === selectedSkill));
      button.disabled = playing || battle?.hp === 0;
    });
    for (const id of ['reveal', 'next', 'attack', 'correctCount']) byId(id).disabled = playing;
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
        if (layoutOpen || playing || !battle || battle.hp === 0) return;
        selectedSkill = index;
        arena.setFighters(selectedBoss, selectedSkill);
        paintControls();
      });
      byId('classSkills').append(button);
    });
    selectBoss(selectedBoss);
  }

  function focusArena(on) {
    expanded = on;
    document.body.classList.toggle('arena-focus', on);
    if (on) window.scrollTo(0, 0);
    paintControls();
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
    byId('answers').replaceChildren(...tiles);
    byId('feedback').textContent = 'Itaas ang titik ng inyong sagot.';
    countField.value = '';
    countField.removeAttribute('aria-invalid');
    byId('damagePreview').textContent = '';
    byId('roundError').textContent = '';
    byId('tally').hidden = true;
    byId('next').hidden = true;
    byId('next').textContent = 'Susunod na tanong';
    byId('reveal').hidden = false;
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
    if (layoutOpen || playing || battle?.phase !== 'question') return;
    battle.phase = 'count';
    const {key, choices} = battle.card;
    const tile = byId('answers').children[key];
    tile.classList.add('is-key');
    const mark = document.createElement('span');
    mark.className = 'check';
    mark.setAttribute('aria-hidden', 'true');
    mark.textContent = '✓';
    tile.append(mark);
    byId('feedback').textContent = 'Tamang sagot — ' + String.fromCharCode(65 + key) + '. ' + choices[key];
    byId('reveal').hidden = true;
    byId('tally').hidden = false;
    countField.focus();
    paintControls();
  }

  function countValue() {
    const count = countField.valueAsNumber;
    return Number.isInteger(count) && count >= 0 && count <= battle.size ? count : null;
  }

  function showPreview() {
    if (playing || battle?.phase !== 'count') return;
    const count = countValue();
    byId('damagePreview').textContent = count === null ? '' : count + ' × ' + damagePerPupil + ' = ' + count * damagePerPupil + ' damage';
    countField.removeAttribute('aria-invalid');
    byId('roundError').textContent = '';
    paintControls();
  }

  function runExchange(count, demo) {
    const current = battle;
    const from = current.hp;
    const damage = count * damagePerPupil;
    const to = Math.max(0, from - damage);
    const previousFocus = document.activeElement;
    if (!demo) {
      // Score once on submission. Animation, skip and preview never apply damage themselves.
      current.phase = 'fighting';
      current.hp = to;
      current.totalCorrect += count;
    }
    playing = true;
    restoreReadingView = !expanded;
    focusArena(true);
    byId('exchangeCount').textContent = (demo ? 'Demo · ' : '') + count + ' sa ' + current.size + ' ang tama';
    byId('exchangeCount').hidden = false;
    byId('demo').focus({preventScroll:true});

    function complete() {
      if (battle !== current || !playing) return;
      playing = false;
      byId('exchangeCount').hidden = true;
      if (!demo) {
        current.phase = 'scored';
        byId('feedback').textContent = count + ' sa ' + current.size + ' ang tama · ' + damage + ' damage!';
        byId('tally').hidden = true;
        byId('next').textContent = current.hp === 0 ? 'Tingnan ang resulta' : 'Susunod na tanong';
        byId('next').hidden = false;
      }
      paintHealth();
      arena.setVictory(current.hp === 0);
      showCue(current.hp === 0 ? 'Panalo ang klase' : '', current.hp === 0 ? selected().clear : '');
      if (restoreReadingView) focusArena(false);
      restoreReadingView = false;
      paintControls();
      if (expanded) {
        (byId('arenaAction').hidden ? byId('demo') : byId('arenaAction')).focus({preventScroll:true});
      } else if (!demo) {
        byId('next').focus({preventScroll:true});
      } else if (previousFocus?.isConnected) {
        previousFocus.focus({preventScroll:true});
      }
    }
    if (!arena.play({correct:count, size:current.size, damage, from, to, onHealth:paintHealth, onCue:showCue, onDone:complete})) complete();
  }

  function applyAttack(event) {
    event.preventDefault();
    if (layoutOpen || playing || battle?.phase !== 'count') return;
    const count = countValue();
    if (count === null) {
      byId('roundError').textContent = 'Maglagay ng buong bilang mula 0 hanggang ' + battle.size + '.';
      countField.setAttribute('aria-invalid', 'true');
      countField.focus();
      return;
    }
    byId('roundError').textContent = '';
    runExchange(count, false);
  }

  function advance() {
    if (layoutOpen || playing || battle?.phase !== 'scored') return;
    if (expanded) focusArena(false);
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
  function toggleView() {
    if (layoutOpen || !battle) return;
    restoreReadingView = false;
    focusArena(!expanded);
  }
  byId('focusArena').addEventListener('click', toggleView);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded && !layoutOpen) {
      event.preventDefault();
      toggleView();
    }
  });
  byId('demo').addEventListener('click', () => {
    if (layoutOpen || !battle) return;
    if (playing) {arena.finish(); return;}
    if (battle.hp === 0) return;
    const count = countValue() ?? Math.round(battle.size * .81);
    runExchange(count, true);
  });
  byId('arenaAction').addEventListener('click', () => {
    if (layoutOpen || playing || !expanded) return;
    if (battle?.phase === 'count') byId('tally').requestSubmit();
    else advance();
  });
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
