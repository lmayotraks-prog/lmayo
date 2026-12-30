/* =========================================
   ULTRA-PREMIUM COMBINED BACKGROUND ENGINE
   Harmonic Neural Net  +  3D Star Field
   +  Floating Orbs  +  Twinkling Particles
   +  Cursor Ripple  +  Cyan/Purple Palette
   + FULLY RESPONSIVE (mobile-first)
========================================= */
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

// ─── Responsive Config (recomputed on resize) ─
let RES = {}; // all adaptive values live here

function getResponsiveConfig() {
    const W = window.innerWidth;
    const isMobile = W < 768;
    const isTablet = W >= 768 && W < 1200;
    return {
        isMobile,
        isTablet,
        dpr: Math.min(window.devicePixelRatio || 1, isMobile ? 2 : 3),
        starCount:  isMobile ? 100 : isTablet ? 200 : 320,
        orbCount:   isMobile ? 4   : isTablet ? 5   : 7,
        sparkCount: isMobile ? 30  : isTablet ? 55  : 80,
        nodeCount:  isMobile ? 28  : isTablet ? 45  : 60,
        ambientCount: isMobile ? 40 : isTablet ? 90 : 150,
        sphereR:    isMobile ? 130 : isTablet ? 240 : 350,
        connectDist: isMobile ? 200 : isTablet ? 270 : 320,
        rippleProb: isMobile ? 0 : 0.25, // no ripples on touch (handled separately)
    };
}

function resizeCanvas() {
    RES = getResponsiveConfig();
    // Use devicePixelRatio for crisp rendering on Retina / high-DPI screens
    canvas.width  = window.innerWidth  * RES.dpr;
    canvas.height = window.innerHeight * RES.dpr;
    canvas.style.width  = window.innerWidth  + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.scale(RES.dpr, RES.dpr);
    initStars(); // re-seed stars after resize
}

// ─── Shared State ────────────────────────
const originalColors = ['#00f3ff', '#9d00ff'];
const fov = 700;
let angleX = 0, angleY = 0;
let targetAngleX = 0, targetAngleY = 0;
let time = 0;
let mouseX = 0, mouseY = 0;

// Cursor ripples
const ripples = [];

function spawnRipple(x, y) {
    ripples.push({ x, y, r: 0, alpha: 0.4,
        color: originalColors[Math.floor(Math.random() * 2)] });
}

// Mouse events (desktop)
window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    targetAngleY = (e.clientX - window.innerWidth / 2) * 0.0012;
    targetAngleX = (e.clientY - window.innerHeight / 2) * 0.0012;
    if (Math.random() < 0.25) spawnRipple(e.clientX, e.clientY);
});

// Touch events (mobile) — gyroscopic-style parallax + touch ripples
window.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    targetAngleY = (t.clientX - window.innerWidth  / 2) * 0.0015;
    targetAngleX = (t.clientY - window.innerHeight / 2) * 0.0015;
    if (Math.random() < 0.4) spawnRipple(t.clientX, t.clientY);
}, { passive: true });

window.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    spawnRipple(t.clientX, t.clientY);
}, { passive: true });

// ─── Helpers ─────────────────────────────
function hexToRgba(hex, alpha) {
    let r, g, b;
    if (hex.length === 4) {
        r = parseInt(hex[1] + hex[1], 16);
        g = parseInt(hex[2] + hex[2], 16);
        b = parseInt(hex[3] + hex[3], 16);
    } else {
        r = parseInt(hex.slice(1, 3), 16);
        g = parseInt(hex.slice(3, 5), 16);
        b = parseInt(hex.slice(5, 7), 16);
    }
    return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function rotate3D(x, y, z, ax, ay) {
    let cosY = Math.cos(ay), sinY = Math.sin(ay);
    let x1 = x * cosY - z * sinY;
    let z1 = x * sinY + z * cosY;
    let cosX = Math.cos(ax), sinX = Math.sin(ax);
    let y2 = y * cosX - z1 * sinX;
    let z2 = y * sinX + z1 * cosX;
    return { x: x1, y: y2, z: z2 };
}

// ─── LAYER 1: Deep 3D Star Field ─────────
// (Inspired by reference site's Three.js star field)
let stars = [];

function initStars() {
    if (!RES.starCount) return; // guard before first resize
    stars = [];
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < RES.starCount; i++) {
        stars.push({
            x: (Math.random() - 0.5) * W * 3,
            y: (Math.random() - 0.5) * H * 3,
            z: Math.random() * 2000 + 100,
            size: Math.random() * 1.2 + 0.2,
            twinklePhase: Math.random() * Math.PI * 2,
            twinkleSpeed: 0.03 + Math.random() * 0.05,
            color: Math.random() < 0.7 ? '#ffffff' : originalColors[Math.floor(Math.random()*2)]
        });
    }
}

function drawStars(ax, ay) {
    const W = window.innerWidth, H = window.innerHeight;
    stars.forEach(s => {
        // Gentle parallax drift based on camera angle
        let px3d = s.x + Math.sin(ay) * s.z * 0.15;
        let py3d = s.y + Math.sin(ax) * s.z * 0.15;
        let scale = fov / (fov + s.z);
        let sx = px3d * scale + W / 2;
        let sy = py3d * scale + H / 2;

        if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) return;

        // Twinkling effect — the key visual from the reference site
        s.twinklePhase += s.twinkleSpeed;
        let twinkle = 0.3 + 0.7 * Math.abs(Math.sin(s.twinklePhase));
        let displaySize = s.size * scale * twinkle;
        let alpha = scale * twinkle * 0.9;

        if (s.color === '#ffffff') {
            // Classic white star
            ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.8).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(0.3, displaySize), 0, Math.PI * 2);
            ctx.fill();

            // occasional bright spike (sparkle cross)
            if (twinkle > 0.92 && s.size > 0.8) {
                ctx.strokeStyle = `rgba(255,255,255,${(alpha * 0.5).toFixed(3)})`;
                ctx.lineWidth = 0.5;
                let len = displaySize * 3;
                ctx.beginPath();
                ctx.moveTo(sx - len, sy); ctx.lineTo(sx + len, sy);
                ctx.moveTo(sx, sy - len); ctx.lineTo(sx, sy + len);
                ctx.stroke();
            }
        } else {
            // Colored neon star (cyan or purple)
            ctx.fillStyle = hexToRgba(s.color, alpha * 0.7);
            ctx.shadowColor = s.color;
            ctx.shadowBlur = 6 * twinkle;
            ctx.beginPath();
            ctx.arc(sx, sy, Math.max(0.3, displaySize * 1.3), 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    });
}

// ─── LAYER 2: Floating Glowing Orbs ──────
// (Inspired by the soft drifting glow orbs in the reference site)
const orbs = [];

function initOrbs() {
    orbs.length = 0;
    const W = window.innerWidth, H = window.innerHeight;
    const baseR = RES.isMobile ? 50 : 120;
    for (let i = 0; i < RES.orbCount; i++) {
        orbs.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 0.18,
            vy: (Math.random() - 0.5) * 0.18,
            baseR: baseR * (0.5 + Math.random()),
            pulsePhase: Math.random() * Math.PI * 2,
            pulseSpeed: 0.008 + Math.random() * 0.008,
            color: originalColors[i % 2],
            alpha: 0.03 + Math.random() * 0.05
        });
    }
}

function drawOrbs() {
    const W = window.innerWidth, H = window.innerHeight;
    orbs.forEach(orb => {
        orb.x += orb.vx;
        orb.y += orb.vy;
        if (orb.x < -orb.baseR) orb.x = W + orb.baseR;
        if (orb.x > W + orb.baseR) orb.x = -orb.baseR;
        if (orb.y < -orb.baseR) orb.y = H + orb.baseR;
        if (orb.y > H + orb.baseR) orb.y = -orb.baseR;

        orb.pulsePhase += orb.pulseSpeed;
        let r = orb.baseR * (1 + 0.15 * Math.sin(orb.pulsePhase));

        let grad = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, r);
        grad.addColorStop(0, hexToRgba(orb.color, orb.alpha * 1.8));
        grad.addColorStop(0.5, hexToRgba(orb.color, orb.alpha * 0.6));
        grad.addColorStop(1, hexToRgba(orb.color, 0));

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, r, 0, Math.PI * 2);
        ctx.fill();
    });
}

// ─── LAYER 3: Twinkling Data Particles ───
// (The tiny rapid blinkers seen on the reference site)
const sparkles = [];

function initSparkles() {
    sparkles.length = 0;
    const W = window.innerWidth, H = window.innerHeight;
    for (let i = 0; i < RES.sparkCount; i++) {
        sparkles.push({
            x: Math.random() * W,
            y: Math.random() * H,
            vx: (Math.random() - 0.5) * 0.3,
            vy: (Math.random() - 0.5) * 0.3,
            phase: Math.random() * Math.PI * 2,
            speed: 0.08 + Math.random() * 0.12,
            size: 0.8 + Math.random() * 1.5,
            color: originalColors[Math.floor(Math.random() * 2)]
        });
    }
}

function drawSparkles() {
    const W = window.innerWidth, H = window.innerHeight;
    sparkles.forEach(sp => {
        sp.x += sp.vx;
        sp.y += sp.vy;
        // wrap
        if (sp.x < 0) sp.x = W;
        if (sp.x > W) sp.x = 0;
        if (sp.y < 0) sp.y = H;
        if (sp.y > H) sp.y = 0;

        sp.phase += sp.speed;
        let brightness = Math.pow(Math.abs(Math.sin(sp.phase)), 3); // sharp pulse
        if (brightness < 0.1) return; // invisible frames — saves draw calls

        ctx.fillStyle = hexToRgba(sp.color, brightness * 0.85);
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = brightness * 8;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * brightness, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    });
}

// ─── LAYER 4: Cursor Ripples ─────────────
function drawRipples() {
    for (let i = ripples.length - 1; i >= 0; i--) {
        let rp = ripples[i];
        rp.r += 1.8;
        rp.alpha -= 0.018;
        if (rp.alpha <= 0) { ripples.splice(i, 1); continue; }

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(rp.color, rp.alpha);
        ctx.lineWidth = 1.0;
        ctx.stroke();
    }
}

// ─── LAYER 5: Harmonic 3D Neural Network ─
// (Our original harmonic neural web — now adaptive)
const nodes = [];
const ambientParticles = [];

class HarmonicNode {
    constructor(i, totalCount) {
        let phi = Math.acos(1 - 2 * (i + 0.5) / totalCount);
        let theta = Math.PI * (1 + Math.sqrt(5)) * i;
        let R = RES.sphereR || 350; // adaptive sphere radius
        this.cx = Math.sin(phi) * Math.cos(theta) * R;
        this.cy = Math.sin(phi) * Math.sin(theta) * R;
        this.cz = Math.cos(phi) * R;
        this.rx = Math.random() * 80 + 30;
        this.ry = Math.random() * 80 + 30;
        this.rz = Math.random() * 80 + 30;
        this.sx = (Math.random() * 0.3 + 0.1) * (Math.random() > 0.5 ? 1 : -1);
        this.sy = (Math.random() * 0.3 + 0.1) * (Math.random() > 0.5 ? 1 : -1);
        this.sz = (Math.random() * 0.3 + 0.1) * (Math.random() > 0.5 ? 1 : -1);
        this.px = Math.random() * Math.PI * 2;
        this.py = Math.random() * Math.PI * 2;
        this.pz = Math.random() * Math.PI * 2;
        this.color = originalColors[Math.floor(Math.random() * originalColors.length)];
        this.baseSize = Math.random() * 1.5 + 0.5;
    }
    update(t) {
        this.x = this.cx + this.rx * Math.sin(t * this.sx + this.px);
        this.y = this.cy + this.ry * Math.sin(t * this.sy + this.py);
        this.z = this.cz + this.rz * Math.sin(t * this.sz + this.pz);
    }
}

class AmbientParticle {
    constructor() {
        this.reset();
    }
    reset() {
        this.x = (Math.random() - 0.5) * window.innerWidth * 2;
        this.y = (Math.random() - 0.5) * window.innerHeight * 2;
        this.z = (Math.random() - 0.5) * 1500;
        this.speedZ = (Math.random() * 0.4 + 0.1) * (Math.random() > 0.5 ? 1 : -1);
        this.color = originalColors[Math.floor(Math.random() * originalColors.length)];
    }
    update() {
        this.z += this.speedZ;
        if (this.z > 800) this.z = -1500;
        if (this.z < -1500) this.z = 800;
        this.x += Math.sin(time + this.z * 0.01) * 0.15;
        this.y += Math.cos(time + this.z * 0.01) * 0.15;
    }
}

function initNetwork() {
    nodes.length = 0;
    ambientParticles.length = 0;
    const nc = RES.nodeCount || 60;
    const ac = RES.ambientCount || 150;
    for (let i = 0; i < nc; i++) nodes.push(new HarmonicNode(i, nc));
    for (let i = 0; i < ac; i++) ambientParticles.push(new AmbientParticle());
}

function drawNeuralNetwork(ax, ay) {
    const nc = nodes.length;
    const W = window.innerWidth, H = window.innerHeight;
    // Ambient 3D particles
    ambientParticles.forEach(p => {
        p.update();
        let rot = rotate3D(p.x, p.y, p.z, ax, ay);
        let scale = fov / (fov + rot.z);
        if (scale > 0 && scale < 3) {
            let px = rot.x * scale + W / 2;
            let py = rot.y * scale + H / 2;
            ctx.fillStyle = hexToRgba(p.color, Math.min(1, scale * 0.5) * 0.25);
            ctx.beginPath();
            ctx.arc(px, py, scale * 1.0, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    let projected = [];
    for (let i = 0; i < nc; i++) {
        let n = nodes[i];
        n.update(time);
        let rot = rotate3D(n.x, n.y, n.z, ax, ay);
        let scale = fov / (fov + rot.z);
        projected.push({
            id: i, node: n, scale,
            x: rot.x * scale + W / 2,
            y: rot.y * scale + H / 2,
            z: rot.z, color: n.color, size: n.baseSize * scale
        });
    }
    projected.sort((a, b) => b.z - a.z);

    ctx.lineWidth = RES.isMobile ? 0.4 : 0.6;
    const maxD = RES.connectDist || 320;
    for (let i = 0; i < projected.length; i++) {
        let p1 = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
            let p2 = projected[j];
            let dx = p1.node.x - p2.node.x, dy = p1.node.y - p2.node.y, dz = p1.node.z - p2.node.z;
            let d = Math.sqrt(dx*dx + dy*dy + dz*dz);
            if (d < maxD && p1.scale > 0 && p2.scale > 0) {
                let dA = 1 - Math.pow(d / maxD, 2);
                let depA = Math.max(0, Math.min(1, fov / (fov + (p1.z + p2.z) / 2)));
                let a = dA * depA * 0.7;
                if (a > 0.01) {
                    let g = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
                    g.addColorStop(0, hexToRgba(p1.color, a));
                    g.addColorStop(1, hexToRgba(p2.color, a));
                    ctx.strokeStyle = g;
                    ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y);
                    ctx.lineTo(p2.x, p2.y);
                    ctx.stroke();
                }
            }
        }
        if (p1.scale > 0) {
            let dA = Math.min(1, Math.max(0.1, fov / (fov + p1.z)));
            let glow = ctx.createRadialGradient(p1.x, p1.y, 0, p1.x, p1.y, p1.size * 6);
            glow.addColorStop(0, hexToRgba(p1.color, dA * 0.3));
            glow.addColorStop(1, hexToRgba(p1.color, 0));
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(p1.x, p1.y, p1.size * 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(255,255,255,${dA.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p1.x, p1.y, p1.size * 0.6, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// ─── Master Render Loop ───────────────────
function render() {
    // Clear using logical (CSS) pixel dimensions so DPR scaling stays correct
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    time += 0.004;

    angleX += (targetAngleX - angleX) * 0.02;
    angleY += (targetAngleY - angleY) * 0.02;
    let ax = angleX + Math.sin(time * 0.3) * 0.1;
    let ay = angleY + time * 0.15;

    // Draw all layers back → front
    drawStars(ax, ay);       // Layer 1: deep star field with twinkling
    drawOrbs();              // Layer 2: floating glowing orbs
    drawSparkles();          // Layer 3: rapid twinkling data particles
    drawNeuralNetwork(ax, ay); // Layer 4: harmonic 3D neural mesh
    drawRipples();           // Layer 5: cursor ripple trails (on top)

    requestAnimationFrame(render);
}

// ─── Initialise Everything ────────────────
// resizeCanvas() sets RES + DPR, then seeds all particle systems
function initAll() {
    resizeCanvas();   // sets RES, DPR-scales canvas
    initOrbs();       // seeds with RES.orbCount
    initSparkles();   // seeds with RES.sparkCount
    initNetwork();    // seeds with RES.nodeCount
}

// Re-initialise on orientation/viewport change (debounced)
let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(initAll, 200);
});

initAll();
render();

// Scroll Animation with Intersection Observer
const observerOptions = {
    threshold: 0.1,
    rootMargin: "0px 0px -50px 0px"
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            entry.target.style.opacity = "1";
            entry.target.style.transform = "translateY(0)";
        }
    });
}, observerOptions);

// Select elements to animate and set initial state
document.querySelectorAll('.feature-card, .service-item, .project-card, .store-item').forEach(el => {
    el.style.opacity = "0";
    el.style.transform = "translateY(30px)";
    el.style.transition = "all 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
    observer.observe(el);
});


// Mobile menu toggle (simple version)
const mobileBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

mobileBtn.addEventListener('click', () => {
    if (navLinks.style.display === 'flex') {
        navLinks.style.display = 'none';
    } else {
        navLinks.style.display = 'flex';
        navLinks.style.flexDirection = 'column';
        navLinks.style.position = 'absolute';
        navLinks.style.top = '100%';
        navLinks.style.left = '0';
        navLinks.style.width = '100%';
        navLinks.style.background = 'var(--bg-glass)';
        navLinks.style.backdropFilter = 'blur(12px)';
        navLinks.style.padding = '1rem';
        navLinks.style.borderRadius = '16px';
        navLinks.style.border = '1px solid var(--border-glass)';
    }
});

// Custom Cursor Animation
const cursorDot = document.querySelector('[data-cursor-dot]');
const cursorOutline = document.querySelector('[data-cursor-outline]');

// Check if device supports hover (ignores touch screens)
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let cursorX = window.innerWidth / 2;
    let cursorY = window.innerHeight / 2;
    let outlineX = window.innerWidth / 2;
    let outlineY = window.innerHeight / 2;

    window.addEventListener('mousemove', (e) => {
        cursorX = e.clientX;
        cursorY = e.clientY;

        // Immediate dot update
        cursorDot.style.left = `${cursorX}px`;
        cursorDot.style.top = `${cursorY}px`;
    });

    // Smooth outline delay
    function animateCursor() {
        let ease = 0.15;
        outlineX += (cursorX - outlineX) * ease;
        outlineY += (cursorY - outlineY) * ease;

        cursorOutline.style.left = `${outlineX}px`;
        cursorOutline.style.top = `${outlineY}px`;

        requestAnimationFrame(animateCursor);
    }
    animateCursor();

    // Hover effect on interactive elements
    const interactiveElements = document.querySelectorAll('a, button, .btn, .hover-glow, .gallery-item, .video-container, .project-card, input, textarea, select, .store-item, .play-overlay, .hero-scroll-hint, .nav-unreleased-pill, .dock-play-btn, .dock-info, .dock-cta, .engage-btn, .player-mute-btn, .playlist-request-btn, .react-btn, .playlist-item, #player-volume');

    interactiveElements.forEach(el => {
        el.addEventListener('mouseenter', () => {
            cursorDot.classList.add('hover');
            cursorOutline.classList.add('hover');
        });
        el.addEventListener('mouseleave', () => {
            cursorDot.classList.remove('hover');
            cursorOutline.classList.remove('hover');
        });
    });
} else {
    // Hide custom cursor on mobile/touch devices
    cursorDot.style.display = 'none';
    cursorOutline.style.display = 'none';
}


// =============================================
// Unreleased Vault Player Logic (L MAYO)
// =============================================
function initBeatportPlayer() {
    const playlist = [
        { name: "1. YEA! YEA!", file: "assets/music/YEA! YEA!.mp3" },
        { name: "2. BELLS OF THE SKY", file: "assets/music/BELLS OF THE SKY.mp3" },
        { name: "3. TREMOLO VOICE", file: "assets/music/TREMOLO VOICE.mp3" },
        { name: "4. DON´T PLAY WITH FIRE", file: "assets/music/DON´T PLAY WITH FIRE.mp3" },
        { name: "5. KIK OUT TRAVIS SCOTT", file: "assets/music/KIK OUT TRAVIS SCOTT FT L MAYO.mp3" },
        { name: "6. AMGQMEC", file: "assets/music/AMGQMEC.mp3" },
        { name: "7. COME ON ! L MAYO FT BABEEE", file: "assets/music/COME ON ! L MAYO FT BABEEE.mp3" },
        { name: "8. FEID - NOS DESCONOXIMOS REMIX", file: "assets/music/FEID - NOS DESCONOXIMOS REMIX (L MAYO).mp3" },
        { name: "9. Candy Factori", file: "assets/music/candy factori.mp3" },
        { name: "10. Candy Factori B min", file: "assets/music/candy factori b min.mp3" }
    ];

    const STORAGE_KEY = "lmayo_unreleased_state_v1";
    const loadSavedState = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed) && parsed.length === playlist.length) return parsed;
            }
        } catch {}
        return playlist.map(() => ({ likes: 0, fires: 0, votes: 0, liked: false, fired: false, voted: false }));
    };
    let trackStates = loadSavedState();
    const saveState = () => {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(trackStates)); } catch {}
    };

    const cleanName = (name) => name.replace(/^\d+\.\s*/, "").trim();

    let primaryAudio = new Audio();
    let secondaryAudio = new Audio();
    primaryAudio.preload = "auto";
    secondaryAudio.preload = "auto";
    let isPrimaryActive = true;
    let currentIdx = 0;
    let currentVolume = 1;
    let lastNonZeroVolume = 1;
    let isPlaying = false;

    const getActiveAudio = () => (isPrimaryActive ? primaryAudio : secondaryAudio);
    const getIdleAudio = () => (isPrimaryActive ? secondaryAudio : primaryAudio);

    const vaultPlayer = document.getElementById("vault-player");
    const statusBadge = document.getElementById("player-status-badge");
    const trackCounter = document.getElementById("player-track-counter");
    const topBadge = document.getElementById("track-top-badge");
    const playBtn = document.getElementById("play-pause-btn");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    const trackTitle = document.getElementById("current-track-title");
    const playlistUl = document.getElementById("playlist-ul");
    const progressBar = document.getElementById("progress-bar");
    const progressThumb = document.querySelector(".progress-thumb");
    const curTimeSpan = document.getElementById("current-time");
    const durTimeSpan = document.getElementById("duration-time");
    const playingBars = document.getElementById("playing-bars");
    const visualizerEl = document.getElementById("player-visualizer");
    const volumeSlider = document.getElementById("player-volume");
    const muteBtn = document.getElementById("player-mute-btn");
    const voteBtn = document.getElementById("vote-release-btn");
    const voteCountEl = document.getElementById("current-track-votes");
    const commentReqBtn = document.getElementById("request-comment-btn");
    const waReqBtn = document.getElementById("request-whatsapp-btn");
    const dock = document.getElementById("unreleased-dock");
    const dockPlayBtn = document.getElementById("dock-play-btn");
    const dockTitle = document.getElementById("dock-track-title");

    if (!playBtn || !playlistUl) return;

    // Build 32-bar visualizer with Web Audio API + smooth procedural fallback
    const BAR_COUNT = 32;
    const visBars = [];
    if (visualizerEl) {
        visualizerEl.innerHTML = "";
        for (let b = 0; b < BAR_COUNT; b++) {
            const bar = document.createElement("span");
            visualizerEl.appendChild(bar);
            visBars.push(bar);
        }
    }

    let audioCtx = null;
    let analyser = null;
    let freqData = null;
    let visRaf = null;
    let visPhase = 0;
    const connectedEls = new WeakSet();

    const ensureAnalyser = () => {
        if (audioCtx) {
            if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
            return;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        try {
            audioCtx = new AC();
            analyser = audioCtx.createAnalyser();
            analyser.fftSize = 128;
            analyser.smoothingTimeConstant = 0.78;
            freqData = new Uint8Array(analyser.frequencyBinCount);
            [primaryAudio, secondaryAudio].forEach((el) => {
                if (!connectedEls.has(el)) {
                    const src = audioCtx.createMediaElementSource(el);
                    src.connect(analyser);
                    connectedEls.add(el);
                }
            });
            analyser.connect(audioCtx.destination);
        } catch {
            analyser = null;
            freqData = null;
        }
    };

    const renderVisualizer = () => {
        if (!visBars.length) return;
        if (!isPlaying) {
            visBars.forEach((bar, i) => {
                const idleH = 12 + Math.sin(i * 0.55) * 6;
                bar.style.height = `${idleH.toFixed(1)}%`;
            });
            visRaf = null;
            return;
        }

        let hasSignal = false;
        if (analyser && freqData) {
            analyser.getByteFrequencyData(freqData);
            let sum = 0;
            for (let k = 0; k < 24; k++) sum += freqData[k];
            hasSignal = sum > 20;
        }

        visPhase += 0.14;
        visBars.forEach((bar, i) => {
            let pct;
            if (hasSignal) {
                const bin = Math.min(freqData.length - 1, Math.floor((i / BAR_COUNT) * 36));
                pct = 12 + (freqData[bin] / 255) * 88;
            } else {
                const centerBoost = 1 - Math.abs(i - BAR_COUNT / 2) / (BAR_COUNT / 1.6);
                const wave = 0.5 + 0.5 * Math.sin(visPhase + i * 0.48) * Math.cos(visPhase * 0.65 - i * 0.22);
                pct = 14 + wave * (46 + centerBoost * 38);
            }
            bar.style.height = `${Math.max(10, Math.min(100, pct)).toFixed(1)}%`;
        });

        visRaf = requestAnimationFrame(renderVisualizer);
    };

    const kickVisualizer = () => {
        if (visRaf === null) visRaf = requestAnimationFrame(renderVisualizer);
    };

    const getTopVotedIndex = () => {
        let bestIdx = -1;
        let bestScore = 0;
        trackStates.forEach((st, idx) => {
            if (st.votes > bestScore) {
                bestScore = st.votes;
                bestIdx = idx;
            }
        });
        return bestScore > 0 ? bestIdx : -1;
    };

    const requestInComments = (index) => {
        const name = cleanName(playlist[index].name);
        const section = document.getElementById("comunidad");
        const formArea = section ? section.querySelector(".comments-form-area") : null;
        const msgInput = document.getElementById("comment-text");
        const nameInput = document.getElementById("comment-name");
        if (msgInput) {
            msgInput.value = `¡Quiero que salga primero el track «${name}»! 🔥`;
        }
        if (section) {
            section.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        if (formArea) {
            formArea.classList.add("vault-highlight");
            setTimeout(() => formArea.classList.remove("vault-highlight"), 2200);
        }
        setTimeout(() => {
            if (nameInput) nameInput.focus();
        }, 650);
    };

    const syncVoteUI = () => {
        const st = trackStates[currentIdx];
        const topIdx = getTopVotedIndex();
        if (voteCountEl) voteCountEl.textContent = String(st.votes);
        if (voteBtn) voteBtn.classList.toggle("is-voted", !!st.voted);
        if (topBadge) topBadge.hidden = topIdx !== currentIdx;

        playlistUl.querySelectorAll(".playlist-item").forEach((item, i) => {
            const ist = trackStates[i];
            const likeBtn = item.querySelector(".like-btn");
            const fireBtn = item.querySelector(".fire-btn");
            const topPill = item.querySelector(".p-top-pill");
            if (likeBtn) {
                likeBtn.classList.toggle("liked", !!ist.liked);
                likeBtn.querySelector(".vc").textContent = String(ist.likes);
            }
            if (fireBtn) {
                fireBtn.classList.toggle("liked", !!ist.fired);
                fireBtn.querySelector(".vc").textContent = String(ist.fires);
            }
            if (topPill) {
                topPill.hidden = i !== topIdx;
            }
        });
    };

    const syncPlayStateUI = () => {
        if (vaultPlayer) vaultPlayer.classList.toggle("is-playing", isPlaying);
        if (playingBars) playingBars.classList.toggle("active", isPlaying);
        playBtn.innerHTML = isPlaying ? "<i class=\"fas fa-pause\"></i>" : "<i class=\"fas fa-play\"></i>";
        if (dockPlayBtn) {
            dockPlayBtn.innerHTML = isPlaying ? "<i class=\"fas fa-pause\"></i>" : "<i class=\"fas fa-play\"></i>";
        }
        if (statusBadge) {
            const label = statusBadge.querySelector("span:last-child");
            if (label) label.textContent = isPlaying ? "SONANDO AHORA" : "UNRELEASED · PREVIEW";
        }
        if (dockTitle) {
            dockTitle.textContent = isPlaying ? cleanName(playlist[currentIdx].name) : "Escucha y vota cuál sale primero";
        }
        kickVisualizer();
    };

    // Build Playlist DOM
    playlistUl.innerHTML = "";
    playlist.forEach((track, i) => {
        const li = document.createElement("li");
        li.className = "playlist-item" + (i === 0 ? " playing" : "");
        li.innerHTML = `
            <div class="p-name-wrap">
                <span class="p-eq" aria-hidden="true"><i></i><i></i><i></i></span>
                <span class="p-name">${track.name}</span>
                <span class="p-top-pill" hidden><i class="fas fa-crown"></i> TOP</span>
            </div>
            <div class="reaction-btns">
                <button type="button" class="react-btn like-btn" title="Me gusta"><i class="fas fa-heart"></i> <span class="vc">0</span></button>
                <button type="button" class="react-btn fire-btn" title="Votar fuego"><i class="fas fa-fire"></i> <span class="vc">0</span></button>
                <button type="button" class="playlist-request-btn" title="Pedir este track en comentarios" aria-label="Pedir este track en comentarios"><i class="fas fa-comment-dots"></i></button>
            </div>
        `;
        li.querySelector(".p-name-wrap").addEventListener("click", () => {
            loadTrack(i, true);
        });

        li.querySelector(".like-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            const st = trackStates[i];
            st.liked = !st.liked;
            st.likes = Math.max(0, st.likes + (st.liked ? 1 : -1));
            saveState();
            syncVoteUI();
        });

        li.querySelector(".fire-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            const st = trackStates[i];
            st.fired = !st.fired;
            st.fires = Math.max(0, st.fires + (st.fired ? 1 : -1));
            st.voted = st.fired;
            st.votes = Math.max(0, st.votes + (st.fired ? 1 : -1));
            saveState();
            syncVoteUI();
        });

        li.querySelector(".playlist-request-btn").addEventListener("click", (e) => {
            e.stopPropagation();
            requestInComments(i);
        });

        playlistUl.appendChild(li);
    });

    document.querySelectorAll(".project-card[data-track-idx]").forEach((card) => {
        card.addEventListener("click", () => {
            const idx = parseInt(card.getAttribute("data-track-idx"), 10);
            if (!isNaN(idx)) {
                loadTrack(idx, true);
                const m = document.getElementById("musica");
                if (m) m.scrollIntoView({ behavior: "smooth" });
            }
        });
    });

    const updateUIForTrack = (index) => {
        trackTitle.innerText = playlist[index].name;
        if (trackCounter) {
            trackCounter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(playlist.length).padStart(2, "0")}`;
        }
        playlistUl.querySelectorAll(".playlist-item").forEach((item, i) => {
            item.classList.toggle("playing", i === index);
        });
        if (dockTitle && isPlaying) dockTitle.textContent = cleanName(playlist[index].name);
        syncVoteUI();
    };

    const applyVolume = (vol) => {
        currentVolume = Math.max(0, Math.min(1, vol));
        if (currentVolume > 0) lastNonZeroVolume = currentVolume;
        primaryAudio.volume = currentVolume;
        secondaryAudio.volume = currentVolume;
        if (volumeSlider) volumeSlider.value = String(currentVolume);
        if (muteBtn) {
            const icon = muteBtn.querySelector("i");
            if (icon) {
                icon.className = currentVolume === 0
                    ? "fas fa-volume-mute"
                    : currentVolume < 0.5
                        ? "fas fa-volume-down"
                        : "fas fa-volume-up";
            }
        }
    };

    if (volumeSlider) {
        volumeSlider.addEventListener("input", (e) => applyVolume(parseFloat(e.target.value)));
    }
    if (muteBtn) {
        muteBtn.addEventListener("click", () => {
            applyVolume(currentVolume > 0 ? 0 : (lastNonZeroVolume || 1));
        });
    }

    if (voteBtn) {
        voteBtn.addEventListener("click", () => {
            const st = trackStates[currentIdx];
            st.voted = !st.voted;
            st.fired = st.voted;
            st.votes = Math.max(0, st.votes + (st.voted ? 1 : -1));
            st.fires = Math.max(0, st.fires + (st.voted ? 1 : -1));
            saveState();
            syncVoteUI();
        });
    }

    if (commentReqBtn) {
        commentReqBtn.addEventListener("click", () => requestInComments(currentIdx));
    }

    if (waReqBtn) {
        waReqBtn.addEventListener("click", () => {
            const name = cleanName(playlist[currentIdx].name);
            const text = `Hola L MAYO, escuché tus tracks inéditos en tu web y quiero que salga primero: *${name}* 🔥`;
            window.open(`https://wa.me/573022780781?text=${encodeURIComponent(text)}`, "_blank");
        });
    }

    const preloadNext = (currentIndex) => {
        let nIdx = currentIndex + 1;
        if (nIdx >= playlist.length) nIdx = 0;
        const idleAudio = getIdleAudio();
        idleAudio.src = playlist[nIdx].file;
        idleAudio.load();
    };

    const loadTrack = (index, playImmediately = false) => {
        const activeAudio = getActiveAudio();
        const idleAudio = getIdleAudio();

        activeAudio.pause();
        idleAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio.transitioning = false;

        currentIdx = index;
        activeAudio.src = playlist[currentIdx].file;
        activeAudio.volume = currentVolume;
        updateUIForTrack(currentIdx);
        preloadNext(currentIdx);

        if (playImmediately) playTrack();
        else {
            isPlaying = false;
            syncPlayStateUI();
        }
    };

    const playTrack = () => {
        ensureAnalyser();
        const activeAudio = getActiveAudio();
        const promise = activeAudio.play();
        if (promise !== undefined) {
            promise.then(() => {
                isPlaying = true;
                syncPlayStateUI();
            }).catch((error) => {
                console.log("Auto-play prevented", error);
                isPlaying = false;
                syncPlayStateUI();
            });
        }
    };

    const pauseTrack = () => {
        const activeAudio = getActiveAudio();
        activeAudio.pause();
        isPlaying = false;
        syncPlayStateUI();
    };

    const togglePlay = () => {
        const activeAudio = getActiveAudio();
        if (activeAudio.src === "" || activeAudio.src.endsWith("/")) {
            loadTrack(0, false);
        }
        if (activeAudio.paused) playTrack();
        else pauseTrack();
    };

    playBtn.addEventListener("click", togglePlay);
    if (dockPlayBtn) dockPlayBtn.addEventListener("click", togglePlay);

    prevBtn.addEventListener("click", () => {
        let nIdx = currentIdx - 1;
        if (nIdx < 0) nIdx = playlist.length - 1;
        loadTrack(nIdx, true);
    });

    nextBtn.addEventListener("click", () => {
        let nIdx = currentIdx + 1;
        if (nIdx >= playlist.length) nIdx = 0;
        loadTrack(nIdx, true);
    });

    // Floating Dock visibility: visible whenever user is past Hero & not viewing #musica
    if (dock && "IntersectionObserver" in window) {
        const homeEl = document.getElementById("home");
        const musicaEl = document.getElementById("musica");
        let homeVisible = true;
        let musicaVisible = false;
        const updateDockVisibility = () => {
            const shouldShow = !homeVisible && !musicaVisible;
            dock.classList.toggle("is-hidden", !shouldShow);
        };
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.target === homeEl) homeVisible = entry.isIntersecting;
                if (entry.target === musicaEl) musicaVisible = entry.isIntersecting;
            });
            updateDockVisibility();
        }, { threshold: 0.12 });
        if (homeEl) io.observe(homeEl);
        if (musicaEl) io.observe(musicaEl);
    }

    const formatTime = (timeInSecs) => {
        if (isNaN(timeInSecs)) return "0:00";
        const min = Math.floor(timeInSecs / 60);
        let sec = Math.floor(timeInSecs % 60);
        if (sec < 10) sec = "0" + sec;
        return min + ":" + sec;
    };

    const playNextGapless = () => {
        const oldAudio = getActiveAudio();
        isPrimaryActive = !isPrimaryActive;
        const newAudio = getActiveAudio();

        currentIdx = currentIdx + 1;
        if (currentIdx >= playlist.length) currentIdx = 0;

        updateUIForTrack(currentIdx);
        newAudio.volume = currentVolume;
        newAudio.play().catch(() => {});
        isPlaying = true;
        syncPlayStateUI();

        oldAudio.pause();
        oldAudio.currentTime = 0;
        oldAudio.volume = currentVolume;

        preloadNext(currentIdx);
        newAudio.transitioning = false;
    };

    const handleTimeUpdate = (e) => {
        const activeAudio = getActiveAudio();
        if (e.target !== activeAudio) return;

        curTimeSpan.innerText = formatTime(activeAudio.currentTime);
        let progress = (activeAudio.currentTime / activeAudio.duration) * 100;
        if (isNaN(progress)) progress = 0;
        progressThumb.style.width = progress + "%";

        if (activeAudio.duration && activeAudio.currentTime >= activeAudio.duration - 0.05) {
            if (!activeAudio.transitioning) {
                activeAudio.transitioning = true;
                playNextGapless();
            }
        }
    };

    primaryAudio.addEventListener("timeupdate", handleTimeUpdate);
    secondaryAudio.addEventListener("timeupdate", handleTimeUpdate);

    const handleLoadedData = (e) => {
        const activeAudio = getActiveAudio();
        if (e.target === activeAudio) {
            durTimeSpan.innerText = formatTime(activeAudio.duration);
        }
    };

    primaryAudio.addEventListener("loadeddata", handleLoadedData);
    secondaryAudio.addEventListener("loadeddata", handleLoadedData);

    primaryAudio.addEventListener("ended", () => {
        if (!primaryAudio.transitioning && getActiveAudio() === primaryAudio) nextBtn.click();
    });
    secondaryAudio.addEventListener("ended", () => {
        if (!secondaryAudio.transitioning && getActiveAudio() === secondaryAudio) nextBtn.click();
    });

    const seek = (e) => {
        const activeAudio = getActiveAudio();
        if (!activeAudio.duration) return;
        const rect = progressBar.getBoundingClientRect();
        let clientX = e.clientX;
        if (e.touches && e.touches.length > 0) clientX = e.touches[0].clientX;
        else if (e.changedTouches && e.changedTouches.length > 0) clientX = e.changedTouches[0].clientX;
        if (clientX === undefined) return;
        const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        activeAudio.currentTime = pos * activeAudio.duration;
    };

    progressBar.addEventListener("click", seek);
    progressBar.addEventListener("touchstart", seek, { passive: true });
    progressBar.addEventListener("touchmove", (e) => {
        seek(e);
        e.preventDefault();
    }, { passive: false });

    applyVolume(1);
    loadTrack(0);
    renderVisualizer();
}

// =============================================
// Comments Form Submissions
// =============================================
function initComments() {
    const form = document.getElementById("comment-form");
    const wall = document.getElementById("comments-list");
    
    if(!form || !wall) return;
    
    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("comment-name").value;
        const text = document.getElementById("comment-text").value;
        
        const newDiv = document.createElement("div");
        newDiv.className = "comment-item";
        newDiv.innerHTML = `
            <div class="comment-avatar" style="background:#ff2a54;"><i class="fas fa-headphones"></i></div>
            <div class="comment-content">
                <h5>` + name + ` <span class="comment-time">Hace un momento</span></h5>
                <p>` + text + `</p>
            </div>
        `;
        
        wall.insertBefore(newDiv, wall.firstChild);
        form.reset();
        
        // Scroll to top of wall
        wall.parentElement.scrollTop = 0;
    });
}

document.addEventListener("DOMContentLoaded", () => {
    initBeatportPlayer();
    initComments();

    // Seamless video loop to avoid pauses and black initial frames
    const coverVideo = document.getElementById("current-cover");
    if (coverVideo) {
        // Force play on load (helps some mobile browsers)
        coverVideo.play().catch(e => console.log("Cover video autoplay prevented:", e));

        // Fallback: force play on first interaction if suspended by mobile OS
        const forceVideoPlay = () => {
            if (coverVideo.paused) {
                coverVideo.play().catch(e => console.log(e));
            }
            document.removeEventListener('touchstart', forceVideoPlay);
            document.removeEventListener('click', forceVideoPlay);
        };
        document.addEventListener('touchstart', forceVideoPlay, { passive: true });
        document.addEventListener('click', forceVideoPlay, { passive: true });

        coverVideo.addEventListener("timeupdate", () => {
            if (coverVideo.duration && coverVideo.currentTime >= coverVideo.duration - 0.1) {
                coverVideo.currentTime = 0.1; // Skip the very first frame in case it's black
                coverVideo.play();
            }
        });
    }
});

// =============================================
// Booking Form WhatsApp Submission
// =============================================
function sendBookingToWhatsApp(event) {
    event.preventDefault();
    const name = document.getElementById("book-name").value;
    const eventType = document.getElementById("book-event").value;
    const date = document.getElementById("book-date").value;
    const city = document.getElementById("book-city").value;
    const message = document.getElementById("book-message").value;

    const text = `Hola L MAYO, me gustaría hacer una reserva para un evento.
*Nombre:* ${name}
*Tipo de Evento:* ${eventType}
*Fecha:* ${date}
*Ciudad/País:* ${city}
*Mensaje Adicional:* ${message ? message : 'N/A'}`;

    const phoneNumber = "573022780781";
    const encodedText = encodeURIComponent(text);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedText}`;
    
    window.open(whatsappUrl, "_blank");
}

// GSAP Horizontal Scroll Logic
document.addEventListener("DOMContentLoaded", () => {
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);

        initHeroScrollReveal();
        window.addEventListener("load", () => ScrollTrigger.refresh());

        const portfolioSection = document.getElementById("portfolio");
        if (portfolioSection) {
            const horizontalSections = gsap.utils.toArray(".horiz-gallery-wrapper");

            horizontalSections.forEach(function (sec) {
                const pinWrap = sec.querySelector(".horiz-gallery-strip");
                
                let pinWrapWidth;
                let horizontalScrollLength;

                function refresh() {
                    pinWrapWidth = pinWrap.scrollWidth;
                    // Provide a small buffer for the scroll length so the last item shows fully
                    horizontalScrollLength = pinWrapWidth - window.innerWidth + 40; 
                }

                refresh();

                // Pinning and horizontal scrolling
                gsap.to(pinWrap, {
                    scrollTrigger: {
                        scrub: 1, // Smoothing applied! Takes 1 second to catch up
                        trigger: sec,
                        pin: sec,
                        start: "center center",
                        end: () => `+=${pinWrapWidth}`,
                        invalidateOnRefresh: true,
                        anticipatePin: 1 // Prevents jumps when pinning
                    },
                    x: () => -horizontalScrollLength,
                    ease: "none"
                });

                ScrollTrigger.addEventListener("refreshInit", refresh);
            });
        }

        // Bio Text Split Animation (3D Lines)
        const bioTexts = document.querySelectorAll(".bio-text");
        if (bioTexts.length > 0 && typeof SplitType !== 'undefined') {
            bioTexts.forEach(text => {
                const splitText = new SplitType(text, { types: 'lines, words, chars' });
                
                // Hide initially to prevent flashing before ScrollTrigger
                gsap.set(splitText.lines, { perspective: 400 });

                gsap.from(splitText.lines, {
                    scrollTrigger: {
                        trigger: text,
                        start: "top 85%",
                    },
                    duration: 1,
                    y: 50,
                    opacity: 0,
                    rotationX: -90,
                    transformOrigin: "50% 50% -50px",
                    ease: "back.out(1.7)",
                    stagger: 0.1
                });
            });
        }
    }
});

// =============================================
// Gallery Lightbox Modal Logic
// =============================================
function initGalleryLightbox() {
    const lightbox = document.getElementById("gallery-lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const closeBtn = document.getElementById("lightbox-close");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");

    if (!lightbox || !lightboxImg) return;

    const galleryItems = Array.from(document.querySelectorAll('.gallery-section .ticker-item[data-img-idx]'));
    
    // Extract unique image sources and alt text
    const imagesList = [
        { src: "assets/gallery/HPT00767.jpg", alt: "L MAYO Live Act - Show Principal" },
        { src: "assets/gallery/2.jpg", alt: "L MAYO Live Performance - Atmosphere" },
        { src: "assets/gallery/3.jpg", alt: "L MAYO Live Performance - Crowd Energy" },
        { src: "assets/gallery/4.jpg", alt: "L MAYO Live Performance - Gear & Synths" },
        { src: "assets/gallery/5.jpg", alt: "L MAYO Live Act - Expressive Moment" },
        { src: "assets/gallery/HPT00746-Editar.jpg", alt: "L MAYO Live Performance - Dark Techno Session" }
    ];

    let currentImgIdx = 0;

    const openLightbox = (index) => {
        currentImgIdx = index;
        const imgData = imagesList[currentImgIdx];
        lightboxImg.src = imgData.src;
        lightboxCaption.innerText = `${imgData.alt} (${currentImgIdx + 1} / ${imagesList.length})`;
        lightbox.classList.add("active");
        document.body.style.overflow = "hidden";
    };

    const closeLightbox = () => {
        lightbox.classList.remove("active");
        document.body.style.overflow = "";
    };

    const showNext = () => {
        currentImgIdx = (currentImgIdx + 1) % imagesList.length;
        openLightbox(currentImgIdx);
    };

    const showPrev = () => {
        currentImgIdx = (currentImgIdx - 1 + imagesList.length) % imagesList.length;
        openLightbox(currentImgIdx);
    };

    // Attach click listener to gallery items
    galleryItems.forEach(item => {
        item.addEventListener("click", () => {
            const idx = parseInt(item.getAttribute("data-img-idx")) || 0;
            openLightbox(idx);
        });
    });

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (nextBtn) nextBtn.addEventListener("click", (e) => { e.stopPropagation(); showNext(); });
    if (prevBtn) prevBtn.addEventListener("click", (e) => { e.stopPropagation(); showPrev(); });

    lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLightbox();
    });

    // Keyboard navigation
    document.addEventListener("keydown", (e) => {
        if (!lightbox.classList.contains("active")) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowRight") showNext();
        if (e.key === "ArrowLeft") showPrev();
    });
}

// =============================================
// Custom Aesthetic Language Selector with Search
// =============================================
function initCustomLangSelector() {
    const wrapper = document.getElementById("custom-lang-wrapper");
    const btn = document.getElementById("custom-lang-btn");
    const dropdown = document.getElementById("custom-lang-dropdown");
    const searchInput = document.getElementById("lang-search-input");
    const list = document.getElementById("lang-options-list");
    const currentCodeSpan = document.getElementById("current-lang-code");

    if (!wrapper || !btn || !list) return;

    const languages = [
        { code: "es", name: "Español", flag: "🇪🇸" },
        { code: "en", name: "English", flag: "🇺🇸" },
        { code: "fr", name: "Français", flag: "🇫🇷" },
        { code: "de", name: "Deutsch", flag: "🇩🇪" },
        { code: "pt", name: "Português", flag: "🇧🇷" },
        { code: "it", name: "Italiano", flag: "🇮🇹" },
        { code: "ru", name: "Русский", flag: "🇷🇺" },
        { code: "ja", name: "日本語", flag: "🇯🇵" },
        { code: "zh-CN", name: "中文 (Simplificado)", flag: "🇨🇳" },
        { code: "ko", name: "한국어", flag: "🇰🇷" },
        { code: "ar", name: "العربية", flag: "🇸🇦" },
        { code: "hi", name: "हिन्दी", flag: "🇮🇳" },
        { code: "nl", name: "Nederlands", flag: "🇳🇱" },
        { code: "pl", name: "Polski", flag: "🇵🇱" },
        { code: "sv", name: "Svenska", flag: "🇸🇪" },
        { code: "tr", name: "Türkçe", flag: "🇹🇷" },
        { code: "uk", name: "Українська", flag: "🇺🇦" },
        { code: "vi", name: "Tiếng Việt", flag: "🇻🇳" },
        { code: "id", name: "Bahasa Indonesia", flag: "🇮🇩" },
        { code: "ca", name: "Català", flag: "🇪🇸" },
        { code: "eu", name: "Euskara", flag: "🇪🇸" },
        { code: "gl", name: "Galego", flag: "🇪🇸" },
        { code: "el", name: "Ελληνικά", flag: "🇬🇷" },
        { code: "he", name: "עברית", flag: "🇮🇱" },
        { code: "th", name: "ไทย", flag: "🇹🇭" }
    ];

    // Helper: read current active language from cookie
    const getActiveLang = () => {
        const match = document.cookie.match(/(?:^|; )googtrans=([^;]*)/);
        if (match) {
            const parts = decodeURIComponent(match[1]).split('/');
            return parts[parts.length - 1] || 'es';
        }
        return 'es';
    };

    let activeCode = getActiveLang();
    const activeObj = languages.find(l => l.code === activeCode) || languages[0];
    if (currentCodeSpan) {
        currentCodeSpan.innerText = activeObj.code.toUpperCase();
    }

    // Populate language list DOM
    const renderList = (filterText = "") => {
        list.innerHTML = "";
        const query = filterText.toLowerCase().trim();
        const filtered = languages.filter(l => 
            l.name.toLowerCase().includes(query) || 
            l.code.toLowerCase().includes(query)
        );

        if (filtered.length === 0) {
            list.innerHTML = `<li style="padding: 10px; color: #888; font-size: 0.85rem; text-align: center;">No se encontraron idiomas</li>`;
            return;
        }

        filtered.forEach(lang => {
            const li = document.createElement("li");
            li.className = "lang-option-item" + (lang.code === activeCode ? " selected" : "");
            li.innerHTML = `
                <span><span class="lang-flag">${lang.flag}</span> ${lang.name}</span>
                <span style="font-size: 0.75rem; opacity: 0.6;">${lang.code.toUpperCase()}</span>
            `;

            li.addEventListener("click", () => {
                applyLanguage(lang.code);
            });

            list.appendChild(li);
        });
    };

    // Apply language logic
    const applyLanguage = (code) => {
        const domain = window.location.hostname;
        const cookieVal = `/es/${code}`;
        const autoCookieVal = `/auto/${code}`;

        if (currentCodeSpan) {
            currentCodeSpan.innerText = code.toUpperCase();
        }
        activeCode = code;
        wrapper.classList.remove("active");

        // Clear existing cookies
        document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
        if (domain && domain !== "localhost" && domain !== "127.0.0.1") {
            document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=" + domain;
            document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=." + domain;
        }

        if (code !== 'es') {
            document.cookie = `googtrans=${cookieVal}; path=/;`;
            document.cookie = `googtrans=${autoCookieVal}; path=/;`;
            if (domain && domain !== "localhost" && domain !== "127.0.0.1") {
                document.cookie = `googtrans=${cookieVal}; path=/; domain=.${domain}`;
                document.cookie = `googtrans=${autoCookieVal}; path=/; domain=.${domain}`;
            }
        }

        // Try triggering select element if Google Translate has loaded
        const select = document.querySelector('.goog-te-combo');
        if (select) {
            select.value = code;
            select.dispatchEvent(new Event('change'));
        } else {
            // Fallback: only reload if select is not found, assuming cookie might work on a real server
            setTimeout(() => {
                location.reload();
            }, 100);
        }
    };

    // Toggle dropdown
    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isActive = wrapper.classList.contains("active");
        if (!isActive) {
            wrapper.classList.add("active");
            if (searchInput) {
                searchInput.value = "";
                renderList("");
                setTimeout(() => searchInput.focus(), 100);
            }
        } else {
            wrapper.classList.remove("active");
        }
    });

    // Search input event
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            renderList(e.target.value);
        });
    }

    // Close on outside click
    document.addEventListener("click", (e) => {
        if (!wrapper.contains(e.target)) {
            wrapper.classList.remove("active");
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    initGalleryLightbox();
    initCustomLangSelector();
});

// =============================================
// Hero Seamless Autoplay 4K Video & Synced Story HUD
// =============================================
function initHeroVideo() {
    const hero = document.getElementById("home");
    const video = document.getElementById("hero-bg-video");
    const progressFill = document.getElementById("hero-progress-fill");
    const chapterCounter = document.getElementById("hero-chapter-counter");
    const chapters = hero ? Array.from(hero.querySelectorAll(".hero-chapter")) : [];
    const markers = hero ? Array.from(hero.querySelectorAll(".hero-act-marker")) : [];
    if (!hero || !video) return;

    let heroVisible = true;
    let rafId = null;
    let lastAct = -1;

    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;

    const tryPlay = () => {
        if (!heroVisible) return;
        video.muted = true;
        const p = video.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
    };

    const syncHUD = () => {
        if (!heroVisible) {
            rafId = null;
            return;
        }
        const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 8.833;
        const t = video.currentTime % dur;

        if (progressFill) {
            const ratio = Math.max(0, Math.min(1, t / dur));
            progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }

        // Sync editorial chapters to the seamless 8.8s loop
        const activeAct = (t < 2.0 || t >= 8.0) ? 0 : (t < 5.6 ? 1 : 2);
        if (activeAct !== lastAct) {
            lastAct = activeAct;
            chapters.forEach((el, idx) => el.classList.toggle("is-active", idx === activeAct));
            markers.forEach((el, idx) => el.classList.toggle("is-active", idx === activeAct));
            if (chapterCounter) {
                chapterCounter.textContent = `0${activeAct + 1} / 03`;
            }
        }

        rafId = requestAnimationFrame(syncHUD);
    };

    const startSyncLoop = () => {
        if (rafId === null && heroVisible) {
            rafId = requestAnimationFrame(syncHUD);
        }
    };

    tryPlay();
    video.addEventListener("loadeddata", tryPlay);
    video.addEventListener("canplay", tryPlay);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden && heroVisible) {
            tryPlay();
            startSyncLoop();
        }
    });

    // Gentle one-shot fallback only if a browser power-saver pauses autoplay
    const resumeFallback = () => {
        if (video.paused && heroVisible) tryPlay();
    };
    document.addEventListener("pointerdown", resumeFallback, { once: true, passive: true });
    document.addEventListener("touchstart", resumeFallback, { once: true, passive: true });

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                heroVisible = entry.isIntersecting;
                if (heroVisible) {
                    tryPlay();
                    startSyncLoop();
                } else {
                    video.pause();
                    if (rafId !== null) {
                        cancelAnimationFrame(rafId);
                        rafId = null;
                    }
                }
            });
        }, { threshold: 0.05 });
        observer.observe(hero);
    }

    startSyncLoop();
}

document.addEventListener("DOMContentLoaded", initHeroVideo);

// =============================================
// Hero Pinned Scroll Reveal
// =============================================
function initHeroScrollReveal() {
    const hero = document.getElementById("home");
    const storyPanel = document.getElementById("hero-story-panel");
    const headline = document.getElementById("hero-headline-block");
    const actions = document.getElementById("hero-actions");
    const scrollHint = document.getElementById("hero-scroll-hint");
    if (!hero || typeof ScrollTrigger === "undefined") return;

    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const smoothstep = (e0, e1, x) => {
        const t = clamp01((x - e0) / (e1 - e0));
        return t * t * (3 - 2 * t);
    };

    function applyReveal(p) {
        // Scroll cue fades out right as user starts scrolling
        if (scrollHint) {
            const hintOp = 1 - smoothstep(0.0, 0.16, p);
            scrollHint.style.opacity = hintOp.toFixed(3);
            scrollHint.style.pointerEvents = hintOp > 0.1 ? "auto" : "none";
        }

        // Image 1 (top story panel) stays prominent at start, softly dims as Image 2 arrives
        if (storyPanel) {
            const dimT = smoothstep(0.22, 0.5, p);
            const panelOp = 1 - 0.45 * dimT;
            storyPanel.style.opacity = panelOp.toFixed(3);
        }

        // Image 2 (bottom-left headline + subtitle) reveals smoothly on scroll
        if (headline) {
            const hT = smoothstep(0.12, 0.48, p);
            const hY = (1 - hT) * 36;
            headline.style.opacity = hT.toFixed(3);
            headline.style.transform = `translateY(${hY.toFixed(1)}px)`;
            headline.style.pointerEvents = hT > 0.2 ? "auto" : "none";
        }

        // Centered CTA buttons reveal next in their previous location
        if (actions) {
            const aT = smoothstep(0.48, 0.82, p);
            const aY = (1 - aT) * 28;
            actions.style.opacity = aT.toFixed(3);
            actions.style.transform = `translateY(${aY.toFixed(1)}px)`;
            actions.style.pointerEvents = aT > 0.25 ? "auto" : "none";
        }
    }

    applyReveal(0);

    if (scrollHint) {
        scrollHint.addEventListener("click", () => {
            const factor = window.innerWidth <= 768 ? 1.15 : 1.5;
            window.scrollTo({
                top: Math.round(window.innerHeight * factor),
                behavior: "smooth"
            });
        });
    }

    ScrollTrigger.create({
        trigger: hero,
        pin: true,
        start: "top top",
        end: () => (window.innerWidth <= 768 ? "+=140%" : "+=180%"),
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => applyReveal(self.progress),
    });
}
