// =============================================================
// render.js — Todo lo que se dibuja: fondo, nivel, personajes
// y marcador. Todo se dibuja con código (sin imágenes externas).
// =============================================================
(function () {
  const C = PJ.CFG, U = PJ.U;
  const R = {};

  // ---------- Fondo (siempre el mismo: semilla fija) ----------
  const bg = (function () {
    const rng = U.makeRng(12345);
    const clouds = [];
    for (let i = 0; i < 9; i++) clouds.push({ x: rng.range(0, 1800), y: rng.range(30, 170), s: rng.range(0.7, 1.4) });
    const far = [], mid = [], hills = [];
    for (let i = 0; i < 14; i++) far.push(rng.range(190, 300) - (i % 2 ? 0 : 50));
    for (let i = 0; i < 12; i++) mid.push(rng.range(260, 350) - (i % 2 ? 0 : 40));
    for (let i = 0; i < 10; i++) hills.push(rng.range(370, 420));
    return { clouds: clouds, far: far, mid: mid, hills: hills };
  })();

  // Dibuja una cordillera que se repite infinitamente (parallax)
  function drawRange(ctx, pts, step, offset, color, smooth) {
    const n = pts.length;
    const first = Math.floor(offset / step) - 1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-step, C.H);
    let prevX = null, prevY = null;
    for (let i = first; i * step - offset < C.W + step * 2; i++) {
      const sx = i * step - offset;
      const sy = pts[((i % n) + n) % n];
      if (prevX === null) ctx.lineTo(sx, sy);
      else if (smooth) ctx.quadraticCurveTo(prevX, prevY, (prevX + sx) / 2, (prevY + sy) / 2);
      else ctx.lineTo(sx, sy);
      prevX = sx; prevY = sy;
    }
    ctx.lineTo(C.W + step * 2, C.H);
    ctx.closePath();
    ctx.fill();
  }

  R.drawBackground = function (ctx, camX, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, C.H);
    sky.addColorStop(0, '#7CC4F0');
    sky.addColorStop(1, '#D9F1FB');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, C.W, C.H);

    // Sol
    ctx.fillStyle = '#FFF1B0';
    ctx.beginPath(); ctx.arc(C.W - 130, 95, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.arc(C.W - 130, 95, 36, 0, Math.PI * 2); ctx.fill();

    // Nubes (se mueven solas y con la cámara muy despacio)
    ctx.fillStyle = '#FFFFFF';
    for (const c of bg.clouds) {
      const x = (((c.x - camX * 0.1 - t * 8) % 1800) + 1800) % 1800 - 200;
      const s = c.s;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 46 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 24 * s, c.y - 9 * s, 28 * s, 14 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 22 * s, c.y - 4 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Montañas lejanas, medias y colinas: cada capa se mueve a distinta velocidad
    drawRange(ctx, bg.far, 110, camX * 0.15, '#A9C1D9', false);
    drawRange(ctx, bg.mid, 130, camX * 0.3, '#8BA7C4', false);
    drawRange(ctx, bg.hills, 140, camX * 0.55, '#82B86C', true);
  };

  // ---------- Lava ----------
  function drawLava(ctx, camX, t) {
    const top = C.LAVA_Y;
    ctx.fillStyle = '#B82A0C';
    ctx.fillRect(camX - 20, top, C.W + 40, C.H - top);
    ctx.fillStyle = '#E8590C';
    ctx.beginPath();
    ctx.moveTo(camX - 20, C.H);
    const start = Math.floor(camX / 16) * 16 - 16;
    for (let x = start; x <= camX + C.W + 32; x += 16) {
      ctx.lineTo(x, top + 6 + Math.sin(x * 0.05 + t * 3) * 3);
    }
    ctx.lineTo(camX + C.W + 32, C.H);
    ctx.fill();
    ctx.fillStyle = '#FFA94D';
    for (let x = start; x <= camX + C.W + 32; x += 16) {
      ctx.fillRect(x, top + 2 + Math.sin(x * 0.05 + t * 3) * 3, 16, 4);
    }
    // Burbujas
    ctx.fillStyle = '#FFD43B';
    for (let i = 0; i < 8; i++) {
      const bx = Math.floor(camX / 120) * 120 + i * 120 + 40;
      const ph = (t * 0.7 + U.hashInt(bx) % 100 / 100) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.fillRect(bx + (U.hashInt(bx + 7) % 40), top + 30 - ph * 20, 5, 5);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- Suelo ----------
  function drawGround(ctx, g, camX) {
    if (g.x > camX + C.W || g.x + g.w < camX) return;
    ctx.fillStyle = '#7A5530';
    ctx.fillRect(g.x, g.y, g.w, C.H - g.y);
    // Piedrecitas del suelo (siempre en el mismo sitio)
    ctx.fillStyle = '#664425';
    const from = Math.max(g.x, Math.floor(camX / 22) * 22 - 22);
    const to = Math.min(g.x + g.w - 8, camX + C.W);
    for (let xx = Math.ceil(from / 22) * 22; xx < to; xx += 22) {
      const h = U.hashInt(xx);
      ctx.fillRect(xx + (h % 10), g.y + 20 + (h >>> 4) % 26, 4, 4);
      ctx.fillRect(xx + (h >>> 8) % 14, g.y + 52 + (h >>> 12) % 20, 4, 4);
    }
    // Hierba
    ctx.fillStyle = '#4E9A3A';
    ctx.fillRect(g.x, g.y, g.w, 10);
    ctx.fillStyle = '#6CC04A';
    ctx.fillRect(g.x, g.y, g.w, 3);
    ctx.fillStyle = '#3E8A2E';
    for (let xx = Math.ceil(from / 8) * 8; xx < to; xx += 16) ctx.fillRect(xx, g.y + 10, 8, 4);
    // Bordes
    ctx.fillStyle = '#5A3D20';
    ctx.fillRect(g.x, g.y + 10, 4, C.H);
    ctx.fillRect(g.x + g.w - 4, g.y + 10, 4, C.H);
  }

  // ---------- Bloques (4 tipos) ----------
  function drawBlock(ctx, b, t) {
    let x = b.x, y = b.y;
    const s = C.TILE;
    if (b.kind === 'fall' && b.triggered && !b.falling) {
      x += (Math.random() - 0.5) * 4; // tiembla antes de caer
    }
    if (b.kind === 'normal') {
      ctx.fillStyle = '#8A5524'; ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#C8823A'; ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
      ctx.fillStyle = '#E0A25A'; ctx.fillRect(x + 3, y + 3, s - 6, 4); ctx.fillRect(x + 3, y + 3, 4, s - 6);
      ctx.fillStyle = '#8A5524';
      ctx.fillRect(x + 9, y + 9, 4, 4); ctx.fillRect(x + s - 13, y + 9, 4, 4);
      ctx.fillRect(x + 9, y + s - 13, 4, 4); ctx.fillRect(x + s - 13, y + s - 13, 4, 4);
    } else if (b.kind === 'fall') {
      ctx.fillStyle = '#9A7447'; ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#D9B48A'; ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
      ctx.strokeStyle = '#7A5530'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 4); ctx.lineTo(x + 16, y + 16); ctx.lineTo(x + 12, y + 26); ctx.lineTo(x + 20, y + 36);
      ctx.moveTo(x + 16, y + 16); ctx.lineTo(x + 30, y + 14);
      ctx.moveTo(x + 26, y + 30); ctx.lineTo(x + 34, y + 24);
      ctx.stroke();
    } else if (b.kind === 'move') {
      ctx.fillStyle = '#4A5A70'; ctx.fillRect(x, y, s, s);
      ctx.fillStyle = '#7E8FA6'; ctx.fillRect(x + 3, y + 3, s - 6, s - 6);
      ctx.fillStyle = '#DDE6F0';
      ctx.beginPath();
      ctx.moveTo(x + 7, y + 20); ctx.lineTo(x + 15, y + 13); ctx.lineTo(x + 15, y + 27); ctx.closePath();
      ctx.moveTo(x + s - 7, y + 20); ctx.lineTo(x + s - 15, y + 13); ctx.lineTo(x + s - 15, y + 27); ctx.closePath();
      ctx.fill();
    } else if (b.kind === 'bounce') {
      const sq = b.squish * 8;
      ctx.fillStyle = '#2F6B22'; ctx.fillRect(x, y + 12, s, s - 12);
      ctx.fillStyle = '#4E9A3A'; ctx.fillRect(x + 3, y + 15, s - 6, s - 18);
      // Muelle
      ctx.strokeStyle = '#FCC419'; ctx.lineWidth = 3;
      ctx.beginPath();
      const top = y + sq;
      ctx.moveTo(x + 10, y + 13);
      ctx.lineTo(x + 30, y + 10 + sq * 0.3);
      ctx.lineTo(x + 10, y + 6 + sq * 0.6);
      ctx.stroke();
      ctx.fillStyle = '#FFE066'; ctx.fillRect(x + 2, top, s - 4, 6);
      ctx.fillStyle = '#E8B100'; ctx.fillRect(x + 2, top + 4, s - 4, 2);
    }
  }

  // ---------- Monedas ----------
  function drawCoin(ctx, c, t) {
    const spin = Math.abs(Math.cos(t * 4 + c.phase));
    const bob = Math.sin(t * 3 + c.phase) * 2;
    const y = c.y + bob;
    if (c.big) {
      ctx.fillStyle = 'rgba(255, 224, 102, ' + (0.25 + 0.2 * Math.sin(t * 5)) + ')';
      ctx.beginPath(); ctx.arc(c.x, y, c.r + 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#B8860B';
    ctx.beginPath(); ctx.ellipse(c.x, y, Math.max(2, c.r * spin), c.r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c.big ? '#FFD43B' : '#F2C230';
    ctx.beginPath(); ctx.ellipse(c.x, y, Math.max(1, (c.r - 2) * spin), c.r - 2, 0, 0, Math.PI * 2); ctx.fill();
    if (c.big && spin > 0.4) {
      // Estrella
      ctx.fillStyle = '#FFF9DB';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5;
        const rr = (i % 2 ? 3 : 7) ;
        ctx.lineTo(c.x + Math.cos(a) * rr * spin, y + Math.sin(a) * rr);
      }
      ctx.fill();
    } else if (spin > 0.5) {
      ctx.fillStyle = '#FFF3BF';
      ctx.fillRect(c.x - 1, y - c.r + 4, 2, c.r * 2 - 8);
    }
  }

  // ---------- Banderas ----------
  function drawFlag(ctx, x, groundY, poleH, color, t, big) {
    ctx.fillStyle = '#5E5E5E';
    ctx.fillRect(x, groundY - poleH, 5, poleH);
    ctx.fillStyle = big ? '#FFD43B' : '#BFBFBF';
    ctx.beginPath(); ctx.arc(x + 2.5, groundY - poleH, big ? 7 : 5, 0, Math.PI * 2); ctx.fill();
    const fw = big ? 58 : 38, fh = big ? 36 : 24;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 5, groundY - poleH + 6);
    for (let i = 0; i <= 6; i++) {
      const px = x + 5 + (fw * i) / 6;
      ctx.lineTo(px, groundY - poleH + 6 + Math.sin(t * 6 + i) * 2 * (i / 6));
    }
    for (let i = 6; i >= 0; i--) {
      const px = x + 5 + (fw * i) / 6;
      ctx.lineTo(px, groundY - poleH + 6 + fh + Math.sin(t * 6 + i) * 2 * (i / 6));
    }
    ctx.fill();
    if (big) {
      ctx.fillStyle = '#7A5530';
      ctx.fillRect(x - 16, groundY - 12, 37, 12);
      ctx.fillStyle = '#C8823A';
      ctx.fillRect(x - 13, groundY - 10, 31, 4);
    }
  }

  // ---------- Personaje (forma de la imagen) ----------
  // cx = centro, by = pies. Cuerpo, 2 brazos, 2 ojos y 4 patas.
  R.drawHero = function (ctx, cx, by, o) {
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(by));
    const sq = o.squash || 0;
    ctx.scale(1 + sq, 1 - sq);
    ctx.fillStyle = o.color || C.COLOR_PLAYER;
    ctx.fillRect(-18, -34, 36, 24); // cuerpo
    const armY = o.air ? -33 : -28;
    ctx.fillRect(-24, armY, 6, 8);  // brazo izquierdo
    ctx.fillRect(18, armY, 6, 8);   // brazo derecho
    const legX = [-15, -7, 3, 11];
    for (let i = 0; i < 4; i++) {
      let lift = 0;
      if (o.air) lift = 4;
      else if (o.moving) lift = Math.sin(o.walk * Math.PI * 2 + (i % 2) * Math.PI) > 0 ? 4 : 0;
      ctx.fillRect(legX[i], -10, 4, 10 - lift);
    }
    ctx.fillStyle = C.COLOR_EYES;
    const ex = (o.facing || 1) * 2;
    ctx.fillRect(-11 + ex, -28, 4, 8);
    ctx.fillRect(7 + ex, -28, 4, 8);
    ctx.restore();
  };

  // ---------- Enemigo ----------
  function drawEnemy(ctx, e) {
    const x = Math.round(e.x), y = Math.round(e.y);
    if (e.dead) {
      ctx.globalAlpha = Math.max(0, 1 - e.deadT * 2.5);
      ctx.fillStyle = '#6741D9';
      ctx.fillRect(x - 2, y + e.h - 8, e.w + 4, 8);
      ctx.globalAlpha = 1;
      return;
    }
    const step = Math.sin(e.anim * 12) > 0 ? 2 : 0;
    ctx.fillStyle = '#5F3DC4';
    ctx.fillRect(x + 4, y + e.h - 6 + step, 6, 6 - step);
    ctx.fillRect(x + e.w - 10, y + e.h - 6 + (2 - step), 6, 6 - (2 - step));
    ctx.fillStyle = '#7950F2';
    ctx.fillRect(x, y + 4, e.w, e.h - 10);
    ctx.fillRect(x + 4, y, e.w - 8, 6);
    // Cuernos
    ctx.fillStyle = '#5F3DC4';
    ctx.fillRect(x + 4, y - 4, 4, 4);
    ctx.fillRect(x + e.w - 8, y - 4, 4, 4);
    // Ojos (miran hacia donde camina)
    const ox = e.dir > 0 ? 3 : -1;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + 6 + ox, y + 6, 7, 7);
    ctx.fillRect(x + 17 + ox, y + 6, 7, 7);
    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(x + 9 + ox + (e.dir > 0 ? 1 : -1), y + 8, 3, 4);
    ctx.fillRect(x + 20 + ox + (e.dir > 0 ? 1 : -1), y + 8, 3, 4);
  }

  function drawFireball(ctx, f, t) {
    ctx.fillStyle = '#F76707';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFA94D';
    ctx.beginPath(); ctx.arc(f.x, f.y - 1, f.r - 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF3BF';
    ctx.beginPath(); ctx.arc(f.x - 2, f.y - 3, 3, 0, Math.PI * 2); ctx.fill();
  }

  // ---------- Mundo completo ----------
  R.drawWorld = function (ctx, game) {
    const lvl = game.level, camX = game.camX, t = game.t;
    ctx.save();
    ctx.translate(-Math.round(camX), 0);

    drawLava(ctx, camX, t);
    for (const g of lvl.grounds) drawGround(ctx, g, camX);

    if (lvl.checkpoint) {
      const cp = lvl.checkpoint;
      drawFlag(ctx, cp.x, cp.y, 90, cp.active ? '#40C057' : '#9AA5B1', t, false);
    }
    drawFlag(ctx, lvl.goal.x, lvl.goal.y, 210, '#E24B4A', t, true);

    for (const s of lvl.solids) {
      if (s.type !== 'block') continue;
      if (s.x > camX + C.W + 50 || s.x + s.w < camX - 50) continue;
      drawBlock(ctx, s, t);
    }
    for (const c of lvl.coins) {
      if (!c.taken && c.x > camX - 30 && c.x < camX + C.W + 30) drawCoin(ctx, c, t);
    }
    for (const e of lvl.enemies) {
      if (e.x > camX - 60 && e.x < camX + C.W + 60) drawEnemy(ctx, e);
    }
    for (const f of game.fireballs) drawFireball(ctx, f, t);

    const p = game.player;
    if (p && p.visible) {
      R.drawHero(ctx, p.x + p.w / 2, p.y + p.h, {
        facing: p.facing, walk: p.walk, squash: p.squash,
        air: !p.onGround, moving: Math.abs(p.vx) > 10
      });
    }

    PJ.Particles.draw(ctx);

    // Textos flotantes ("+1 vida", "Punto de control"...)
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    for (const pop of game.popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 2);
      ctx.fillStyle = '#3B2A1A';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color || '#FFFFFF';
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };

  // ---------- Corazón pixelado ----------
  const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  function drawHeart(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    for (let r = 0; r < HEART.length; r++)
      for (let c = 0; c < 7; c++)
        if (HEART[r][c] === '1') ctx.fillRect(x + c * s, y + r * s, s, s);
  }

  // ---------- Marcador (HUD) ----------
  R.drawHUD = function (ctx, game) {
    const lvl = game.level, p = game.player;
    ctx.fillStyle = 'rgba(255, 250, 243, 0.85)';
    ctx.fillRect(0, 0, C.W, 40);
    ctx.fillStyle = '#8A5524';
    ctx.fillRect(0, 40, C.W, 3);

    ctx.font = 'bold 19px "Trebuchet MS", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0C447C';
    ctx.fillText('Nivel ' + lvl.levelNum, 14, 21);

    // Monedas
    ctx.fillStyle = '#B8860B';
    ctx.beginPath(); ctx.arc(150, 21, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F2C230';
    ctx.beginPath(); ctx.arc(150, 21, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0C447C';
    ctx.fillText(game.coins + ' / ' + lvl.totalCoins, 166, 21);

    // Vidas
    for (let i = 0; i < game.lives; i++) drawHeart(ctx, 300 + i * 26, 12, 3, '#E03131');

    // Tiempo
    ctx.fillStyle = '#0C447C';
    ctx.textAlign = 'right';
    ctx.fillText('Tiempo ' + U.fmtTime(game.time), C.W - 130, 21);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#6B5440';
    ctx.fillText('Código ' + lvl.code, C.W - 14, 21);

    // Barra de progreso hasta la bandera
    const bx = C.W - 230, by = C.H - 26, bw = 210, bh = 10;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
    const prog = p ? U.clamp((p.x - lvl.start.x) / (lvl.goal.x - lvl.start.x), 0, 1) : 0;
    ctx.fillStyle = '#D97757';
    ctx.fillRect(bx, by, bw * prog, bh);
    if (lvl.checkpoint) {
      const cx = bx + bw * U.clamp((lvl.checkpoint.x - lvl.start.x) / (lvl.goal.x - lvl.start.x), 0, 1);
      ctx.fillStyle = lvl.checkpoint.active ? '#40C057' : '#868E96';
      ctx.fillRect(cx - 2, by - 6, 4, bh + 12);
    }
    ctx.fillStyle = '#E24B4A';
    ctx.fillRect(bx + bw - 3, by - 8, 4, bh + 16);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  };

  PJ.Render = R;
})();
