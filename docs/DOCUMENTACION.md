# Pixel Jump: documentación del proyecto

Juego de plataformas 2D hecho con HTML + JavaScript, sin librerías ni imágenes externas.
El personaje (un bichito pixelado naranja con 2 ojos, 2 brazos y 4 patas) avanza, retrocede y salta
de bloque en bloque sobre la lava hasta llegar a la bandera. Al llegar se genera otro nivel con el mismo
fondo y los bloques en posiciones aleatorias.

- Repositorio: https://github.com/ICTGM/pixel-jump
- Fecha de creación: 16/12/2026

---

## 1. Proceso seguido

1. **Petición inicial:** juego 2D con el personaje de la imagen, que pueda ir adelante, atrás y saltar.
   Fondo que se mueve al avanzar, bloques cuadrados hasta una meta y nuevo nivel aleatorio al llegar.
2. **Boceto 1:** dos niveles en una pantalla (nivel 1 fijo y nivel 2 aleatorio) con el mismo fondo.
3. **Preguntas y respuestas:**
   - Si cae → **hay huecos con lava** (pierde una vida).
   - Tamaño del nivel → **largo, con scroll** (unas 5 pantallas) y fondo con profundidad (parallax).
   - Tecnología → **HTML + JavaScript** (doble clic y funciona).
   - Extras → **pantalla de inicio, monedas, contador de nivel y tiempo**.
4. **Boceto 2:** pantalla de inicio, pantalla de nivel completado y tramo con lava, monedas y marcador.
5. **12 mejoras propuestas y aceptadas** (ver apartado 3).
6. **Programación** dividida en archivos pequeños, uno por responsabilidad.
7. **Pruebas:**
   - 2000 niveles generados automáticamente (200 por cada nivel del 1 al 10): en el 100 % se puede
     llegar a cada plataforma saltando.
   - Simulación de física: salto completo ≈ 127 px y salto corto ≈ 51 px.
   - Revisión visual en el navegador: menú, juego, bloques especiales, bolas de fuego, enemigos,
     nivel completado, pausa, fin de partida y controles táctiles.
8. **Configuración:** espacio de trabajo de VS Code, opencode (`AGENTS.md` + `opencode.json`) y Git con GitHub.

---

## 2. Cómo se juega

| Acción | Teclado | Táctil |
|---|---|---|
| Moverse | ← → o A D | Botones ◀ ▶ |
| Saltar | Espacio, ↑ o W (mantener = salto más alto) | Botón «Saltar» |
| Pausa | P o Esc | Botón II |
| Confirmar | Enter | Tocar el botón |

- Empiezas con **3 vidas**. Caer a la lava, tocar un enemigo de lado o una bola de fuego resta una vida.
- Si has pasado el **punto de control** (bandera gris a mitad de nivel), reapareces allí.
- Con 0 vidas: **fin de la partida** y vuelta al nivel 1.
- La **moneda grande con estrella** da una vida extra (máximo 9).
- Cada nivel tiene un **código** (por ejemplo `3-A7F3`). Si lo escribes en el inicio, se genera exactamente ese nivel.

---

## 3. Funciones del juego

### Base
- Personaje con la forma de la imagen, dibujado con rectángulos (pixel art).
- Fondo con 4 capas (nubes, montañas lejanas, montañas medias y colinas) que se mueven a distinta velocidad.
  Es el mismo en todos los niveles.
- Niveles de unas 5 pantallas con cámara que sigue al personaje.
- Lava animada entre los trozos de suelo.
- Pantalla de inicio, monedas y marcador (nivel, monedas, vidas, tiempo y código).

### Las 12 mejoras
| # | Mejora | Dónde está |
|---|---|---|
| 1 | Salto cómodo: «coyote time», salto guardado (buffer) y salto variable | `js/player.js`, `js/config.js` |
| 2 | Animaciones: patas al andar, estirar al saltar, aplastar al caer, ojos que miran | `js/render.js` (`drawHero`) |
| 3 | Punto de control a mitad de nivel | `js/level.js`, `js/main.js` |
| 4 | Récords guardados (mejor tiempo y monedas por nivel) | `js/storage.js` |
| 5 | Pausa con P/Esc y menú (continuar, reiniciar, inicio) | `js/main.js`, `index.html` |
| 6 | Bloques especiales: frágil (se cae), móvil (lado a lado), saltarín (muelle) | `js/level.js`, `js/render.js`, `js/main.js` |
| 7 | Enemigos que patrullan; saltar encima los elimina | `js/entities.js` |
| 8 | Bolas de fuego que saltan de la lava (desde el nivel 3) | `js/entities.js` |
| 9 | Moneda especial que da una vida extra | `js/level.js`, `js/main.js` |
| 10 | Código de nivel para repetirlo o compartirlo | `js/utils.js`, `js/level.js` |
| 11 | Controles táctiles para móvil y tablet | `index.html`, `js/input.js`, `css/style.css` |
| 12 | Partículas: chispas, polvo, brillos, confeti | `js/entities.js` (`PJ.Particles`) |

### Dificultad progresiva
| Nivel | Novedades |
|---|---|
| 1 | Bloques normales y saltarines; algún enemigo suelto; huecos cortos |
| 2+ | Bloques frágiles y móviles; más enemigos (también sobre bloques) |
| 3+ | Bolas de fuego en la lava |
| 8+ | Dificultad máxima: huecos más largos y enemigos más rápidos |

---

## 4. Código: cómo funciona

### Estructura de archivos
```
Pixel Jump/
├── index.html              Estructura y pantallas
├── css/style.css           Estilos
├── js/
│   ├── config.js           Números del juego (física, vidas…)
│   ├── utils.js            Aleatorio con semilla, códigos, colisiones
│   ├── input.js            Teclado y táctil → PJ.Input
│   ├── storage.js          Récords → PJ.Records
│   ├── entities.js         Enemigos, bolas de fuego, partículas
│   ├── level.js            Generador de niveles
│   ├── player.js           Física del personaje
│   ├── render.js           Todo el dibujo
│   └── main.js             Bucle principal y estados
├── docs/                   Documentación y mapa mental
├── AGENTS.md               Instrucciones para opencode
├── opencode.json           Configuración de opencode
├── Pixel Jump.code-workspace  Espacio de trabajo de VS Code
└── .vscode/tasks.json      Tareas: abrir juego, servidor, opencode
```

### Bucle principal (`main.js`)
Cada fotograma (60 veces por segundo): **leer controles → actualizar → dibujar**.
Los estados son: `menu`, `playing`, `paused`, `dying`, `complete` y `gameover`.

### Física del personaje (`player.js`)
1. Acelera hacia la velocidad objetivo según las flechas.
2. Si está sobre un bloque móvil, se desplaza con él.
3. Salta si hay salto guardado (buffer) y está en el suelo o acaba de salir (coyote).
4. Si suelta el botón mientras sube, la subida se corta (salto variable).
5. Aplica la gravedad.
6. Se mueve en X y corrige choques laterales; después se mueve en Y y corrige suelo y techo.
7. Si cae por debajo de la lava, devuelve `'lava'`.

### Generador de niveles (`level.js`)
- Usa un **generador aleatorio con semilla** (mulberry32): la misma semilla da siempre el mismo nivel.
  La semilla sale del código del nivel.
- Avanza de izquierda a derecha colocando piezas: **suelo tras un hueco de lava** o **grupo de bloques sobre la lava**.
- Cada hueco se calcula con `maxGapFor(subida)` para que **siempre se pueda saltar**:
  si hay que subir, el hueco es más corto; si hay que bajar, puede ser algo más largo.
- La subida máxima entre plataformas es de 100 px (el salto llega a unos 127 px).
- Al pasar el 45 % del nivel se coloca un suelo con el punto de control.
- Al final va un suelo largo con la bandera.

### Ajustes rápidos (`config.js`)
| Quieres… | Cambia |
|---|---|
| Saltar más alto | `JUMP_V` (pero revisa la subida máxima en `level.js`) |
| Correr más rápido | `RUN_SPEED` |
| Más vidas | `START_LIVES` |
| Niveles más largos | `LEVEL_SCREENS` |
| Bloques frágiles más lentos | `FALL_DELAY` |

---

## 5. Herramientas

### VS Code
- Abre `Pixel Jump.code-workspace` (doble clic, o en VS Code: Archivo > Abrir área de trabajo desde archivo).
- **Terminal > Ejecutar tarea…**:
  - *Abrir el juego en el navegador*
  - *Servidor local (http://127.0.0.1:8000)*
  - *Abrir opencode*
- Extensiones recomendadas: Live Server y opencode (VS Code te las ofrece al abrir el proyecto).

### opencode
- Instalación: `npm i -g opencode-ai` (necesita Node.js) o consulta opencode.ai.
- Al abrir opencode en la carpeta del proyecto, lee `AGENTS.md` y esta documentación,
  así conoce las reglas y la estructura del proyecto.

### Git y GitHub
- Repositorio remoto: `https://github.com/ICTGM/pixel-jump.git` (rama `main`).
- En VS Code: icono de *Source Control* → escribir el mensaje → *Commit* → *Sync*.
- Por terminal:
  ```
  git add .
  git commit -m "Describe el cambio"
  git push
  ```

---

## 6. Registro de cambios
| Fecha | Cambio |
|---|---|
| 16/12/2026 | Versión 1.0: juego completo con las 12 mejoras, documentación, mapa mental, VS Code, opencode y Git |
