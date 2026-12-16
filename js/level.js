// =============================================================
// level.js — Generador de niveles aleatorios.
//
// Idea: se avanza de izquierda a derecha colocando "piezas":
//   - un trozo de suelo después de un hueco de lava, o
//   - un grupo de bloques flotando sobre la lava.
// Cada hueco se calcula para que SIEMPRE se pueda saltar
// (nunca es más largo ni más alto de lo que alcanza un salto).
// Con el mismo código (nivel + 4 letras) sale el mismo nivel.
// =============================================================
(function () {
  const C = PJ.CFG;

  PJ.generateLevel = function (levelNum, hex) {
    const U = PJ.U;
    const T = C.TILE, G = C.GROUND_Y;
    const rng = U.makeRng(U.hashStr(hex + '#' + levelNum));

    // Dificultad de 0 (nivel 1) a 1 (nivel 8 o más)
    const d = Math.min(1, (levelNum - 1) / 7);
    const targetLen = C.W * C.LEVEL_SCREENS;

    const solids = [], coins = [], enemies = [], emitters = [], grounds = [], groups = [];
    let checkpoint = null, goal = null, bigCoin = null;

    // Probabilidades según el nivel
    const gapBase = 90 + 60 * d;                       // hueco máximo a la misma altura
    const pBounce = 0.08;                              // bloque saltarín
    const pFall = levelNum >= 2 ? 0.10 + 0.12 * d : 0; // bloque que se cae
    const pMove = levelNum >= 2 ? 0.08 + 0.12 * d : 0; // bloque que se mueve
    const pEnemy = levelNum >= 2 ? 0.30 + 0.35 * d : 0.15;
    const enemySpeed = 55 + 30 * d;

    function addGround(x, w) {
      const g = { type: 'ground', kind: 'ground', x: x, y: G, w: w, h: C.H - G + 40 };
      solids.push(g); grounds.push(g);
      return g;
    }
    function addBlock(x, y, kind) {
      const b = {
        type: 'block', kind: kind, x: x, y: y, w: T, h: T,
        baseX: x, baseY: y, dx: 0, t: 0,
        triggered: false, falling: false, timer: 0, vy: 0, respawn: 0,
        squish: 0
      };
      solids.push(b);
      return b;
    }
    function addCoin(x, y, big) {
      const c = { x: x, y: y, r: big ? 14 : 9, big: !!big, taken: false, phase: rng.next() * 6 };
      coins.push(c);
      return c;
    }
    // Hueco máximo según si hay que subir (rise > 0) o bajar
    function maxGapFor(rise) {
      return Math.max(50, gapBase - Math.max(0, rise) * 0.55 + Math.max(0, -rise) * 0.2);
    }

    // ---- Suelo inicial (seguro) ----
    addGround(0, 520);
    let x = 520, topY = G, sinceGround = 0, checkpointPlaced = false;
    const endX = targetLen - 560;

    while (x < endX) {
      const needCp = !checkpointPlaced && x > targetLen * 0.45;
      const groundChance = sinceGround >= 3 ? 1 : 0.38 - 0.12 * d;

      if (needCp || rng.chance(groundChance)) {
        // ---- Pieza: suelo después de un hueco de lava ----
        const gap = rng.range(60, maxGapFor(topY - G));
        const gx = Math.round(x + gap);
        const w = needCp ? 400 : rng.int(4, 10) * T;
        addGround(gx, w);

        if (needCp) {
          checkpoint = { x: gx + w / 2 - 10, y: G, active: false };
          checkpointPlaced = true;
        } else {
          if (rng.chance(0.5)) {
            const n = Math.floor(w / 60);
            for (let i = 0; i < n; i++) addCoin(gx + 30 + i * 60, G - 28);
          }
          // Bloques de premio flotando sobre el suelo
          if (w >= 280 && rng.chance(0.45)) {
            const n = rng.int(2, 3);
            const bx = gx + rng.int(1, Math.floor(w / T) - n - 1) * T;
            for (let i = 0; i < n; i++) {
              addBlock(bx + i * T, G - 130, 'normal').bonus = true;
              addCoin(bx + i * T + T / 2, G - 154);
            }
          }
          if (w >= 200 && rng.chance(pEnemy)) {
            enemies.push(PJ.makeEnemy(gx + w * 0.6, G, gx + 60, gx + w - 10, enemySpeed));
          }
        }
        x = gx + w; topY = G; sinceGround = 0;
      } else {
        // ---- Pieza: grupo de bloques sobre la lava ----
        const r = rng.range(-110, 100);
        const newTop = U.clamp(Math.round((topY - r) / 10) * 10, G - 240, G - 50);
        const rise = topY - newTop;

        const roll = rng.next();
        let kind = 'normal';
        if (roll < pBounce) kind = 'bounce';
        else if (roll < pBounce + pFall) kind = 'fall';
        else if (roll < pBounce + pFall + pMove) kind = 'move';

        const gap = rng.range(48, maxGapFor(rise));
        const group = [];

        if (kind === 'move') {
          // Se mueve de lado a lado; el hueco se mide hasta su punto más cercano
          const range = rng.int(40, 70);
          const bx = Math.round(x + gap + range);
          const b = addBlock(bx, newTop, 'move');
          b.range = range;
          b.speed = rng.range(1.2, 2.0);
          b.t = rng.next() * 6;
          group.push(b);
          x = bx + range + T;
        } else if (kind === 'bounce') {
          const b = addBlock(Math.round(x + gap), newTop, 'bounce');
          group.push(b);
          x = b.x + T;
        } else {
          const n = rng.int(1, 3);
          const bx = Math.round(x + gap);
          for (let i = 0; i < n; i++) group.push(addBlock(bx + i * T, newTop, kind));
          x = bx + n * T;
          if (kind === 'normal' && n === 3 && levelNum >= 2 && rng.chance(pEnemy * 0.6)) {
            enemies.push(PJ.makeEnemy(bx + T, newTop, bx, bx + n * T, enemySpeed * 0.8));
          }
        }
        if (kind !== 'move' && rng.chance(0.6)) {
          for (const b of group) addCoin(b.x + T / 2, b.y - 24);
        }
        groups.push({ blocks: group, kind: kind });
        topY = newTop; sinceGround++;
      }
    }

    // ---- Suelo final con la bandera ----
    const lastGap = rng.range(60, maxGapFor(topY - G));
    const fx = Math.round(x + lastGap);
    const finalW = 520;
    addGround(fx, finalW);
    goal = { x: fx + finalW - 200, y: G };
    const length = fx + finalW;

    // ---- Moneda especial (vida extra) en un sitio difícil ----
    const candidates = groups.filter((g, i) => i >= groups.length / 3 && g.kind === 'normal');
    if (candidates.length) {
      const g = rng.pick(candidates);
      const b = g.blocks[Math.floor(g.blocks.length / 2)];
      bigCoin = addCoin(b.x + T / 2, b.y - 148, true);
    } else {
      bigCoin = addCoin(grounds[1] ? grounds[1].x + 60 : 300, G - 160, true);
    }

    // ---- Huecos de lava (para chispas y bolas de fuego) ----
    grounds.sort((a, b) => a.x - b.x);
    const lavaSpans = [];
    for (let i = 0; i < grounds.length - 1; i++) {
      const a = grounds[i].x + grounds[i].w, b = grounds[i + 1].x;
      if (b > a) lavaSpans.push({ x: a, w: b - a });
    }
    if (levelNum >= 3) {
      for (const s of lavaSpans) {
        if (s.w >= 110 && rng.chance(0.45 + 0.3 * d)) {
          const h = rng.range(170, 270);
          emitters.push({
            x: s.x + s.w / 2,
            timer: rng.range(0.5, 2.5),
            period: rng.range(2.2, 3.2) - 0.5 * d,
            power: Math.sqrt(2 * C.GRAVITY * 0.8 * h)
          });
        }
      }
    }

    return {
      levelNum: levelNum,
      hex: hex,
      code: U.makeCode(levelNum, hex),
      length: length,
      solids: solids,
      grounds: grounds,
      lavaSpans: lavaSpans,
      coins: coins,
      totalCoins: coins.length,
      enemies: enemies,
      emitters: emitters,
      checkpoint: checkpoint,
      goal: goal,
      bigCoin: bigCoin,
      start: { x: 100, y: G - C.PLAYER_H }
    };
  };
})();
