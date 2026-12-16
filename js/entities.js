// =============================================================
// entities.js — Enemigos, bolas de fuego y partículas.
// =============================================================
(function () {
  const C = PJ.CFG;

  // ---------- Enemigos: caminan de un lado a otro ----------
  PJ.makeEnemy = function (x, surfaceY, minX, maxX, speed) {
    return {
      x: x, y: surfaceY - 26, w: 30, h: 26,
      minX: minX, maxX: maxX - 30,
      dir: -1, speed: speed || 55,
      dead: false, deadT: 0, anim: 0,
      startX: x
    };
  };

  PJ.updateEnemies = function (list, dt) {
    for (const e of list) {
      if (e.dead) { e.deadT += dt; continue; }
      e.anim += dt;
      e.x += e.dir * e.speed * dt;
      if (e.x < e.minX) { e.x = e.minX; e.dir = 1; }
      if (e.x > e.maxX) { e.x = e.maxX; e.dir = -1; }
    }
  };

  // ---------- Bolas de fuego que saltan de la lava ----------
  PJ.updateFireballs = function (game, dt) {
    const lvl = game.level;
    for (const em of lvl.emitters) {
      em.timer -= dt;
      if (em.timer <= 0) {
        em.timer = em.period;
        game.fireballs.push({ x: em.x, y: C.LAVA_Y + 12, vy: -em.power, r: 11 });
        PJ.Particles.burst(em.x, C.LAVA_Y, 6, ['#FFD43B', '#F76707'], { speed: 120, grav: 900, life: 0.4, size: 4, up: 120 });
      }
    }
    const list = game.fireballs;
    for (let i = list.length - 1; i >= 0; i--) {
      const f = list[i];
      f.vy += C.GRAVITY * 0.8 * dt;
      f.y += f.vy * dt;
      if (Math.random() < 0.6) {
        PJ.Particles.add({ x: f.x + (Math.random() - 0.5) * 10, y: f.y + 6, vx: 0, vy: 30, life: 0.3, max: 0.3, color: Math.random() < 0.5 ? '#FFA94D' : '#FFD43B', size: 5, grav: 0 });
      }
      if (f.vy > 0 && f.y > C.LAVA_Y + 30) list[i] = list[list.length - 1], list.pop();
    }
  };

  // ---------- Partículas: chispas, polvo, brillos ----------
  PJ.Particles = {
    list: [],
    clear: function () { this.list.length = 0; },
    add: function (p) { if (this.list.length < 700) this.list.push(p); },

    burst: function (x, y, n, colors, o) {
      o = o || {};
      const speed = o.speed || 200, grav = o.grav == null ? 900 : o.grav;
      const life = o.life || 0.6, size = o.size || 4, up = o.up || 0;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.3 + Math.random() * 0.7);
        const l = life * (0.6 + Math.random() * 0.6);
        this.add({
          x: x, y: y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - up,
          life: l, max: l,
          color: colors[i % colors.length],
          size: size * (0.6 + Math.random() * 0.7),
          grav: grav
        });
      }
    },

    dust: function (x, y) {
      this.burst(x, y, 9, ['#EDE3D1', '#CBB89A'], { speed: 110, grav: 150, life: 0.35, size: 5, up: 40 });
    },

    sparkle: function (x, y) {
      this.burst(x, y, 10, ['#FFF3BF', '#FFD43B', '#FFFFFF'], { speed: 160, grav: 0, life: 0.45, size: 4 });
    },

    update: function (dt) {
      const l = this.list;
      for (let i = l.length - 1; i >= 0; i--) {
        const p = l[i];
        p.life -= dt;
        if (p.life <= 0) { l[i] = l[l.length - 1]; l.pop(); continue; }
        p.vy += p.grav * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },

    draw: function (ctx) {
      for (const p of this.list) {
        ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.5));
        ctx.fillStyle = p.color;
        const s = p.size;
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
  };
})();
