/* Effect paths are mirrored between the two live Tournament actor positions. */
(() => {
  'use strict';
  const field = document.getElementById('arena'), canvas = document.createElement('canvas');
  canvas.className = 'av-tourney-effect'; canvas.setAttribute('aria-hidden','true'); field.append(canvas);
  const ctx = canvas.getContext('2d');
  const actors = {blue:document.getElementById('bluePhoto'),red:document.getElementById('redPhoto')};
  function measure() {
    const box = field.getBoundingClientRect(), start = {};
    for (const [side,actor] of Object.entries(actors)) {
      const r = actor.getBoundingClientRect();
      start[side] = {x:(r.left+r.width/2-box.left)/box.width, feet:(r.bottom-box.top)/box.height,
        tall:Math.min(r.height,actor.dataset.fighter ? r.width : r.height)/box.height};
    }
    return start;
  }
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mq.matches || document.body.classList.contains('fx-off');
  const clamp = x => Math.max(0,Math.min(1,x));
  function ramp(t,a,b) {const x = clamp((t-a)/(b-a)); return x*x*(3-2*x);}
  const gate = (t,a,b,c,d) => ramp(t,a,b)*(1-ramp(t,c,d));
  const arc = (t,a,b) => Math.sin(Math.PI * clamp((t-a)/(b-a)));
  const tau = Math.PI*2;
  function position(side, distance, lift, lean, pose, stretch) {
    const actor = actors[side], face = side === 'blue' ? 1 : -1;
    actor.style.setProperty('--av-fx-x',distance.toFixed(2)+'px');
    actor.style.setProperty('--av-fx-y',(-lift).toFixed(2)+'px');
    actor.style.setProperty('--av-fx-rotate',(face*lean)+'deg');
    actor.style.setProperty('--av-fx-scale',stretch);
    actor.style.setProperty('--av-fx-height',stretch);
    if (actor.dataset.pose !== pose) {
      actor.dataset.pose = pose;
      if (actor.dataset.fighter) actor.src = window.AVTournamentFighters.frame(actor.dataset.fighter,pose);
    }
  }
  function clear() {
    field.style.removeProperty('--camera-scale');field.style.removeProperty('--camera-origin');
    window.AVTournamentRig?.clearAction();
    ctx?.setTransform(1,0,0,1,0,0);ctx?.clearRect(0,0,canvas.width,canvas.height);
    for (const actor of Object.values(actors)) {
      if (actor.dataset.pose && actor.dataset.fighter) actor.src = window.AVTournamentFighters.frame(actor.dataset.fighter);
      delete actor.dataset.pose;
      for (const prop of ['--av-fx-x','--av-fx-y','--av-fx-rotate','--av-fx-scale','--av-fx-height']) actor.style.removeProperty(prop);
    }
  }
  function stroke(points, color, width, close=false, fill=null) {
    ctx.beginPath();points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (close) ctx.closePath();
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    if (width) {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  function oval(x,y,rx,ry,color,width=0,angle=0) {
    if (rx<.2 || ry<.2) return;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,tau);
    if (width) {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();} else {ctx.fillStyle=color;ctx.fill();}
  }
  function star(x,y,size,color,spin=0) {
    const pts=[];
    for (let i=0;i<10;i++) {
      const a=spin+i*Math.PI/5-Math.PI/2, r=size*(i%2?.44:1);
      pts.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);
    }
    stroke(pts,'#fff1b8',1.5,true,color);
  }
  function impact(t,hit,x,y,size,color) {
    const u=(t-hit)/.24;
    if (u<0||u>=1) return;
    ctx.save();ctx.globalAlpha=1-u;
    oval(x,y,size*(.13+u*.45),size*(.09+u*.36),'#fff9cb',Math.max(1,size*.025*(1-u)));
    for (let i=0;i<11;i++) {
      const a=tau*i/11+.16, r=size*(.10+u*.46), len=size*(.05+.12*(i%3)/2)*(1-u);
      stroke([[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a)*(r+len),y+Math.sin(a)*(r+len)]],i%2?'#fff7c9':color,2+(i%3));
    }
    ctx.restore();
  }
  function projectile(t,hit,sx,sy,dx,dy,h,col) {
    if (t<.22||t>hit+.055)return;
    const u=clamp((t-.22)/(hit-.22)), x=sx+(dx-sx)*u, y=sy+(dy-sy)*u-Math.sin(u*Math.PI)*h*.1;
    const trail=h*(.13+.27*Math.sin(u*Math.PI));
    for (let i=2;i>=0;i--) {
      const offset=(i-1)*h*.04;
      ctx.beginPath();ctx.moveTo(x-trail,y+offset);
      ctx.quadraticCurveTo(x-trail*.4,y+offset+h*.06*Math.sin(u*12+i),x,y);
      ctx.strokeStyle=i===1?'#fff3ae':col;ctx.lineWidth=(i===1?.032:.013)*h;ctx.stroke();
    }
    oval(x,y,h*.083,h*.056,col);oval(x+h*.014,y-h*.004,h*.054,h*.03,'#fff8d5');
    oval(x,y,h*.106,h*.070,'#fff6ac',2,-.25);
  }
  function lightning(t,hit,sx,sy,dx,dy,h,col) {
    if(t<.20||t>hit+.15)return;
    const u=clamp((t-.2)/(hit-.2)),end=sx+(dx-sx)*u;
    ctx.save();ctx.globalAlpha=1-ramp(t,hit,hit+.15);
    for(let j=0;j<3;j++){
      const line=[];
      for(let i=0;i<12;i++){
        const f=i/11,zig=(i===0||i===11)?0:(i%2?1:-1)*(.05+.02*j)*h;
        line.push([sx+(end-sx)*f,sy+(dy-sy)*f+zig+(j-1)*h*.045]);
      }
      stroke(line,j===1?'#fffab7':col,j===1?4:2);
    }
    for(let i=0;i<7;i++){
      const y=sy+(i-3)*h*.047,delta=(i%3)*h*.06;
      stroke([[end-h*.27-delta,y+h*.03],[end-h*.04,y]],i%2?col:'#ffffd1',2);
    }
    ctx.restore();
  }
  function vortex(t,hit,ax,ay,dx,dy,h,col) {
    if(t<.16||t>hit+.16)return;
    const u=clamp((t-.16)/(hit-.16)),x=ax+(dx-ax)*ramp(t,.35,hit),y=ay+(dy-ay)*ramp(t,.35,hit);
    ctx.save();ctx.globalAlpha=1-ramp(t,hit,hit+.16);
    for(let j=0;j<3;j++){
      const pts=[];
      for(let i=0;i<=38;i++){
        const f=i/38,a=t*16+j*2.1+f*5.1,rad=h*(.13+.19*u)*(.6+.4*f);
        pts.push([x+Math.cos(a)*rad,y+Math.sin(a)*rad*.45+(f-.5)*h*.22]);
      }
      stroke(pts,j===1?'#fff8cf':col,j===1?4:3);
    }
    ctx.restore();
  }
  function fallingStars(t,hit,dx,dy,h,col) {
    for(let i=0;i<3;i++){
      const end=hit+i*.065, start=end-.32, u=(t-start)/(end-start);
      if(u<0||u>1)continue;
      const x=dx+(i-1)*h*.12+(1-u)*h*.24,y=dy-(1-u*u)*h*(.64+i*.08);
      stroke([[x+h*.12,y-h*.27],[x,y]],col,4);
      stroke([[x+h*.15,y-h*.24],[x+h*.02,y]],'#fff5bb',2);
      star(x,y,h*(i===0?.105:.070),col,t*6+i);
    }
  }
  function prepare(w,h) {
    const dpr=Math.min(devicePixelRatio||1,document.documentElement.dataset.graphics==='high'?2:1);
    if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
    if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
    ctx?.setTransform(dpr,0,0,dpr,0,0);ctx?.clearRect(0,0,w,h);
  }
  function burst(side,t,color,level=null) {
    if(!ctx||reduced())return;
    const w=field.clientWidth,h=field.clientHeight;
    if(!w||!h)return;
    prepare(w,h);
    const actor=measure()[side],d=actor.tall*h,x=actor.x*w,y=actor.feet*h-d*.50;
    const transform=level===null, power=transform?1:level/5;
    ctx.save();
    ctx.globalAlpha=gate(t,0,.13,.73,1);
    ctx.globalCompositeOperation='lighter';
    const glow=ctx.createRadialGradient(x,y,0,x,y,d*.62);
    glow.addColorStop(0,color+'32');glow.addColorStop(1,color+'00');
    oval(x,y,d*.63,d*.63,glow);
    for(let i=0;i<3;i++){
      const u=(t*1.6+i/3)%1;
      oval(x,y+d*(.45-.91*u),d*(.23+.18*Math.sin(u*Math.PI)),d*.063,i===1?'#ffe294':color,1.7,.10*Math.sin(t*7+i));
    }
    const rays=10+Math.floor(16*power);
    for(let i=0;i<rays;i++){
      const angle=tau*i/rays+t*.65, r=d*(.29+.28*((t*1.4+i*.31)%1));
      const px=x+r*Math.cos(angle),py=y+r*Math.sin(angle);
      if(transform&&i%2===0)stroke([[px,py],[px+Math.cos(angle)*d*.18,py+Math.sin(angle)*d*.18]],color,2.4);
      else star(px,py,d*(.012+.019*power),i%2?'#ffe383':color,t*6);
    }
    ctx.restore();
  }
  function draw(ex,t) {
    const w=field.clientWidth,h=field.clientHeight;
    if(!w||!h)return;
    prepare(w,h);
    const kind=ex.skill.motion || ex.skill.id, fighter=ex.skill.fighter, hit=ex.skill.hitAt, side=ex.side, mirror=side==='red',col=ex.color;
    let ax=.25, lift=0,lean=0;
    const wind=gate(t,.01,.14,.20,.32);
    ax-=wind*.026;lean-=wind*8;
    if(kind==='pulse'){ax+=.075*gate(t,.18,.35,.63,.90);lean+=12*gate(t,.19,.36,.58,.78);}
    if(kind==='dash'){ax+=.425*gate(t,.19,.46,.58,.91);lean+=20*gate(t,.19,.39,.52,.8);lift=.045*arc(t,.22,.62);}
    if(kind==='spiral'){ax+=.36*gate(t,.21,.56,.7,.96);lift=.26*arc(t,.22,.72);lean+=21*Math.sin(t*9)*gate(t,.18,.32,.67,.9);}
    if(kind==='star'){ax+=.17*gate(t,.15,.42,.69,.96);lift=.30*arc(t,.15,.65);lean+=-16*gate(t,.15,.32,.48,.75)+13*gate(t,.49,.61,.68,.8);}
    if(fighter==='lakan'){lift=.105*arc(t,.18,.69);lean-=9*arc(t,.16,.45);}
    if(fighter==='tala'){lift=.32*arc(t,.13,.83);lean+=11*arc(t,.30,.75);}
    if(fighter==='bakun')lean+=15*Math.sin(t*14)*arc(t,.20,.80);
    if(fighter==='mayari'){ax+=.07*arc(t,.22,.62);lift=.20*arc(t,.20,.68);}
    if(fighter==='bato'){ax=.25+.045*gate(t,.24,.45,.70,.90);lift=.12*arc(t,.18,.46);lean=12*gate(t,.43,.50,.64,.84);}
    if(fighter==='habagat')lean+=20*Math.sin(t*16)*gate(t,.20,.34,.61,.84);
    if(fighter==='kidlat')ax+=.045*arc(t,.16,.33)-.035*arc(t,.31,.42);
    if(fighter==='amihan'){lift=.33*arc(t,.15,.77);lean+=10*gate(t,.48,.62,.74,.88);}
    if(fighter==='sinag'){ax=.25+.04*arc(t,.20,.88);lift=.15*arc(t,.18,.79);lean=0;}
    if(fighter==='perlas')lean-=13*arc(t,.25,.57);
    if(fighter==='alab')lean+=13*Math.sin(t*19)*gate(t,.20,.32,.65,.85);
    if(fighter==='luntian')lean+=8*gate(t,.36,.50,.65,.85);
    if(ex.ultimate){
      ax-=.05*gate(t,.03,.17,.20,.34);
      lift+=.105*arc(t,.05,.70);
      lean-=12*arc(t,.04,.29);
    }
    let recoil=gate(t,hit,hit+.055,hit+.09,.97);
    if(ex.reduced){ax=.25;lift=0;lean=0;recoil=0;}
    const defend=gate(t,.34,.48,.81,.94), pose=t<.15||t>.92?'idle':'cast';
    const start=ex.start[side], targetStart=ex.start[ex.defenderSide];
    const direction=mirror?-1:1, span=Math.abs(targetStart.x-start.x)*w;
    const travel=(ax-.25)*2*span, pushed=.09*span*recoil;
    // Scale slightly into the distance at the top of a jump so the entire pose stays on screen.
    const depth=1-lift*.83, up=Math.min(lift*h,Math.max(0,(start.feet-.04-start.tall*depth)*h));
    // Project actors, backdrop and particle canvas around the same impact point.
    // Keep names, HP and the question fixed so the camera never moves a control.
    const zoom=ex.ultimate&&!ex.reduced&&document.documentElement.dataset.graphics==='high'?
      .104*gate(t,.08,.47,.68,.97):0;
    const focus=.5+direction*.11;
    if(zoom){
      field.style.setProperty('--camera-origin',100*focus+'%');
      field.style.setProperty('--camera-scale',1+zoom);
    }else field.style.removeProperty('--camera-scale');
    function project(who,origin,x,y,angle,stance,size){
      position(who,x+zoom*((origin.x-focus)*w+x),y+zoom*((.67-origin.feet)*h+y),angle,stance,size*(1+zoom));
    }
    project(side,start,direction*travel,up,lean,pose,depth*(1+.025*wind));
    project(ex.defenderSide,targetStart,direction*pushed,.014*h*recoil,-12*recoil,defend>.1?'guard':'idle',1-.02*recoil);
    window.AVTournamentRig?.setAction(ex,t);
    if(!ctx)return;
    const size=Math.max(20,Math.min(start.tall,targetStart.tall)*h);
    const sourceX=(mirror?1-start.x:start.x)*w, targetX=(mirror?1-targetStart.x:targetStart.x)*w;
    const sy=(start.feet-start.tall*.56)*h, base=targetStart.feet*h,dy=(targetStart.feet-targetStart.tall*.56)*h;
    ctx.save();
    if(mirror){ctx.translate(w,0);ctx.scale(-1,1);}
    ctx.lineCap='round';ctx.lineJoin='round';
    const target=targetX+pushed-size*.055;
    if(!ex.reduced){
      if(ex.ultimate){
        const charge=gate(t,.01,.15,.52,.71), progress=ramp(t,.23,hit);
        ctx.save();
        ctx.globalAlpha=charge;
        const orbX=sourceX+travel,orbY=sy-up;
        for(let i=0;i<3;i++){
          oval(orbX,orbY,size*(.24+.09*i),size*.14,i===1?'#ffed9b':col,2.3,t*5+i*1.05);
        }
        const end=sourceX+(target-sourceX)*progress;
        for(let i=0;i<14;i++){
          const f=i/14,angle=f*tau*1.5+t*15;
          star(sourceX+(end-sourceX)*f,sy+(dy-sy)*f+Math.sin(angle)*size*.15,size*.022,col,angle);
        }
        ctx.restore();
        impact(t,hit+.028,target,dy,size*1.56,'#ffe494');
      }
      if(fighter) window.AVTournamentSignatures.draw(ctx,fighter,t,hit,sourceX+size*.16,sy,target,dy,base,size,col);
      else if(kind==='pulse') projectile(t,hit,sourceX+size*.16,sy,target,dy,size,col);
      else if(kind==='dash') lightning(t,hit,sourceX,sy,target,dy,size,col);
      else if(kind==='spiral') vortex(t,hit,sourceX+travel,sy-up,target,dy,size,col);
      else if(kind==='star') fallingStars(t,hit,target,dy,size,col);
      impact(t,hit,target,dy,size,col);
    }
    if(t>=hit&&t<.96){
      ctx.globalAlpha=1-ramp(t,.82,.96);
      const y=Math.max(24,(base-size*.86)-(ex.reduced?0:(t-hit)*size*.25));
      ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#122735';ctx.fillStyle='#fff4a1';
      ctx.font='900 '+Math.max(18,Math.min(46,size*.14))+'px "Segoe UI",sans-serif';
      ctx.translate(target,y);if(mirror)ctx.scale(-1,1);
      ctx.strokeText('−'+ex.damage+' HP',0,0);ctx.fillText('−'+ex.damage+' HP',0,0);
    }
    ctx.restore();
  }
  const notes = {
    pulse:[[260,.14,0,'sine'],[520,.14,.10,'sine']],
    dash:[[680,.08,0,'triangle'],[345,.11,.06,'triangle']],
    spiral:[[300,.12,0,'sine'],[400,.12,.09,'sine'],[530,.14,.18,'sine']],
    star:[[740,.16,0,'sine'],[554,.15,.11,'sine'],[370,.18,.23,'triangle']]
  };
  function castSound(skill) {
    for (const [pitch,seconds,delay,wave] of notes[skill]) tone(pitch,seconds,delay,wave,.065);
  }
  window.AVTournamentMotion={draw,clear,reduced,castSound,measure,burst};
})();
