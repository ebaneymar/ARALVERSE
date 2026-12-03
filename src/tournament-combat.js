(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const arena = get('arena'), battle = get('battle'), motion = window.AVTournamentMotion;
  const cue = document.createElement('div'), caster = document.createElement('small'), title = document.createElement('strong');
  cue.className = 'av-tourney-cue'; cue.hidden = true; cue.setAttribute('role','status');
  cue.append(caster,title); arena.append(cue);
  const skills = [
    {id:'pulse',name:'Hampas-Elemento',duration:1750,hitAt:.62},
    {id:'dash',name:'Hakbang Kidlat',duration:1850,hitAt:.49},
    {id:'spiral',name:'Lundag-Ipoipo',duration:2040,hitAt:.64},
    {id:'star',name:'Bagsak-Bituin',duration:2240,hitAt:.68}
  ];
  let bag = [], lastSkill = null, action = null, frame = null;
  function nextSkill() {
    if (!bag.length) {
      bag = sh(skills);
      if (bag[0] === lastSkill) [bag[0],bag[1]] = [bag[1],bag[0]];
    }
    lastSkill = bag.shift(); return lastSkill;
  }
  function reset() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null; action = null; motion.clear(); cue.hidden = true; delete arena.dataset.skill;
  }
  function sameTurn(side,player) {
    return battle.classList.contains('active') && !tournamentMatchResolved && locked &&
      turn === side && active(side) === player && player.hp > 0;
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
    const skill = nextSkill(), actor = get(side+'Photo');
    const reduced = motion.reduced(), color = window.AVTournamentFighters.color(actor.dataset.fighter) || (side==='blue'?'#6edcff':'#ff9470');
    Object.assign(state,{skill,damage,critical,color,reduced,start:motion.measure(),duration:reduced?720:skill.duration,hit:false,cast:false});
    caster.textContent = actor.dataset.fighterName || mqBattleLabel(state.attacker);
    title.textContent = skill.name;
    cue.style.setProperty('--element',color); cue.hidden = false; arena.dataset.skill = skill.id;
    get('battleMsg').textContent = 'Tama! '+skill.name+(skill.id==='pulse' && element ? ' · '+element.name : '')+' · '+damage+' damage';
    queue();
  }
  function miss(expired) {
    const state = start(turn);
    if (!state) return;
    mqFeverStreak[turn] = 0;
    state.shield = mqShieldActive[turn];
    mqShieldActive[turn] = false;
    get('battleMsg').textContent = (expired?'Oras na. ':'Mali. ') + 'Tamang sagot: '+q.answer+
      (state.shield?' · Kalasag! Isa pang tanong para sa iyo.':' · Turno ng kalaban.');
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
    if (!sameTurn(state.side,state.attacker) || state.round!==round || active(state.defenderSide)!==state.defender) {reset();return;}
    const delta = state.last === null ? 0 : now-state.last;
    state.last = now;
    if (paused || document.hidden || document.body.classList.contains('avle-editing1580')) {queue();return;}
    state.elapsed += delta;
    const t = Math.min(1,state.elapsed/state.duration);
    if (state.skill) {
      motion.draw(state,t);
      if (!state.cast && t>=.18) {
        state.cast = true;
        if (sound) {try {motion.castSound(state.skill.id);} catch {}}
      }
      if (!state.hit && t>=state.skill.hitAt) {
        state.hit = true; state.defender.hp = Math.max(0,state.defender.hp-state.damage);
        update();
        if (sound) {try {playHit(state.critical);} catch {}}
      }
    }
    if (t<1) {queue();return;}
    reset();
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
  window.AVTournamentCombat = {strike,miss,reset,sameTurn};
})();
