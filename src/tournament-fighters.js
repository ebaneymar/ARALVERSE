/* The roster keeps its own identity. This preference only dresses the fighter in Tournament. */
(() => {
  'use strict';
  const directory = 'assets/tournament-fighters/';
  const catalog = [
    {id:'siklab',  name:'Siklab',  element:'Apoy',    outfit:'Baluting tanso',          color:'#ff8353', signature:'Lawin ng Apoy', motion:'pulse'},
    {id:'agos',    name:'Agos',    element:'Tubig',   outfit:'Damit ng mandaragat',     color:'#53dbf5', signature:'Daluyong ng Ilog', motion:'pulse'},
    {id:'bato',    name:'Bato',    element:'Lupa',    outfit:'Baluting bato',           color:'#dfae60', signature:'Yugyog ng Lupa', motion:'star'},
    {id:'habagat', name:'Habagat', element:'Hangin',  outfit:'Diyaket ng piloto',       color:'#7ad9e7', signature:'Ikot ng Habagat', motion:'dash'},
    {id:'kidlat',  name:'Kidlat',  element:'Liwanag', outfit:'Lilang diyaket ng kidlat',color:'#ffe05e', signature:'Guhit ng Kidlat', motion:'dash'},
    {id:'alab',    name:'Alab',    element:'Apoy',    outfit:'Balabal ng pista',        color:'#ffb742', signature:'Sayaw ng Siga', motion:'spiral'},
    {id:'perlas',  name:'Perlas',  element:'Tubig',   outfit:'Balabal na may perlas',   color:'#8edfff', signature:'Alon ng Perlas', motion:'pulse'},
    {id:'luntian', name:'Luntian', element:'Lupa',    outfit:'Ponchong may dahon',     color:'#b1ea70', signature:'Yakap ng Baging', motion:'pulse'},
    {id:'amihan',  name:'Amihan',  element:'Hangin',  outfit:'Diyaket na may pakpak',  color:'#d7c3ff', signature:'Pakpak ng Amihan', motion:'star'},
    {id:'sinag',   name:'Sinag',   element:'Liwanag', outfit:'Ginintuang balabal',      color:'#ffd582', signature:'Sinag ng Araw', motion:'spiral'}
  ];
  const byId = new Map(catalog.map(f => [f.id,f]));
  function signatureFor(id) {
    const f = byId.get(id);
    return f ? {id:'signature-'+f.id, fighter:f.id, name:f.signature, motion:f.motion, duration:2190, hitAt:.64} : null;
  }
  const storageKey = id => 'avTournamentSkin:' + id;
  const frame = (id,pose='idle') => directory + id + '-' + pose + '.webp';
  const loaded = new Map();
  function preload(id) {
    if (loaded.has(id)) return;
    loaded.set(id,['cast','guard'].map(pose => {
      const img = new Image(); img.src = frame(id,pose); return img;
    }));
  }
  const face = fighter => directory + fighter.id + '-face.webp';
  let dialog, target, busy = false;
  function fighterFor(person, prefs, skin) {
    const selected = ARAL_STORAGE.getItem(storageKey(person.id));
    const chosen = byId.get(selected);
    if (chosen) return chosen;
    if (selected === 'uniform' || skin || prefs.source) return null;
    // Stable across seeding, replays, renames, and changes to the class list.
    let hash = 0;
    for (const ch of String(person.id)) hash = (Math.imul(hash,31) + ch.charCodeAt(0)) >>> 0;
    if (prefs.gender) return catalog[(prefs.gender === 'female' ? 5 : 0) + hash%5];
    return catalog[hash%10];
  }
  function refreshCards() {
    for (const row of document.querySelectorAll('.t-player-card')) {
      const button = row.querySelector('.av-fighter-open');
      if (button) button.refresh();
    }
  }
  function mount() {
    dialog = document.createElement('dialog');
    dialog.id = 'avTournamentFighters';
    dialog.setAttribute('aria-labelledby','avFighterTitle');
    dialog.innerHTML = '<header><div><h2 id="avFighterTitle">Pumili ng fighter</h2><p class="av-fighter-person"></p></div><button type="button" aria-label="Isara">×</button></header><div class="av-fighter-groups"></div><footer><button type="button" class="av-use-uniform">Gamitin ang uniporme</button><span role="status"></span></footer>';
    dialog.querySelector('header button').onclick = () => { if (!busy) dialog.close(); };
    dialog.querySelector('.av-use-uniform').onclick = () => choose('uniform');
    for (const [index,label] of ['Lalaki','Babae'].entries()) {
      const section = document.createElement('section'), title = document.createElement('h3'), grid = document.createElement('div');
      title.textContent = label; grid.className = 'av-fighter-grid';
      for (const fighter of catalog.slice(index*5,index*5+5)) {
        const button = document.createElement('button'), img = new Image();
        const name = document.createElement('strong'), outfit = document.createElement('small');
        button.type = 'button'; button.dataset.fighter = fighter.id;
        button.style.setProperty('--element',fighter.color);
        button.setAttribute('aria-label',fighter.name+' · '+fighter.element+' · '+fighter.outfit+' · '+fighter.signature);
        img.src = frame(fighter.id); img.alt = ''; name.textContent = fighter.name; outfit.textContent = fighter.outfit;
        const skill = document.createElement('small');
        skill.className = 'av-fighter-signature'; skill.textContent = fighter.signature;
        button.append(img,name,outfit,skill); button.onclick = () => choose(fighter.id); grid.append(button);
      }
      section.append(title,grid); dialog.querySelector('.av-fighter-groups').append(section);
    }
    dialog.addEventListener('cancel',e => {if (busy) e.preventDefault();});
    dialog.addEventListener('close',() => {target = null;});
    document.body.append(dialog);
  }
  async function choose(value) {
    if (!target || busy) return;
    busy = true;
    try {
      const key = storageKey(target.id);
      ARAL_STORAGE.setItem(key,value);
      if (ARAL_STORAGE.getItem(key) !== value) throw Error('storage');
      await window.parent.mathAPangDesktop?.saveNow?.();
      refreshCards(); dialog.close();
    } catch {
      dialog.querySelector('[role=status]').textContent = 'Hindi nakumpirma ang pagpili. Subukan muli.';
    } finally {busy = false;}
  }
  function rosterButton(person, getPrefs) {
    const button = document.createElement('button'), label = document.createElement('span'), img = new Image();
    button.type = 'button'; button.className = 'av-face-fit av-fighter-open'; img.alt = '';
    button.append(img,label);
    function current() {return fighterFor(person,getPrefs(),window.AVTournamentSkins.equipped(person.id));}
    button.refresh = () => {
      const selected = current();
      img.hidden = !selected;
      if (selected) img.src = face(selected); else img.removeAttribute('src');
      label.textContent = selected ? 'Fighter · '+selected.name : 'Pumili ng fighter';
      button.setAttribute('aria-label','Pumili ng fighter · '+mqBattleLabel(person)+(selected?' · '+selected.name:''));
      const skins = button.parentElement?.querySelector('.av-skins-open'), skin = window.AVTournamentSkins.equipped(person.id);
      if (skins) skins.textContent = skin ? 'Skins · '+skin.name : 'Tournament skins';
    };
    button.refresh();
    button.onclick = event => {
      event.stopPropagation();
      if (!dialog) mount();
      target = person;
      const selected = current();
      dialog.querySelector('.av-fighter-person').textContent = mqBattleLabel(person);
      dialog.querySelector('[role=status]').textContent = '';
      for (const card of dialog.querySelectorAll('[data-fighter]')) card.setAttribute('aria-pressed',String(card.dataset.fighter === selected?.id));
      dialog.showModal();
      (dialog.querySelector('[aria-pressed=true]') || dialog.querySelector('[data-fighter]')).focus({preventScroll:true});
    };
    return button;
  }
  window.AVTournamentFighters = {fighterFor,signatureFor,storageKey,frame,preload,rosterButton,refreshCards,color:id => byId.get(id)?.color};
})();
