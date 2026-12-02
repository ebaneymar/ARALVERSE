// The arena presents one exchange. The classroom game owns the questions, HP and score.
(() => {
  'use strict';
  const BOSSES = [
    {
      id: 'trash',
      name: 'Basura Boy',
      skill: 'Buhawi ng Basura',
      tint: '#aadd61',
      clear: 'Malinis na ang bakuran!'
    },
    {
      id: 'bully',
      name: 'Bully Boy',
      skill: 'Suntok ng Panunukso',
      tint: '#dda7ff',
      clear: 'May puwang ang lahat sa laro!'
    },
    {
      id: 'noise',
      name: 'Ingay Girl',
      skill: 'Sigaw-Sabog',
      tint: '#ff9fb8',
      clear: 'Nakikinig na ang buong klase!'
    }
  ];
  const SKILLS = [
    { name: 'Walis Ipoipo', color: '#aaffad', edge: '#2a9b69' },
    { name: 'Kalasag ng Kabaitan', color: '#ffe3a4', edge: '#e26486' },
    { name: 'Alon ng Katahimikan', color: '#97fff1', edge: '#178eae' }
  ];
  const names = ['hero', ...BOSSES.map((boss) => boss.id)];
  const artDirectory = 'assets/bayanihan-arena/';
  const canvas = document.getElementById('arenaCanvas'),
    ctx = canvas.getContext('2d', { alpha: false });
  const fightField = document.getElementById('fightField');
  const fightHud = document.getElementById('fightHud');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const images = {};
  const H = 430,
    TAU = Math.PI * 2,
    endTime = 5.85;
  const clamp = (number, minimum, maximum) => Math.max(minimum, Math.min(maximum, number));
  const unit = (number) => clamp(number, 0, 1);
  const ease = (value) => {
    const n = unit(value);
    return n * n * (3 - 2 * n);
  };
  const mix = (from, to, amount) => from + (to - from) * amount;
  let W = 1200,
    dpr = 1,
    cw = 0,
    ch = 0,
    frameId = null,
    fieldHeight = H,
    hudHeight = 0;
  let loaded = false,
    visible = false,
    layoutPaused = false,
    pausedAt = null;
  let bossId = 0,
    skillIndex = 0,
    scale = 1,
    victory = false,
    active = null;
  let audioOn = false,
    ac = null;
  const noise = (n) => {
    const v = Math.sin(n * 12.9898 + 7.4) * 43758.5453;
    return v - Math.floor(v);
  };
  const band = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)));
  const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    cw = r.width;
    ch = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(cw * dpr),
      height = Math.round(ch * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    W = (H * cw) / ch;
    fieldHeight = fightField.clientHeight * H / ch;
    hudHeight = fightHud.offsetHeight * H / ch;
  }
  function path(points, fill, stroke, width = 2, closed = true) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (closed) ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function ellipse(x, y, rx, ry, fill, stroke, width = 2, rotation = 0) {
    if (rx <= 0 || ry <= 0) return;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, TAU);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  function curve(x1, y1, cx, cy, x2, y2, stroke, width = 3) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function line(x1, y1, x2, y2, color, width) {
    path(
      [
        [x1, y1],
        [x2, y2]
      ],
      null,
      color,
      width,
      false
    );
  }
  function burst(x, y, outer, inner, n, fill, stroke = null, rot = 0) {
    let p = [];
    for (let i = 0; i < n * 2; i++) {
      let a = rot + (Math.PI * i) / n,
        r = i % 2 ? inner : outer;
      p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    path(p, fill, stroke, 2);
  }
  function shine(x, y, r, color = '#fff4a5') {
    burst(x, y, r, r * 0.22, 4, color, null, Math.PI * 0.5);
  }
  function glow(x, y, r, color) {
    if (r <= 0) return;
    let g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    ellipse(x, y, r, r, g);
  }
  function ringArc(x, y, rx, ry, start, end, color, w, rotation = 0) {
    if (rx <= 0 || ry <= 0) return;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, start, end);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function shadow(x, y, w, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ellipse(x, y, w, Math.max(5, w * 0.135), '#162f36');
    ellipse(x, y, w * 0.6, Math.max(3, w * 0.075), '#10252a');
    ctx.restore();
  }
  function heart(x, y, r, fill, stroke) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 16, r / 16);
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-25, -2, -13, -21, 0, -10);
    ctx.bezierCurveTo(13, -21, 25, -2, 0, 14);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
    ctx.restore();
  }
  function sprite(name, pose, x, foot, height, tilt = 0, wide = 1, tall = 1, alpha = 1) {
    const im = images[name + '-' + pose];
    if (!im) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, foot);
    ctx.rotate(tilt);
    ctx.scale(wide, tall);
    const w = (height * im.naturalWidth) / im.naturalHeight;
    ctx.drawImage(im, -w / 2, -height, w, height);
    ctx.restore();
  }
  function paper(x, y, r, angle, type) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(r / 12, r / 12);
    if (type === 0) {
      path(
        [
          [-10, -7],
          [4, -10],
          [12, -3],
          [7, 7],
          [-5, 9],
          [-12, 1]
        ],
        '#fff2cc',
        '#665649',
        1.8
      );
      path(
        [
          [-10, -7],
          [-2, 1],
          [4, -10],
          [6, 3],
          [12, -3]
        ],
        null,
        '#9d8c64',
        1.1,
        false
      );
      line(-2, 1, -5, 9, '#9d8c64', 1.2);
    } else if (type === 1) {
      path(
        [
          [-9, -6],
          [-5, -4],
          [5, -4],
          [10, -7],
          [9, 7],
          [4, 4],
          [-5, 4],
          [-10, 7]
        ],
        '#ff945b',
        '#803f43',
        1.6
      );
      line(-2, -3, 1, 3, '#ffee96', 2.2);
    } else {
      path(
        [
          [-7, -5],
          [1, -5],
          [3, -9],
          [8, -9],
          [8, -5],
          [10, -3],
          [10, 4],
          [-6, 7],
          [-10, 4],
          [-10, -2]
        ],
        '#74dfdd',
        '#246975',
        1.7
      );
      line(-5, 0, 3, -2, '#e7fff0', 2.1);
    }
    ctx.restore();
  }
  function bubble(x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(r / 25, r / 25);
    path(
      [
        [-23, -8],
        [-16, -18],
        [-6, -16],
        [0, -23],
        [7, -15],
        [21, -18],
        [19, -6],
        [27, -1],
        [19, 6],
        [20, 14],
        [4, 13],
        [-11, 23],
        [-9, 12],
        [-22, 10],
        [-18, 2],
        [-27, -2]
      ],
      '#ba82ee',
      '#452354',
      2.8
    );
    let pts = [];
    for (let i = 0; i < 32; i++) {
      const a = i * 0.54;
      pts.push([Math.cos(a) * 8 + i * 0.42 - 7, Math.sin(a) * 5 - 1]);
    }
    path(pts, null, '#452354', 2.2, false);
    ctx.restore();
  }
  function musicNote(x, y, r, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ellipse(-r * 0.22, r * 0.2, r * 0.33, r * 0.22, color, null, 1, -0.45);
    line(0, r * 0.13, 0, -r * 0.64, color, r * 0.15);
    curve(0, -r * 0.63, r * 0.57, -r * 0.48, r * 0.45, -r * 0.18, color, r * 0.15);
    ctx.restore();
  }
  function broom(x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(r / 48, r / 48);
    line(-34, 17, 39, -22, '#563b2d', 6);
    line(-34, 15, 39, -24, '#ffdb8a', 3);
    path(
      [
        [-4, -1],
        [5, 7],
        [-23, 35],
        [-31, 34],
        [-35, 40],
        [-42, 34],
        [-49, 35],
        [-47, 28],
        [-50, 24]
      ],
      '#f8c557',
      '#715039',
      2.4
    );
    for (let j = 0; j < 5; j++) line(-3 + j, 4 + j * 0.6, -44 + j * 3.7, 28 + j * 1.1, '#d38e35', 1.5);
    line(-8, 0, 3, 12, '#1d8e78', 4);
    ctx.restore();
  }
  function crest(x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r / 35, r / 35);
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(17, -21, 29, -21);
    ctx.quadraticCurveTo(31, 8, 22, 16);
    ctx.quadraticCurveTo(9, 31, 0, 34);
    ctx.quadraticCurveTo(-29, 22, -29, -20);
    ctx.quadraticCurveTo(-13, -22, 0, -32);
    ctx.closePath();
    ctx.fillStyle = '#f5a2a2';
    ctx.strokeStyle = '#fff3c6';
    ctx.lineWidth = 4;
    ctx.fill();
    ctx.stroke();
    heart(0, 0, 14, '#fff7c3', '#c45173');
    ctx.restore();
  }
  function measure() {
    // Leave both sets of feet above the question panel, including after a projector resize.
    const ground = fieldHeight - Math.min(12, fieldHeight * 0.04);
    const room = Math.max(1, ground - hudHeight - 4);
    const heroH = Math.min(room * 0.75, W * 0.29);
    const bossH = Math.min(room * 0.82, W * 0.365) * scale;
    const heroX = W * 0.235;
    const bossX = W * 0.73;
    return { ground, heroH, bossH, heroX, bossX };
  }
  function actors(t, clock, m, f) {
    const motion = reduced.matches ? 0.24 : 1,
      { ground, heroH, bossH, heroX, bossX } = m;
    const span = bossX - heroX;
    const idle = f && !reduced.matches ? 1 : 0;
    let hero = {
      x: heroX,
      y: ground + idle * Math.sin(clock * 2.6) * 1.5,
      h: heroH,
      tilt: idle * Math.sin(clock * 2) * 0.018,
      w: 1,
      v: 1,
      pose: 'idle'
    };
    let boss = {
      x: bossX,
      y: ground - 4 + idle * Math.sin(clock * 2.3 + 0.6) * 3.5,
      h: bossH,
      tilt: idle * Math.sin(clock * 1.9) * 0.022,
      w: 1,
      v: 1 + idle * Math.sin(clock * 2.2) * 0.009,
      pose: 'idle'
    };
    if (!f) {
      if (victory) {
        boss.pose = 'guard';
        boss.h *= 0.73;
        boss.tilt = 0.1;
        hero.y -= 7 + idle * Math.abs(Math.sin(clock * 2)) * 8;
      }
      return { hero, boss };
    }
    const wind = band(t, 0, 0.49, 0.69, 1.01);
    const bossLunge = band(t, 0.71, 1.1, 1.45, 2.22);
    const distance = [0.205, 0.47, 0.14][bossId];
    const defend = band(t, 1.22, 1.53, 2.8, 3.19);
    const hCharge = band(t, 2.41, 2.86, 3.05, 3.39);
    let dash = f.damage ? band(t, 2.95, 3.52, 4.25, 4.92) : 0;
    let recoil = 0;
    for (const hit of f.hitTimes) {
      const dt = t - hit;
      if (dt >= 0 && dt < 0.42) recoil += Math.exp(-dt * 8) * Math.sin(Math.min(dt / 0.085, 1) * 1.57);
    }
    boss.x += motion * (span * 0.035 * wind - span * distance * bossLunge + span * 0.055 * recoil);
    boss.tilt += motion * (0.13 * wind - 0.11 * bossLunge + 0.21 * recoil);
    boss.y -= motion * (Math.sin(Math.PI * bossLunge) * 27 + recoil * 17);
    boss.w = 1 + 0.07 * wind + 0.05 * recoil;
    boss.v = 1 - 0.09 * wind - 0.14 * recoil;
    if (t > 0.73 && t < 1.86) boss.pose = 'cast';
    if (f.hitTimes.length && t > f.hitTimes[0] && t < f.hitTimes[f.hitTimes.length - 1] + 0.64)
      boss.pose = 'guard';
    if (f.wins && t > 4.45) {
      const p = ease((t - 4.45) / 0.65);
      boss.pose = 'guard';
      boss.h *= 1 - 0.27 * p;
      boss.tilt += 0.1 * p;
    }
    hero.x +=
      motion *
      (span * (skillIndex === 1 ? 0.475 : skillIndex === 2 ? 0.29 : 0.43) * dash - 22 * hCharge - 11 * defend);
    hero.y -= motion * (45 * bump(t, 3.02, 3.82) + 24 * bump(t, 4.23, 4.88)) * Number(f.damage > 0);
    hero.tilt += motion * (-0.07 * defend - 0.08 * hCharge + 0.1 * dash);
    hero.v = 1 - 0.09 * hCharge + 0.035 * dash;
    hero.w = 1 + 0.045 * hCharge;
    if (t > 1.16 && t < 3.04) hero.pose = 'guard';
    if (f.damage && t >= 3.04 && t < 4.64) hero.pose = 'cast';
    return { hero, boss };
  }
  function background(clock, ground) {
    const img = images.courtyard;
    if (!img) return;
    const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight, (H - ground) / (img.naturalHeight * 0.30));
    const sw = W / sc,
      sh = H / sc;
    ctx.drawImage(
      img,
      (img.naturalWidth - sw) * 0.5,
      clamp(img.naturalHeight * 0.70 - (ground / H) * sh, 0, img.naturalHeight - sh),
      sw,
      sh,
      -1,
      -1,
      W + 2,
      H + 2
    );
    const gradient = ctx.createLinearGradient(0, H * 0.64, 0, H);
    gradient.addColorStop(0, '#153d4300');
    gradient.addColorStop(1, '#263c3d38');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    if (!active || reduced.matches) return;
    for (let i = 0; i < 9; i++) {
      const xx = ((noise(i + 5) * W + clock * (6 + i * 0.6)) % (W + 30)) - 15;
      const yy = noise(i + 16) * H * 0.8 + Math.sin(clock * 0.6 + i) * 9;
      ctx.save();
      ctx.globalAlpha = 0.48;
      ellipse(xx, yy, 2 + (i % 3), 1.3, i % 3 === 0 ? '#ffdc77' : '#fff0b9', null, 0, clock * 0.5 + i);
      ctx.restore();
    }
  }
  function charge(actor, col, amt, clock, dir) {
    if (amt <= 0) return;
    const x = actor.x + dir * actor.h * 0.22,
      y = actor.y - actor.h * 0.55;
    ctx.save();
    ctx.globalAlpha = amt * 0.8;
    glow(x, y, 43 * amt, col + 'bb');
    for (let i = 0; i < 10; i++) {
      const a = clock * (reduced.matches ? 0.2 : 3) + (i * TAU) / 10;
      const r = 14 + noise(i + 2) * 35 + 10 * (1 - amt);
      line(
        x + Math.cos(a) * r,
        y + Math.sin(a) * r * 0.85,
        x + Math.cos(a) * (r + 8),
        y + Math.sin(a) * (r + 8) * 0.85,
        i % 2 ? col : '#fff3bb',
        2 + (i % 3)
      );
    }
    ctx.restore();
  }
  function bossAttack(t, m, h, b) {
    if (t < 0.68 || t > 2.13) return;
    const start = m.bossX - (m.bossX - m.heroX) * [0.13, 0.29, 0.12][bossId] - b.h * 0.16;
    const end = m.heroX + h.h * 0.23,
      ys = m.ground - b.h * 0.55,
      ye = m.ground - h.h * 0.52;
    if (bossId === 0) {
      for (let i = 0; i < 16; i++) {
        const p = (t - 0.79 - i * 0.025) / 0.93;
        if (p < 0 || p > 1) continue;
        const a = i * 2.4 + p * 7,
          amp = Math.sin(p * Math.PI) * (17 + (i % 4) * 6);
        const x = mix(start, end, ease(p)) + Math.cos(a) * amp * 0.32;
        const y = mix(ys, ye, p) - Math.sin(p * Math.PI) * 31 + Math.sin(a) * amp;
        if (i % 3 === 0)
          ringArc(x + 8, y, 18 + 15 * Math.sin(p * Math.PI), 6 + p * 5, 0.15, 4.8, '#daf8a5', 2, -0.18);
        paper(x, y, 11 + noise(i + 31) * 11, a, i % 3);
      }
      const p = unit((t - 0.9) / 0.84),
        xx = mix(start, end, p),
        yy = mix(ys, ye, p) - Math.sin(Math.PI * p) * 26;
      if (p > 0 && p < 1)
        for (let k = 0; k < 3; k++)
          ringArc(
            xx + k * 9,
            yy + (k - 1) * 11,
            33 - k * 4,
            8,
            0.2 + p,
            5.7 + p,
            k === 1 ? '#fff5ac' : '#8cdda4',
            3,
            -0.14
          );
    } else if (bossId === 1) {
      for (let i = 0; i < 4; i++) {
        const p = (t - 0.91 - i * 0.088) / 0.77;
        if (p < 0 || p > 1) continue;
        const x = mix(start, end, ease(p));
        const y = mix(ys, ye, p) + Math.sin(Math.PI * p) * (i % 2 ? -23 : 20);
        for (let q = 0; q < 3; q++)
          line(x + 12, y - 8 + q * 7, x + 38 + q * 8, y - 12 + q * 8, '#ecd1ff', 2 + q * 0.4);
        bubble(x, y, i === 0 ? 43 : 27 + 3 * i, Math.sin(p * 5 + i) * 0.2);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const p = (t - 0.84 - i * 0.08) / 0.91;
        if (p < 0 || p > 1) continue;
        let x = mix(start, end, p),
          y = mix(ys, ye, p),
          r = 21 + 64 * p;
        ringArc(x + r * 0.12, y, r * 0.55, r, 1.66, 4.65, '#872e66', 10);
        ringArc(x + r * 0.12, y, r * 0.55, r, 1.66, 4.65, i % 2 ? '#ffadc2' : '#fff29a', 6);
        if (i % 2 === 0)
          musicNote(x + 12, y + ((i % 3) - 1) * (19 + p * 11), 18 + p * 7, p * 0.5 - 0.2, '#67355e');
      }
    }
  }
  function block(t, h) {
    const p = band(t, 1.33, 1.64, 2.15, 2.49);
    if (!p) return;
    const x = h.x + h.h * 0.22,
      y = h.y - h.h * 0.48;
    ctx.save();
    ctx.globalAlpha = p;
    const r = h.h * 0.46;
    ellipse(x, y, r * 0.49, r, '#89ffe32b', '#e4ffde', 3.7, 0.055);
    ringArc(x, y, r * 0.51 + 5, r + 3, -1.48, 1.47, '#42c6cc', 4, 0.055);
    for (let i = 0; i < 6; i++) {
      let a = -1.25 + i * 0.51;
      shine(x + Math.cos(a) * r * 0.46, y + Math.sin(a) * r, 3 + (i % 3), '#fff8cf');
    }
    if (t > 1.65 && t < 2.1) {
      const q = unit((t - 1.65) / 0.45);
      ctx.globalAlpha = 1 - q;
      burst(x + r * 0.5, y - 3, 6 + 26 * q, 4, 8, '#fff799', '#68d4cf', q);
    }
    ctx.restore();
  }
  function counter(t, h, b, f) {
    const s = skillIndex,
      col = SKILLS[s].color;
    f.hitTimes.forEach((hit, i) => {
      const travel = i === 0 ? 0.59 : 0.44;
      const p = (t - hit + travel) / travel;
      if (p < 0 || p > 1) return;
      const start = h.x + h.h * 0.22,
        end = b.x - b.h * 0.14;
      const x = mix(start, end, p),
        y = mix(h.y - h.h * 0.53, b.y - b.h * 0.49, p) - Math.sin(p * Math.PI) * (i % 2 ? 26 : 15);
      const r = (s === 1 ? 42 : 47) * (0.66 + 0.55 * f.strength);
      if (s === 0) {
        for (let j = 0; j < 3; j++) {
          ringArc(
            x - 7 - j * 9,
            y + 5 * (j - 1),
            r * (1.05 + j * 0.12),
            r * (0.44 + j * 0.15),
            2.4 + p * 2,
            7.5 + p * 2,
            j % 2 ? '#f7ffe2' : '#45c6a6',
            3 + j,
            -0.28
          );
        }
        broom(x, y, r, -0.25 + p * 1.0 + i * 0.2);
        for (let j = 0; j < 4; j++) {
          const dx = x - 22 - j * 11;
          ellipse(
            dx,
            y + Math.sin(p * 9 + j * 2) * 12,
            5 + j * 0.35,
            2.3,
            j % 2 ? '#edff99' : '#63ce80',
            null,
            0,
            j + p
          );
        }
      } else if (s === 1) {
        for (let j = 3; j > 0; j--) {
          ctx.save();
          ctx.globalAlpha = 0.5 * (1 - j * 0.18);
          crest(x - j * 13, y + (j % 2) * 3, r * (1 - j * 0.11));
          ctx.restore();
        }
        crest(x, y, r);
        for (let j = 0; j < 4; j++)
          heart(x - 11 - j * 11, y + Math.sin(p * 8 + j * 2) * 17, 5 - j * 0.5, '#ffdbbe', '#ba5775');
      } else {
        for (let j = 0; j < 5; j++) {
          const xx = x - j * 12;
          ringArc(
            xx,
            y,
            r * (0.43 + j * 0.025),
            r * (0.85 + j * 0.07),
            -1.34,
            1.34,
            j % 2 ? '#f3ffe8' : '#42d6dc',
            5
          );
        }
        const pts = [];
        for (let j = 0; j < 23; j++)
          pts.push([x - j * 4.3, y + Math.sin(j * 0.8 + p * 7) * Math.sin((j / 22) * Math.PI) * 12]);
        path(pts, null, '#e2ffef', 2.3, false);
      }
      glow(x, y, r * 1.33, col + '30');
    });
  }
  function impact(t, b, f) {
    const sk = skillIndex,
      co = SKILLS[sk],
      factor = 0.65 + f.strength * 0.65;
    const x = b.x - b.h * 0.12,
      y = b.y - b.h * 0.52;
    f.hitTimes.forEach((hit, i) => {
      const p = (t - hit) / 0.55;
      if (p < 0 || p > 1) return;
      const xx = x + (i % 2 ? 12 : -6),
        yy = y + (i % 2 ? -8 : 4);
      ctx.save();
      ctx.globalAlpha = 1 - p;
      if (p < 0.6) {
        const e = 1 - p / 0.6;
        burst(xx, yy, (21 + 26 * e) * factor, 10 * e + 4, 9, co.color, co.edge, i * 0.73);
        shine(xx, yy, 23 * e + 7, '#fffae3');
      }
      const count = reduced.matches ? 5 : 12;
      for (let j = 0; j < count; j++) {
        const a = (j / count) * TAU + i * 0.7,
          dist = (13 + (32 + 17 * noise(j + i * 11)) * p) * factor,
          rx = xx + Math.cos(a) * dist,
          ry = yy + Math.sin(a) * dist;
        if (sk === 1 && j % 3 === 0) heart(rx, ry, (5 + 3 * (1 - p)) * factor, '#ffbac1', '#9e5274');
        else if (sk === 0 && j % 3 === 1) ellipse(rx, ry, 7 * factor, 2.6 * factor, '#d4f589', '#5f9d64', 1, a);
        else
          line(
            rx,
            ry,
            rx + Math.cos(a) * 9 * (1 - p),
            ry + Math.sin(a) * 9 * (1 - p),
            j % 2 ? '#fff9d3' : co.color,
            2.6
          );
      }
      ctx.restore();
    });
  }
  function outcomeBits(t, b, f) {
    if (!f.wins || t < 4.47) return;
    const p = unit((t - 4.47) / 1.33),
      x = b.x,
      y = b.y - b.h * 0.5,
      col = SKILLS[skillIndex].color;
    const n = reduced.matches ? 7 : 23;
    for (let i = 0; i < n; i++) {
      let ox = (noise(i + 177) - 0.5) * 190,
        oy = (noise(i + 311) - 0.5) * 60 - 67;
      if (bossId === 0) {
        const destX = b.x + b.h * 0.34,
          destY = b.y - b.h * 0.42;
        const part = unit(p * 1.32 - noise(i + 70) * 0.26);
        if (part >= 1) continue;
        paper(
          mix(x + ox, destX, part),
          mix(y + oy, destY, part) - Math.sin(part * Math.PI) * 35,
          5 + (1 - part) * 4,
          part * TAU + i,
          i % 3
        );
      } else if (bossId === 1) {
        ctx.save();
        ctx.globalAlpha = 1 - p;
        heart(x + ox * p, y + oy * p - 32 * p, 5 + (i % 4), '#ffdeb7', '#bc6682');
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = 1 - p;
        shine(x + ox * p, y + oy * p - 16 * p, 3 + (i % 5), col);
        ctx.restore();
      }
    }
  }
  function numberPop(t, b, f) {
    const last = f.hitTimes[f.hitTimes.length - 1];
    if (last === undefined || t < last || t > last + 1.22) return;
    const p = unit((t - last) / 1.22),
      scale = 1 + 0.18 * (1 - unit(p / 0.18));
    const x = clamp(b.x + b.h * 0.19, 61, W - 63),
      y = clamp(b.y - b.h * 0.72 - 22 * p, Math.min(hudHeight + 20, fieldHeight / 2), fieldHeight - 29);
    ctx.save();
    ctx.globalAlpha = unit((1 - p) / 0.24);
    ctx.translate(x, y);
    ctx.rotate(-0.075);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'italic 900 48px "AV Modern UI", "Segoe UI", sans-serif';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#302e39';
    ctx.fillStyle = '#ffe483';
    ctx.strokeText('−' + f.damage, 0, 0);
    ctx.fillText('−' + f.damage, 0, 0);
    ctx.font = 'bold 11px system-ui';
    ctx.lineWidth = 4;
    ctx.strokeText('DAMAGE', 2, 26);
    ctx.fillStyle = '#fff8df';
    ctx.fillText('DAMAGE', 2, 26);
    ctx.restore();
  }
  function render(now) {
    if (!ctx || !cw || !ch) return;
    const clock = now / 1000;
    const f = active;
    const t = f ? (now - f.start) / 1000 : 0,
      m = measure();
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = '#687d69';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    let shake = 0,
      zoom = 0;
    if (f && !reduced.matches) {
      for (const hit of f.hitTimes) {
        const dt = t - hit;
        if (dt >= 0 && dt < 0.24) shake += Math.exp(-dt * 17) * (1.6 + 2.7 * f.strength);
      }
      zoom = 0.025 * band(t, 0.62, 1.16, 1.72, 2.19) + 0.033 * band(t, 2.89, 3.5, 4.39, 4.93);
    }
    ctx.translate(W * 0.5 + Math.sin(t * 90) * shake, H * 0.53 + Math.cos(t * 86) * shake * 0.4);
    ctx.scale(1 + zoom, 1 + zoom);
    ctx.translate(-W * 0.5, -H * 0.53);
    background(clock, m.ground);
    if (loaded) {
      const { hero: h, boss: b } = actors(t, clock, m, f);
      shadow(h.x, m.ground + 1, h.h * 0.36, 0.29);
      shadow(b.x, m.ground - 1, b.h * 0.36, 0.3);
      if (f) {
        charge(b, BOSSES[bossId].tint, band(t, 0.02, 0.51, 0.75, 1), clock, -1);
        if (f.damage) charge(h, SKILLS[skillIndex].color, band(t, 2.48, 2.86, 3.09, 3.55), clock, 1);
      }
      if (f && !reduced.matches && t > 0.85 && t < 1.16) {
        sprite(names[bossId + 1], 'cast', b.x + 20, b.y + 2, b.h, b.tilt, b.w, b.v, 0.18);
      }
      if (f && !reduced.matches && f.damage && t > 3.1 && t < 3.52) {
        sprite('hero', 'cast', h.x - 30, h.y + 5, h.h, h.tilt, h.w, h.v, 0.18);
      }
      sprite(names[bossId + 1], b.pose, b.x, b.y, b.h, b.tilt, b.w, b.v);
      sprite('hero', h.pose, h.x, h.y, h.h, h.tilt, h.w, h.v);
      if (f) {
        bossAttack(t, m, h, b);
        block(t, h);
        if (f.damage) {
          counter(t, h, b, f);
          impact(t, b, f);
          outcomeBits(t, b, f);
          numberPop(t, b, f);
        }
      }
    }
    ctx.restore();
  }
  function sound(freq, to, duration, wave = 'sine', volume = 0.13, delay = 0) {
    if (!audioOn || !ac) return;
    const t = ac.currentTime + delay;
    const osc = ac.createOscillator(),
      gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, to), t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.017);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }
  function skillSound(event) {
    if (event === 'wind') sound([160, 115, 225][bossId], [450, 75, 480][bossId], 0.44, 'triangle', 0.08);
    else if (event === 'block') sound(510, 235, 0.18, 'sine', 0.12);
    else if (event === 'cast') {
      sound(210, 780, 0.35, 'sine', 0.09);
      sound(330, 950, 0.29, 'triangle', 0.05, 0.1);
    } else if (event === 'hit') {
      sound(155, 62, 0.14, 'triangle', 0.2);
      sound(710, 360, 0.12, 'sine', 0.06);
    } else if (event === 'win') {
      [392, 494, 587, 784].forEach((f, i) => sound(f, f * 1.015, 0.3, 'sine', 0.085, i * 0.09));
    }
  }

  function cueAt(time, fight) {
    const boss = BOSSES[bossId];
    let title,
      move,
      tone = 'ally';
    if (time < 1.98) {
      title = 'Skill ni ' + boss.name;
      move = boss.skill;
      tone = 'enemy';
    } else if (time < 2.57) {
      title = 'Depensa ng klase';
      move = 'Sangga!';
    } else if (time < 4.68) {
      title = fight.strength === 1 ? 'Sabay-sabay! · Skill ng klase' : 'Skill ng klase';
      move = SKILLS[skillIndex].name;
    } else if (fight.wins) {
      title = 'Panalo ang klase';
      move = boss.clear;
    } else {
      title = 'Tama ng klase';
      move =
        fight.hitCount > 1
          ? fight.hitCount + '-hit combo · ' + fight.damage + ' damage'
          : fight.damage + ' damage';
    }
    if (fight.lastMove === move) return;
    fight.lastMove = move;
    fight.onCue(title, move, tone);
  }
  function updateExchange(time, fight) {
    cueAt(time, fight);
    function fire(key, at, effect) {
      if (time >= at && !fight.played.has(key)) {
        fight.played.add(key);
        skillSound(effect);
      }
    }
    fire('wind', 0.52, 'wind');
    fire('block', 1.77, 'block');
    if (fight.damage) fire('cast', 2.96, 'cast');
    // Split the actual HP change across the visible impacts, including a finishing blow.
    const loss = fight.from - fight.to;
    let displayed = fight.from;
    fight.hitTimes.forEach((at, i) => {
      fire('hit' + i, at, 'hit');
      const before = Math.round((loss * i) / fight.hitCount),
        after = Math.round((loss * (i + 1)) / fight.hitCount);
      displayed -= (after - before) * ease((time - at) / 0.32);
    });
    displayed = Math.round(displayed);
    if (displayed !== fight.displayed) {
      fight.displayed = displayed;
      fight.onHealth(displayed);
    }
    if (fight.wins) fire('win', 4.72, 'win');
  }
  function finish() {
    if (!active) return;
    const fight = active;
    active = null;
    fight.onDone();
    requestDraw();
  }
  function play({ correct, size, damage, from, to, onCue, onHealth, onDone }) {
    if (active || !visible || layoutPaused || !Number.isSafeInteger(correct) || correct <= 0 || correct > size || damage <= 0) return false;
    const strength = correct / size;
    const hitTimes = strength >= 0.8 ? [3.55, 3.91, 4.27] : strength >= 0.5 ? [3.65, 4.12] : [3.8];
    active = {
      start: performance.now(),
      correct,
      strength,
      damage,
      from,
      to,
      hitTimes,
      hitCount: hitTimes.length,
      wins: to === 0,
      onCue,
      onHealth,
      onDone,
      played: new Set(),
      lastMove: '',
      displayed: from
    };
    cueAt(0, active);
    if (audioOn && ac) ac.resume().catch(() => {});
    updatePlayback();
    return true;
  }
  function requestDraw() {
    if (visible && !layoutPaused && !document.hidden && frameId === null) frameId = requestAnimationFrame(tick);
  }
  function tick(now) {
    frameId = null;
    const fight = active;
    if (fight) {
      const time = (now - fight.start) / 1000;
      if (time >= endTime) {
        finish();
        return;
      }
      updateExchange(time, fight);
    }
    render(now);
    if (active) requestDraw();
  }
  function updatePlayback() {
    const now = performance.now();
    if (!visible || layoutPaused || document.hidden) {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
      if (active && pausedAt === null) pausedAt = now;
      return;
    }
    if (active && pausedAt !== null) active.start += now - pausedAt;
    pausedAt = null;
    resize();
    requestDraw();
  }
  function setVisible(value) {
    visible = value;
    updatePlayback();
  }
  function setPaused(value) {
    layoutPaused = value;
    updatePlayback();
  }
  function setFighters(boss, skill) {
    bossId = boss;
    skillIndex = skill;
    victory = false;
    requestDraw();
  }
  function setSize(value) {
    scale = value;
    requestDraw();
  }
  function setVictory(value) {
    victory = value;
    requestDraw();
  }
  function toggleSound() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    if (audioOn) {
      audioOn = false;
      return false;
    }
    try {
      if (!ac) ac = new Audio();
      ac.resume().catch(() => {});
      audioOn = true;
    } catch {
      audioOn = false;
    }
    return audioOn;
  }
  async function loadArt() {
    if (!ctx) return;
    const poses = ['idle', 'cast', 'guard'];
    const keys = ['courtyard', ...names.flatMap((name) => poses.map((pose) => name + '-' + pose))];
    try {
      await Promise.all(
        keys.map(async (key) => {
          const image = new Image();
          image.src = artDirectory + key + '.webp';
          await image.decode();
          images[key] = image;
        })
      );
      loaded = true;
      canvas.classList.add('art-ready');
      requestDraw();
    } catch {
      // The still illustration, move captions and HP tally also work without a canvas scene.
    }
  }
  const observer = new ResizeObserver(() => {
    resize();
    requestDraw();
  });
  for (const element of [canvas, fightField, fightHud]) observer.observe(element);
  document.addEventListener('visibilitychange', updatePlayback);
  reduced.addEventListener('change', requestDraw);
  window.AVBayanihanArena = {
    bosses: BOSSES,
    skills: SKILLS,
    artDirectory,
    play,
    finish,
    setFighters,
    setSize,
    setVictory,
    setVisible,
    setPaused,
    toggleSound
  };
  loadArt();
})();
