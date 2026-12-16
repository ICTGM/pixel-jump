// =============================================================
// config.js — Todos los números del juego en un solo sitio.
// Cambia estos valores para ajustar la dificultad o la física.
// =============================================================
window.PJ = window.PJ || {};

PJ.CFG = {
  // Tamaño lógico de la pantalla (se escala a la ventana)
  W: 960,
  H: 540,

  // Altura del suelo y de la superficie de la lava
  GROUND_Y: 460,
  LAVA_Y: 474,

  // Tamaño de los bloques cuadrados
  TILE: 40,

  // Física del personaje (píxeles y segundos)
  GRAVITY: 2000,        // gravedad
  MAX_FALL: 950,        // velocidad máxima de caída
  RUN_SPEED: 270,       // velocidad al andar
  ACCEL: 2400,          // aceleración en el suelo
  FRICTION: 2600,       // frenada en el suelo
  AIR_ACCEL: 1600,      // control en el aire
  JUMP_V: 730,          // fuerza del salto (unos 133 px de altura)
  JUMP_CUT: 0.45,       // si sueltas el salto, se corta la subida
  COYOTE: 0.10,         // tiempo extra para saltar tras salir de un bloque
  JUMP_BUFFER: 0.13,    // si pulsas saltar justo antes de aterrizar, cuenta
  BOUNCE_V: 1080,       // impulso del bloque saltarín

  // Tamaño de la caja de colisión del personaje
  PLAYER_W: 36,
  PLAYER_H: 34,

  // Niveles
  LEVEL_SCREENS: 5,     // longitud del nivel en pantallas
  START_LIVES: 3,
  MAX_LIVES: 9,
  FALL_DELAY: 0.45,     // segundos que tarda en caer un bloque frágil
  FALL_RESPAWN: 2.5,    // segundos hasta que el bloque frágil reaparece

  // Colores principales
  COLOR_PLAYER: '#D97757',
  COLOR_EYES: '#1A1A1A'
};
