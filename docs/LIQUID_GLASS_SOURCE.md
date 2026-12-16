# Liquid Glass theme

Only the `liquid-glass` theme opts into the material system. The portfolio's
existing content, navigation links and other themes are preserved.

- At the owner's request, the theme uses transparent frosted content cards as
  well as clearer navigation, popovers, buttons, and assistant controls.
  Warm amber and smoke-gray reading sections remain visible behind the
  translucent layers. The landing hero uses a separate luminous pink, violet,
  and aqua composition with two floating glass planes framing the existing
  profile photo, three decorative glass shapes, and a responsive action grid.
  Hero text itself is unboxed.
- Amber glass action buttons use curved specular highlights, a double rim and dark
  charcoal-brown text, inspired by the user's glossy button concept. They remain native
  links and buttons, not bitmap images.
- Hover, keyboard focus, and touch press introduce a vivid pink/violet/aqua/amber spectrum, reflective edges and a soft glow. The resting amber/gray design is unchanged; card overlays remain behind the content.
- The rounded-rectangle lens displacement map is generated locally at control
  size, only on supporting Chromium browsers. It uses an inward rim field
  with a neutral centre. There is no external runtime, DOM cloning, or
  continuous scroll/animation loop. Safari, Firefox and unsupported environments
  receive a tinted CSS blur and edge highlight instead.
- Reduced transparency and increased contrast use opaque surfaces; reduced
  motion disables decorative press scaling.
- Test at 390, 820 and 1440px, switch through every theme, open the mobile
  drawer and theme menu, and open Ask Arun. Confirm the brand click replay,
  content contrast, focus rings, and no horizontal overflow.

## Attribution

Design guidance and lens mathematics adapted from
[xenitV1/liquid-glass-skill](https://github.com/xenitV1/liquid-glass-skill).
The following license applies to the adapted upstream material:

MIT License

Copyright (c) 2026 Xenit (Mehmet)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
