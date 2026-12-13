/* Distances here use one fighter's height. The combat canvas mirrors the whole scene for Red. */
(() => {
  'use strict';
  const tau = 2*Math.PI;
  const clamp = n => Math.max(0,Math.min(1,n));
  function line(c,points,color,width) {
    c.beginPath();
    points.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function ellipse(c,x,y,rx,ry,color,width=0,tilt=0) {
    c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,tau);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    else{c.fillStyle=color;c.fill();}
  }
  function wave(c,x,y,width,height,phase,color,thickness) {
    const path=[];
    for(let i=0;i<=36;i++){
      const f=i/36;
      path.push([x+f*width,y+Math.sin(f*tau+phase)*height]);
    }
    line(c,path,color,thickness);
  }
  function leaf(c,x,y,size,angle,color) {
    c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(-size,0);
    c.quadraticCurveTo(-size*.12,-size*.72,size,0);
    c.quadraticCurveTo(0,size*.68,-size,0);c.fillStyle=color;c.fill();
    line(c,[[-size*.7,0],[size*.76,0]],'#e8ffd4',size*.10);c.restore();
  }
  const art = {
    lakan(c,{x,y,t,color}) {
      // A flying crown with a revolving sunburst and a ruby at its centre.
      for(let i=0;i<12;i++){
        const a=i*tau/12+t*6, r=i%2?.26:.34;
        line(c,[[x+Math.cos(a)*.20,y+Math.sin(a)*.20],[x+Math.cos(a)*r,y+Math.sin(a)*r]],color,.021);
      }
      c.save();c.translate(x,y);c.rotate(Math.sin(t*20)*.12);
      const crown=[[-.13,.115],[-.208,-.116],[-.08,-.033],[0,-.187],[.08,-.033],[.208,-.116],[.13,.115],[-.13,.115]];
      line(c,crown,'#fff1a7',.022);c.fillStyle='#ff9c24';c.fill();
      ellipse(c,0,.024,.044,.055,'#ea2644');
      line(c,[[-.125,.088],[.125,.088]],'#fff4bb',.018);c.restore();
    },
    tala(c,{span,dy,u,t,color}) {
      for(let i=0;i<5;i++){
        const f=clamp(u-i*.06), x=span*f,y=dy*f-(.21+i*.095)*Math.sin(f*Math.PI);
        const r=.16-i*.021, pts=[];
        line(c,[[x-.34,y-.08],[x,y]],i%2?'#ba98ff':color,.05-i*.007);
        for(let j=0;j<=10;j++){
          const a=j*tau/10+t*10+i,d=j%2?r*.48:r;
          pts.push([x+d*Math.cos(a),y+d*Math.sin(a)]);
        }
        line(c,pts,'#d2faff',.015);c.fillStyle=i?'#a779ff':'#fff8aa';c.fill();
      }
    },
    bakun(c,{x,y,t,color}) {
      const points=[];
      for(let i=0;i<=45;i++){
        const f=i/45;points.push([x-f*.96,y+Math.sin(f*10+t*13)*.17*f]);
      }
      line(c,points,'#037868',.105);line(c,points,color,.055);
      for(let i=4;i<43;i+=4)leaf(c,points[i][0],points[i][1]-.068,.07,.91,'#ffdc76');
      c.save();c.translate(x,y);
      line(c,[[-.23,-.19],[-.04,-.09],[-.09,-.22],[.10,-.04],[.24,-.012],[.21,.085],[-.10,.08],[-.23,-.19]],'#ffe591',.015);
      c.fillStyle='#10ac8d';c.fill();ellipse(c,.025,-.034,.038,.019,'#fff997',0,.38);
      wave(c,.08,.064,.24,.04,t*23,'#f6ffe6',.012);c.restore();
    },
    mayari(c,{x,y,t,color}) {
      c.save();c.translate(x,y);c.rotate(t*12);
      for(let i=0;i<8;i++){
        c.rotate(tau/8);leaf(c,.30+.04*Math.sin(t*23),0,.071,.55,i%2?'#fff1f0':color);
      }
      c.beginPath();c.arc(0,0,.205,.86,tau-.86);c.bezierCurveTo(-.114,-.16,-.114,.16,.134,.155);
      c.fillStyle='#ffe69a';c.fill();c.lineWidth=.017;c.strokeStyle='#fffce4';c.stroke();c.restore();
    },
    siklab(c,{x,y,t,color}) {
      const wing=.19+.10*Math.sin(t*28);
      wave(c,x-.61,y,.54,.044,t*16,'#ffab30',.048);
      c.save();c.translate(x,y);c.beginPath();c.moveTo(.23,-.035);
      c.lineTo(.105,-.10);c.quadraticCurveTo(.02,-.12,-.18,-wing);
      c.lineTo(-.13,-.11);c.lineTo(-.30,-wing*.74);c.lineTo(-.18,-.025);
      c.lineTo(-.42,.10);c.lineTo(-.13,.075);c.quadraticCurveTo(-.17,.17,-.23,wing*.75);
      c.quadraticCurveTo(.02,.12,.095,.024);c.closePath();c.fillStyle=color;c.fill();
      c.strokeStyle='#ffe697';c.lineWidth=.014;c.stroke();ellipse(c,.11,-.052,.012,.012,'#fff9cf');c.restore();
    },
    agos(c,{x,floor,t}) {
      const y=floor-.04, crest=.42+.06*Math.sin(t*15);
      c.save();c.translate(x,y);
      c.beginPath();c.moveTo(-.57,0);c.bezierCurveTo(-.30,-.04,-.28,-crest,.12,-crest);
      c.bezierCurveTo(.30,-crest,.35,-.20,.17,-.17);c.bezierCurveTo(.21,-.32,.04,-.32,.025,-.21);
      c.quadraticCurveTo(0,-.10,.23,0);c.closePath();c.fillStyle='#269dd2';c.fill();
      c.strokeStyle='#c9ffff';c.lineWidth=.026;c.stroke();
      for(let i=0;i<6;i++)ellipse(c,.02+i*.045,-crest-.05*Math.sin(t*16+i)-.05,.018,.027,'#d9fffb',0,.5);
      wave(c,-.55,-.035,.65,.018,t*17,'#8cecf1',.018);c.restore();
    },
    bato(c,{span,floor,u,tail}) {
      for(let i=0;i<7;i++){
        const f=(i+1)/7, rise=clamp((u-f+.22)/.22), h=(.18+.23*f)*rise*(1-.7*tail);
        if(!rise)continue;
        const x=span*f, y=floor-.012, w=Math.min(.16,span/18);
        c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w*.78,y-h*.85);c.lineTo(x+w*.16,y-h);
        c.lineTo(x+w,y-h*.64);c.lineTo(x+w*1.22,y);c.closePath();c.fillStyle='#956441';c.fill();
        line(c,[[x-w*.78,y-h*.85],[x+w*.16,y-h],[x+w,y-h*.64]],'#ffe1a1',.023);
        line(c,[[x+w*.16,y-h],[x+w*.22,y-h*.38],[x-w*.1,y-h*.18]],'#dca561',.016);
        ellipse(c,x-w*1.3,y-h*.65-.03,.027,.019,'#ecc38a',0,.4);
      }
    },
    habagat(c,{x,y,t,color}) {
      for(let j=0;j<3;j++){
        const points=[];
        for(let i=0;i<=38;i++){
          const f=i/38,a=f*4.9+t*21+j*2.09,r=.16+.20*f;
          points.push([x+Math.cos(a)*r,y+Math.sin(a)*r*.56+(f-.5)*.32]);
        }
        line(c,points,j===1?'#e2fff0':color,j===1?.027:.016);
        leaf(c,x-.19-j*.16,y+Math.sin(t*16+j)*.14,.055-j*.007,t*8+j,'#76c881');
      }
    },
    kidlat(c,{span,dy,u,t,color}) {
      const end=span*u, path=[];
      for(let i=0;i<=12;i++)path.push([end*i/12,dy*u*i/12+((i===0||i===12)?0:(i%2?1:-1)*(.10+.04*Math.sin(i*2+t*10)))]);
      line(c,path,color,.071);line(c,path,'#fffacc',.022);
      for(let i=3;i<12;i+=4){
        const [x,y]=path[i];
        line(c,[[x,y],[x-.09,y-.14],[x+.018,y-.22],[x-.07,y-.34]],'#fff5ad',.022);
      }
    },
    alab(c,{x,y,u,t}) {
      for(let j=0;j<2;j++){
        const trail=[];
        for(let i=0;i<=36;i++){
          const f=i/36,a=f*4.9+t*15+j*Math.PI;
          trail.push([x-.64*(1-f)+Math.cos(a)*.15,y+Math.sin(a)*(.10+.18*f)]);
        }
        line(c,trail,j?'#ff6544':'#ffb137',.058);line(c,trail,j?'#ffc370':'#fff1aa',.019);
        const tip=trail.at(-1);
        ellipse(c,tip[0],tip[1],.075,.036,'#fff0a1',0,Math.sin(u*7+j));
      }
    },
    perlas(c,{x,y,span,dy,t,u}) {
      const width=Math.min(.88,span*u);
      wave(c,x-width,y,width,.105,t*15,'#6ee9e4',.038);
      wave(c,x-width,y-.035,width,.075,t*15+.8,'#e2fcff',.014);
      for(let i=0;i<8;i++){
        const f=i/7, px=x-width*(1-f), py=y+Math.sin(f*tau+t*15)*.105;
        const r=.022+.027*f;ellipse(c,px,py,r,r,'#c7faff');
        ellipse(c,px-r*.26,py-r*.34,r*.28,r*.24,'#fff');
      }
      if(u>.76)ellipse(c,span,dy,(u-.76)*.68+.045,(u-.76)*1.27+.06,'#a6f8ff',.017,-.15);
    },
    luntian(c,{x,dy,u,t}) {
      const path=[], curls=Math.max(1.5,x*1.65);
      for(let i=0;i<=48;i++){
        const f=i/48;
        path.push([x*f,dy*u*f+.10*Math.sin(f*curls*2.5+t*3)]);
      }
      line(c,path,'#357b57',.057);line(c,path,'#a7ee75',.021);
      for(let i=6;i<48;i+=6){
        const [px,py]=path[i], side=i%12?1:-1;
        leaf(c,px,py+side*.053,.096,side*.76+t*.15,'#7ac951');
      }
    },
    amihan(c,{span,dy,u,t}) {
      for(let j=0;j<3;j++){
        const f=clamp(u-j*.046), px=span*f, py=dy*f-.53*Math.sin(Math.PI*f)+(j-1)*.084;
        const angle=Math.atan2(dy-.53*Math.PI*Math.cos(Math.PI*f),span);
        c.save();c.translate(px,py);c.rotate(angle);
        leaf(c,-.06,0,.18,0,j===1?'#b4c6ff':'#eee7ff');
        for(let i=1;i<=4;i++)line(c,[[-.19+i*.044,0],[-.23+i*.044,-.065+.008*i]],'#7786cf',.009);
        c.restore();
      }
    },
    sinag(c,{x,y,t,u,color}) {
      for(let i=0;i<12;i++){
        const a=i*tau/12+t*3, dx=Math.cos(a), dy=Math.sin(a), length=i%2?.22:.29;
        line(c,[[x+dx*.14,y+dy*.14],[x+dx*length,y+dy*length]],color,.021);
      }
      ellipse(c,x,y,.134,.134,'#ffc74a');ellipse(c,x,y,.088,.088,'#fff1a6');
      ellipse(c,x,y,.16+.038*Math.sin(u*Math.PI),.16+.038*Math.sin(u*Math.PI),'#ffed99',.013);
    }
  };
  function draw(c,id,t,hit,sourceX,sourceY,targetX,targetY,floorY,size,color) {
    if(!art[id] || t<.19 || t>hit+.22) return;
    const u=clamp((t-.19)/(hit-.19)), tail=clamp((t-hit)/.22);
    const span=(targetX-sourceX)/size,dy=(targetY-sourceY)/size;
    c.save();c.translate(sourceX,sourceY);c.scale(size,size);
    c.globalAlpha=clamp((t-.19)/.055)*(1-tail);
    art[id](c,{t,u,tail,span,dy,x:span*u,y:dy*u,floor:(floorY-sourceY)/size,color});
    c.restore();
  }
  window.AVTournamentSignatures={draw};
})();
