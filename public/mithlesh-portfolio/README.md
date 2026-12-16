# Mithlesh Rana — Cybersecurity Portfolio

Live: https://mithleshrana450.github.io/mithleshrana-portfolio/

A static portfolio with a hacker-terminal look and no dependencies. It's plain HTML, CSS and JS with no build step, so it deploys to GitHub Pages as is.

## Files

| File | Purpose |
|---|---|
| `index.html` | All page content (sections, SEO meta, structured data) |
| `portfolio.css` | Theme, layout, animations, responsive rules |
| `portfolio.js` | Boot loader, particles, cursor, typing, terminal emulator, Snake, contact form |
| `*.webp` / `*.png` / `*.jpeg` | Project previews and profile photo |
| `Mithlesh_Resume.pdf` | Resume (used by the "Download Resume" button and the `resume` terminal command) |
| `.github/workflows/static.yml` | GitHub Pages deployment on push to `main` |

The page no longer uses `styles.css`, `mithlesh_photo.jpeg`, `profile_picture.jpg`, `furniture-world.png` or `voice-forge.png`. They're kept in case you want them.

## Run locally

From this folder:

```powershell
python -m http.server 5500
```

Then open http://localhost:5500. You can also double-click `index.html`.

## Deploy

The existing workflow deploys every push to `main`:

```powershell
git add -A
git commit -m "Redesign portfolio"
git push origin main
```

Repo **Settings → Pages → Source** must be **GitHub Actions**.

## Editing content

- **Certifications / TryHackMe / HTB / CTF / bug bounty**: in `index.html`, search for `HOW TO FILL A SLOT`.
- **Terminal commands**: edit the `CMDS` object in `portfolio.js`.
- **Typing roles**: edit the `ROLES` array in `portfolio.js`.
- **Colors**: edit the CSS variables at the top of `portfolio.css` (`--g` is the green, `--r` the red).

## Contact form

The form posts to [Web3Forms](https://web3forms.com) using the existing access key. These keys are public by design and can only deliver to the inbox they were created for. A hidden honeypot field filters spam.
