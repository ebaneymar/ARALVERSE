"""Package Tournament fighters, uniforms and the pinned offline face-landmark detector."""
import base64
import hashlib
import json
import shutil
import subprocess
import tarfile


PACKAGE = '@vladmandic/face-api@1.7.15'
ARCHIVE = 'vladmandic-face-api-1.7.15.tgz'
INTEGRITY = 'WDMmK3CfNLo8jylWqMoQgf4nIst3M0fzx1dnac96wv/dvMTN4DxC/Pq1DGtduDk1lktCamQ3MIDXFnvrdHTXDw=='


def b64(data):
    return base64.b64encode(data).decode('ascii')


def assignment(name, value):
    return ('window.' + name + '=' + json.dumps(value, separators=(',', ':')) + ';\n').encode()


def package_tournament(files, root):
    cache = root / '.build/tournament-vendor'
    cache.mkdir(parents=True, exist_ok=True)
    archive = cache / ARCHIVE
    if not archive.exists():
        subprocess.run([shutil.which('npm') or 'npm', 'pack', '--silent', '--ignore-scripts',
                        '--pack-destination', str(cache), PACKAGE], check=True)
    assert b64(hashlib.sha512(archive.read_bytes()).digest()) == INTEGRITY, 'Unexpected face detector archive'
    prefix = 'app/assets/'
    with tarfile.open(archive, 'r:gz') as dependency:
        def member(name):
            return dependency.extractfile('package/' + name).read()
        files[prefix + 'tournament-detector-1594.js'] = member('dist/face-api.js')
        files[prefix + 'tournament-detector-LICENSE.txt'] = (
            member('LICENSE') + b'\n' + (root / 'src/assets/tournament-third-party-notices.txt').read_bytes()
        )
        models = {}
        for net, name in [('tinyFaceDetector', 'tiny_face_detector'), ('faceLandmark68TinyNet', 'face_landmark_68_tiny')]:
            manifest = json.loads(member('model/' + name + '_model-weights_manifest.json'))
            assert len(manifest) == 1 and manifest[0]['paths'] == [name + '_model.bin']
            models[net] = {'weights': manifest[0]['weights'], 'data': b64(member('model/' + name + '_model.bin'))}
        files[prefix + 'tournament-landmarks-1594.js'] = assignment('AVTournamentWeights1594', models)
    art = {look: 'data:image/webp;base64,' + b64((root / f'src/assets/tournament-{look}-1594.webp').read_bytes())
           for look in ('teal', 'yellow')}
    art['skirt'] = 'data:image/webp;base64,' + b64((root / 'src/assets/tournament-skirt-1595.webp').read_bytes())
    yard = 'tournament-schoolyard-1595.webp'
    files[prefix + yard] = (root / 'src/assets' / yard).read_bytes()
    art['gear'] = ['data:image/webp;base64,' + b64((root / f'src/assets/tournament-evolution/gear-{index}.webp').read_bytes())
                   for index in range(6)]
    files[prefix + 'tournament-art-1594.js'] = assignment('AVTournamentArt1594', art)
    for image in sorted((root / 'src/assets/tournament-skins').glob('*.webp')):
        files[prefix + 'tournament-skins/' + image.name] = image.read_bytes()
    files[prefix + 'tournament-skins.js'] = (root / 'src/tournament-skins.js').read_bytes()
    for image in sorted((root / 'src/assets/tournament-fighters').glob('*.webp')):
        files[prefix + 'tournament-fighters/' + image.name] = image.read_bytes()
    for image in sorted((root / 'src/assets/tournament-arenas').glob('*.webp')):
        files[prefix + 'tournament-arenas/' + image.name] = image.read_bytes()
    for source in ('tournament-stadium.css', 'tournament-stadium.js', 'tournament-scenery.js', 'tournament-fighters.js', 'tournament-fighters.css', 'tournament-evolution.js', 'tournament-evolution.css', 'tournament-rig.js', 'tournament-signatures.js', 'tournament-motion.js', 'tournament-combat.js'):
        files[prefix + source] = (root / 'src' / source).read_bytes()
    for source in ('tournament-portraits.js', 'tournament-players.js', 'tournament-players.css'):
        stem, extension = source.rsplit('.', 1)
        files[prefix + stem + '-1594.' + extension] = (root / 'src' / source).read_bytes()


def tournament_template(template, once):
    assets = ('<link rel="stylesheet" href="assets/tournament-stadium.css">'
              '<link rel="stylesheet" href="assets/tournament-players-1594.css">'
              '<script src="assets/tournament-art-1594.js"></script>'
              '<script src="assets/tournament-portraits-1594.js"></script>'
              '<link rel="stylesheet" href="assets/tournament-fighters.css">'
              '<script src="assets/tournament-fighters.js"></script>'
              '<link rel="stylesheet" href="assets/tournament-evolution.css">'
              '<script src="assets/tournament-evolution.js" defer></script>'
              '<script src="assets/tournament-rig.js" defer></script>'
              '<script src="assets/tournament-signatures.js" defer></script>'
              '<script src="assets/tournament-motion.js" defer></script>'
              '<script src="assets/tournament-combat.js" defer></script>'
              '<script src="assets/tournament-stadium.js" defer></script>'
              '<script src="assets/tournament-scenery.js" defer></script>'
              '<script src="assets/tournament-skins.js"></script>'
              '<script src="assets/tournament-players-1594.js"></script>')
    template = once(template, '<html lang="fil">', '<html lang="fil" data-av-mode="tournament">')
    template = once(template, '<head>', '<head>' + assets)
    # This fork used to boot the multiplayer home, then switch to the bracket
    # manager on DOMContentLoaded. Keep the shared battle controls, skip that page.
    start = template.index('<section id="home" class="screen active">')
    template = template[:start] + template[template.index('</section>', start) + len('</section>'):]
    template = once(template, '<section id="tournamentSetup" class="screen">',
                    '<section id="tournamentSetup" class="screen active">')
    template = once(template, '  $("home").classList.remove("active");', '')
    template = once(template, '$("goSetup").onclick=()=>show("setup");$("toHome").onclick=()=>show("home");',
                    '$("toHome").onclick=()=>show("tournamentSetup");')
    # Never build a hidden second set of player cards for the multiplayer picker.
    template = once(template, 'function renderRoster(){', 'function renderRoster(){\n  if(!$("setup").classList.contains("active"))return;')
    # initTournamentMode already renders the decorated roster on DOMContentLoaded.
    # An unconditional second render destroys the focused card on quick clicks.
    template = once(template, '()=>{mqInstallBattleExtras();setTimeout(()=>{try{renderTournamentRoster()}catch(e){}},250)}',
                    'mqInstallBattleExtras')
    start = '  $("bluePhoto").onerror=function(){this.onerror=null;this.src=MQ_BATTLE_PLACEHOLDER};'
    end = '  $("redPhoto").src=mqBattleImage(r);'
    left = template.index(start)
    right = template.index(end, left) + len(end)
    assert template[left:right].count('\n') == 3
    template = once(template, template[left:right], '  AVTournamentPlayers1594.paint("blue", b);\n  AVTournamentPlayers1594.paint("red", r);\n  window.AVTournamentCombat?.refreshHud();')
    # Reuse the original finals movie as the championship entrance backdrop.
    left = template.index('<style id="mq-finals-intro-v200-style">')
    right = template.index('<style id="mq-finals-series-style">', left)
    video = template.index('const VIDEO_SRC=', left) + len('const VIDEO_SRC=')
    end = template.index('";', video) + 1
    template = template[:left] + '<script>window.avFinalsMovie=' + template[video:end] + ';</script>' + template[right:]
    left = template.index('    if(s && s.active && !tChampion && s.gameNumber===1 && !s.introPlayed){')
    right = template.index('    if(s && s.active && !tChampion && s.gameNumber > 1){', left)
    template = template[:left] + template[right:]
    # These are the four real match entry points, including finals games with swapped sides.
    for anchor, start in [
            ('  // Re-read each participant from the CURRENT saved roster by ID.', "AVTournamentCombat.beginMatch('main');"),
            ('  function launchSeriesBattle(){', "AVTournamentCombat.beginMatch('main');"),
            ('  function startBronze(){', "AVTournamentCombat.beginMatch('bronze');"),
            ('  function launchSnapshot(snap){', 'AVTournamentCombat.beginMatch(snap.kind,true);')]:
        index = template.index(anchor)
        match = template.index('show(', index)
        assert 'battle' in template[match:match+16]
        begin = template.index('begin();', match)
        assert begin - match < 350
        template = template[:begin] + 'AVTournamentEvolution.enter();' + template[begin + len('begin();'):]
        template = template[:match] + start + '\n    ' + template[match:]
    template = once(template, '    mqRecordAnswerStat(player,true,elapsed);',
                    '    mqRecordAnswerStat(player,true,elapsed);\n    AVTournamentCombat.recordCorrect(turn);')
    template = once(template, '        detail:`${dmg} DAMAGE`',
                    '        detail:[AVTournamentEvolution.attackName(side) || AVTournamentCombat.ready(side)?.name, dmg+" DAMAGE"].filter(Boolean).join(" · ")')
    template = once(template, '    if(mqFeverStreak[turn]===3)mqShowFever(turn);', '')
    attack = '    attack(turn,dmg,crit,elemental);'
    index = template.index(attack, template.index('answer=function(btn,a){'))
    template = template[:index] + '''    if(mqFeverStreak[turn]===3){
      const side=turn;
      AVTournamentEvolution.transform(side,()=>attack(side,dmg,crit,elemental));
    }else attack(turn,dmg,crit,elemental);''' + template[index + len(attack):]
    template = once(template, '    completeTournamentMatch(winner,winningSide);',
                    '    completeTournamentMatch(winner,winningSide);\n    AVTournamentEvolution.victory(winningSide.toLowerCase());')
    template = once(template, '  show("tournamentMatchResult");',
                    '  AVTournamentEvolution.result(window.mqLastTournamentPointsResult);\n  show("tournamentMatchResult");')
    # Local desktop files can allow fullscreen only on the host document. The host already
    # provides projector controls when its game frame fills the screen.
    template = once(template, '''      if(!document.fullscreenElement){
        await wrapper.requestFullscreen();
      }else{
        await document.exitFullscreen();
      }''', '''      const frame = window.frameElement, host = frame?.ownerDocument;
      if(document.fullscreenElement){
        await document.exitFullscreen();
      }else if(frame && host.fullscreenElement === frame){
        await host.exitFullscreen();
      }else if(!document.fullscreenEnabled && host?.fullscreenEnabled){
        await frame.requestFullscreen();
      }else{
        await wrapper.requestFullscreen();
      }''')
    # Replace the native impact handler below the existing scoring, tactical choices and medal rules.
    start = template.index('function attack(att,dmg,crit,elemental=null){')
    end = template.index('let avPausedAt=0;', start)
    template = once(template, template[start:end],
                    'function attack(att,dmg,crit,elemental=null){AVTournamentCombat.strike(att,dmg,crit,elemental)}\n')
    old_miss = '    $("battleMsg").textContent=`Mali. Tamang sagot: ${q.answer}. Counterattack!`;\n    playWrong();\n    setTimeout(counter,520);'
    template = once(template, old_miss, '    AVTournamentCombat.miss(false);')
    start = template.index('    if(mqShieldActive[turn]){', template.index('answer=function(btn,a){'))
    end = template.index('\n  }\n  mqRefreshPowerBar();', start)
    template = once(template, template[start:end], '    AVTournamentCombat.miss(false);')
    template = once(template, 'playWrong();setTimeout(counter,1800)', 'AVTournamentCombat.miss(true)')
    template = once(template, '$("battleMsg").textContent=`Naubos ang oras! Tamang sagot: ${q.answer}. Counterattack!`;', '')
    # The final answer override must also reject a late click between two timer ticks.
    template = once(template, 'answer=function(btn,a){\n  if(locked||paused)return;',
                    'answer=function(btn,a){\n  if(locked||paused)return;\n  if((performance.now()-startAt)/1000>=maxSec)return timeout();')
    wrong_fx = '    window.MQFX&&window.MQFX.wrong(btn,q);'
    assert template.count(wrong_fx) == 2
    template = template.replace(wrong_fx,'')
    template = once(template, 'activated SHIELD for one mistake.', 'activated SHIELD for one extra question after a miss.')
    template = once(template, 'function resetStrategy(){\n    window.mqStrategySuccessfulMoves',
                    'function resetStrategy(){\n    window.AVTournamentCombat?.reset();\n    window.mqStrategySuccessfulMoves')
    template = once(template, '   p.hp=0;try{if(typeof update', '   window.AVTournamentCombat.reset();\n   p.hp=0;try{if(typeof update')
    # Restore the exact original answer buttons (including their order and marked answer) after strategy.
    template = once(template, '    answers.classList.add("mq-action-mode");',
                    '''    const original = Array.from(answers.childNodes);
    const savedQuestion = byId("question")?.textContent, savedDisplay = byId("display")?.innerHTML;
    const savedTime = byId("timer")?.textContent, savedWidth = byId("timerBar")?.style.width;
    const owner = active(side), originalRound = round;
    answers.classList.add("mq-action-mode");''')
    template = once(template, '        restoreMathAnswers();\n        resolve(type);',
                    '''        if(originalRound === round && AVTournamentCombat.sameTurn(side,owner)){
          restoreMathAnswers();
          answers.replaceChildren(...original);
          if(question)question.textContent=savedQuestion;
          if(display)display.innerHTML=savedDisplay;
          if(timerText)timerText.textContent=savedTime;
          if(hudTime)hudTime.textContent=savedTime;
          if(timerBar)timerBar.style.width=savedWidth;
        }
        resolve(type);''')
    template = once(template, '      const started=performance.now();\n      timer=setInterval(()=>{\n        const elapsed=(performance.now()-started)/1000;',
                    '''      let last=performance.now(), elapsed=0;
      timer=setInterval(()=>{
        const now=performance.now(), delta=(now-last)/1000;last=now;
        if(originalRound!==round || !AVTournamentCombat.sameTurn(side,owner)){finish(null);return;}
        if(paused || document.hidden || document.body.classList.contains('avle-editing1580'))return;
        elapsed+=delta;''')
    template = once(template, '      let choice="attack";\n      try{\n        choice=await chooseActionInsideAnswers(att,dmg,crit);',
                    '''      const owner=active(att), originalRound=round;
      let choice="attack";
      try{
        choice=await chooseActionInsideAnswers(att,dmg,crit);''')
    template = once(template, '      if(choice==="heal"){',
                    '      if(!choice || originalRound!==round || !AVTournamentCombat.sameTurn(att,owner))return;\n      if(choice==="heal"){')
    assert 'setTimeout(counter' not in template
    return template
