'use strict';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const navbar = document.getElementById('navbar');
const navOffset = () => (navbar ? navbar.offsetHeight : 68) + 10;


/* ── NAVBAR SCROLL + ACTIVE LINKS ── */
(function () {
    const links = document.querySelectorAll('.nav-links a');
    const sections = document.querySelectorAll('section[id]');
    let ticking = false;

    function update() {
        ticking = false;
        if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);

        let current = '';
        sections.forEach(s => {
            if (s.getBoundingClientRect().top <= navOffset() + 50) current = s.id;
        });
        // A short last section may never reach the top, so check for page bottom
        const atBottom = window.scrollY > 0 &&
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
        if (atBottom && sections.length) current = sections[sections.length - 1].id;

        links.forEach(a => {
            const active = a.getAttribute('href') === '#' + current;
            a.classList.toggle('active', active);
            if (active) a.setAttribute('aria-current', 'location');
            else a.removeAttribute('aria-current');
        });
    }

    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
})();


/* ── HAMBURGER ── */
(function () {
    const btn = document.getElementById('hamburger');
    const menu = document.getElementById('navLinks');
    if (!btn || !menu) return;
    const isOpen = () => menu.classList.contains('open');

    function setMenu(open) {
        btn.classList.toggle('open', open);
        menu.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
    }

    btn.setAttribute('aria-controls', 'navLinks');
    btn.addEventListener('click', e => {
        e.stopPropagation();
        setMenu(!isOpen());
        // Keyboard activation (detail 0): move focus into the menu once it is visible
        if (isOpen() && e.detail === 0) setTimeout(() => menu.querySelector('a')?.focus(), 100);
    });
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', e => {
        if (isOpen() && !menu.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && isOpen()) { setMenu(false); btn.focus(); }
    });
    window.matchMedia('(min-width: 769px)').addEventListener('change', e => {
        if (e.matches) setMenu(false);
    });
})();


/* ── SMOOTH SCROLL (native, keeps URL hash and focus) ── */
(function () {
    if (!reducedMotion) document.documentElement.style.scrollBehavior = 'smooth';
    document.querySelectorAll('section[id]').forEach(s => {
        s.style.scrollMarginTop = navOffset() + 'px';
    });
})();


/* ── HERO PARTICLES ── */
(function () {
    const canvas = document.getElementById('heroCanvas');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;

    const hero = canvas.parentElement;
    const COLOR = '#00B4D8';
    const mouse = { x: -999, y: -999 };
    let W = 0, H = 0, pts = [], frameId = null, onScreen = true;

    class Particle {
        constructor() { this.init(true); }
        init(rand) {
            this.x = Math.random() * W;
            this.y = rand ? Math.random() * H : H + 10;
            this.r = 0.6 + Math.random() * 1.6;
            this.vx = (Math.random() - 0.5) * 0.3;
            this.vy = -(0.2 + Math.random() * 0.5);
            this.life = rand ? Math.random() * 200 : 0;
            this.max = 180 + Math.random() * 240;
            this.peak = 0.12 + Math.random() * 0.22;
        }
        update() {
            this.x += this.vx; this.y += this.vy; this.life++;
            const dx = this.x - mouse.x, dy = this.y - mouse.y;
            const d = Math.hypot(dx, dy);
            if (d > 0 && d < 100) {
                const f = (100 - d) / 100 * 1.2;
                this.x += dx / d * f; this.y += dy / d * f;
            }
            if (this.life >= this.max) this.init(false);
        }
        draw() {
            const p = this.life / this.max;
            const fade = p < 0.15 ? p / 0.15 : p > 0.75 ? (1 - p) / 0.25 : 1;
            ctx.globalAlpha = Math.max(0, this.peak * fade);
            ctx.fillStyle = COLOR;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function render(move) {
        ctx.clearRect(0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.lineWidth = 0.7;
        for (let i = 0; i < pts.length; i++) {
            for (let j = i + 1; j < pts.length; j++) {
                const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
                if (d < 120) {
                    ctx.strokeStyle = `rgba(0,180,216,${(1 - d / 120) * 0.07})`;
                    ctx.beginPath();
                    ctx.moveTo(pts[i].x, pts[i].y);
                    ctx.lineTo(pts[j].x, pts[j].y);
                    ctx.stroke();
                }
            }
        }
        pts.forEach(p => { if (move) p.update(); p.draw(); });
    }

    function loop() { render(true); frameId = requestAnimationFrame(loop); }

    function setRunning() {
        const run = onScreen && !reducedMotion;
        if (run && frameId === null) loop();
        if (!run && frameId !== null) { cancelAnimationFrame(frameId); frameId = null; }
    }

    function resize() {
        const w = canvas.offsetWidth, h = canvas.offsetHeight;
        const widthChanged = w !== W;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = w; H = h;
        canvas.width = W * dpr; canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Only rebuild on width changes, so mobile address bars do not reset particles
        if (widthChanged) pts = Array.from({ length: W < 768 ? 40 : 80 }, () => new Particle());
        render(false);
    }

    resize();
    window.addEventListener('resize', resize);
    hero.addEventListener('mousemove', e => {
        const r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('mouseleave', () => { mouse.x = mouse.y = -999; });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting; setRunning();
        }).observe(canvas);
    }
    setRunning();
})();


/* ── SCROLL REVEAL ── */
(function () {
    const items = document.querySelectorAll('.ri');
    if (reducedMotion || !('IntersectionObserver' in window)) {
        items.forEach(el => el.classList.add('visible'));
        return;
    }
    const obs = new IntersectionObserver(entries => {
        entries.forEach(({ isIntersecting, target }) => {
            if (!isIntersecting) return;
            setTimeout(() => target.classList.add('visible'), target.classList.contains('ri-d') ? 150 : 0);
            obs.unobserve(target);
        });
    }, { threshold: 0, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => obs.observe(el));
})();


/* ── CONTACT FORM ── */
(function () {
    const form = document.getElementById('contact-form');
    const success = document.getElementById('form-success');
    const btn = document.getElementById('submitBtn');
    if (!form || !btn) return;

    const ERROR_COLOR = '#E5484D';
    const fields = ['#name', '#email', '#message']
        .map(s => form.querySelector(s)).filter(Boolean);

    const status = document.createElement('p');
    status.className = 'form-error';
    status.setAttribute('role', 'alert');
    status.style.cssText = `color:${ERROR_COLOR};font-size:.85rem;text-align:center;margin-top:.5rem`;
    btn.after(status);

    function mark(field, invalid) {
        field.style.borderColor = invalid ? ERROR_COLOR : '';
        field.setAttribute('aria-invalid', String(invalid));
    }

    function setLoading(loading) {
        btn.disabled = loading;
        const text = btn.querySelector('.btn-text');
        const spinner = btn.querySelector('.btn-loading');
        if (text) text.style.display = loading ? 'none' : 'flex';
        if (spinner) spinner.style.display = loading ? 'flex' : 'none';
    }

    fields.forEach(f => f.addEventListener('input', () => {
        mark(f, false); status.textContent = '';
    }));

    form.addEventListener('submit', async e => {
        e.preventDefault();
        if (btn.disabled) return;

        const invalid = fields.filter(f => !f.value.trim() || !f.checkValidity());
        fields.forEach(f => mark(f, invalid.includes(f)));
        if (invalid.length) {
            status.textContent = 'Please complete the highlighted fields with valid details.';
            invalid[0].focus();
            return;
        }

        status.textContent = '';
        setLoading(true);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);

        try {
            const res = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' },
                signal: controller.signal
            });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            form.style.display = 'none';
            if (success) {
                success.style.display = 'flex';
                success.tabIndex = -1;
                success.focus();
            }
        } catch {
            status.textContent = 'Your message was not confirmed as sent. Please email hello@unitybridge.com.';
            setLoading(false);
        } finally {
            clearTimeout(timer);
        }
    });
})();