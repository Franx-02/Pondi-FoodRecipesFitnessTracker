# Fishbowl 🐠

Aplicación web para jugar al clásico juego de fiesta **Fishbowl** (también conocido como *la pecera*), pensada para pasar un solo dispositivo (móvil, tablet o portátil) entre los jugadores.

No necesita servidor ni instalación: es **HTML, CSS y JavaScript puro**. Basta con abrir `index.html` en el navegador.

## Cómo se juega

1. **Jugadores.** Se añaden todos los que van a jugar (mínimo 2).
2. **Palabras.** El dispositivo va pasando de jugador en jugador y cada uno escribe sus palabras en secreto. Por defecto son **3**: una cosa, una persona y un lugar.
3. **Equipos.** La app reparte a los jugadores en **2 equipos** de forma equilibrada. Se pueden barajar o mover jugadores tocándolos.
4. **4 rondas** con las mismas palabras, cada vez más difíciles:
   - **Ronda 1 — Describir:** explica la palabra con otras palabras, sin decirla.
   - **Ronda 2 — Una palabra:** solo puedes dar *una* palabra de pista.
   - **Ronda 3 — Mímica:** sin hablar, solo gestos.
   - **Ronda 4 — Un sonido:** solo un sonido como pista.

En cada turno, un jugador tiene un tiempo límite (60 s por defecto) para que su equipo adivine tantas palabras como pueda. Los turnos alternan entre equipos y rotan entre los jugadores de cada equipo. Cuando se vacía el bol, empieza la siguiente ronda con todas las palabras de nuevo.

Al final se muestra el **marcador** con los puntos por ronda y el equipo ganador.

## Características

- Configurable: número de palabras por jugador (1–5) y segundos por turno (30–90).
- Reparto automático de equipos, con opción de barajar o mover jugadores.
- Marcador por rondas y total.
- Guardado automático de la partida en el navegador (`localStorage`): se puede **continuar** una partida empezada.
- Atajos de teclado durante el turno: `Espacio`/`Enter` = adivinada, `→` = pasar.
- Diseño responsive, pensado para el móvil.

## Uso

Abre `index.html` en cualquier navegador moderno. Para servirlo localmente:

```bash
python3 -m http.server 8000
# luego abre http://localhost:8000
```

## Archivos

- `index.html` — estructura y pantallas de la app.
- `style.css` — estilos.
- `app.js` — toda la lógica del juego.
