(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const arena = get('arena'), battle = get('battle'), motion = window.AVTournamentMotion;
  const evolution = window.AVTournamentEvolution;
  const cue = document.createElement('div'), caster = document.createElement('small'), title = document.createElement('strong');
  cue.className = 'av-tourney-cue'; cue.hidden = true; cue.setAttribute('role','status');
  cue.append(caster,title); arena.append(cue);
  const skills = [
    {id:'pulse',name:'Hampas-Elemento',duration:1750,hitAt:.62},
    {id:'dash',name:'Hakbang Kidlat',duration:1850,hitAt:.49},
    {id:'spiral',name:'Lundag-Ipoipo',duration:2040,hitAt:.64},
    {id:'star',name:'Bagsak-Bituin',duration:2240,hitAt:.68}
  ];
  const venues = {
    schoolyard:'Bakuran ng Paaralan', 'athletics-oval':'Palaruang Oval', 'reading-garden':'Hardin ng Pagbasa',
    'covered-court':'Covered Court', 'fiesta-stage':'Entablado ng Pista'
  };
  let charge = new Map(), gameStartCharge = new Map(), seriesOwner = null;
  let bag = [], lastSkill = null, action = null, frame = null;
  function venueFor(kind) {
    const roundsLeft = tRounds.length-1-tCurrentRound;
    if (kind==='bronze') return 'athletics-oval';
    if (roundsLeft===1) return 'fiesta-stage';
    if (roundsLeft===2) return 'covered-court';
    if (tCurrentRound===0) return 'schoolyard';
    return roundsLeft===3 ? 'reading-garden' : 'athletics-oval';
  }
  function beginMatch(kind,replay=false) {
    reset();
    evolution.resetMatch();
    const series = window.mqGrandFinalSeries;
    const inFinal = kind!=='bronze' && series?.active && [active('blue').id,active('red').id].every(
      id=>String(id)===String(series.left.id) || String(id)===String(series.right.id));
    if (!inFinal || seriesOwner!==series) charge = new Map();
    else if (replay) charge = new Map(gameStartCharge);
    seriesOwner = inFinal ? series : null;
    gameStartCharge = new Map(charge);
    const venue = venueFor(kind);
    arena.dataset.venue = venue;
  }
  function signature(side) {return window.AVTournamentFighters.signatureFor(get(side+'Photo').dataset.fighter);}
  function ready(side) {return charge.get(String(active(side).id))===2 ? signature(side) : null;}
  function refreshHud() {
    const heading = document.querySelector('.av-match-info1567');
    if (heading && venues[arena.dataset.venue]) heading.dataset.venue = venues[arena.dataset.venue];
    for (const side of ['blue','red']) {
      const label = get(side+'Side').querySelector('.av-team-label1567');
      if (!label) continue;
      const skill = signature(side);
      if (!skill || !active(side)) {
        delete label.dataset.charge; delete label.dataset.ready; label.removeAttribute('title'); continue;
      }
      const count = charge.get(String(active(side).id)) || 0;
      label.dataset.charge = evolution.attackName(side) ? 'Ultimate!' : count===3 ? 'Nagamit' : count===2 ? 'Handa!' : 'Skill '+count+'/2';
      label.dataset.ready = String(count===2 || !!evolution.attackName(side));
      label.title = skill.name+' · '+label.dataset.charge;
    }
  }
  function recordCorrect(side) {
    if (!sameTurn(side,active(side)) || !signature(side)) return;
    const id = String(active(side).id), count = charge.get(id) || 0;
    if (count<2) charge.set(id,count+1);
    refreshHud();
  }
  function nextSkill() {
    if (!bag.length) {
      bag = sh(skills);
      if (bag[0] === lastSkill) [bag[0],bag[1]] = [bag[1],bag[0]];
    }
    lastSkill = bag.shift(); return lastSkill;
  }
  function reset() {
    evolution.cancel();
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null; action = null; motion.clear(); cue.hidden = true; delete arena.dataset.skill;
  }
  function sameTurn(side,player,allowKnockout=false) {
    return battle.classList.contains('active') && !tournamentMatchResolved && locked &&
      turn === side && active(side) === player && (player.hp > 0 || allowKnockout);
  }
  function start(side) {
    const defenderSide = side === 'blue' ? 'red' : 'blue', attacker = active(side), defender = active(defenderSide);
    if (action || !attacker || !defender || !sameTurn(side,attacker) || defender.hp <= 0) return null;
    action = {side,defenderSide,attacker,defender,round,elapsed:0,last:null};
    return action;
  }
  function strike(side,damage,critical,element) {
    const state = start(side);
    if (!state) return;
    const earned = ready(side), ultimate = evolution.consume(side);
    const skill = ultimate ? signature(side) : earned || nextSkill(), actor = get(side+'Photo');
    if (earned && !ultimate) charge.set(String(state.attacker.id),3);
    refreshHud();
    const reduced = motion.reduced(), color = window.AVTournamentFighters.color(actor.dataset.fighter) || (side==='blue'?'#6edcff':'#ff9470');
    Object.assign(state,{skill,damage,critical,color,reduced,ultimate,start:motion.measure(),duration:reduced?720:ultimate?2960:skill.duration,hit:false,cast:false});
    caster.textContent = (actor.dataset.fighterName || mqBattleLabel(state.attacker))+(ultimate?' · ULTIMATE':skill.fighter?' · Signature':'');
    title.textContent = skill.name;
    cue.style.setProperty('--element',color); cue.hidden = false; arena.dataset.skill = ultimate?'ultimate-'+skill.fighter:skill.id;
    get('battleMsg').textContent = 'Tama! '+skill.name+(skill.id==='pulse' && element ? ' · '+element.name : '')+' · '+damage+' damage';
    queue();
  }
  function miss(expired) {
    const state = start(turn);
    if (!state) return;
    mqFeverStreak[turn] = 0;
    evolution.equip(turn);
    refreshHud();
    state.shield = mqShieldActive[turn];
    mqShieldActive[turn] = false;
    if (!expired) {
      state.penalty = Math.min(12,state.attacker.hp);
      state.attacker.hp -= state.penalty;
      update();
    }
    get('battleMsg').textContent = (expired?'Oras na. ':'Mali. −'+state.penalty+' HP. ') + 'Tamang sagot: '+q.answer+
      (state.attacker.hp===0?'':state.shield?' · Kalasag! Isa pang tanong para sa iyo.':' · Turno ng kalaban.');
    mqRefreshPowerBar();
    state.duration = 1500; queue();
  }
  function queue() {
    if (frame === null && action && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame = null;
    const state = action;
    if (!state) return;
    if (!sameTurn(state.side,state.attacker,!!state.penalty) || state.round!==round || active(state.defenderSide)!==state.defender) {reset();return;}
    const delta = state.last === null ? 0 : now-state.last;
    state.last = now;
    if (paused || document.hidden || document.body.classList.contains('avle-editing1580')) {queue();return;}
    state.elapsed += delta;
    const t = Math.min(1,state.elapsed/state.duration);
    if (state.skill) {
      motion.draw(state,t);
      if (!state.cast && t>=.18) {
        state.cast = true;
        if (sound) {try {motion.castSound(state.skill.motion || state.skill.id);} catch {}}
      }
      if (!state.hit && t>=state.skill.hitAt) {
        state.hit = true; state.defender.hp = Math.max(0,state.defender.hp-state.damage);
        update();
        if (sound) {try {playHit(state.critical);} catch {}}
      }
    }
    if (t<1) {queue();return;}
    reset();
    if (state.penalty && state.attacker.hp===0) {
      autoReplace(state.side);
      if (win()) return;
    }
    if (state.skill && state.defender.hp===0) {
      autoReplace(state.defenderSide);
      if (win()) return;
    }
    if (state.shield) begin(); else finish();
  }
  document.addEventListener('visibilitychange',() => {
    if (frame!==null) cancelAnimationFrame(frame);
    frame = null; if (action) action.last = null; queue();
  });
  window.addEventListener('pagehide',reset,{once:true});
  window.AVTournamentCombat = {strike,miss,reset,sameTurn,beginMatch,recordCorrect,refreshHud,ready};
})();
