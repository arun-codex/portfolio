# Signal Ops — standalone portfolio workspace

Choose **Theme → Signal Ops**. The root page switches to a separate component tree (`src/components/themes/signal-ops/SignalOpsPortfolio.tsx`) instead of the standard navbar, hero, section components, footer, floating assistant, loading effects, or seasonal snow. Its own sidebar (horizontal navigation on mobile), overview, local console, profile, project filters, toolkit, credentials, résumé and contact area use independent scoped CSS in `src/app/signal-ops.css`. The sidebar includes a theme selector and a return to the standard portfolio.

The only shared pieces are the theme selection/persistence, root Next.js document, existing data modules, assets and nonvisual local terminal command hook. This keeps the same URL, avoids duplicate SEO pages and prevents portfolio content drift. The standalone console is not a system shell. Contact links use the existing email and social links rather than an external contact form.

The original slate, mint and amber workstation design is inspired by the uploaded Mithlesh Rana portfolio's terminal-based presentation, without copying that portfolio's HTML/CSS/JS, personal details, résumé, profile images, project claims, contact endpoint or tracking. The archive's Snake game and separate boot loader remain excluded.
