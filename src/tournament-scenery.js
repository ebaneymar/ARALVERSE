/* Animated scenery stays behind the original actors and never receives input. */
(() => {
  'use strict';
  const arena=document.getElementById('arena'),battle=document.getElementById('battle');
  const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const stage=document.createElement('div'),canvas=document.createElement('canvas');
  stage.className='av-vista';stage.setAttribute('aria-hidden','true');stage.append(canvas);arena.prepend(stage);
  const c=canvas.getContext('2d');
  if(!c)return;
  const venues={
    schoolyard:       {row:.63,gap:.18,band:'#137250',trim:'#f5cb52',light:'#fff7b2',flag:.20},
    'athletics-oval': {row:.62,gap:.12,band:'#17416d',trim:'#f8db7b',light:'#d9f8ff',flag:.14},
    'reading-garden': {row:.64,gap:.26,band:'#166250',trim:'#e7b065',light:'#fff5a9',flag:.22},
    'covered-court':  {row:.66,gap:.14,band:'#06616f',trim:'#ffbf35',light:'#ffe488',flag:.19},
    'fiesta-stage':   {row:.66,gap:.22,band:'#751f37',trim:'#ffdc70',light:'#ffc764',flag:.25}
  };
  const tau=2*Math.PI;
  function dot(x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function line(x,y,u,v,color,width){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function flagLine(w,h,t,v){
    const colors=['#ef433a','#ffe450','#197de5','#fff6cd','#ed912d'];
    const size=Math.min(h*.072,w*.032);
    for(let side=0;side<2;side++){
      c.save();if(side){c.translate(w,0);c.scale(-1,1)}
      const y=i=>h*(v.flag+.135*Math.sin(Math.PI*i/20)-i*.002)+Math.sin(t*1.4+i*.29)*size*.06;
      for(let i=0;i<20;i++){
        const x=w*i/40,d=w/40,k=(x+d*.5);
        line(x,y(i),x+d,y(i+1),'#37251b',1.5);
        const tip=k+size*.20*Math.sin(t*2.8+i*.64+side);
        const bottom=y(i+.5)+size*(.98+.12*Math.cos(t*2+i*.85));
        c.beginPath();c.moveTo(x+d*.04,y(i));c.lineTo(x+d*.95,y(i+1));c.lineTo(tip,bottom);c.closePath();
        c.fillStyle=colors[(i+side*3)%colors.length];c.fill();
        c.beginPath();c.moveTo(k,y(i+.5));c.lineTo(x+d*.95,y(i+1));c.lineTo(tip,bottom);
        c.fillStyle='rgba(72,14,20,.20)';c.fill();
        if(i%2===0)dot(x,y(i),1.8,'#fff8cb');
      }
      c.restore();
    }
  }
  // Articulated arms on two staggered rows of spectators. Keep the center lane open.
  function audience(w,h,t,v){
    const unit=Math.min(w/58,h/21), bottom=v.row*h, width=w*(.5-v.gap);
    const count=Math.max(4,Math.floor(width/unit));
    const complex=root.dataset.graphics!=='low';
    c.lineCap='round';
    c.save();c.globalAlpha=.9;
    for(let side=0;side<2;side++){
      c.save();if(side){c.translate(w,0);c.scale(-1,1)}
      c.fillStyle=v.band;c.fillRect(0,bottom-unit*.85,width,unit*1.1);
      for(let row=complex?1:0;row>=0;row--){
        for(let i=0;i<count;i++){
          const seed=i*17+row*7+side*13,phase=t*(2.6+seed%4*.25)+seed;
          const lift=Math.pow(.5+.5*Math.sin(phase),2);
          const x=(i+.45+row*.25)*width/count, y=bottom-(row*.94+.34+.16*lift)*unit;
          const skin=['#b67046','#e8a564','#d18b57','#ffb976'][seed%4];
          const shirt=['#fff4dc','#fafbff',side?'#f3403b':'#2377d8','#ffcc41','#d3e4f4'][seed%5];
          c.save();c.translate(x,y);c.scale(unit,unit*(.89+seed%7*.034));
          line(-.16,0,-.22,.45,'#253053',.18);line(.16,0,.22,.45,'#263450',.18);
          line(0,-.52,0,-.04,'#263950',.62);
          line(0,-.55,0,-.1,shirt,.6);
          line(-.15,-.52,-.17,-.10,'#37274145',.18);
          line(.05,-.52,.05,-.37,side?'#a72f29':'#0e4380',.07);
          for(const d of [-1,1]){
            const raised=(seed%3!==0||d===1)?lift:.03;
            const elbow=d*(.36+.1*raised), ey=-.31-raised*.5;
            const hand=elbow+d*(.09+.08*Math.cos(phase)), hy=ey-.10-.32*raised;
            line(d*.18,-.57,elbow,ey,shirt,.17);
            line(elbow,ey,hand,hy,skin,.12);dot(hand,hy,.084,skin);
          }
          dot(0,-1,.342,'#251a22');dot(.025,-.9,.286,skin);
          dot(-.06,-.93,.242,'#652f2736');
          dot(-.12,-1.16,.20,'#2a2231');dot(.12,-1.16,.17,'#2a2231');
          if(seed%3===0)dot(-.3,-1.12,.17,'#21192a');
          if(seed%4===1)line(-.24,-1.18,.25,-1.18,side?'#e73d47':'#2f70e0',.08);
          if(seed%7===2){
            const tip=.42+.18*Math.cos(phase), y=-1.53-.3*lift;
            line(.41,-.49,tip,y,'#fdcd60',.052);
            c.fillStyle=side?'#ed3047':'#1862d8';c.beginPath();
            c.moveTo(tip,y);c.lineTo(tip+.52,y+.1);c.lineTo(tip,y+.33);c.fill();
          }
          dot(-.07,-.91,.033,'#38232a');dot(.165,-.91,.033,'#38232a');
          line(.02,-.783,.095,-.783,'#813535',.052);
          c.restore();
        }
      }
      line(0,bottom+unit*.24,width,bottom+unit*.24,'#102447',unit*.24);
      line(0,bottom+unit*.22,width,bottom+unit*.22,v.trim,unit*.11);
      c.restore();
    }
    c.restore();
  }
  function crest(w,h,v){
    const x=w/2,y=h*.847;
    c.save();c.translate(x,y);c.scale(w*.083,h*.076);c.globalAlpha=.82;
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);c.beginPath();
      c.moveTo(-.12,.35);c.lineTo(-.085,.82);c.lineTo(0,1.02);c.lineTo(.085,.82);c.lineTo(.12,.35);
      c.fillStyle=v.trim;c.fill();line(-.18,.42,-.17,.77,'#ffe797',.042);line(.18,.42,.17,.77,'#ffe797',.042);
    }
    dot(0,0,.44,'#fff3b0');dot(0,0,.38,v.trim);c.restore();
  }
  function sunlight(w,h,t,v){
    const x=w*(.18+.06*Math.sin(t*.44));
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<3;i++){
      const start=x+i*w*.24,spread=w*(.06+i*.014);
      c.beginPath();c.moveTo(start,0);c.lineTo(start+spread,0);c.lineTo(start+spread*3,h);c.lineTo(start+spread*1.15,h);
      const light=c.createLinearGradient(0,0,0,h);light.addColorStop(0,v.light+'72');light.addColorStop(1,v.light+'00');c.fillStyle=light;c.fill();
    }
    for(let i=0;i<38;i++){
      const x=(i*127+w+t*6)%w,y=h*(.78-((i*.312+t*.034)%1)*.73);
      c.globalAlpha=.35+.32*Math.sin(i+t*1.9);dot(x,y,h*(.002+i%4*.0006),'#fff5b5');
    }
    c.restore();
  }
  let raf=0,previous=0,time=0;
  function draw(){
    const w=canvas.width,h=canvas.height,v=venues[arena.dataset.venue]||venues.schoolyard;
    c.clearRect(0,0,w,h);
    audience(w,h,time,v);flagLine(w,h,time,v);crest(w,h,v);
    if(root.dataset.graphics==='high')sunlight(w,h,time,v);
  }
  const visible=()=>battle.classList.contains('active')&&!document.hidden&&!battle.dataset.entrance;
  const running=()=>visible()&&!paused&&!document.body.classList.contains('avle-editing1580')&&
    !reduce.matches&&!document.body.classList.contains('fx-off')&&root.dataset.graphics!=='low';
  function tick(now){
    raf=0;if(!running())return;
    if(now-previous>=(root.dataset.graphics==='high'?65:105)){
      time+=Math.min(.15,(now-previous)/1000);previous=now;draw();
    }
    raf=requestAnimationFrame(tick);
  }
  function refresh(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;
    if(!visible()||!arena.clientWidth)return;
    const scale=Math.min(1,(root.dataset.graphics==='high'?1780:1152)/arena.clientWidth);
    canvas.width=Math.round(arena.clientWidth*scale);canvas.height=Math.round(arena.clientHeight*scale);
    draw();previous=performance.now();
    if(running())raf=requestAnimationFrame(tick);
  }
  const watch=new MutationObserver(refresh);
  for(const el of [battle,root,arena,document.body,document.getElementById('pause')]){
    watch.observe(el,{attributes:true,attributeFilter:['class','data-venue','data-entrance','data-graphics']});
  }
  new ResizeObserver(refresh).observe(arena);
  reduce.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pagehide',()=>cancelAnimationFrame(raf));
})();
