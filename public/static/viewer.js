/* ═══════════════════════════════════════════════════════════
   QR EXPERIENCE CREATOR — VIEWER
   ═══════════════════════════════════════════════════════════ */
(function() {
  'use strict';

  const project = window.PROJECT_DATA;
  if (!project) return;

  let currentPage = 0;
  let isNavigating = false;
  const pages = project.pages || [];

  // ─── INIT ──────────────────────────────────────────────────
  function init() {
    const app = document.getElementById('viewer-app');
    app.innerHTML = '';

    pages.forEach((page, i) => {
      const pageEl = document.createElement('div');
      pageEl.className = 'viewer-page' + (i === 0 ? ' active' : '');
      pageEl.id = 'viewer-page-' + i;

      // Sfondo
      const bg = document.createElement('div');
      bg.className = 'page-bg';
      applyBackground(bg, page.background);
      pageEl.appendChild(bg);

      // Layer elementi
      const elemLayer = document.createElement('div');
      elemLayer.className = 'elements-layer';
      // pointer-events:auto: il layer passa i click agli elementi figli
      elemLayer.style.cssText = 'position:absolute;inset:0;pointer-events:auto;';

      page.elements.forEach(el => {
        const elNode = buildViewerElement(el);
        if (elNode) elemLayer.appendChild(elNode);
      });
      pageEl.appendChild(elemLayer);
      app.appendChild(pageEl);
    });

    // Dots navigazione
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

    // IMPORTANTE: non mettere opacity:0 qui — viene gestita da animatePage
    // pointer-events:auto per assicurarsi che i click passino
    wrapper.style.cssText = `
      left: ${el.x}px;
      top:  ${el.y}px;
      transform: rotate(${el.rotation || 0}deg) scale(${el.scale || 1});
      transform-origin: center center;
      pointer-events: auto;
      opacity: 0;
    `;

    const p = el.props || {};

    if (el.type === 'text') {
      const t = document.createElement('div');
      t.className = 'el-text';
      // Typewriter: il testo vero viene animato, metti stringa vuota
      t.textContent = (p.animation === 'typewriter') ? '' : (p.text || 'Testo');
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
        pointer-events: none;
      `;
      wrapper.appendChild(t);
      wrapper.dataset.anim = p.animation || 'fadeIn';
      wrapper.dataset.fullText = p.text || '';

    } else if (el.type === 'image') {
      const img = document.createElement('img');
      img.className = 'el-image';
      img.src = p.src || '';
      img.draggable = false;
      img.style.cssText = `
        width: ${p.width || 160}px;
        height: ${p.height || 160}px;
        border-radius: ${p.rounded ? '50%' : (p.radius || 8) + 'px'};
        object-fit: cover;
        box-shadow: ${p.shadow ? '0 8px 24px rgba(0,0,0,0.4)' : 'none'};
        display: block;
        pointer-events: none;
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
        border-radius: ${p.pill !== false ? '50px' : '12px'};
        padding: 12px ${p.paddingX || 24}px;
        cursor: pointer;
        pointer-events: auto;
        position: relative;
        z-index: 10;
      `;
      // Click handler direttamente sul bottone
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleButtonClick(btn, el);
      });
      // Touch handler per mobile
      btn.addEventListener('touchend', (e) => {
        e.preventDefault();
        e.stopPropagation();
        handleButtonClick(btn, el);
      }, { passive: false });

      wrapper.appendChild(btn);
      wrapper.dataset.anim = p.animation || 'fadeIn';

    } else if (el.type === 'sticker') {
      const s = document.createElement('div');
      s.className = 'el-sticker';
      s.textContent = p.emoji || '❤️';
      s.style.cssText = `font-size:${p.size || 48}px; pointer-events:none;`;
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
      const delay = i * 180;

      // Reset: parte invisibile
      el.style.opacity = '0';
      // Rimuovi animazioni precedenti
      el.style.animation = 'none';
      el.classList.remove(
        'anim-fadeIn','anim-slideUp','anim-bounce',
        'anim-zoomIn','anim-pulse','anim-shake'
      );

      setTimeout(() => {
        if (anim === 'typewriter') {
          el.style.opacity = '1';
          const textEl = el.querySelector('.el-text');
          const fullText = el.dataset.fullText || '';
          textEl.textContent = '';
          textEl.classList.add('typewriter-cursor');
          let idx = 0;
          const interval = setInterval(() => {
            if (idx < fullText.length) {
              textEl.textContent += fullText[idx++];
            } else {
              clearInterval(interval);
              textEl.classList.remove('typewriter-cursor');
            }
          }, 55);

        } else if (anim === 'pulse') {
          // Pulse: mostra subito e applica animazione infinita
          el.style.opacity = '1';
          el.style.animation = '';
          el.classList.add('anim-pulse');

        } else {
          // Altre animazioni: mostra e applica classe
          el.style.opacity = '1';
          el.style.animation = '';
          el.classList.add('anim-' + anim);
        }
      }, delay);
    });
  }

  // ─── HANDLE BUTTON CLICK ───────────────────────────────────
  function handleButtonClick(btnEl, el) {
    if (isNavigating) return; // evita doppi click
    const p = el.props || {};

    // Feedback visivo immediato
    btnEl.style.transform = 'scale(0.93)';
    setTimeout(() => { btnEl.style.transform = ''; }, 120);

    // Suono
    if (p.sound && p.sound !== 'none') playSound(p.sound);

    // Effetto particelle
    const rect = btnEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (p.effect && p.effect !== 'none') spawnEffect(p.effect, cx, cy);

    // Azione — piccolo delay per dare tempo all'effetto visivo
    setTimeout(() => {
      if (p.action === 'navigate' && p.targetPage != null) {
        const target = parseInt(p.targetPage) - 1;
        if (target >= 0 && target < pages.length && target !== currentPage) {
          navigateTo(target);
        }
      } else if (p.action === 'link' && p.url) {
        window.open(p.url, '_blank');
      }
    }, 80);
  }

  // ─── NAVIGATE ──────────────────────────────────────────────
  function navigateTo(idx) {
    if (isNavigating || idx === currentPage) return;
    isNavigating = true;

    const from = document.getElementById('viewer-page-' + currentPage);
    const to   = document.getElementById('viewer-page-' + idx);
    if (!to) { isNavigating = false; return; }

    // Effetto transizione della pagina destinazione
    const targetPage = pages[idx];
    const fx = (targetPage && targetPage.transitionEffect) || 'slide';

    // Lancia l'effetto visivo subito
    launchTransitionEffect(fx);

    // Animazione uscita
    from.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
    from.style.opacity = '0';
    from.style.transform = 'translateX(-30px)';

    setTimeout(() => {
      from.classList.remove('active');
      from.style.transition = '';
      from.style.opacity = '';
      from.style.transform = '';

      to.classList.add('active');
      to.style.opacity = '0';
      to.style.transform = 'translateX(30px)';
      to.style.transition = 'opacity 0.35s ease, transform 0.35s ease';

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          to.style.opacity = '1';
          to.style.transform = 'translateX(0)';
          setTimeout(() => {
            to.style.transition = '';
            to.style.opacity = '';
            to.style.transform = '';
            isNavigating = false;
          }, 380);
        });
      });

      currentPage = idx;
      updateDots();
      animatePage(idx);
    }, 350);
  }

  // ─── TRANSITION EFFECTS ────────────────────────────────────
  const TRANSITION_FX = {
    slide:      null,  // solo slide, nessun extra
    hearts:     { emojis: ['❤️','💕','💖','💗','💝','🩷'], count: 20, from: 'top',    dur: [1.2, 2.0] },
    roses:      { emojis: ['🌹','🌸','🌺','🌼','💐'],      count: 18, from: 'top',    dur: [1.4, 2.2] },
    confetti:   { emojis: ['🎊','🎉','✨','🎈','🎀','🥳'], count: 25, from: 'top',    dur: [1.0, 1.8] },
    stars:      { emojis: ['⭐','🌟','✨','💫','🌠'],       count: 22, from: 'top',    dur: [0.9, 1.7] },
    kisses:     { emojis: ['💋','😘','🥰','😍','💄'],       count: 16, from: 'top',    dur: [1.3, 2.0] },
    bubbles:    { emojis: ['🫧','💧','🔵','⚪','🫙'],       count: 18, from: 'bottom', dur: [1.5, 2.5] },
    fireworks:  { emojis: ['🎆','🎇','✨','💥','🌟','🎊'],  count: 24, from: 'center', dur: [0.8, 1.4] },
    snow:       { emojis: ['❄️','⛄','🌨️','🏔️','🤍'],      count: 20, from: 'top',    dur: [1.8, 3.0] },
    butterflies:{ emojis: ['🦋','🌸','🌺','🌻','🌈'],       count: 14, from: 'sides',  dur: [1.6, 2.8] },
    celebration:{ emojis: ['🎉','🥂','🎊','🍾','🎂','🎁'],  count: 22, from: 'top',    dur: [1.1, 1.9] },
  };

  function launchTransitionEffect(fx) {
    if (fx === 'slide' || fx === 'none' || !fx) return;
    const cfg = TRANSITION_FX[fx];
    if (!cfg) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    for (let i = 0; i < cfg.count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'transition-particle';
        el.textContent = cfg.emojis[Math.floor(Math.random() * cfg.emojis.length)];
        const size = 18 + Math.random() * 20;
        el.style.fontSize = size + 'px';

        let startX, startY, endX, endY;

        if (cfg.from === 'top') {
          startX = Math.random() * vw;
          startY = -size;
          endX   = startX + (Math.random() - 0.5) * 120;
          endY   = vh + size;
        } else if (cfg.from === 'bottom') {
          startX = Math.random() * vw;
          startY = vh + size;
          endX   = startX + (Math.random() - 0.5) * 120;
          endY   = -size;
        } else if (cfg.from === 'center') {
          startX = vw / 2;
          startY = vh / 2;
          const angle = Math.random() * Math.PI * 2;
          const dist  = 200 + Math.random() * 300;
          endX = startX + Math.cos(angle) * dist;
          endY = startY + Math.sin(angle) * dist;
        } else if (cfg.from === 'sides') {
          const fromLeft = Math.random() > 0.5;
          startX = fromLeft ? -size : vw + size;
          startY = Math.random() * vh;
          endX   = fromLeft ? vw + size : -size;
          endY   = startY + (Math.random() - 0.5) * vh * 0.6;
        }

        const dur = cfg.dur[0] + Math.random() * (cfg.dur[1] - cfg.dur[0]);
        const delay = Math.random() * 0.4;
        const rot = (Math.random() - 0.5) * 720;

        el.style.cssText = `
          position: fixed;
          left: ${startX}px;
          top:  ${startY}px;
          font-size: ${size}px;
          pointer-events: none;
          z-index: 99999;
          --ex: ${endX - startX}px;
          --ey: ${endY - startY}px;
          --rot: ${rot}deg;
          animation: transParticleFall ${dur}s ease-in ${delay}s forwards;
        `;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), (dur + delay + 0.3) * 1000);
      }, i * 40);
    }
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
      const presets = {
        romantic: { freqs:[523,659,784],   times:[0,0.15,0.3],  dur:0.35, type:'sine'     },
        festive:  { freqs:[784,988,1047],  times:[0,0.1,0.2],   dur:0.28, type:'triangle' },
        magic:    { freqs:[1047,1319,1568],times:[0,0.08,0.16], dur:0.25, type:'sine'     },
        message:  { freqs:[880,1109],      times:[0,0.1],        dur:0.3,  type:'sine'     },
        pop:      { freqs:[1500,800],      times:[0,0.05],       dur:0.2,  type:'square'   },
      };
      const s = presets[soundName];
      if (!s) return;
      s.freqs.forEach((freq, i) => {
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = s.type;
        const t0 = ctx.currentTime + s.times[i];
        gain.gain.setValueAtTime(0.28, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + s.dur);
        osc.start(t0);
        osc.stop(t0 + s.dur + 0.05);
      });
    } catch(e) {}
  }

  // ─── EFFECTS ───────────────────────────────────────────────
  function spawnEffect(effect, x, y) {
    const cfg = {
      confetti:  ['🎊','🎉','✨','🎈','🎀'],
      hearts:    ['❤️','💕','💖','💗','💝'],
      stars:     ['⭐','✨','🌟','💫','⚡'],
      fireworks: ['🎆','✨','💥','🌟','⭐'],
    }[effect] || ['✨'];

    const count = 16;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'particle';
        el.textContent = cfg[Math.floor(Math.random() * cfg.length)];
        const tx = (Math.random() - 0.5) * 300;
        const ty = -80 - Math.random() * 220;
        el.style.cssText = `
          left:${x}px; top:${y}px;
          font-size:${14 + Math.random() * 14}px;
          --tx:${tx}px; --ty:${ty}px;
          animation-duration:${0.8 + Math.random() * 0.8}s;
          animation-delay:${Math.random() * 0.15}s;
        `;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 2200);
      }, i * 25);
    }
  }

  // ─── START ─────────────────────────────────────────────────
  init();

})();
