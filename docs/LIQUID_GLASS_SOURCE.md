# Liquid Glass theme

Only the `liquid-glass` theme opts into the material system. The portfolio's
existing content, navigation links and other themes are preserved.

The current implementation adopts the principles of Apple's
[Liquid Glass overview](https://developer.apple.com/documentation/technologyoverviews/liquid-glass),
[adoption guide](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass),
and [materials guidance](https://developer.apple.com/design/human-interface-guidelines/materials)
as web-specific design guidance, not native Apple framework code.

- Separate the functional glass layer from the content layer. Warm standard
  materials keep project cards, skills, forms, chat messages, and the profile
  photo readable. There are no glass refraction effects on content cards.
- Clear navigation material sits over the rich hero; regular, more tinted glass
  is used while scrolling, with a soft scroll-edge fade. Theme controls, the
  social dock, and the assistant launcher group related interactions into
  coherent rounded surfaces.
- The prominent amber resume/contact actions retain a lens-like rim and a
  restrained iridescent reflection on interaction. Ordinary controls receive
  local neutral feedback; segmented controls briefly use glass during a press.
- The existing hero layout and artwork remain original and responsive, with a
  single matte portrait frame. The former floating slabs and decorative glass
  shapes were removed to keep attention on the portfolio content.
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
