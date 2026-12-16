# Pixel Jump: instrucciones para agentes (opencode, Claude, etc.)

Juego de plataformas 2D en HTML + JavaScript puro, sin librerías ni imágenes externas.
Todo se dibuja con código en un `<canvas>`. Se juega abriendo `index.html`.

## Reglas del proyecto
- Todo en local: nada de CDN, fuentes web ni imágenes descargadas.
- Sin módulos ES ni herramientas de compilación: son `<script>` normales que comparten el objeto global `PJ`.
  El orden de carga en `index.html` importa (config → utils → input → storage → entities → level → player → render → main).
- Textos del juego y comentarios en español.
- Los números ajustables (física, dificultad, vidas) van en `js/config.js`.
- El generador de niveles (`js/level.js`) debe garantizar que todos los saltos son posibles:
  el salto completo sube ~127 px y los bloques nunca suben más de 100 px de una plataforma a la siguiente.
- Tras cualquier cambio, actualizar `docs/DOCUMENTACION.md` (registro de cambios) y hacer commit.

## Mapa de archivos
| Archivo | Qué hace |
|---|---|
| `index.html` | Estructura, pantallas (inicio, pausa, completado, fin) y controles táctiles |
| `css/style.css` | Estilo de pantallas y botones |
| `js/config.js` | Constantes: física, tamaños, vidas |
| `js/utils.js` | Aleatorio con semilla, códigos de nivel, colisiones, formato de tiempo |
| `js/input.js` | Teclado y botones táctiles → `PJ.Input` |
| `js/storage.js` | Récords en `localStorage` → `PJ.Records` |
| `js/entities.js` | Enemigos, bolas de fuego y partículas |
| `js/level.js` | `PJ.generateLevel(nivel, hex)`: generador de niveles |
| `js/player.js` | Movimiento, salto y colisiones del personaje |
| `js/render.js` | Dibujo de fondo, nivel, personajes y marcador |
| `js/main.js` | Bucle principal, estados y botones |

## Probar
Abrir `index.html` con doble clic, o en VS Code: Terminal > Ejecutar tarea > «Servidor local».
