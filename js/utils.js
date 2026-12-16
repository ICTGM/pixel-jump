// =============================================================
// utils.js — Funciones de ayuda: números aleatorios con semilla,
// códigos de nivel, colisiones y formato de tiempo.
// =============================================================
(function () {
  const U = {};

  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;

  // Convierte un texto en un número (misma entrada = mismo número)
  U.hashStr = function (s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  // Hash pequeño para números enteros (texturas del suelo)
  U.hashInt = function (n) {
    let h = Math.imul(n | 0, 2654435761) >>> 0;
    h ^= h >>> 13;
    return Math.imul(h, 1274126177) >>> 0;
  };

  // Generador aleatorio con semilla (mulberry32).
  // Con la misma semilla siempre salen los mismos números:
  // así un código de nivel genera siempre el mismo nivel.
  U.makeRng = function (seed) {
    let a = (seed >>> 0) || 1;
    const next = function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return {
      next,
      range: (lo, hi) => lo + (hi - lo) * next(),
      int: (lo, hi) => Math.floor(lo + (hi - lo + 1) * next()),
      chance: (p) => next() < p,
      pick: (arr) => arr[Math.floor(next() * arr.length)]
    };
  };

  // Código de nivel: "nivel-XXXX", por ejemplo "3-A7F3"
  U.randomHex = function () {
    const c = '0123456789ABCDEF';
    let s = '';
    for (let i = 0; i < 4; i++) s += c[Math.floor(Math.random() * 16)];
    return s;
  };
  U.makeCode = (lvl, hex) => lvl + '-' + hex;
  U.parseCode = function (str) {
    const m = String(str || '').trim().toUpperCase().match(/^(\d{1,2})?\s*-?\s*([0-9A-F]{4})$/);
    if (!m) return null;
    const lvl = m[1] ? parseInt(m[1], 10) : 1;
    if (lvl < 1 || lvl > 99) return null;
    return { level: lvl, hex: m[2] };
  };

  // ¿Se tocan dos rectángulos?
  U.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // ¿Se toca un círculo con un rectángulo?
  U.circleRect = function (cx, cy, r, b) {
    const nx = U.clamp(cx, b.x, b.x + b.w);
    const ny = U.clamp(cy, b.y, b.y + b.h);
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  };

  // 83.4 segundos -> "01:23.4"
  U.fmtTime = function (t) {
    if (t == null) return '--:--.-';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    const d = Math.floor((t * 10) % 10);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + d;
  };

  PJ.U = U;
})();
