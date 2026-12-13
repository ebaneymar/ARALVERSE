/* Tournament presentation follows the existing pupil record, native question clock and match result. */
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const battle = get('battle'), arena = get('arena');
  const sides = ['blue','red'];
  const levels = [
    {name:'Beginner',wins:0,color:'#d1e6f6'},
    {name:'Elite',wins:5,color:'#59baff'},
    {name:'Master',wins:10,color:'#ed94ff'},
    {name:'Legendary',wins:20,color:'#ffbd39'},
    {name:'Mythical',wins:30,color:'#d794ff'},
    {name:'Immortal',wins:50,color:'#63f5f0'}
  ];
  const gear = window.AVTournamentArt1594.gear;
  function tier(id) {
    const wins=getStudentRewards(id).wins;
    return levels.findLastIndex(level=>wins>=level.wins);
  }
  const fighter = side => get(side+'Photo');
  const motion = () => window.AVTournamentMotion;
  const armed = new Set();
  const layer = document.createElement('div');
  layer.className='av-entrance';layer.hidden=true;
  layer.innerHTML='<div class="av-duel-round"></div><div class="av-duel-vs">VS</div>'+
    sides.map(side=>'<div class="av-duel-name '+side+'"><small></small><strong></strong><span></span></div>').join('')+
    '<button type="button">Laktawan ›</button>';
  arena.append(layer);
  const movie=document.createElement('video');
  movie.className='av-finals-film';movie.playsInline=true;movie.hidden=true;
  arena.prepend(movie);
  const badge=document.createElement('div');
  badge.className='av-awaken';badge.hidden=true;badge.setAttribute('role','status');
  arena.append(badge);
  let scene=null, request=null, voice=null;
  // Prime the game's audio context while Next Match still has user activation.
  get('tNextMatch').addEventListener('click',()=>{
    if(!sound)return;
    try{ensureAudio();window.speechSynthesis?.getVoices();}catch{}
  },true);
  let score=null;
  function stopScore(){
    if(!score)return;
    score.bus.disconnect();
    for(const note of score.notes)note.stop();
    score=null;
  }
  function fanfare(){
    if(!sound || score || scene?.kind!=='intro' || scene.hold)return;
    try{
      ensureAudio();
      const bus=audio.createGain(), notes=[];
      score={bus,notes};
      bus.connect(audio.destination);
      const start=audio.currentTime+.025, elapsed=scene.elapsed/1000;
      // A rising fifth for each player, then a major chord at the VS reveal.
      function note(at,hz,length,volume,drum=false){
        if(at+length<=elapsed)return;
        const t=start+Math.max(0,at-elapsed), end=start+at+length-elapsed;
        const osc=audio.createOscillator(), env=audio.createGain();
        osc.type=drum?'sine':'triangle';
        osc.frequency.setValueAtTime(hz,t);
        if(drum)osc.frequency.exponentialRampToValueAtTime(55,end);
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(volume,Math.min(t+.016,end));
        env.gain.exponentialRampToValueAtTime(.0001,end);
        osc.connect(env).connect(bus);
        osc.start(t);notes.push(osc);osc.stop(end);
      }
      const short=scene.duration<1000;
      for(const [at,hz] of [[0,294],[.18,440],[.4,392],[.58,587]]){
        note(at,hz,.7,.21);
        note(at,158,.27,.24,true);
      }
      const hit=short ? .69 : 1.38;
      if(!short){note(.88,659,.63,.18);note(1.09,740,.66,.18);}
      note(hit,185,.46,.28,true);
      for(const hz of [196,392,494,587,784])note(hit,hz,1.74,.107);
      if(!short){note(1.76,988,1,.11);note(1.95,1175,1.28,.12);}
    }catch{stopScore();} // A missing output device must never block a match.
  }
  function stopVoice(){
    if(voice){
      window.speechSynthesis.cancel();
      if(window.speechSynthesis.paused)window.speechSynthesis.resume();
      voice=null;
    }
  }
  function cancel() {
    if(request!==null)cancelAnimationFrame(request);
    request=null;scene=null;
    stopScore();stopVoice();
    if(movie.hasAttribute('src')){movie.pause();movie.removeAttribute('src');movie.load();movie.hidden=true;}
    layer.hidden=true;badge.hidden=true;
    delete battle.dataset.entrance;delete arena.dataset.cinematic;
    for(const side of sides){
      const actor=fighter(side);
      actor.style.removeProperty('--av-step-x');actor.style.removeProperty('--av-step-y');
      actor.style.removeProperty('--av-step-angle');actor.style.removeProperty('--av-zoom');
      delete actor.dataset.walk;
      delete actor.dataset.celebrate;
    }
    for(const animation of layer.getAnimations({subtree:true}))animation.cancel();
  }
  function equip(side) {
    const actor=fighter(side), level=tier(active(side).id);
    actor.dataset.level=levels[level].name;
    actor.dataset.gear=String(level);
    actor.style.setProperty('--av-aura',levels[level].color);
    delete actor.dataset.ultimate;
    armed.delete(side);
  }
  function resetMatch() {
    cancel();
    for(const side of sides){
      mqFeverStreak[side]=0;
      equip(side);
    }
  }
  function announce(title) {
    if(!sound || !window.speechSynthesis || !window.SpeechSynthesisUtterance)return;
    const local=window.speechSynthesis.getVoices().find(v=>v.localService && /^en[-_]/i.test(v.lang));
    if(!local)return;
    voice=new SpeechSynthesisUtterance(title);
    voice.voice=local;voice.rate=1.11;voice.volume=.86;
    window.speechSynthesis.speak(voice);
  }
  function current() {
    return scene && battle.classList.contains('active') && scene.blue===active('blue') &&
      scene.red===active('red') && scene.index===round && (scene.kind==='victory'||!tournamentMatchResolved);
  }
  function finish() {
    const done=current()&&scene.done;
    cancel();
    if(done)done();
  }
  const onHold=()=>paused || document.hidden || document.body.classList.contains('avle-editing1580');
  function syncEntrance(){
    if(scene?.kind!=='intro')return;
    const hold=onHold();
    if(!sound)stopVoice();
    if(voice){if(hold)window.speechSynthesis.pause();else window.speechSynthesis.resume();}
    if(hold || !sound)stopScore();
    movie.muted=!sound;
    if(movie.hidden){
      if(!hold)fanfare();
      return;
    }
    if(hold){movie.pause();return;}
    const intro=scene;
    movie.play().catch(()=>{
      if(scene!==intro || onHold())return;
      // Use the offline cue if this device rejects MP4 playback.
      movie.hidden=true;movie.pause();fanfare();
    });
  }
  document.addEventListener('visibilitychange',syncEntrance);
  get('sfx').addEventListener('click',syncEntrance);
  function tick(now) {
    if(!current()){cancel();return;}
    const delta=scene.last==null?0:Math.min(now-scene.last,90);
    scene.last=now;
    const hold=onHold();
    if(hold!==scene.hold){
      scene.hold=hold;
      for(const animation of layer.getAnimations({subtree:true})){
        if(hold)animation.pause();else animation.play();
      }
      syncEntrance();
    }
    if(!hold){
      scene.elapsed+=delta;
      if(scene.kind==='intro' && !movie.hidden){
        movie.volume=.62*Math.min(1,Math.max(0,(scene.duration-scene.elapsed)/450));
      }
      const t=Math.min(1,scene.elapsed/scene.duration);
      if(!motion().reduced())scene.draw(t);
      if(t>=1){finish();return;}
    }
    request=requestAnimationFrame(tick);
  }
  function play(kind,duration,draw,done) {
    scene={kind,duration,draw,done,blue:active('blue'),red:active('red'),index:round,elapsed:0,last:null,hold:false};
    if(!motion().reduced())draw(0);
    request=requestAnimationFrame(tick);
  }
  layer.querySelector('button').onclick=()=>{if(!paused && scene?.kind==='intro')finish();};
  window.addEventListener('keydown',event=>{
    if(scene?.kind!=='intro'||!['Enter','Escape'].includes(event.key))return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!event.repeat&&!paused)finish();
  },true);
  function enter() {
    locked=true;stopTimer();
    const finals=arena.dataset.venue==='fiesta-stage', reduced=motion().reduced();
    const roundName=finals?'Grand Finals · Game '+(window.mqGrandFinalSeries?.gameNumber||1):
      tCurrentRound===tRounds.length-2?'3rd Place Match':tournamentRoundName(tCurrentRound,tRounds.length);
    battle.dataset.entrance=finals?'final':'match';
    layer.querySelector('.av-duel-round').textContent=roundName;
    for(const side of sides){
      const player=active(side), actor=fighter(side), slot=layer.querySelector('.'+side);
      const rank=getRankPosition(player.id), rewards=getStudentRewards(player.id);
      slot.querySelector('small').textContent=[actor.dataset.fighterName,actor.dataset.level].filter(Boolean).join(' · ');
      slot.querySelector('strong').textContent=mqBattleLabel(player);
      slot.querySelector('span').textContent=(rank?'Rank #'+rank+'   ·   ':'')+rewards.crowns+' championship'+(rewards.crowns===1?'':'s');
    }
    if(finals&&!reduced){
      movie.src=window.avFinalsMovie;movie.hidden=false;
      movie.volume=.62;
    }
    layer.hidden=false;
    if(!reduced){
      const slots=[layer.querySelector('.blue'),layer.querySelector('.red')];
      slots.forEach((el,i)=>el.animate([{opacity:0,translate:(i?'60%':'-60%')+' 0'},{opacity:1,translate:'0 0'}],
        {delay:280+i*400,duration:480,fill:'backwards',easing:'cubic-bezier(.16,.86,.27,1)'}));
      layer.querySelector('.av-duel-vs').animate([{opacity:0,scale:2.2},{opacity:1,scale:.84,offset:.7},{opacity:1,scale:1}],
        {duration:480,delay:1160,fill:'backwards'});
    }
    play('intro',reduced?900:finals?4750:3350,t=>{
      sides.forEach((side,i)=>{
        const actor=fighter(side), sign=i?1:-1;
        const u=Math.max(0,Math.min(1,(t-i*.1)/.39)), step=u*6*Math.PI;
        actor.style.setProperty('--av-step-x',sign*(1-u)**1.6*40+'vw');
        actor.style.setProperty('--av-step-y',-Math.abs(Math.sin(step))*1.2+'vh');
        actor.style.setProperty('--av-step-angle',sign*Math.sin(step)*3+'deg');
        actor.dataset.walk=String(Math.sin(step)*Math.sin(Math.PI*u));
      });
    },()=>{begin();mqRefreshPowerBar();});
    syncEntrance();
    if(sound&&!reduced){
      announce((finals?'Grand finals! ':'')+mqBattleLabel(active('blue'))+' versus '+mqBattleLabel(active('red')));
    }
  }
  function transform(side,done) {
    const actor=fighter(side);
    if(!actor.dataset.fighter){mqShowFever(side);done();return;}
    const name=actor.dataset.fighterName;
    const color=AVTournamentFighters.color(actor.dataset.fighter);
    armed.add(side);
    const reveal=()=>{
      actor.dataset.ultimate='true';actor.style.setProperty('--av-aura',color);
      AVTournamentCombat.refreshHud();
    };
    if(motion().reduced()){reveal();done();return;}
    arena.dataset.cinematic=side;
    badge.style.setProperty('--element',color);
    badge.textContent=name+' · Ultimate';badge.hidden=false;
    if(sound)try{motion().castSound('spiral');}catch{}
    play('transform',1670,t=>{
      if(t>=.38&&!actor.dataset.ultimate)reveal();
      actor.style.setProperty('--av-zoom',String(1+.11*Math.sin(Math.PI*t)));
      actor.style.setProperty('--av-step-y',-Math.sin(Math.PI*t)*1.45+'vh');
      motion().burst(side,t,color);
    },()=>{if(!actor.dataset.ultimate)reveal();motion().clear();done();});
  }
  function attackName(side){
    if(!armed.has(side))return '';
    return 'Ultimate · '+AVTournamentFighters.signatureFor(fighter(side).dataset.fighter).name;
  }
  function consume(side){return armed.delete(side);}
  function victory(side) {
    cancel();
    const actor=fighter(side), level=tier(active(side).id);
    equip(side);
    actor.dataset.celebrate=levels[level].name;
    const color=level?levels[level].color:'#fff6b1';
    play('victory',870,t=>{
      const wave=Math.sin(Math.PI*t);
      const leap=[.035,.085,.06,.11,.105,.15][level];
      const steps=[1,1,2,1,2,1][level];
      const lean=[0,6,5,12,8,0][level];
      actor.style.setProperty('--av-step-y',(-Math.abs(Math.sin(Math.PI*steps*t))*leap*arena.clientHeight)+'px');
      actor.style.setProperty('--av-step-angle',(lean*Math.sin(t*Math.PI*2))+'deg');
      actor.style.setProperty('--av-zoom',String(1+wave*(.02+level*.013)));
      motion().burst(side,t,color,level);
    },()=>motion().clear());
  }
  function result(data) {
    if(!data?.winner)return;
    const id=data.winner.id, level=tier(id), wins=getStudentRewards(id).wins;
    const winCard=get('mqMatchWinnerCard');
    const rank=levels[level];
    const unlocked=level>0&&wins===rank.wins;
    const line=winCard.querySelector('.mq-match-result-status');
    if(line)line.textContent=(unlocked?'Na-unlock! ':'Winner · ')+rank.name+' · '+wins+(wins===1?' win':' wins');
    const screen=get('tournamentMatchResult'), tip=screen.querySelector('.mq-match-result-tip');
    screen.querySelector('.av-crown-reward')?.remove();
    const heroes=data.isFinal && tChampion && String(tChampion.id)===String(id)
      ? AVTournamentFighters.rewardsAt(id) : [];
    tip.hidden=heroes.length>0;
    if(heroes.length){
      const note=document.createElement('div');
      note.className='av-crown-reward';note.setAttribute('role','status');
      for(const hero of heroes){
        const portrait=new Image();
        portrait.src=AVTournamentFighters.frame(hero.id,'face');portrait.alt='';
        note.append(portrait);
      }
      const names=heroes.map(f=>f.name).join(' at ');
      note.append(document.createTextNode('👑 '+mqBattleLabel(data.winner)+', na-unlock mo sina '+names+'!'));
      tip.after(note);
    }
    const actor=sides.map(fighter).find(img=>img.dataset.playerId===String(id));
    const img=winCard.querySelector('img');
    if(img&&actor?.dataset.fighter){
      img.src=AVTournamentFighters.frame(actor.dataset.fighter);img.classList.add('av-evolved-photo');
      preview(img,level);
    }
  }
  function preview(img,level) {
    img.style.setProperty('--av-gear',level?'url("'+gear[level-1]+'")':'none');
    img.style.setProperty('--av-gear-size',level<3?'60%':'95%');
    img.style.setProperty('--av-gear-position',level<3?'0% 53%':'50% 0%');
  }
  function gallery(dialog,person) {
    const level=tier(person.id), wins=getStudentRewards(person.id).wins;
    dialog.querySelector('.av-fighter-person').textContent=mqBattleLabel(person)+' · '+wins+(wins===1?' win · ':' wins · ')+levels[level].name;
    let track=dialog.querySelector('.av-levels');
    if(!track){
      track=document.createElement('div');track.className='av-levels';
      levels.forEach((rank,i)=>{
        const cell=document.createElement('div');
        const symbol=i?new Image():document.createElement('span');
        if(i){symbol.src=gear[i-1];symbol.alt='';}else symbol.textContent='✦';
        cell.append(symbol,document.createTextNode(rank.name+' · '+rank.wins));track.append(cell);
      });
      dialog.querySelector('header').after(track);
    }
    [...track.children].forEach((cell,i)=>{cell.dataset.state=i===level?'current':i<level?'earned':'locked';});
    for(const img of dialog.querySelectorAll('.av-fighter-grid img'))preview(img,level);
  }
  window.addEventListener('pagehide',cancel);
  window.AVTournamentEvolution={resetMatch,cancel,enter,transform,attackName,consume,equip,victory,result,gallery};
})();
