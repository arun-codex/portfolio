# ArunX Linux Lab

Browser-based, isolated Linux virtual machine integrated into `/terminal` (`https://www.arunx.xyz/terminal`).

## Architecture

- **Emulator:** `v86` (`0.5.494+g3d290f2`) WebAssembly x86 emulator loaded dynamically only when the user clicks **Start Linux**.
- **Linux Kernel & Userland:** Buildroot Linux `6.8.12` (`i686`, `linux-image.img`, 9.6 MB) with BusyBox (`sh`, `ash`, `vi`, `ps`, `top`, `free`, `chmod`, `grep`, `find`, `adduser`, `su`), `joe`/`nano`, `sudo`, `tree`, `lua`, `xxd`, and `sha256sum`.
- **Terminal UI:** `xterm.js` (`@xterm/xterm` + `@xterm/addon-fit`) synced with all portfolio themes.
- **Session Persistence:** Optional IndexedDB state snapshots (`src/lib/terminal/storage.ts`).
- **Portfolio Filesystem:** Generated from `src/data/personal.ts` and `src/data/projects.ts` via `src/lib/terminal/portfolio-files.ts` into `/home/guest/` (owned by non-root `guest:guest` on hostname `arunx`).

## Reproducible Asset Preparation

1. Install pinned `v86` package (`npm install v86`) and copy matching `v86.wasm` & `LICENSE`:
   ```powershell
   Copy-Item node_modules/v86/build/v86.wasm public/linux/v86.wasm
   Copy-Item node_modules/v86/LICENSE public/linux/LICENSE.v86.txt
   ```
2. Fetch SeaBIOS and VGA BIOS binaries from `copy/v86`:
   ```powershell
   Invoke-WebRequest -Uri "https://raw.githubusercontent.com/copy/v86/master/bios/seabios.bin" -OutFile "public/linux/seabios.bin"
   Invoke-WebRequest -Uri "https://raw.githubusercontent.com/copy/v86/master/bios/vgabios.bin" -OutFile "public/linux/vgabios.bin"
   ```
3. Fetch the Buildroot 6.8 bzImage (`9.6 MB`):
   ```powershell
   Invoke-WebRequest -Uri "https://i.copy.sh/buildroot-bzimage68.bin" -OutFile "public/linux/linux-image.img"
   ```
4. Verify SHA-256 checksums against `public/linux/checksums.json`:
   ```powershell
   Get-FileHash public/linux/* -Algorithm SHA256
   ```

## Security Controls

- All commands execute strictly inside the visitor's browser WebAssembly VM.
- `network_relay_url` is `undefined` (guest network access disabled).
- `/terminal` applies a strict `Content-Security-Policy` with `connect-src 'self'` and `'wasm-unsafe-eval'`.
- All VM assets are verified via SHA-256 (`crypto.subtle.digest`) against `public/linux/checksums.json` before booting.
- Non-root `guest` user (`uid=1000`) by default; no server shell or host filesystem mount.
