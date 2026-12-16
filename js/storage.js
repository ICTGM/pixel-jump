// =============================================================
// storage.js — Récords guardados en el navegador (localStorage).
// Se guarda el mejor tiempo y el máximo de monedas por nivel.
// =============================================================
(function () {
  const KEY = 'pixeljump.records.v1';

  const R = {
    data: { levels: {}, maxLevel: 0 },

    load: function () {
      try {
        const raw = JSON.parse(localStorage.getItem(KEY));
        if (raw && raw.levels) this.data = raw;
      } catch (e) { /* sin récords todavía */ }
      return this.data;
    },

    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* modo privado */ }
    },

    // Devuelve si se ha batido algún récord
    submit: function (levelNum, time, coins) {
      const r = this.data.levels[levelNum] || { bestTime: null, bestCoins: 0 };
      const res = { newTime: false, newCoins: false };
      if (r.bestTime === null || time < r.bestTime) { r.bestTime = time; res.newTime = true; }
      if (coins > r.bestCoins) { r.bestCoins = coins; res.newCoins = true; }
      this.data.levels[levelNum] = r;
      this.data.maxLevel = Math.max(this.data.maxLevel || 0, levelNum);
      this.save();
      res.bestTime = r.bestTime;
      res.bestCoins = r.bestCoins;
      return res;
    },

    get: function (levelNum) { return this.data.levels[levelNum] || null; }
  };

  R.load();
  PJ.Records = R;
})();
