/* Deform the actual Tournament illustration in place. Coordinates are in its 384px artboard. */
(() => {
  'use strict';
  // Each pose marks the head, loose hair, loose costume and leading hand. Long hair and
  // trailing garments get a wider influence than a short haircut or a fitted sleeve.
  const rigs = {
    lakan: {
      idle:[220,79,160,71,89,273,279,195], cast:[233,81,173,78,56,194,352,126], guard:[157,76,103,74,95,236,257,109],
      hair:5,cloth:12,eyes:[[234,91,10,10,4,'#e4914e'],[260,94,5,9,8,'#e4914e']]},
    tala: {
      idle:[225,78,108,125,89,261,282,187], cast:[238,81,111,95,44,216,351,127], guard:[165,78,78,153,101,232,270,105],
      hair:13,cloth:13,eyes:[[239,87,10,10,5,'#ec9957'],[264,89,5,9,9,'#ec9957']]},
    bakun: {
      idle:[218,80,162,63,91,269,287,205], cast:[220,84,151,80,49,211,345,132], guard:[161,84,100,84,93,239,258,112],
      hair:7,cloth:13,eyes:[[234,89,11,10,6,'#e79a5c'],[260,96,5,9,7,'#e79a5c']]},
    mayari: {
      idle:[217,74,92,190,110,298,285,185], cast:[225,82,63,153,51,230,353,118], guard:[158,82,92,187,74,276,252,98],
      hair:11,cloth:13,eyes:[[229,76,10,10,6,'#ea995b'],[254,78,5,9,8,'#ea995b']]},
    siklab: {
      idle:[196,58,151,73,142,263,251,185], cast:[213,84,161,76,71,233,341,118], guard:[114,72,65,93,108,249,210,66],
      hair:6, cloth:7, eyes:[[212,69,11,9,4,'#e58c4a'],[232,71,6,8,8,'#dd8e58']]},
    agos: {
      idle:[201,57,145,62,135,270,254,176], cast:[218,80,159,77,140,223,357,125], guard:[104,70,52,85,135,238,209,72],
      hair:7, cloth:6, eyes:[[212,72,12,11,4,'#e49653'],[237,75,6,10,7,'#de9358']]},
    bato: {
      idle:[194,70,155,53,108,260,276,209], cast:[208,91,161,66,62,247,351,144], guard:[116,85,65,88,101,270,241,103],
      hair:1.5, cloth:7, eyes:[[212,75,14,12,4,'#e38843'],[241,78,6.5,10,8,'#dc874b']]},
    habagat: {
      idle:[211,67,156,79,88,181,286,193], cast:[213,79,160,81,48,164,337,132], guard:[142,86,77,94,61,217,242,118],
      hair:6, cloth:12, eyes:[[224,85,12.5,10,5,'#e89454'],[250.5,87,6.5,10,7,'#df8d52']]},
    kidlat: {
      idle:[187,64,145,36,124,255,250,188], cast:[198,87,146,53,47,249,345,135], guard:[122,79,76,44,88,271,212,102],
      hair:7, cloth:9, eyes:[[203,77,12,11,5,'#e29751'],[230,79,6,10,8,'#e09657']]},
    alab: {
      idle:[201,61,149,46,110,192,243,168], cast:[223,78,157,66,63,166,345,120], guard:[122,78,63,95,89,217,214,78],
      hair:5.5, cloth:10, eyes:[[210,68,10.5,9,4,'#e38a4a'],[232,71,5.8,9,8,'#dc8a4c']]},
    perlas: {
      idle:[216,65,118,136,121,249,264,165], cast:[219,83,95,103,43,235,347,120], guard:[158,84,65,119,76,252,241,90],
      hair:12, cloth:11, eyes:[[226,75,13,11,5,'#e59356'],[251,78,5.8,10,8,'#da9351']]},
    luntian: {
      idle:[201,75,175,156,108,215,269,204], cast:[216,90,164,181,47,166,349,136], guard:[135,88,113,191,67,239,238,102],
      hair:8, cloth:10, eyes:[[216,78,13.5,12,4,'#e99148'],[245,79,6.5,11,8,'#e68e44']]},
    amihan: {
      idle:[216,63,127,90,106,230,265,163], cast:[224,81,125,99,48,178,342,113], guard:[168,94,77,126,86,240,264,105],
      hair:11, cloth:12, eyes:[[221,67,12,11,3,'#eb965a'],[246.5,69,6,11,8,'#ed9b64']]},
    sinag: {
      idle:[199,62,150,79,117,276,259,175], cast:[210,84,146,83,56,253,347,133], guard:[139,88,82,99,105,263,224,92],
      hair:5, cloth:10, eyes:[[214,70,11,10,5,'#e5954f'],[239.5,73,5.7,10,9,'#dc9756']]}
  };

  const size = 384, grid = 56, lanes = 9, span = 96;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('width','0'); svg.setAttribute('height','0'); svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
  const defs = document.createElementNS(ns,'defs'); svg.append(defs); document.body.append(svg);
  const battle = document.getElementById('battle'), media = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.max(0,Math.min(1,v));
  function smooth(v) {const x=clamp(v); return x*x*(3-2*x);}
  function bell(x,y,cx,cy,rx,ry) {
    const d=((x-cx)/rx)**2+((y-cy)/ry)**2;
    return Math.exp(-d*1.5);
  }
  function primitive(parent,tag,attrs) {
    const el=document.createElementNS(ns,tag);
    for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
    parent.append(el); return el;
  }
  const weights = new Map();
  function poseWeights(id,pose) {
    const key=id+'/'+pose;
    if(weights.has(key)) return weights.get(key);
    const rig=rigs[id], [hx,hy,tx,ty,cx,cy,ax,ay]=rig[pose];
    const data=new Float32Array(grid*grid*lanes);
    for(let j=0,n=0;j<grid;j++) for(let i=0;i<grid;i++,n+=lanes) {
      const x=(i+.5)*size/grid, y=(j+.5)*size/grid;
      const planted=smooth((330-y)/132), head=bell(x,y,hx,hy,90,76);
      const chest=bell(x,y,hx-8,hy+97,104,69), arm=bell(x,y,ax,ay,53,66);
      data[n]=planted;                                         // rib cage and weight over the hips
      data[n+1]=chest*Math.max(-1,Math.min(1,(x-hx+8)/58));    // expand the shoulders outwards
      data[n+2]=head*(hy-y)/60;                                 // head nod around the neck
      data[n+3]=bell(x,y,tx,ty,rig.hair>=8?51:37,rig.hair>=8?62:38);
      data[n+4]=bell(x,y,hx-2,hy-39,51,33);                     // separate crown / fringe
      data[n+5]=bell(x,y,cx,cy,61,54);                          // free hem, scarf, sash or cape
      data[n+6]=arm;                                            // leading wrist and elbow
      data[n+7]=bell(x,y,hx+8,263,99,47);                       // bend above the planted boots
      const ankle=smooth((344-y)/27);
      for(let lane=0;lane<lanes;lane++) data[n+lane]*=ankle;
      data[n+8]=smooth((y-227)/105)*Math.tanh((x-192)/34);
    }
    weights.set(key,data);return data;
  }
  function makeSide(side) {
    const actor=document.getElementById(side+'Photo'), id='av-tournament-rig-'+side;
    const filter=primitive(defs,'filter',{id,x:'0%',y:'0%',width:'100%',height:'100%',
      primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
    const cloak=primitive(filter,'feImage',{preserveAspectRatio:'none',result:'costume'});
    const lids=primitive(filter,'feImage',{preserveAspectRatio:'none',result:'eyelids'});
    const painted=primitive(filter,'feMerge',{result:'drawing'});
    primitive(painted,'feMergeNode',{in:'costume'});
    primitive(painted,'feMergeNode',{in:'SourceGraphic'});primitive(painted,'feMergeNode',{in:'eyelids'});
    const map=primitive(filter,'feImage',{preserveAspectRatio:'none',result:'offsets'});
    const warp=primitive(filter,'feDisplacementMap',{in:'drawing',in2:'offsets',xChannelSelector:'R',yChannelSelector:'G'});
    const small=document.createElement('canvas');small.width=small.height=grid;
    const ctx=small.getContext('2d');
    const pixels=ctx.createImageData(grid,grid);
    for(let k=3;k<pixels.data.length;k+=4) pixels.data[k]=255;
    actor.style.setProperty('--av-rig-filter','url("'+document.URL.split('#')[0]+'#'+id+'")');
    return {actor,side,map,warp,lids,cloak,small,ctx,pixels,clock:0,seed:0,phase:0,geometry:true,action:null};
  }
  const sides={blue:makeSide('blue'),red:makeSide('red')};
  // SVG operates in the photo's local coordinates. The sprite is contained, centered and
  // bottom-aligned inside that box even after Layout resizes the original image.
  function fit(s) {
    const rect=getComputedStyle(s.actor), w=parseFloat(rect.width), h=parseFloat(rect.height), d=Math.min(w,h);
    if(!(d>0)) return false;
    for(const el of [s.map,s.warp,s.lids]){
      el.setAttribute('x',(w-d)/2);el.setAttribute('y',h-d);el.setAttribute('width',d);el.setAttribute('height',d);
    }
    s.bounds={left:(w-d)/2,top:h-d,unit:d/size};
    s.warp.setAttribute('scale',enabled()?span*d/size:0);s.geometry=false;return true;
  }
  function costume(s,rig,pose){
    const {actor,cloak,bounds}=s;
    const ultimate=!!actor.dataset.ultimate;
    const level=ultimate?6:Number(actor.dataset.gear)||0;
    if(s.level!==level){
      s.level=level;
      if(level)cloak.setAttribute('href',AVTournamentArt1594.gear[level-1]);
      else cloak.removeAttribute('href');
    }
    if(!level)return;
    const [hx,hy]=rig[pose], cape=level<3;
    const spread=enabled()?Math.sin(s.clock*3.3+s.phase):0;
    // Keep the outline around grounded boots steady while the cape and hair move.
    const glow=ultimate?13+spread*4:5+level*.75;
    actor.style.setProperty('--av-glow',glow.toFixed(1)+'px');
    const center=pose==='guard'?hx+28:hx-15;
    const width=cape?Math.min(232,center+54):Math.min(378,2*Math.min(center+14,400-center));
    const height=(cape?width*1.06:width*(level===3?.97:.83))+spread*9;
    const x=cape?Math.max(0,center-width*.82):Math.min(384-width,Math.max(0,center-width/2));
    const y=cape?hy+62-height*.24:Math.max(0,hy+98-height*.5);
    cloak.setAttribute('x',bounds.left+x*bounds.unit);cloak.setAttribute('y',bounds.top+y*bounds.unit);
    cloak.setAttribute('width',width*bounds.unit);cloak.setAttribute('height',height*bounds.unit);
  }

  function beat(t,a,b,c,d) {return smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));}
  // The four gestures have different wrist, shoulder and knee timing. Cloth follows the
  // impulse, swings past the body on braking, and settles before the illustration returns to idle.
  function gesture(kind,t,hit,defends) {
    if(defends){
      const brace=beat(t,.32,.47,.75,.92), push=beat(t,hit,hit+.055,hit+.08,hit+.19);
      return {drive:-3*brace-8*push,bend:4*brace+7*push,reach:-3*brace,trail:2*brace+10*push};
    }
    const wind=beat(t,0,.14,.18,.32);
    const recovery=beat(t,hit+.04,hit+.15,.82,.99);
    let drive, bend, reach, trail;
    if(kind==='dash'){
      const rush=beat(t,.17,.32,.45,.68);
      drive=14*rush;bend=5*rush;reach=15*rush;trail=-19*beat(t,.21,.38,.52,.72)+11*recovery;
    } else if(kind==='spiral'){
      const leap=beat(t,.22,.39,.54,.74), turn=Math.sin((t-.2)*11)*leap;
      drive=9*turn;bend=-8*leap+8*recovery;reach=11*leap;trail=-16*turn+7*recovery;
    } else if(kind==='star'){
      const rise=beat(t,.16,.34,.46,.61), fall=beat(t,.47,.61,.70,.83);
      drive=-5*rise+11*fall;bend=-8*rise+12*fall;reach=12*fall-6*rise;trail=10*rise-14*fall+5*recovery;
    } else {
      const thrust=beat(t,.19,.31,.47,.72);
      drive=9*thrust;bend=-2*thrust;reach=18*thrust;trail=-12*beat(t,.23,.39,.53,.78)+5*recovery;
    }
    return {drive:drive-7*wind,bend:bend+7*wind,reach:reach-6*wind,trail:trail+5*wind};
  }
  function setAction(ex,t) {
    if(ex.reduced) return;
    sides[ex.side].action=gesture(ex.skill.motion || ex.skill.id,t,ex.skill.hitAt,false);
    sides[ex.defenderSide].action=gesture(ex.skill.motion || ex.skill.id,t,ex.skill.hitAt,true);
  }
  function clearAction() {sides.blue.action=sides.red.action=null;}
  const rest={drive:0,bend:0,reach:0,trail:0};
  function channels(s,rig) {
    const t=s.clock, p=s.phase, breath=Math.sin(t*1.94+p), weight=Math.sin(t*1.17+p*.78);
    const gust=(s.actor.dataset.ultimate?1.7:1)*(.7*Math.sin(t*3.08+p)+.30*Math.sin(t*4.61+p*1.67));
    const follow=.74*Math.sin(t*3.08+p-.91)+.26*Math.sin(t*2.21+p*1.23);
    const a=s.action||rest;
    return [
      2.8*weight+a.drive, -3.2*breath+a.bend,                      // torso
      2.1*breath, 1.8*breath+.9*weight+a.drive*.36,                // shoulders, nod
      rig.hair*gust+a.trail*.82, -rig.hair*.42*follow-a.trail*.34, // hair ends
      rig.hair*.51*follow+a.trail*.31, -rig.hair*.32*gust-(s.actor.dataset.ultimate?6:0),
      rig.cloth*follow+a.trail, -rig.cloth*.52*gust+a.trail*.26,   // hem
      2.6*Math.sin(t*2.08+p+.4)+a.reach, -3.2*breath-a.reach*.34,
      -a.drive*.27, 1.1*breath+a.bend*.73                         // knees
    ];
  }

  // Paint upper and lower lids over the original eyes, then pass the entire face
  // through the same head movement. The palette and eyelid shapes follow each portrait.
  const lidImages=new Map();
  function lidsFor(id,step,ultimate,pose) {
    const key=ultimate ? id+'/'+pose+'/'+step : step ? id+'/'+step : 'open';
    if(lidImages.has(key))return lidImages.get(key);
    const rest=(10-step)/10, upper=.02-1.65*rest, lower=.02+1.48*rest;
    function edge(y){return 'M-1.12 '+y+' Q.05 '+(y+.48)+' 1.12 '+(y-.13);}
    let ink='';
    if(ultimate){
      const [hx,hy]=rigs[id][pose], color=AVTournamentFighters.color(id);
      ink='<g transform="translate('+hx+' '+hy+')"><path d="M-39 -23 L-50 -47 -25 -36 -17 -52 -5 -33 13 -40 6 -21 -16 -13Z" fill="#ffc03d" stroke="#8e481b" stroke-width="2"/>'+
        '<path d="M-31 -29 L-19 -43 -9 -27 -20 -17Z" fill="'+color+'" stroke="#fff8cd" stroke-width="3"/></g>';
      if(pose==='idle'&&step<4){
        for(const [x,y,rx,ry] of rigs[id].eyes){
          ink+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx*.86+'" ry="'+ry*.77+'" fill="'+color+'" opacity=".82"/>'+
            '<circle cx="'+x+'" cy="'+y+'" r="'+rx*.43+'" fill="#fffde8"/>';
        }
      }
    }
    if(step)rigs[id].eyes.forEach(([x,y,rx,ry,angle,skin],i)=>{
      ink+='<defs><clipPath id="e'+i+'"><ellipse rx="1" ry="1"/></clipPath></defs>'+
        '<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+rx+' '+ry+')" clip-path="url(#e'+i+')">'+
        '<path fill="'+skin+'" d="'+edge(upper)+' V-1.4 H-1.12Z '+edge(lower)+' V1.4 H-1.12Z"/>'+
        '<path fill="none" stroke="#693b2b" stroke-width="'+(i?1.05:1.5)+'" stroke-linecap="round" vector-effect="non-scaling-stroke" d="'+edge(upper)+'"/></g>';
    });
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 384 384">'+ink+'</svg>';
    const url='data:image/svg+xml,'+encodeURIComponent(svg);lidImages.set(key,url);return url;
  }
  function render(s) {
    const id=s.actor.dataset.fighter, rig=rigs[id];
    if(!rig) {delete s.actor.dataset.avArticulated;return;}
    const identity=id+'/'+s.actor.dataset.playerId;
    if(identity!==s.identity){
      let seed=s.side==='blue'?23:137;
      for(const ch of identity)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;
      s.identity=identity;s.seed=seed;s.phase=(seed%628)/100;s.clock=0;
    }
    if(s.geometry && !fit(s))return;
    const pose=s.actor.dataset.pose||'idle', w=poseWeights(id,pose), a=channels(s,rig), px=s.pixels.data;
    costume(s,rig,pose);
    const step=Number(s.actor.dataset.walk)||0;
    for(let n=0,k=0;n<w.length;n+=lanes,k+=4){
      const dx=w[n]*a[0]+w[n+1]*a[2]+w[n+2]*a[3]+w[n+3]*a[4]+w[n+4]*a[6]+w[n+5]*a[8]+w[n+6]*a[10]+w[n+7]*a[12];
      const dy=w[n]*a[1]+w[n+3]*a[5]+w[n+4]*a[7]+w[n+5]*a[9]+w[n+6]*a[11]+w[n+7]*a[13];
      const stride=w[n+8]*step;
      px[k]=127.5-(dx+stride*23)*255/span;px[k+1]=127.5-(dy-Math.max(0,stride)*17)*255/span;
    }
    s.ctx.putImageData(s.pixels,0,0);
    const cycle=3.7+(s.seed%137)/100, at=(s.clock+(s.seed%223)/100)%cycle;
    const closed=pose==='idle' && at<.22 ? beat(at,0,.078,.103,.22) : 0;
    const lid=lidsFor(id,enabled()?Math.round(closed*10):0,!!s.actor.dataset.ultimate,pose);
    if(lid!==s.lid){s.lid=lid;s.lids.setAttribute('href',lid);}
    s.map.setAttribute('href',s.small.toDataURL());
    if(enabled() && s.actor.dataset.avArticulated!==id) s.actor.dataset.avArticulated=id;
  }

  let request=null, previous=null;
  function enabled(){return !media.matches&&!document.body.classList.contains('fx-off');}
  function awake(){return enabled() && !document.hidden && battle.classList.contains('active') &&
    !document.body.classList.contains('avle-editing1580') && !(typeof paused!=='undefined'&&paused) &&
    Object.values(sides).some(s=>rigs[s.actor.dataset.fighter]);}
  function tick(now) {
    request=null;if(!awake()){previous=null;return;}
    if(previous===null || now-previous>=1000/(document.documentElement.dataset.graphics==='low'?15:28)-1){
      const delta=previous===null?0:Math.min(.1,(now-previous)/1000);previous=now;
      for(const s of Object.values(sides)){s.clock+=delta;render(s);}
    }
    request=requestAnimationFrame(tick);
  }
  let wasEnabled=enabled();
  function wake() {
    if(wasEnabled!==enabled()){
      wasEnabled=enabled();
      for(const s of Object.values(sides))s.geometry=true;
    }
    if(!enabled() || !battle.classList.contains('active')){
      for(const s of Object.values(sides))delete s.actor.dataset.avArticulated;
    }
    for(const s of Object.values(sides)){
      if(s.actor.dataset.avArticulated!==s.actor.dataset.fighter)delete s.actor.dataset.avArticulated;
      if(!enabled() && battle.classList.contains('active') && s.actor.dataset.fighter && (Number(s.actor.dataset.gear)||s.actor.dataset.ultimate)){
        s.geometry=true;render(s);
      }
    }
    if(awake()){if(request===null)request=requestAnimationFrame(tick);}
    else{if(request!==null)cancelAnimationFrame(request);request=null;previous=null;}
  }
  const observe=new MutationObserver(wake);
  for(const s of Object.values(sides)){
    observe.observe(s.actor,{attributes:true,attributeFilter:['data-fighter','data-player-id','data-gear','data-ultimate','data-pose']});
    new ResizeObserver(()=>{
      s.geometry=true;
      if(s.actor.dataset.avArticulated) fit(s);
      wake();
    }).observe(s.actor);
  }
  for(const el of [battle,document.body,document.getElementById('pause')])observe.observe(el,{attributes:true,attributeFilter:['class']});
  media.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
  window.addEventListener('pagehide',()=>{if(request!==null)cancelAnimationFrame(request);});
  window.AVTournamentRig={setAction,clearAction};wake();
})();
