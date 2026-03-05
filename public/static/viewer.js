/* ═══════════════════════════════════════════════════════════
   QR EXPERIENCE CREATOR — VIEWER
   ═══════════════════════════════════════════════════════════ */
(function() {
  'use strict';

  const project = window.PROJECT_DATA;
  if (!project) return;

  let currentPage = 0;
  const pages = project.pages || [];

  // ─── INIT ──────────────────────────────────────────────────
  function init() {
    const app = document.getElementById('viewer-app');
    app.innerHTML = '';

    // Sfondo pagine
    pages.forEach((page, i) => {
      const pageEl = document.createElement('div');
      pageEl.className = 'viewer-page' + (i === 0 ? ' active' : '');
      pageEl.id = 'viewer-page-' + i;

      const bg = document.createElement('div');
      bg.className = 'page-bg';
      applyBackground(bg, page.background);
      pageEl.appendChild(bg);

      const elemLayer = document.createElement('div');
      elemLayer.style.cssText = 'position:absolute;inset:0;';
      page.elements.forEach(el => {
        const elNode = buildViewerElement(el);
        if (elNode) elemLayer.appendChild(elNode);
      });
      pageEl.appendChild(elemLayer);
      app.appendChild(pageEl);
    });

    // Dots di navigazione
    if (pages.length > 1) {
      const dots = document.createElement('div');
      dots.id = 'page-dots';
      pages.forEach((_, i) => {
        const dot = document.createElement('div');
        dot.className = 'page-dot' + (i === 0 ? ' active' : '');
        dot.id = 'dot-' + i;
        dots.appendChild(dot);
      });
      app.appendChild(dots);
    }

    // Avvia animazioni pagina 0
    animatePage(0);
  }

  // ─── APPLY BACKGROUND ──────────────────────────────────────
  function applyBackground(el, bg) {
    if (!bg) { el.style.background = '#667eea'; return; }
    if (bg.type === 'color')    el.style.background = bg.value;
    if (bg.type === 'gradient') el.style.background = bg.value;
    if (bg.type === 'image') {
      el.style.background = `url('${bg.value}') center/cover no-repeat`;
    }
  }

  // ─── BUILD ELEMENT ─────────────────────────────────────────
  function buildViewerElement(el) {
    const wrapper = document.createElement('div');
    wrapper.className = 'viewer-element';
    wrapper.id = 'vel-' + el.id;
    wrapper.style.cssText = `
      left: ${el.x}px;
      top:  ${el.y}px;
      transform: rotate(${el.rotation || 0}deg) scale(${el.scale || 1});
      transform-origin: center center;
      opacity: 0;
    `;

    const p = el.props || {};

    if (el.type === 'text') {
      const t = document.createElement('div');
      t.className = 'el-text';
      t.textContent = p.text || 'Testo';
      t.style.cssText = `
        font-size: ${p.fontSize || 22}px;
        color: ${p.color || '#ffffff'};
        font-family: '${p.fontFamily || 'Poppins'}', sans-serif;
        font-weight: ${p.bold ? '700' : '400'};
        font-style: ${p.italic ? 'italic' : 'normal'};
        text-shadow: ${p.shadow ? '2px 2px 8px rgba(0,0,0,0.6)' : 'none'};
        text-align: ${p.align || 'center'};
        max-width: ${p.maxWidth || 260}px;
        word-break: break-word;
        white-space: pre-wrap;
        line-height: 1.3;
      `;
      wrapper.appendChild(t);
      wrapper.dataset.anim = p.animation || 'fadeIn';
      wrapper.dataset.animType = 'text';
      if (p.animation === 'typewriter') wrapper.dataset.typewriterText = p.text || '';

    } else if (el.type === 'image') {
      const img = document.createElement('img');
      img.className = 'el-image';
      img.src = p.src || '';
      img.style.cssText = `
        width: ${p.width || 160}px;
        height: ${p.height || 160}px;
        border-radius: ${p.rounded ? '50%' : (p.radius || 8) + 'px'};
        object-fit: cover;
        box-shadow: ${p.shadow ? '0 8px 24px rgba(0,0,0,0.4)' : 'none'};
      `;
      wrapper.appendChild(img);
      wrapper.dataset.anim = p.animation || 'fadeIn';

    } else if (el.type === 'button') {
      const btn = document.createElement('button');
      btn.className = 'el-button';
      btn.textContent = p.label || 'Bottone';
      btn.style.cssText = `
        background: ${p.bgColor || 'rgba(255,255,255,0.25)'};
        color: ${p.textColor || '#ffffff'};
        border-color: ${p.borderColor || 'rgba(255,255,255,0.5)'};
        font-size: ${p.fontSize || 15}px;
        font-family: '${p.fontFamily || 'Poppins'}', sans-serif;
        border-radius: ${p.pill ? '50px' : '12px'};
        padding: 12px ${p.paddingX || 24}px;
      `;
      btn.addEventListener('click', () => handleButtonClick(btn, el));
      wrapper.appendChild(btn);
      wrapper.dataset.anim = p.animation || 'fadeIn';

    } else if (el.type === 'sticker') {
      const s = document.createElement('div');
      s.className = 'el-sticker';
      s.textContent = p.emoji || '❤️';
      s.style.fontSize = (p.size || 48) + 'px';
      wrapper.appendChild(s);
      wrapper.dataset.anim = p.animation || 'bounceIn';
    }

    return wrapper;
  }

  // ─── ANIMATE PAGE ──────────────────────────────────────────
  function animatePage(pageIdx) {
    const pageEl = document.getElementById('viewer-page-' + pageIdx);
    if (!pageEl) return;

    const elements = pageEl.querySelectorAll('.viewer-element');
    elements.forEach((el, i) => {
      const anim = el.dataset.anim || 'fadeIn';
      const delay = i * 200;

      setTimeout(() => {
        el.style.opacity = '1';
        if (anim === 'typewriter') {
          const textEl = el.querySelector('.el-text');
          const fullText = el.dataset.typewriterText || textEl.textContent;
          textEl.textContent = '';
          textEl.classList.add('typewriter-cursor');
          let idx = 0;
          const interval = setInterval(() => {
            textEl.textContent += fullText[idx++];
            if (idx >= fullText.length) {
              clearInterval(interval);
              textEl.classList.remove('typewriter-cursor');
            }
          }, 60);
        } else {
          el.classList.add('anim-' + anim);
        }
      }, delay);
    });
  }

  // ─── HANDLE BUTTON CLICK ───────────────────────────────────
  function handleButtonClick(btnEl, el) {
    const p = el.props || {};

    // Suono
    if (p.sound) playSound(p.sound);

    // Effetto particelle
    const rect = btnEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (p.effect) spawnEffect(p.effect, cx, cy);

    // Azione
    if (p.action === 'navigate' && p.targetPage !== undefined) {
      const target = parseInt(p.targetPage) - 1;
      if (target >= 0 && target < pages.length) {
        navigateTo(target);
      }
    } else if (p.action === 'link' && p.url) {
      window.open(p.url, '_blank');
    }
  }

  // ─── NAVIGATE ──────────────────────────────────────────────
  function navigateTo(idx) {
    if (idx === currentPage) return;
    const from = document.getElementById('viewer-page-' + currentPage);
    const to   = document.getElementById('viewer-page-' + idx);
    if (!to) return;

    from.style.animation = 'pageLeave 0.4s ease forwards';
    setTimeout(() => {
      from.classList.remove('active');
      from.style.animation = '';
      to.classList.add('active');
      to.style.animation = 'pageEnter 0.4s ease forwards';
      setTimeout(() => { to.style.animation = ''; }, 400);
      currentPage = idx;
      updateDots();
      animatePage(idx);
    }, 350);
  }

  function updateDots() {
    document.querySelectorAll('.page-dot').forEach((d, i) => {
      d.classList.toggle('active', i === currentPage);
    });
  }

  // ─── SOUNDS ────────────────────────────────────────────────
  function playSound(soundName) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const sounds = {
        romantic:  () => playTone(ctx, [523, 659, 784], [0, 0.15, 0.3], 0.3),
        festive:   () => playTone(ctx, [784, 988, 1047], [0, 0.1, 0.2], 0.25),
        magic:     () => playTone(ctx, [1047, 1319, 1568], [0, 0.08, 0.16], 0.2),
        message:   () => playTone(ctx, [880, 1109], [0, 0.1], 0.3),
        pop:       () => playTone(ctx, [1500, 800], [0, 0.05], 0.2),
      };
      if (sounds[soundName]) sounds[soundName]();
    } catch(e) {}
  }

  function playTone(ctx, freqs, times, dur) {
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime + times[i]);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + times[i] + dur);
      osc.start(ctx.currentTime + times[i]);
      osc.stop(ctx.currentTime + times[i] + dur + 0.1);
    });
  }

  // ─── EFFECTS ───────────────────────────────────────────────
  function spawnEffect(effect, x, y) {
    const configs = {
      confetti: { emojis: ['🎊','🎉','✨','🎈','🎀'], count: 18 },
      hearts:   { emojis: ['❤️','💕','💖','💗','💝'], count: 15 },
      stars:    { emojis: ['⭐','✨','🌟','💫','⚡'], count: 16 },
      fireworks:{ emojis: ['🎆','✨','💥','🌟','⭐'], count: 20 },
    };
    const cfg = configs[effect] || configs.confetti;
    for (let i = 0; i < cfg.count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'particle';
        const emoji = cfg.emojis[Math.floor(Math.random() * cfg.emojis.length)];
        el.textContent = emoji;
        el.style.cssText = `
          left: ${x}px; top: ${y}px;
          font-size: ${14 + Math.random() * 14}px;
          --tx: ${(Math.random() - 0.5) * 280}px;
          --ty: ${-80 - Math.random() * 200}px;
          animation-duration: ${0.8 + Math.random() * 0.8}s;
          animation-delay: ${Math.random() * 0.2}s;
        `;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 2000);
      }, i * 30);
    }
  }

  // ─── START ─────────────────────────────────────────────────
  init();

})();
