/* The live game owns the turn, timer, questions, pupil data and scoring. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const root=document.documentElement, arena=$('arena'), battle=$('battle');
  const key='avTournamentGraphics200';
  const choices=['high','balanced','low'];
  const setting=document.createElement('div');
  setting.className='group av-graphics';
  setting.innerHTML='<label for="avGraphics">Tournament Graphics</label><select id="avGraphics"><option value="high">High</option><option value="balanced">Balanced</option><option value="low">Low</option></select><small></small>';
  $('tSeconds').closest('.group').after(setting);
  const picker=$('avGraphics');
  const saved=ARAL_STORAGE.getItem(key);
  picker.value=choices.includes(saved)?saved:'balanced';
  function apply(){
    root.dataset.graphics=picker.value;
    setting.querySelector('small').textContent={
      high:'Reflections, sunlight and Ultimate zoom',
      balanced:'Moving crowd and flags',
      low:'Simpler effects for slower laptops'
    }[picker.value];
  }
  apply();
  picker.addEventListener('change',()=>{
    apply();ARAL_STORAGE.setItem(key,picker.value);
    window.parent.mathAPangDesktop?.saveNow?.().catch(()=>{});
  });
  const clock=document.createElement('div');
  clock.className='av-clock';clock.setAttribute('role','timer');
  arena.append(clock);
  function showTime(){
    const seconds=Math.max(0,Math.ceil(Number($('timer').textContent)||0));
    const value=String(seconds);
    if(clock.textContent!==value){
      clock.textContent=value;clock.dataset.urgent=String(seconds<=3);
    }
  }
  new MutationObserver(showTime).observe($('timer'),{childList:true,characterData:true,subtree:true});
  showTime();

  function install(){
    for(const side of ['blue','red']){
      const actor=$(side+'Photo'), tab=$(side+'Side').querySelector('.av-team-label1567');
      const portrait=new Image();portrait.className='av-portrait';portrait.alt='';
      $(side+'Nameplate').append(portrait);
      function sync(){
        const id=actor.dataset.fighter;
        if(!actor.dataset.playerId)return;
        const path=id?'assets/tournament-fighters/'+id+'-face.webp':actor.src;
        if(portrait.getAttribute('src')!==path)portrait.src=path;
        portrait.dataset.look=id?'fighter':actor.dataset.skin?'skin':'uniform';
        tab.dataset.hero=actor.dataset.fighterName||actor.alt.split(' · ')[1]||side+' team';
      }
      new MutationObserver(sync).observe(actor,{attributes:true,attributeFilter:['data-player-id','data-fighter','data-skin','src']});
      sync();
    }
    const turnNode=$('turn');
    function markTurn(){
      const side=document.body.dataset.battleTurn;
      if(!side)return;
      const name=$(side+'Name')?.dataset.measuredName;
      const playing=turnNode.textContent.toUpperCase().includes('TURN');
      turnNode.dataset.label=playing&&name?(side==='blue'?'←  ':'')+name+'’s turn'+(side==='red'?'  →':''):turnNode.textContent;
      turnNode.dataset.team=side;
    }
    const turnObserver=new MutationObserver(markTurn);
    turnObserver.observe(turnNode,{childList:true,subtree:true,characterData:true});
    turnObserver.observe(document.body,{attributes:true,attributeFilter:['data-battle-turn']});
    for(const side of ['blue','red'])turnObserver.observe($(side+'Name'),{attributes:true,attributeFilter:['data-measured-name']});
    markTurn();
  }
  document.addEventListener('DOMContentLoaded',install,{once:true});

  // Allow multi-line questions and long answers to claim extra space when necessary.
  function sizeText(){
    const buttons=[...$('answers').querySelectorAll('button[data-a]')];
    const longest=Math.max(0,...buttons.map(b=>b.dataset.a.length));
    battle.dataset.answerSize=longest>30?'long':longest>12?'medium':'short';
    battle.dataset.promptSize=$('question').textContent.length>65?'long':'short';
    battle.dataset.context=String(!!$('display').textContent.trim() || !!$('display').children.length);
  }
  const watch=new MutationObserver(sizeText);
  for(const id of ['answers','display','question'])watch.observe($(id),{childList:true,subtree:true,characterData:true});
  sizeText();
})();
