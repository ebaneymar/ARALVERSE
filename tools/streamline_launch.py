"""Prepare lightweight offline mode pages for the Windows app."""
import base64
import hashlib
import re


def streamline(game, files, once, packed_source, encode):
    # Use one stable, cacheable URL per asset. srcdoc inherits game.html's
    # base URL, including when opened directly from the Windows installation.
    def media(raw, extension):
        data = base64.b64decode(raw, validate=True)
        path = 'assets/media/' + hashlib.sha256(data).hexdigest()[:24] + '.' + extension
        assert files.setdefault('app/' + path, data) == data
        return path

    shared, left, right = packed_source(game, 'AV_SHARED_ASSETS_1540')
    assert len(shared) == 95
    def extension(i):
        if 82 <= i <= 88:
            return 'png'
        if i in (89, 90):
            return 'ttf'
        if i in (91, 92):
            return 'mp4'
        return 'webp'
    paths = [media(raw, extension(i)) for i, raw in enumerate(shared)]
    game = game[:left] + encode(paths) + game[right:]
    # The launcher also uses this table directly, outside the packed pages.
    game = game.replace('data:font/ttf;base64,${AV_SHARED_ASSETS_', '${AV_SHARED_ASSETS_')
    game = game.replace('data:image/webp;base64,${AV_SHARED_ASSETS_', '${AV_SHARED_ASSETS_')
    game = game.replace("data:image/webp;base64,'+AV_SHARED_ASSETS_", "'+AV_SHARED_ASSETS_")
    for name in ('AV_SETTINGS_MASCOT1566', 'AV_TEAM_WORLD1566', 'AV_TEAM_CARDS1566', 'AV_HOME_PHOTO1565'):
        data, left, right = packed_source(game, name)
        game = game[:left] + encode(media(data, 'webp')) + game[right:]
        game = game.replace("'data:image/webp;base64,'+" + name, name)
        game = game.replace('data:image/webp;base64,${' + name, '${' + name)

    projector = '<link rel="stylesheet" href="assets/classroom-projector-1593.css">'
    # FontFace registrations duplicated each page's existing @font-face pair.
    font_loop = re.compile(r"for\(const \[weight,data\]of \[\[400,'@@AV_ASSET_1540_89@@'.*?face.load\(\).catch\(\(\)=>\{\}\)\}")
    for name in ('PET_FEEDING_SOURCE', 'PVE_SOURCE', 'PVP_SOURCE', 'TOURNAMENT_SOURCE',
                 'TEAM_TOURNAMENT_SOURCE', 'BOSS_SOURCE', 'BAYANIHAN_BOSS_SOURCE', 'PROGRESS_SOURCE'):
        source, left, right = packed_source(game, name)
        page = once(source['template'], '<head>', '<head>' + projector)
        page = font_loop.sub('', page)
        page = re.sub(r'data:[\w/]+;base64,@@AV_ASSET_1540_(\d+)@@', lambda m: paths[int(m[1])], page)
        assert '@@AV_ASSET_' not in page and page.count("font-family:'AV Modern UI';src:") >= 2, name
        source['template'] = page
        game = game[:left] + encode(source) + game[right:]
    game = once(game, r'base64Text.template.replace(/@@AV_ASSET_1540_(\d+)@@/g,(_,i)=>AV_SHARED_ASSETS_1540[Number(i)])',
                'base64Text.template')
    # Remaining inline media includes both Tournament movies, Guardian art
    # and the home theme. Leave small markup icons and saved data alone.
    game = re.sub(r'data:(?:image|audio|video)/(webp|png|mp4|mpeg);base64,([A-Za-z0-9+/=]{64000,})',
                  lambda m: media(m[2], 'mp3' if m[1]=='mpeg' else m[1]), game)
    assert 'data:video/mp4;base64,' not in game
    return game


def retire_pet_script(files, once):
    # 1583 superseded this script. In-place updaters copy files over the
    # previous installation, so remove only an unchanged stock copy.
    name = 'pet-feeding-1582.js'
    assert name.encode() not in files['app/game.html']
    digest = hashlib.sha256(files.pop('app/assets/' + name)).hexdigest()
    cleanup = """
    const legacy = path.join(__dirname, 'assets', 'pet-feeding-1582.js');
    try {
      if (fs.existsSync(legacy) && fs.lstatSync(legacy).isFile() &&
          crypto.createHash('sha256').update(fs.readFileSync(legacy)).digest('hex') === '%s') {
        fs.unlinkSync(legacy);
      }
    } catch (error) { logStartup('Old pet script retained: ' + error.message); }
""" % digest
    files['app/main.js'] = once(files['app/main.js'].decode(), 'app.whenReady().then(()=>{',
                                'app.whenReady().then(()=>{' + cleanup).encode()
