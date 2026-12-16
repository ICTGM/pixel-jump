// =============================================================
// main.js — Bucle principal y estados del juego:
//   menu -> playing <-> paused
//   playing -> dying -> playing (o gameover)
//   playing -> complete -> playing (siguiente nivel)
// =============================================================
(function () {
  const C = PJ.CFG, U = PJ.U, I = PJ.Input;
  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');

  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  const game = {
    state: 'menu',
    level: null,
    player: null,
    lives: C.START_LIVES,
    coins: 0,
    time: 0,
    camX: 0,
    t: 0,
    deathT: 0,
    fireballs: [],
    popups: [],
    respawn: null
  };
  window.PJ.game = game; // útil para depurar desde la consola

  // Nivel de fondo para la pantalla de inicio
  const demoLevel = PJ.generateLevel(2, 'C0DE');

  // ---------- Tamaño de la pantalla (siempre 16:9) ----------
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    let w = vw, h = vw * 9 / 16;
    if (h > vh) { h = vh; w = vh * 16 / 9; }
    const wrap = $('wrap');
    wrap.style.width = w + 'px';
    wrap.style.height = h + 'px';
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- Estados y pantallas ----------
  function setState(s) {
    game.state = s;
    ['menu', 'pause', 'complete', 'gameover'].forEach(function (id) {
      const want = (id === 'pause' ? 'paused' : id);
      $(id).classList.toggle('hidden', s !== want);
    });
    const inGame = s === 'playing' || s === 'dying';
    $('btnPause').classList.toggle('hidden', !inGame);
    $('touch').classList.toggle('hidden', !(inGame && isTouch));
    if (s === 'menu') renderMenuRecords();
    if (document.activeElement && document.activeElement.blur && s !== 'menu') document.activeElement.blur();
    I.reset();
  }

  function loadLevel(num, hex) {
    game.level = PJ.generateLevel(num, hex);
    game.player = PJ.createPlayer(game.level.start.x, game.level.start.y);
    game.respawn = { x: game.level.start.x, y: game.level.start.y };
    game.coins = 0;
    game.time = 0;
    game.fireballs = [];
    game.popups = [];
    game.camX = 0;
    PJ.Particles.clear();
  }

  function startRun(num, hex) {
    game.lives = C.START_LIVES;
    loadLevel(num, hex || U.randomHex());
    setState('playing');
  }

  function popup(x, y, text, color) {
    game.popups.push({ x: x, y: y, text: text, color: color, life: 1.2 });
  }

  // ---------- Muerte y reaparición ----------
  function die() {
    if (game.state !== 'playing') return;
    const p = game.player;
    game.state = 'dying';
    game.deathT = 1.1;
    game.lives--;
    p.visible = false;
    PJ.Particles.burst(p.x + p.w / 2, p.y + p.h / 2, 26, ['#D97757', '#FFA94D', '#FFD43B', '#1A1A1A'], { speed: 320, grav: 900, life: 0.9, size: 6, up: 200 });
  }

  function resetFallingBlocks() {
    for (const s of game.level.solids) {
      if (s.kind === 'fall') {
        s.triggered = false; s.falling = false; s.timer = 0; s.vy = 0; s.respawn = 0;
        s.y = s.baseY;
      }
    }
  }

  function respawn() {
    const r = game.respawn;
    game.player = PJ.createPlayer(r.x, r.y);
    game.fireballs = [];
    resetFallingBlocks();
    game.state = 'playing';
    PJ.Particles.sparkle(r.x + C.PLAYER_W / 2, r.y + C.PLAYER_H / 2);
  }

  // ---------- Actualizar objetos del nivel ----------
  function updateLevelObjects(lvl, dt) {
    for (const s of lvl.solids) {
      if (s.kind === 'move') {
        s.t += dt;
        const nx = s.baseX + Math.sin(s.t * s.speed) * s.range;
        s.dx = nx - s.x;
        s.x = nx;
      } else if (s.kind === 'fall') {
        if (s.triggered && !s.falling) {
          s.timer -= dt;
          if (s.timer <= 0) { s.falling = true; s.vy = 0; s.respawn = C.FALL_RESPAWN; }
        } else if (s.falling) {
          s.vy += C.GRAVITY * 0.7 * dt;
          s.y += s.vy * dt;
          s.respawn -= dt;
          if (s.respawn <= 0) {
            s.falling = false; s.triggered = false; s.y = s.baseY; s.vy = 0;
            PJ.Particles.sparkle(s.x + s.w / 2, s.y + s.h / 2);
          }
        }
      } else if (s.kind === 'bounce' && s.squish > 0) {
        s.squish = Math.max(0, s.squish - dt * 5);
      }
    }
    PJ.updateEnemies(lvl.enemies, dt);
  }

  // Chispas de la lava visibles en pantalla
  function lavaSparks(lvl, dt) {
    if (Math.random() > dt * 18) return;
    const x = game.camX + Math.random() * C.W;
    for (const s of lvl.lavaSpans) {
      if (x > s.x && x < s.x + s.w) {
        PJ.Particles.add({ x: x, y: C.LAVA_Y + 4, vx: (Math.random() - 0.5) * 30, vy: -80 - Math.random() * 80, life: 0.7, max: 0.7, color: Math.random() < 0.5 ? '#FFD43B' : '#FF922B', size: 3, grav: 200 });
        return;
      }
    }
  }

  // ---------- Choques con monedas, enemigos, fuego y banderas ----------
  function checkInteractions() {
    const lvl = game.level, p = game.player;

    for (const c of lvl.coins) {
      if (c.taken || !U.circleRect(c.x, c.y, c.r + 2, p)) continue;
      c.taken = true;
      game.coins++;
      PJ.Particles.sparkle(c.x, c.y);
      if (c.big) {
        game.lives = Math.min(C.MAX_LIVES, game.lives + 1);
        popup(c.x, c.y - 24, '+1 vida', '#FFD43B');
      }
    }

    for (const e of lvl.enemies) {
      if (e.dead || !U.overlap(p, e)) continue;
      if (p.vy > 0 && p.prevBottom <= e.y + 10) {
        // Saltar encima: enemigo eliminado
        e.dead = true;
        p.vy = -480;
        PJ.Particles.burst(e.x + e.w / 2, e.y + e.h / 2, 14, ['#7950F2', '#B197FC', '#FFFFFF'], { speed: 220, grav: 700, life: 0.5, size: 5 });
        popup(e.x + e.w / 2, e.y - 10, '¡Plaf!', '#B197FC');
      } else {
        die();
        return;
      }
    }

    for (const f of game.fireballs) {
      if (U.circleRect(f.x, f.y, f.r - 2, p)) { die(); return; }
    }

    const cp = lvl.checkpoint;
    if (cp && !cp.active && p.x + p.w > cp.x) {
      cp.active = true;
      game.respawn = { x: cp.x - 10, y: C.GROUND_Y - C.PLAYER_H };
      popup(cp.x, cp.y - 110, 'Punto de control', '#8CE99A');
      PJ.Particles.burst(cp.x + 20, cp.y - 80, 18, ['#40C057', '#B2F2BB', '#FFFFFF'], { speed: 200, grav: 300, life: 0.7, size: 5 });
    }

    if (p.x + p.w > lvl.goal.x) completeLevel();
  }

  // ---------- Nivel completado ----------
  function completeLevel() {
    const lvl = game.level;
    game.state = 'complete';
    const rec = PJ.Records.submit(lvl.levelNum, game.time, game.coins);
    for (let i = 0; i < 4; i++) {
      PJ.Particles.burst(lvl.goal.x + 30, lvl.goal.y - 180 + i * 30, 16, ['#FFD43B', '#E24B4A', '#40C057', '#4DABF7'], { speed: 300, grav: 500, life: 1.2, size: 6 });
    }
    $('cTitle').textContent = 'Nivel ' + lvl.levelNum + ' completado';
    const badge = '<span class="badge">Nuevo récord</span>';
    $('cStats').innerHTML =
      'Monedas: <b>' + game.coins + ' / ' + lvl.totalCoins + '</b>' + (rec.newCoins ? badge : '') + '<br>' +
      'Tiempo: <b>' + U.fmtTime(game.time) + '</b>' + (rec.newTime ? badge : '') + '<br>' +
      '<small>Récord del nivel ' + lvl.levelNum + ': ' + U.fmtTime(rec.bestTime) + ' · ' + rec.bestCoins + ' monedas</small>';
    $('cCode').textContent = lvl.code;
    setTimeout(function () { if (game.state === 'complete') setState('complete'); }, 700);
  }

  function nextLevel() {
    loadLevel(game.level.levelNum + 1, U.randomHex());
    setState('playing');
  }

  // ---------- Cámara ----------
  function updateCamera(dt, snap) {
    const p = game.player, lvl = game.level;
    const target = U.clamp(p.x + p.w / 2 - C.W * 0.4 + p.facing * 60, 0, Math.max(0, lvl.length - C.W));
    game.camX = snap ? target : U.lerp(game.camX, target, Math.min(1, dt * 5));
  }

  // ---------- Fotograma ----------
  function update(dt) {
    game.t += dt;
    const s = game.state;

    if (s === 'menu') {
      const lvl = demoLevel;
      updateLevelObjects(lvl, dt);
      game.camX = (game.t * 45) % (lvl.length - C.W);
      if (I.enterPressed) startRun(1);
    } else if (s === 'playing') {
      if (I.pausePressed) { pause(); return; }
      const lvl = game.level;
      game.time += dt;
      updateLevelObjects(lvl, dt);
      PJ.updateFireballs(game, dt);
      const res = PJ.updatePlayer(game.player, I, lvl, dt);
      if (res === 'lava') {
        PJ.Particles.burst(game.player.x + C.PLAYER_W / 2, C.LAVA_Y, 20, ['#FFD43B', '#FF922B', '#E8590C'], { speed: 260, grav: 800, life: 0.8, size: 6, up: 260 });
        die();
      } else {
        checkInteractions();
      }
      updateCamera(dt, false);
      lavaSparks(lvl, dt);
    } else if (s === 'dying') {
      const lvl = game.level;
      updateLevelObjects(lvl, dt);
      PJ.updateFireballs(game, dt);
      game.deathT -= dt;
      if (game.deathT <= 0) {
        if (game.lives <= 0) {
          $('goText').textContent = 'Has llegado al nivel ' + lvl.levelNum + '.';
          setState('gameover');
        } else {
          respawn();
          updateCamera(0, true);
        }
      }
    } else if (s === 'paused') {
      if (I.pausePressed) resume();
    } else if (s === 'complete') {
      if (I.enterPressed && !$('complete').classList.contains('hidden')) nextLevel();
    } else if (s === 'gameover') {
      if (I.enterPressed) startRun(1);
    }

    if (s !== 'paused') {
      PJ.Particles.update(dt);
      for (let i = game.popups.length - 1; i >= 0; i--) {
        const pop = game.popups[i];
        pop.life -= dt;
        pop.y -= 30 * dt;
        if (pop.life <= 0) game.popups.splice(i, 1);
      }
    }
  }

  function draw() {
    ctx.setTransform(canvas.width / C.W, 0, 0, canvas.height / C.H, 0, 0);
    ctx.imageSmoothingEnabled = false;
    PJ.Render.drawBackground(ctx, game.camX, game.t);
    if (game.state === 'menu') {
      PJ.Render.drawWorld(ctx, { level: demoLevel, camX: game.camX, t: game.t, fireballs: [], popups: [], player: null });
    } else if (game.level) {
      PJ.Render.drawWorld(ctx, game);
      PJ.Render.drawHUD(ctx, game);
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    draw();
    I.endFrame();
    requestAnimationFrame(frame);
  }

  // ---------- Pausa ----------
  function pause() {
    if (game.state !== 'playing') return;
    $('pCode').textContent = game.level.code;
    setState('paused');
  }
  function resume() { setState('playing'); }

  // Si cambias de ventana mientras juegas, se pausa solo
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });

  // ---------- Pantalla de inicio ----------
  function renderMenuRecords() {
    const data = PJ.Records.data;
    const el = $('menuRecords');
    const nums = Object.keys(data.levels).map(Number).sort((a, b) => a - b);
    if (!nums.length) { el.textContent = 'Aún no hay récords. ¡Juega para conseguir el primero!'; return; }
    let html = 'Nivel más alto superado: <b>' + data.maxLevel + '</b><table>';
    for (const n of nums.slice(0, 5)) {
      const r = data.levels[n];
      html += '<tr><td>Nivel ' + n + '</td><td>' + U.fmtTime(r.bestTime) + '</td><td>' + r.bestCoins + ' monedas</td></tr>';
    }
    el.innerHTML = html + '</table>';
  }

  function drawLogo() {
    const lc = $('logo').getContext('2d');
    lc.clearRect(0, 0, 140, 90);
    lc.save();
    lc.scale(2, 2);
    PJ.Render.drawHero(lc, 35, 42, { facing: 1, walk: 0, squash: 0 });
    lc.restore();
  }

  function playCode() {
    const parsed = U.parseCode($('codeInput').value);
    if (!parsed) {
      $('codeError').textContent = 'Código no válido. Usa el formato 3-A7F3.';
      return;
    }
    $('codeError').textContent = '';
    startRun(parsed.level, parsed.hex);
  }

  // ---------- Botones ----------
  $('btnPlay').addEventListener('click', function () { startRun(1); });
  $('btnCode').addEventListener('click', playCode);
  $('codeInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') playCode(); });
  $('codeInput').addEventListener('input', function () { $('codeError').textContent = ''; });
  $('btnPause').addEventListener('click', pause);
  $('btnResume').addEventListener('click', resume);
  $('btnRestart').addEventListener('click', function () {
    loadLevel(game.level.levelNum, game.level.hex);
    setState('playing');
  });
  $('btnHome').addEventListener('click', function () { setState('menu'); });
  $('btnNext').addEventListener('click', nextLevel);
  $('btnRetry').addEventListener('click', function () { startRun(1); });
  $('btnGoHome').addEventListener('click', function () { setState('menu'); });
  I.bindTouch($('touch'));

  drawLogo();
  setState('menu');
  requestAnimationFrame(frame);
})();
