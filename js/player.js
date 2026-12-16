// =============================================================
// player.js — El personaje: movimiento, salto y colisiones.
// =============================================================
(function () {
  const C = PJ.CFG;

  PJ.createPlayer = function (x, y) {
    return {
      x: x, y: y, w: C.PLAYER_W, h: C.PLAYER_H,
      vx: 0, vy: 0,
      onGround: false, ground: null,
      facing: 1,
      coyote: 0, buffer: 0, canCut: false,
      walk: 0, squash: 0,
      visible: true,
      prevBottom: y + C.PLAYER_H
    };
  };

  // Los bloques que ya se están cayendo no son sólidos
  PJ.isSolid = function (s) { return !(s.kind === 'fall' && s.falling); };

  // Devuelve 'lava' si el personaje ha caído a la lava
  PJ.updatePlayer = function (p, inp, level, dt) {
    const U = PJ.U;

    // ---- Movimiento horizontal con aceleración ----
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (dir) p.facing = dir;
    const target = dir * C.RUN_SPEED;
    const acc = p.onGround ? (dir ? C.ACCEL : C.FRICTION) : C.AIR_ACCEL;
    if (p.vx < target) p.vx = Math.min(target, p.vx + acc * dt);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - acc * dt);

    // Si está encima de un bloque que se mueve, se mueve con él
    if (p.onGround && p.ground && p.ground.dx) p.x += p.ground.dx;

    // ---- Salto cómodo: "buffer" y "coyote time" ----
    if (inp.jumpPressed) p.buffer = C.JUMP_BUFFER; else p.buffer -= dt;
    if (p.onGround) p.coyote = C.COYOTE; else p.coyote -= dt;

    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -C.JUMP_V;
      p.buffer = 0; p.coyote = 0;
      p.onGround = false; p.ground = null;
      p.canCut = true;
      p.squash = -0.25; // se estira al saltar
      PJ.Particles.dust(p.x + p.w / 2, p.y + p.h);
    }

    // Salto variable: si sueltas el botón mientras sube, salta menos
    if (!inp.jump && p.canCut && p.vy < 0) { p.vy *= C.JUMP_CUT; p.canCut = false; }
    if (p.vy >= 0) p.canCut = false;

    // ---- Gravedad ----
    p.vy = Math.min(C.MAX_FALL, p.vy + C.GRAVITY * dt);

    const wasGround = p.onGround;
    const fallSpeed = p.vy;
    p.prevBottom = p.y + p.h;
    const solids = level.solids;

    // ---- Mover en X y resolver choques laterales ----
    p.x += p.vx * dt;
    for (const s of solids) {
      if (!PJ.isSolid(s) || !U.overlap(p, s)) continue;
      if (p.x + p.w / 2 < s.x + s.w / 2) p.x = s.x - p.w; else p.x = s.x + s.w;
      p.vx = 0;
    }

    // ---- Mover en Y y resolver suelo / techo ----
    p.y += p.vy * dt;
    p.onGround = false;
    let landedOn = null;
    for (const s of solids) {
      if (!PJ.isSolid(s) || !U.overlap(p, s)) continue;
      if (p.vy >= 0 && p.prevBottom <= s.y + 16) {
        p.y = s.y - p.h; p.vy = 0;
        p.onGround = true; p.ground = s; landedOn = s;
      } else if (p.vy < 0) {
        p.y = s.y + s.h; p.vy = 0;
      }
    }
    if (!p.onGround) p.ground = null;

    if (landedOn) {
      if (landedOn.kind === 'bounce') {
        // Bloque saltarín: te lanza muy alto
        p.vy = -C.BOUNCE_V;
        p.onGround = false; p.ground = null; p.canCut = false;
        landedOn.squish = 1;
        p.squash = -0.3;
        PJ.Particles.burst(p.x + p.w / 2, p.y + p.h, 10, ['#B2F2BB', '#FFE066'], { speed: 160, grav: 400, life: 0.4, size: 4 });
      } else {
        if (landedOn.kind === 'fall' && !landedOn.triggered) {
          landedOn.triggered = true;
          landedOn.timer = C.FALL_DELAY;
        }
        if (!wasGround && fallSpeed > 250) {
          p.squash = 0.28; // se aplasta al aterrizar
          PJ.Particles.dust(p.x + p.w / 2, p.y + p.h);
        }
      }
    }

    // ---- Límites del nivel ----
    if (p.x < 0) { p.x = 0; p.vx = 0; }
    if (p.x > level.length - p.w) { p.x = level.length - p.w; p.vx = 0; }

    // ---- Animación ----
    if (p.onGround && Math.abs(p.vx) > 10) p.walk += Math.abs(p.vx) * dt * 0.02;
    p.squash += (0 - p.squash) * Math.min(1, dt * 12);

    if (p.y + p.h > C.LAVA_Y + 6) return 'lava';
    return null;
  };
})();
