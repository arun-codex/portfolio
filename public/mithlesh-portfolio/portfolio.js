/* =========================================================
   Arun Kumar — Cybersecurity Portfolio  (vanilla JS, no deps)
   ========================================================= */
(() => {
    'use strict';

    const $ = (s, root = document) => root.querySelector(s);
    const $$ = (s, root = document) => [...root.querySelectorAll(s)];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const store = {
        get(k) { try { return localStorage.getItem(k); } catch { return null; } },
        set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
    };

    const applyTerminalMode = (mode) => {
        document.documentElement.classList.toggle('arun-terminal-light', mode === 'light');
    };
    applyTerminalMode(store.get('arun-terminal-mode') || 'dark');
    window.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'arun-terminal-mode') {
            applyTerminalMode(e.data.mode);
        }
    });
    window.addEventListener('storage', (e) => {
        if (e.key === 'arun-terminal-mode') {
            applyTerminalMode(e.newValue || 'dark');
        }
    });

    /* ---------------- BOOT LOADER ---------------- */
    const BOOT = [
        ['[ boot ] initializing secure kernel', 'ok'],
        ['[ net  ] establishing encrypted tunnel', 'ok'],
        ['[ auth ] verifying operator: arun.x', 'ok'],
        ['[ mod  ] loading arsenal modules (5)', 'ok'],
        ['[ ui   ] rendering command center', 'ok']
    ];

    async function boot() {
        const loader = $('#loader');
        const log = $('#loaderLog');
        const bar = $('#loaderBar');
        const pct = $('#loaderPct');
        let seen = false;
        try { seen = sessionStorage.getItem('mr_booted') === '1'; } catch { /* ignore */ }
        const step = (reduceMotion || seen) ? 40 : 230;

        for (let i = 0; i < BOOT.length; i++) {
            log.innerHTML += `${esc(BOOT[i][0])} ... <span class="ok">[${BOOT[i][1].toUpperCase()}]</span>\n`;
            const p = Math.round(((i + 1) / BOOT.length) * 100);
            bar.style.width = p + '%';
            pct.textContent = p + '%';
            await sleep(step);
        }
        await sleep(seen ? 50 : 250);
        try { sessionStorage.setItem('mr_booted', '1'); } catch { /* ignore */ }
        loader.classList.add('done');
        document.body.classList.remove('is-loading');
        startHero();
        try {
            const savedY = Number(sessionStorage.getItem('arun_terminal_scroll_y') || '0');
            if (savedY > 0) {
                requestAnimationFrame(() => window.scrollTo({ top: savedY, behavior: 'auto' }));
            }
        } catch { /* ignore */ }
    }

    /* ---------------- HERO ---------------- */
    function startHero() {
        $$('.hero .reveal').forEach((el, i) => setTimeout(() => el.classList.add('visible'), 80 * i));
        typeRoles();
        heroTerminal();
        const name = $('.hero-name');
        if (name && !reduceMotion) {
            setTimeout(() => glitchOnce(name), 900);
            setInterval(() => glitchOnce(name), 6500);
        }
    }

    function glitchOnce(el) {
        el.classList.add('glitching');
        setTimeout(() => el.classList.remove('glitching'), 380);
    }

    const ROLES = ['Cybersecurity Learner', 'BCA Student', 'Linux Explorer', 'Security Builder'];

    async function typeRoles() {
        const el = $('#typedRole');
        if (!el) return;
        if (reduceMotion) { el.textContent = ROLES.join(' · '); return; }
        let i = 0;
        for (;;) {
            const word = ROLES[i % ROLES.length];
            for (let c = 1; c <= word.length; c++) { el.textContent = word.slice(0, c); await sleep(65); }
            await sleep(1600);
            for (let c = word.length; c >= 0; c--) { el.textContent = word.slice(0, c); await sleep(30); }
            await sleep(300);
            i++;
        }
    }

    const HERO_TERM = [
        ['cmd', 'whoami'], ['out', 'Arun Kumar'],
        ['cmd', 'cat role.txt'], ['out', 'Cybersecurity Student & Developer'],
        ['cmd', 'cat focus.txt'],
        ['out', 'Linux & Networking'], ['out', 'SOC & Blue Team'], ['out', 'Web Security (OWASP)'], ['out', 'Next.js & TypeScript']
    ];

    async function heroTerminal() {
        const el = $('#heroTerm');
        if (!el) return;
        if (reduceMotion) {
            el.innerHTML = HERO_TERM.map(([t, s]) => t === 'cmd' ? `<span class="ps">$</span> ${esc(s)}` : `<span class="out">${esc(s)}</span>`).join('\n');
            return;
        }
        el.innerHTML = '';
        for (const [type, text] of HERO_TERM) {
            if (type === 'cmd') {
                const line = document.createElement('span');
                line.innerHTML = '<span class="ps">$</span> ';
                el.appendChild(line);
                for (const ch of text) { line.append(ch); await sleep(45); }
                el.append('\n');
                await sleep(200);
            } else {
                const out = document.createElement('span');
                out.className = 'out';
                out.textContent = text;
                el.append(out, '\n');
                await sleep(110);
            }
        }
        el.insertAdjacentHTML('beforeend', '<span class="ps">$</span> <span class="caret">█</span>');
    }

    // cycle "focus" in status panel
    const FOCI = ['linux & networking', 'soc & blue team', 'owasp security', 'next.js & ts', 'practical labs'];
    let focusIdx = 0;
    setInterval(() => {
        const f = $('#focusCycle');
        if (f) { focusIdx = (focusIdx + 1) % FOCI.length; f.textContent = FOCI[focusIdx]; }
    }, 3000);

    /* ---------------- CLOCKS ---------------- */
    const istFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    function tick() {
        const d = new Date();
        const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
        const nav = $('#navClock'); if (nav) nav.textContent = t;
        const panel = $('#panelClock'); if (panel) panel.textContent = t;
        const ist = $('#istClock'); if (ist) ist.textContent = istFmt.format(d);
    }
    tick();
    setInterval(tick, 1000);

    /* ---------------- PARTICLE NETWORK ---------------- */
    function particles() {
        const cv = $('#netCanvas');
        if (!cv || reduceMotion) return;
        const ctx = cv.getContext('2d');
        let w, h, pts = [], dpr = Math.min(window.devicePixelRatio || 1, 2);
        const mouse = { x: -9999, y: -9999 };
        let running = true;

        function resize() {
            w = cv.width = innerWidth * dpr;
            h = cv.height = innerHeight * dpr;
            cv.style.width = innerWidth + 'px';
            cv.style.height = innerHeight + 'px';
            const count = Math.min(90, Math.floor((innerWidth * innerHeight) / 16000));
            pts = Array.from({ length: count }, () => ({
                x: Math.random() * w, y: Math.random() * h,
                vx: (Math.random() - .5) * .35 * dpr, vy: (Math.random() - .5) * .35 * dpr,
                red: Math.random() < .08
            }));
        }
        resize();
        addEventListener('resize', resize);
        addEventListener('mousemove', e => { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; }, { passive: true });
        document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(draw); });

        const LINK = 130 * dpr;
        function draw() {
            if (!running) return;
            ctx.clearRect(0, 0, w, h);
            for (let i = 0; i < pts.length; i++) {
                const p = pts[i];
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0 || p.x > w) p.vx *= -1;
                if (p.y < 0 || p.y > h) p.vy *= -1;
                // gentle mouse repel
                const mdx = p.x - mouse.x, mdy = p.y - mouse.y, md = Math.hypot(mdx, mdy);
                if (md < 120 * dpr) { p.x += mdx / md * .8; p.y += mdy / md * .8; }

                for (let j = i + 1; j < pts.length; j++) {
                    const q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
                    if (d < LINK * LINK) {
                        ctx.strokeStyle = `rgba(0,255,136,${(1 - Math.sqrt(d) / LINK) * .22})`;
                        ctx.lineWidth = dpr * .7;
                        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
                    }
                }
                ctx.fillStyle = p.red ? 'rgba(255,59,92,.9)' : 'rgba(0,255,136,.75)';
                ctx.fillRect(p.x - dpr, p.y - dpr, 2 * dpr, 2 * dpr);
            }
            requestAnimationFrame(draw);
        }
        requestAnimationFrame(draw);
    }

    /* ---------------- CURSOR ---------------- */
    function cursor() {
        if (!finePointer || reduceMotion) return;
        const dot = $('#cursorDot'), ring = $('#cursorRing');
        let x = -100, y = -100, rx = -100, ry = -100;
        document.body.classList.add('has-cursor');
        addEventListener('mousemove', e => {
            x = e.clientX; y = e.clientY;
            dot.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        }, { passive: true });
        (function loop() {
            rx += (x - rx) * .18; ry += (y - ry) * .18;
            ring.style.left = rx + 'px'; ring.style.top = ry + 'px';
            requestAnimationFrame(loop);
        })();
        dot.style.left = dot.style.top = '0';
        document.addEventListener('mouseover', e => {
            document.body.classList.toggle('cursor-hover', !!e.target.closest('a, button, .chip, .skill-card, .project-card, input, textarea, .channel'));
        });
        document.addEventListener('mouseleave', () => { dot.style.opacity = ring.style.opacity = '0'; });
        document.addEventListener('mouseenter', () => { dot.style.opacity = ring.style.opacity = ''; });
    }

    /* ---------------- HEADER / NAV ---------------- */
    function nav() {
        const header = $('#header');
        const toggle = $('#menuToggle');
        const links = $('#navLinks');
        const toTop = $('#toTop');
        const ring = $('#toTopRing');
        const CIRC = 100.53;

        function onScroll() {
            const y = scrollY;
            header.classList.toggle('scrolled', y > 40);
            const max = document.documentElement.scrollHeight - innerHeight;
            const p = max > 0 ? y / max : 0;
            toTop.classList.toggle('show', y > innerHeight * .6);
            ring.style.strokeDashoffset = CIRC * (1 - p);
            timelineFill();
            if (!document.body.classList.contains('is-loading')) {
                try { sessionStorage.setItem('arun_terminal_scroll_y', String(Math.round(y))); } catch { /* ignore */ }
            }
        }
        addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        toTop.addEventListener('click', () => scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

        function setMenu(open) {
            links.classList.toggle('open', open);
            header.classList.toggle('menu-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            document.body.style.overflow = open ? 'hidden' : '';
        }
        toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
        $$('.nav-link').forEach(a => a.addEventListener('click', (e) => {
            setMenu(false);
            const href = a.getAttribute('href');
            if (!href || !href.startsWith('#')) return;
            const target = $(href);
            if (!target) return;
            e.preventDefault();
            const anchor = href === '#home' ? target : ($('.section-head', target) || target);
            const headerH = header ? header.offsetHeight : 68;
            const top = href === '#home'
                ? 0
                : Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - headerH - 16);
            window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
        }));
        addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); toggle.focus(); } });
        addEventListener('resize', () => { if (innerWidth > 900) setMenu(false); });

        // active link
        const map = new Map($$('.nav-link').map(a => [a.getAttribute('href').slice(1), a]));
        const io = new IntersectionObserver(entries => {
            entries.forEach(en => {
                if (en.isIntersecting) {
                    map.forEach(a => a.classList.remove('active'));
                    const a = map.get(en.target.id);
                    if (a) a.classList.add('active');
                }
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main section[id]').forEach(s => io.observe(s));
    }

    /* ---------------- TIMELINE FILL ---------------- */
    function timelineFill() {
        const tl = $('#timeline'), fill = $('#timelineFill');
        if (!tl || !fill) return;
        const r = tl.getBoundingClientRect();
        const start = innerHeight * .75;
        const p = Math.min(1, Math.max(0, (start - r.top) / r.height));
        fill.style.height = (p * 100) + '%';
    }

    /* ---------------- REVEAL ---------------- */
    function reveal() {
        const io = new IntersectionObserver(entries => {
            entries.forEach(en => {
                if (!en.isIntersecting) return;
                const el = en.target;
                el.classList.add('visible');
                if (el.classList.contains('skill-card')) {
                    $$('.skill-list li', el).forEach((li, i) => { li.style.transitionDelay = (i * 70) + 'ms'; });
                }
                if (el.classList.contains('project-card')) runExec(el);
                io.unobserve(el);
            });
        }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
        $$('.reveal').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
    }

    /* ---------------- SKILLS ---------------- */
    function skills() {
        const chips = $$('.skill-filter .chip');
        chips.forEach(ch => ch.addEventListener('click', () => {
            chips.forEach(c => { c.classList.toggle('active', c === ch); c.setAttribute('aria-selected', String(c === ch)); });
            const f = ch.dataset.filter;
            $$('.skill-card').forEach(card => {
                const cat = card.dataset.cat;
                const show = f === 'all' ? true : cat === f;
                card.classList.toggle('hidden-card', !show);
                if (show) card.classList.add('visible');
            });
        }));
        $$('.skill-card').forEach(card => card.addEventListener('mousemove', e => {
            const r = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            card.style.setProperty('--my', (e.clientY - r.top) + 'px');
        }));
    }

    /* ---------------- TILT ---------------- */
    function tilt() {
        if (!finePointer || reduceMotion) return;
        $$('.tilt').forEach(card => {
            card.addEventListener('mousemove', e => {
                const r = card.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - .5;
                const y = (e.clientY - r.top) / r.height - .5;
                card.style.transform = `perspective(900px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
            });
            card.addEventListener('mouseleave', () => { card.style.transform = ''; });
        });
    }

    /* ---------------- PROJECT EXEC ANIMATION ---------------- */
    async function runExec(card) {
        const pre = $('.project-exec', card);
        if (!pre || pre.dataset.running === '1') return;
        let lines;
        try { lines = JSON.parse(pre.dataset.lines); } catch { return; }
        pre.dataset.running = '1';
        pre.innerHTML = '';
        for (const line of lines) {
            const span = document.createElement('span');
            const isCmd = line.startsWith('$');
            if (isCmd) span.className = 'cmd';
            pre.append(span, '\n');
            if (reduceMotion || !isCmd) { span.textContent = isCmd ? line : '  ' + line; await sleep(reduceMotion ? 0 : 120); }
            else { for (const ch of line) { span.textContent += ch; await sleep(14); } await sleep(160); }
        }
        pre.dataset.running = '0';
    }
    function projects() {
        $$('.project-card').forEach(card => card.addEventListener('mouseenter', () => {
            if (card.classList.contains('visible')) runExec(card);
        }));
    }

    /* ---------------- INTERACTIVE TERMINAL ---------------- */
    function shell() {
        const out = $('#shellOut'), form = $('#shellForm'), input = $('#shellIn');
        if (!out) return;
        const hist = [];
        let hIdx = 0;
        const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${esc(text || href)}</a>`;
        const FILES = {
            'about.md': 'Arun Kumar — BCA (Cyber Security) student, aspiring ethical hacker & penetration tester.\nInterests: vulnerability assessment, web security, networking, AI automation.\nBackground: 3+ years in data operations & office management.',
            'role.txt': 'Ethical Hacker | Security Researcher',
            'interests.txt': 'Penetration Testing\nWeb Application Security\nNetwork Security\nAI + Cybersecurity',
            'motto.txt': '"Think Like an Attacker. Secure Like a Defender."'
        };

        const CMDS = {
            help: () => [
                'available commands:',
                '  <span class="ps">whoami</span>       who is this?',
                '  <span class="ps">about</span>        short bio',
                '  <span class="ps">skills</span>       arsenal overview',
                '  <span class="ps">projects</span>     featured work + links',
                '  <span class="ps">experience</span>   work history',
                '  <span class="ps">education</span>    academics',
                '  <span class="ps">certs</span>        certifications status',
                '  <span class="ps">contact</span>      ways to reach me',
                '  <span class="ps">resume</span>       download resume',
                '  <span class="ps">ls</span> / <span class="ps">cat</span> &lt;file&gt;  browse files',
                '  <span class="ps">goto</span> &lt;section&gt; jump to a section',
                '  <span class="ps">winter</span> &lt;on|off|status&gt; toggle snowfall',
                '  <span class="ps">snow</span> &lt;clear|gust|light|normal&gt; snow control',
                '  <span class="ps">game</span>         play packet snake',
                '  <span class="ps">date</span> · <span class="ps">echo</span> · <span class="ps">history</span> · <span class="ps">banner</span> · <span class="ps">clear</span>'
            ].join('\n'),
            whoami: () => 'Arun Kumar — Ethical Hacker | Penetration Tester (aspiring)\nBCA student · Surat, IN',
            about: () => FILES['about.md'],
            skills: () => [
                '<span class="hl">[offensive]</span> Penetration Testing, Vulnerability Assessment, OWASP Top 10, Web App Security, Bug Bounty Research',
                '<span class="hl">[network]</span>   Nmap, Wireshark, TCP/IP, Network Scanning, Network Analysis',
                '<span class="hl">[tools]</span>     Kali Linux, Burp Suite, Metasploit, OWASP ZAP, Wireshark',
                '<span class="hl">[code]</span>      Python, C, JavaScript, AI Automation',
                '<span class="hl">[other]</span>     Git, GitHub, Docker, Linux, MySQL'
            ].join('\n'),
            projects: () => [
                '01  AI-Powered Pentesting Agent  ' + link('https://github.com/arun-codex/AI-Powered-Pentesting-Agent-', 'source'),
                '02  Furniture Worlds             ' + link('https://www.furnitureworlds.in/', 'live'),
                '03  Voice_Forge                  ' + link('https://voiceforge-sigma.vercel.app/', 'demo'),
                'more → ' + link('https://github.com/arun-codex', 'github.com/arun-codex')
            ].join('\n'),
            experience: () => '2023 — now   Data Entry & Office Management Specialist @ Dutch Glass\n2022 — 2023  Junior Accountant @ Sarveshwar Fashion',
            education: () => 'BCA — Cyber Security (pursuing, 2025 — 2028) · Parul University, Vadodara',
            certs: () => 'verified:  Independent security research (AI pentesting agent)\npending:   certifications · TryHackMe · HackTheBox · bug bounty · CTFs\n           → slots reserved, filled only once verified.',
            contact: () => [
                'email     <a href="mailto:arun.cyberx@gmail.com">arun.cyberx@gmail.com</a>',
                'linkedin  ' + link('https://www.linkedin.com/in/arun-codex/', 'linkedin.com/in/arun-codex'),
                'github    ' + link('https://github.com/arun-codex', 'github.com/arun-codex'),
                'or use the form → <span class="ps">goto contact</span>'
            ].join('\n'),
            socials: () => CMDS.contact(),
            resume: () => { const a = document.createElement('a'); a.href = 'Arun_Resume.pdf'; a.download = ''; document.body.appendChild(a); a.click(); a.remove(); return '[+] downloading Arun_Resume.pdf ...'; },
            ls: () => Object.keys(FILES).join('   ') + '   Arun_Resume.pdf',
            cat: (args) => {
                const f = args[0];
                if (!f) return 'usage: cat &lt;file&gt;';
                if (f === 'Arun_Resume.pdf') return 'binary file — try <span class="ps">resume</span>';
                return FILES[f] ? esc(FILES[f]) : `cat: ${esc(f)}: No such file or directory`;
            },
            pwd: () => '/home/guest',
            date: () => new Date().toString(),
            echo: (args) => esc(args.join(' ')),
            history: () => hist.map((h, i) => `${String(i + 1).padStart(3)}  ${esc(h)}`).join('\n') || '(empty)',
            banner: () => '<span class="ps">  __  __ ____  \n |  \\/  |  _ \\ \n | |\\/| | |_) |\n | |  | |  _ < \n |_|  |_|_| \\_\\</span>\n  Arun Kumar // think like an attacker',
            goto: (args) => {
                const id = (args[0] || '').replace('#', '').toLowerCase();
                const alias = { journey: 'experience', shell: 'terminal', play: 'game', home: 'home', top: 'home' };
                const el = document.getElementById(alias[id] || id);
                if (!id || !el) return 'usage: goto [about|skills|projects|journey|certs|game|contact|top]';
                el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
                return `[+] navigating to #${esc(el.id)}`;
            },
            game: () => CMDS.goto(['game']),
            winter: (args) => {
                const sub = (args[0] || 'status').toLowerCase();
                if (sub !== 'on' && sub !== 'off' && sub !== 'status') {
                    return 'usage: winter [on|off|status]';
                }
                const action = sub === 'on' ? 'winter-on' : sub === 'off' ? 'winter-off' : 'winter-status';
                try {
                    window.parent.postMessage({ type: 'arunx-winter-command', action }, window.location.origin);
                } catch {}
                if (sub === 'on') return '[OK] Winter Mode enabled.';
                if (sub === 'off') return '[OK] Winter Mode disabled.';
                const active = window.parent?.document?.documentElement?.dataset?.winterMode === 'active';
                return `Winter Mode ${active ? 'enabled' : 'disabled'}`;
            },
            snow: (args) => {
                const sub = (args[0] || '').toLowerCase();
                if (!['clear', 'gust', 'light', 'normal'].includes(sub)) {
                    return 'usage: snow [clear|gust|light|normal]';
                }
                try {
                    window.parent.postMessage({ type: 'arunx-winter-command', action: sub }, window.location.origin);
                } catch {}
                if (sub === 'clear') return '[OK] Accumulated snow cleared.';
                if (sub === 'gust') return '[OK] Wind gust triggered.';
                return `[OK] Snow intensity set to ${sub}.`;
            },
            sudo: () => '<span class="hl">guest is not in the sudoers file. This incident will be reported.</span> 😉',
            nmap: () => '[!] active scanning is disabled in this sandbox. Only scan systems you are authorized to test.',
            rm: () => '<span class="hl">nice try.</span> this filesystem is read-only.',
            exit: () => 'there is no escape. (try <span class="ps">goto top</span>)',
            clear: () => { out.innerHTML = ''; return null; }
        };

        function print(html, cls = '') {
            const d = document.createElement('div');
            d.className = 'line ' + cls;
            d.innerHTML = html;
            out.appendChild(d);
            out.scrollTop = out.scrollHeight;
        }

        function run(raw) {
            const cmdline = raw.trim();
            print(`<span class="ps">guest@mr:~$</span> ${esc(cmdline)}`);
            if (!cmdline) return;
            hist.push(cmdline); hIdx = hist.length;
            const [cmd, ...args] = cmdline.split(/\s+/);
            const fn = CMDS[cmd.toLowerCase()];
            if (!fn) { print(`command not found: ${esc(cmd)} — type <span class="ps">help</span>`, 'out'); return; }
            const res = fn(args);
            if (res) print(res, 'out');
        }

        print('Welcome to <span class="ps">MR-OS</span> sandbox shell. Type <span class="ps">help</span> to begin.', 'out');

        form.addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowUp') { if (hIdx > 0) { hIdx--; input.value = hist[hIdx]; } e.preventDefault(); }
            else if (e.key === 'ArrowDown') { if (hIdx < hist.length - 1) { hIdx++; input.value = hist[hIdx]; } else { hIdx = hist.length; input.value = ''; } e.preventDefault(); }
            else if (e.key === 'Tab') {
                const v = input.value.trim().toLowerCase();
                if (!v) return;
                const m = Object.keys(CMDS).filter(c => c.startsWith(v));
                if (m.length === 1) { input.value = m[0] + ' '; e.preventDefault(); }
                else if (m.length > 1) { print(m.join('   '), 'out'); e.preventDefault(); }
            } else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); CMDS.clear(); }
        });
        $('#shell').addEventListener('click', e => { if (!e.target.closest('a')) input.focus({ preventScroll: true }); });
        $$('.shell-hints .chip').forEach(b => b.addEventListener('click', () => { run(b.dataset.cmd); input.focus({ preventScroll: true }); }));
    }

    /* ---------------- PACKET SNAKE ---------------- */
    function snake() {
        const cv = $('#snake');
        if (!cv) return;
        const ctx = cv.getContext('2d');
        const N = 20, S = cv.width / N;
        const overlay = $('#gameOverlay'), msg = $('#gameMsg'), startBtn = $('#gameStart');
        const scoreEl = $('#gScore'), bestEl = $('#gBest');
        let best = parseInt(store.get('mr_snake_best') || '0', 10) || 0;
        bestEl.textContent = best;
        let body, dir, next, food, score, timer = null, paused = false, alive = false;

        function placeFood() {
            do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
            while (body.some(s => s.x === food.x && s.y === food.y));
        }
        function reset() {
            body = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
            dir = { x: 1, y: 0 }; next = dir; score = 0; scoreEl.textContent = 0; placeFood();
        }
        function drawGrid() {
            ctx.fillStyle = '#030504'; ctx.fillRect(0, 0, cv.width, cv.height);
            ctx.strokeStyle = 'rgba(0,255,136,.05)'; ctx.lineWidth = 1;
            for (let i = 1; i < N; i++) {
                ctx.beginPath(); ctx.moveTo(i * S, 0); ctx.lineTo(i * S, cv.height); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i * S); ctx.lineTo(cv.width, i * S); ctx.stroke();
            }
        }
        function draw() {
            drawGrid();
            ctx.fillStyle = '#ff3b5c'; ctx.shadowColor = '#ff3b5c'; ctx.shadowBlur = 12;
            ctx.fillRect(food.x * S + 4, food.y * S + 4, S - 8, S - 8);
            ctx.shadowBlur = 0;
            body.forEach((s, i) => {
                ctx.fillStyle = i === 0 ? '#00ff88' : `rgba(0,${200 - Math.min(i * 4, 120)},${100 - Math.min(i * 2, 60)},1)`;
                ctx.fillRect(s.x * S + 1, s.y * S + 1, S - 2, S - 2);
            });
        }
        function step() {
            if (paused) return;
            dir = next;
            const head = { x: body[0].x + dir.x, y: body[0].y + dir.y };
            if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || body.some(s => s.x === head.x && s.y === head.y)) return over();
            body.unshift(head);
            if (head.x === food.x && head.y === food.y) {
                score += 10; scoreEl.textContent = score; placeFood();
                if (score > best) { best = score; bestEl.textContent = best; store.set('mr_snake_best', String(best)); }
            } else body.pop();
            draw();
        }
        function start() {
            reset(); draw(); alive = true; paused = false;
            overlay.classList.add('hidden');
            clearInterval(timer); timer = setInterval(step, 110);
        }
        function over() {
            clearInterval(timer); alive = false;
            msg.textContent = `CONNECTION LOST · SCORE ${score}`;
            startBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Retry';
            overlay.classList.remove('hidden');
        }
        function turn(d) {
            const m = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[d];
            if (!m || !alive) return;
            if (m.x === -dir.x && m.y === -dir.y) return;
            next = m;
        }
        startBtn.addEventListener('click', start);
        $$('.dpad button').forEach(b => b.addEventListener('click', () => { turn(b.dataset.dir); paused = false; }));

        // keyboard only while game section is in view and focus not in a field
        let inView = false;
        new IntersectionObserver(([en]) => { inView = en.isIntersecting; if (!inView && alive) paused = true; }, { threshold: .4 }).observe($('.game-wrap'));
        addEventListener('keydown', e => {
            if (!alive || !inView || e.target.closest('input, textarea')) return;
            const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' }[e.key];
            if (k) { turn(k); paused = false; e.preventDefault(); }
            if (e.key === ' ') { paused = !paused; e.preventDefault(); }
        });
        // swipe
        let tx = 0, ty = 0;
        cv.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
        cv.addEventListener('touchend', e => {
            const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
            turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
            paused = false;
        }, { passive: true });

        reset(); draw();
    }

    /* ---------------- CONTACT FORM (Formspree xzdovwke — matches Contact.tsx) ---------------- */
    function contact() {
        const form = $('#contactForm');
        if (!form) return;
        const btn = $('#cfSubmit'), status = $('#cfStatus'), label = $('span', btn);
        const setStatus = (text, cls) => { status.textContent = text; status.className = 'form-status mono ' + (cls || ''); };

        function validate() {
            let ok = true;
            $$('.field', form).forEach(f => {
                const el = $('input, textarea', f);
                let valid = el.checkValidity();
                if (el.required && !el.value.trim()) valid = false;
                f.classList.toggle('invalid', !valid);
                el.setAttribute('aria-invalid', String(!valid));
                if (!valid && ok) { el.focus(); ok = false; }
            });
            return ok;
        }

        form.addEventListener('submit', async e => {
            e.preventDefault();
            if (!validate()) { setStatus('[!] please fill in the required fields correctly.', 'err'); return; }
            if (form._gotcha && form._gotcha.value) return;

            const formData = new FormData(form);
            formData.delete('_gotcha');

            btn.disabled = true; label.textContent = 'Sending...';
            setStatus('> sending via Formspree...', '');
            try {
                const res = await fetch('https://formspree.io/f/xzdovwke', {
                    method: 'POST',
                    headers: { Accept: 'application/json' },
                    body: formData
                });
                const json = await res.json().catch(() => ({}));
                if (res.ok) {
                    setStatus("[+] Message Sent! Thanks for reaching out. I'll get back to you as soon as possible.", 'ok');
                    form.reset();
                } else {
                    const errMsg = Array.isArray(json.errors) && json.errors.length
                        ? json.errors.map(er => er.message).join(', ')
                        : (json.error || 'delivery failed');
                    setStatus('[!] ' + errMsg + ' — please email arun.cyberx@gmail.com directly.', 'err');
                }
            } catch {
                setStatus('[!] network error — please email arun.cyberx@gmail.com directly.', 'err');
            } finally {
                btn.disabled = false; label.textContent = 'Send Message';
            }
        });
        $$('input, textarea', form).forEach(el => el.addEventListener('input', () => el.closest('.field')?.classList.remove('invalid')));
    }

    /* ---------------- INIT ---------------- */
    $('#year').textContent = new Date().getFullYear();
    particles();
    cursor();
    nav();
    reveal();
    skills();
    tilt();
    projects();
    shell();
    // old snake() replaced by Packet Snake 2.0 (/packet-snake)
    contact();
    boot();
})();
