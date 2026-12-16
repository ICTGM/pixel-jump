// =============================================================
// input.js — Teclado y botones táctiles.
// El resto del juego solo lee PJ.Input (left, right, jump...).
// =============================================================
(function () {
  const I = {
    left: false,
    right: false,
    jump: false,          // se mantiene pulsado
    jumpPressed: false,   // se acaba de pulsar (solo dura 1 fotograma)
    pausePressed: false,
    enterPressed: false
  };

  function setKey(code, down) {
    switch (code) {
      case 'ArrowLeft': case 'KeyA':
        I.left = down; return true;
      case 'ArrowRight': case 'KeyD':
        I.right = down; return true;
      case 'Space': case 'ArrowUp': case 'KeyW':
        if (down && !I.jump) I.jumpPressed = true;
        I.jump = down; return true;
      case 'KeyP': case 'Escape':
        if (down) I.pausePressed = true; return true;
      case 'Enter': case 'NumpadEnter':
        if (down) I.enterPressed = true; return true;
    }
    return false;
  }

  window.addEventListener('keydown', function (e) {
    if (e.target && e.target.tagName === 'INPUT') return; // escribiendo un código
    if (e.repeat) {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      return;
    }
    if (setKey(e.code, true)) e.preventDefault();
  });

  window.addEventListener('keyup', function (e) {
    if (setKey(e.code, false)) e.preventDefault();
  });

  // Si la ventana pierde el foco, soltamos todas las teclas
  window.addEventListener('blur', function () { I.reset(); });

  I.reset = function () {
    I.left = I.right = I.jump = false;
    I.jumpPressed = I.pausePressed = I.enterPressed = false;
  };

  // Se llama al final de cada fotograma
  I.endFrame = function () {
    I.jumpPressed = false;
    I.pausePressed = false;
    I.enterPressed = false;
  };

  // Botones táctiles: <button data-key="left|right|jump">
  I.bindTouch = function (root) {
    root.querySelectorAll('button[data-key]').forEach(function (btn) {
      const key = btn.dataset.key;
      const set = function (down) {
        btn.classList.toggle('on', down);
        if (key === 'left') I.left = down;
        else if (key === 'right') I.right = down;
        else if (key === 'jump') {
          if (down && !I.jump) I.jumpPressed = true;
          I.jump = down;
        }
      };
      btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        btn.setPointerCapture && btn.setPointerCapture(e.pointerId);
        set(true);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
        btn.addEventListener(ev, function () { set(false); });
      });
      btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    });
  };

  PJ.Input = I;
})();
