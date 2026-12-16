# Colobus Curio: magnetic noisy circle

Inspired by Stefan Kaltenegger's [Custom Cursor Effects, demo 4](https://tympanus.net/Tutorials/CustomCursors/index4.html) for Codrops ([source repository](https://github.com/skaltenegger/customcursor), [tutorial](https://tympanus.net/codrops/2019/01/31/custom-cursor-effects/)).

The independently implemented SVG ring follows the mouse with eased motion, magnetizes to the center of a hovered control, grows from 30px to 75px diameter and continuously deforms by up to four pixels along eight smoothly joined points. The original demo uses Paper.js and Simplex Noise; this implementation instead uses a lightweight periodic wobble and cubic Bézier paths with no new dependencies. The ring uses the existing Curio crimson accent and keeps native pointers available. It does not run for touch-only devices, reduced motion or forced colors; keyboard navigation and text editing hide it. Idle animation stops outside interactive elements.
