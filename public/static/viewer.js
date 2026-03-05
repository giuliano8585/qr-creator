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

  // ─── TRANSITION EFFECTS (Canvas-based, 3 secondi) ─────────
  function launchTransitionEffect(fx) {
    if (!fx || fx === 'slide' || fx === 'none') return;
    const DURATION = 3000; // ms totali effetto

    // Canvas overlay a schermo intero
    const canvas = document.createElement('canvas');
    canvas.style.cssText = `
      position:fixed; inset:0; width:100%; height:100%;
      pointer-events:none; z-index:99999;
    `;
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const startTime = performance.now();

    // Scegli effetto
    const runners = {
      hearts:      runHeartsEffect,
      kisses:      runHeartsEffect,
      roses:       runHeartsEffect,
      confetti:    runConfettiEffect,
      celebration: runConfettiEffect,
      stars:       runStarsEffect,
      fireworks:   runFireworksEffect,
      bubbles:     runBubblesEffect,
      snow:        runSnowEffect,
      butterflies: runButterfliesEffect,
    };

    const runner = runners[fx] || runners.confetti;
    const particles = runner(canvas.width, canvas.height, fx);

    function loop(now) {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / DURATION, 1);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      for (const p of particles) {
        if (p.draw(ctx, elapsed, DURATION)) alive = true;
      }

      if (t < 1 || alive) {
        requestAnimationFrame(loop);
      } else {
        canvas.remove();
      }
    }
    requestAnimationFrame(loop);

    // Sicurezza: rimuovi dopo 3.5s
    setTimeout(() => { try { canvas.remove(); } catch(e){} }, 3500);
  }

  /* ── HEARTS 3D ───────────────────────────────────────────── */
  function runHeartsEffect(vw, vh, fx) {
    const COUNT = 35;
    const COLORS_MAP = {
      hearts: ['#ff2d55','#ff6b8a','#ff9eb5','#c0392b','#e91e63','#ff80ab','#f48fb1','#ff4081'],
      kisses: ['#e91e63','#ad1457','#ff80ab','#f06292','#ff4081','#ff6090','#f8bbd0'],
      roses:  ['#e53935','#c62828','#ff7043','#ef5350','#ffcdd2','#e91e63','#ff80ab'],
    };
    const colors = COLORS_MAP[fx] || COLORS_MAP.hearts;

    return Array.from({length: COUNT}, (_, i) => {
      const x     = Math.random() * vw;
      const y     = -30 - Math.random() * 200;          // parte sopra
      const size  = 14 + Math.random() * 28;
      const vx    = (Math.random() - 0.5) * 1.2;
      const vy    = 1.8 + Math.random() * 2.8;          // velocità caduta
      const color = colors[Math.floor(Math.random() * colors.length)];
      const rot   = Math.random() * Math.PI * 2;
      const vrot  = (Math.random() - 0.5) * 0.06;
      const wobble= Math.random() * Math.PI * 2;
      const delay = i * 55;                              // stagger entrata

      let px = x, py = y, pr = rot, pw = wobble;

      return {
        draw(ctx, elapsed) {
          if (elapsed < delay) return true;
          const dt = (elapsed - delay) / 1000;
          px += vx + Math.sin(pw) * 0.6;
          py += vy;
          pr += vrot;
          pw += 0.04;

          // Fade out nell'ultimo 20% del tempo
          const progress = elapsed / 3000;
          const alpha = progress > 0.8 ? (1 - progress) / 0.2 : 1;
          if (py > vh + 60) return false;

          ctx.save();
          ctx.globalAlpha = alpha * 0.9;
          ctx.translate(px, py);
          ctx.rotate(pr);

          // Ombra 3D
          ctx.shadowColor = 'rgba(0,0,0,0.35)';
          ctx.shadowBlur  = 8;
          ctx.shadowOffsetX = 3;
          ctx.shadowOffsetY = 4;

          // Cuore path
          const s = size;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.3);
          ctx.bezierCurveTo(-s * 0.5, -s * 0.1, -s, s * 0.3, 0, s);
          ctx.bezierCurveTo( s, s * 0.3,  s * 0.5, -s * 0.1, 0, s * 0.3);
          ctx.closePath();

          // Gradiente radiale per effetto 3D
          const grad = ctx.createRadialGradient(-s*0.2, -s*0.05, s*0.05, 0, s*0.4, s*1.1);
          grad.addColorStop(0, lightenColor(color, 60));
          grad.addColorStop(0.4, color);
          grad.addColorStop(1, darkenColor(color, 40));
          ctx.fillStyle = grad;
          ctx.fill();

          // Riflesso luce
          ctx.globalAlpha = alpha * 0.4;
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.ellipse(-s*0.22, s*0.1, s*0.18, s*0.1, -0.5, 0, Math.PI*2);
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fill();

          ctx.restore();
          return true;
        }
      };
    });
  }

  /* ── CONFETTI 3D ─────────────────────────────────────────── */
  function runConfettiEffect(vw, vh) {
    const COUNT = 60;
    const COLORS = ['#ff2d55','#ff9500','#ffcc00','#34c759','#007aff','#af52de','#ff3b30','#5ac8fa','#ff6b9d'];
    const SHAPES = ['rect','circle','strip'];

    return Array.from({length: COUNT}, (_, i) => {
      const x     = Math.random() * vw;
      const y     = -20 - Math.random() * 250;
      const w     = 6 + Math.random() * 10;
      const h     = SHAPES[i%3] === 'strip' ? 2 + Math.random()*3 : w;
      const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const vx    = (Math.random() - 0.5) * 2.5;
      const vy    = 2.2 + Math.random() * 3.5;
      const vrot  = (Math.random() - 0.5) * 0.15;
      const rot   = Math.random() * Math.PI * 2;
      const delay = i * 35;
      let px = x, py = y, pr = rot;
      let scaleY = 1, scaleDir = 1; // flip 3D

      return {
        draw(ctx, elapsed) {
          if (elapsed < delay) return true;
          px += vx + Math.sin(elapsed/600 + px) * 0.4;
          py += vy;
          pr += vrot;
          // Flip 3D sul piano Y
          scaleY += scaleDir * 0.08;
          if (scaleY > 1) { scaleY = 1; scaleDir = -1; }
          if (scaleY < -1){ scaleY = -1; scaleDir = 1; }

          const progress = elapsed / 3000;
          const alpha = progress > 0.75 ? (1 - progress) / 0.25 : 1;
          if (py > vh + 40) return false;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          ctx.rotate(pr);
          ctx.scale(1, scaleY);

          ctx.shadowColor = 'rgba(0,0,0,0.2)';
          ctx.shadowBlur  = 4;
          ctx.fillStyle   = scaleY < 0 ? darkenColor(color, 30) : color;

          if (shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, w/2, 0, Math.PI*2);
            ctx.fill();
          } else {
            const rr = Math.min(w,h) * 0.2;
            ctx.beginPath();
            ctx.roundRect(-w/2, -h/2, w, h, rr);
            ctx.fill();
          }
          ctx.restore();
          return true;
        }
      };
    });
  }

  /* ── FIREWORKS su Canvas ─────────────────────────────────── */
  function runFireworksEffect(vw, vh) {
    const rockets = [];
    const sparks  = [];
    const COLORS  = ['#ff2d55','#ff9500','#ffcc00','#34c759','#007aff','#af52de','#5ac8fa','#fff'];
    let nextLaunch = 0;
    let launched   = 0;
    const MAX_ROCKETS = 8;

    function launchRocket() {
      const x = vw * 0.15 + Math.random() * vw * 0.7;
      rockets.push({
        x, y: vh + 10,
        tx: x + (Math.random()-0.5)*vw*0.3,
        ty: vh * 0.1 + Math.random() * vh * 0.45,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        speed: 8 + Math.random() * 6,
        trail: [],
        exploded: false,
      });
    }

    function explode(r) {
      const count = 60 + Math.floor(Math.random() * 40);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const speed = 2 + Math.random() * 5;
        sparks.push({
          x: r.x, y: r.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: r.color,
          life: 1,
          decay: 0.016 + Math.random() * 0.012,
          size: 2 + Math.random() * 2,
          gravity: 0.08,
        });
      }
    }

    return [{
      draw(ctx, elapsed) {
        // Lancia razzi progressivamente
        if (launched < MAX_ROCKETS && elapsed > nextLaunch) {
          launchRocket();
          launched++;
          nextLaunch = elapsed + 200 + Math.random() * 300;
        }

        const progress = elapsed / 3000;
        const globalAlpha = progress > 0.8 ? (1 - progress) / 0.2 : 1;

        // Aggiorna/disegna razzi
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          if (r.exploded) { rockets.splice(i,1); continue; }
          const dx = r.tx - r.x, dy = r.ty - r.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < r.speed * 1.5) {
            explode(r); r.exploded = true; continue;
          }
          r.x += (dx/dist)*r.speed;
          r.y += (dy/dist)*r.speed;
          r.trail.push({x:r.x, y:r.y});
          if (r.trail.length > 12) r.trail.shift();

          // Disegna scia
          for (let t = 0; t < r.trail.length-1; t++) {
            const a = (t/r.trail.length) * 0.8 * globalAlpha;
            ctx.beginPath();
            ctx.strokeStyle = r.color;
            ctx.globalAlpha = a;
            ctx.lineWidth = 2;
            ctx.moveTo(r.trail[t].x, r.trail[t].y);
            ctx.lineTo(r.trail[t+1].x, r.trail[t+1].y);
            ctx.stroke();
          }
          // Punta razzo
          ctx.beginPath();
          ctx.arc(r.x, r.y, 3, 0, Math.PI*2);
          ctx.fillStyle = '#fff';
          ctx.globalAlpha = globalAlpha;
          ctx.fill();
        }

        // Aggiorna/disegna scintille
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x  += s.vx; s.y += s.vy;
          s.vy += s.gravity;
          s.vx *= 0.98; s.vy *= 0.98;
          s.life -= s.decay;
          if (s.life <= 0) { sparks.splice(i,1); continue; }

          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI*2);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = s.life * globalAlpha;
          ctx.shadowColor = s.color;
          ctx.shadowBlur  = 6;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.globalAlpha = 1;

        return elapsed < 3000 || rockets.length > 0 || sparks.length > 0;
      }
    }];
  }

  /* ── BUBBLES ─────────────────────────────────────────────── */
  function runBubblesEffect(vw, vh) {
    const COUNT = 25;
    return Array.from({length: COUNT}, (_, i) => {
      const r     = 14 + Math.random() * 36;
      const x     = r + Math.random() * (vw - r*2);
      const y     = vh + r + Math.random() * 150;
      const vy    = -(1.2 + Math.random() * 2.0);
      const vx    = (Math.random()-0.5)*0.8;
      const wobble= Math.random() * Math.PI * 2;
      const delay = i * 80;
      let px = x, py = y, pw = wobble;

      return {
        draw(ctx, elapsed) {
          if (elapsed < delay) return true;
          py += vy;
          px += vx + Math.sin(pw) * 0.5;
          pw += 0.03;
          if (py + r < 0) return false;

          const progress = elapsed / 3000;
          const alpha = progress > 0.8 ? (1-progress)/0.2 : 0.7;

          ctx.save();
          ctx.globalAlpha = alpha;

          // Corpo bolla
          const grad = ctx.createRadialGradient(px-r*0.3, py-r*0.3, r*0.05, px, py, r);
          grad.addColorStop(0,   'rgba(255,255,255,0.6)');
          grad.addColorStop(0.3, 'rgba(200,230,255,0.25)');
          grad.addColorStop(0.7, 'rgba(100,180,255,0.15)');
          grad.addColorStop(1,   'rgba(80,160,240,0.35)');
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI*2);
          ctx.fillStyle = grad;
          ctx.fill();

          // Bordo
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI*2);
          ctx.strokeStyle = 'rgba(150,210,255,0.55)';
          ctx.lineWidth   = 1.5;
          ctx.stroke();

          // Riflesso principale
          ctx.beginPath();
          ctx.ellipse(px - r*0.32, py - r*0.35, r*0.22, r*0.12, -0.6, 0, Math.PI*2);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.fill();

          // Piccolo secondo riflesso
          ctx.beginPath();
          ctx.arc(px + r*0.3, py - r*0.2, r*0.07, 0, Math.PI*2);
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fill();

          ctx.restore();
          return true;
        }
      };
    });
  }

  /* ── SNOW ────────────────────────────────────────────────── */
  function runSnowEffect(vw, vh) {
    const COUNT = 55;
    return Array.from({length: COUNT}, (_, i) => {
      const r     = 3 + Math.random() * 10;
      const x     = Math.random() * vw;
      const y     = -r - Math.random() * 300;
      const vy    = 1.0 + Math.random() * 2.2;
      const vx    = (Math.random()-0.5)*0.7;
      const wobble= Math.random()*Math.PI*2;
      const delay = i * 40;
      const bright= Math.floor(210 + Math.random()*45);
      let px=x, py=y, pw=wobble;

      return {
        draw(ctx, elapsed) {
          if (elapsed < delay) return true;
          py += vy;
          px += vx + Math.sin(pw)*0.4;
          pw += 0.025;
          if (py > vh+20) return false;

          const progress = elapsed/3000;
          const alpha = progress > 0.8 ? (1-progress)/0.2 : 0.85;
          ctx.save();
          ctx.globalAlpha = alpha;

          // Fiocco/goccia neve con gradiente
          const grad = ctx.createRadialGradient(px-r*0.25, py-r*0.25, r*0.05, px, py, r);
          grad.addColorStop(0, `rgba(255,255,255,0.95)`);
          grad.addColorStop(0.5, `rgba(${bright},${bright},255,0.7)`);
          grad.addColorStop(1, `rgba(180,210,255,0.3)`);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI*2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
          return true;
        }
      };
    });
  }

  /* ── STARS ───────────────────────────────────────────────── */
  function runStarsEffect(vw, vh) {
    const COUNT = 30;
    const COLORS = ['#ffcc00','#fff700','#ffe066','#ffd700','#fff','#c8f0ff'];

    return Array.from({length: COUNT}, (_, i) => {
      const x     = Math.random() * vw;
      const y     = -20 - Math.random() * 200;
      const size  = 8 + Math.random() * 18;
      const vy    = 1.5 + Math.random() * 2.5;
      const vx    = (Math.random()-0.5)*1.5;
      const rot   = Math.random()*Math.PI*2;
      const vrot  = (Math.random()-0.5)*0.08;
      const color = COLORS[Math.floor(Math.random()*COLORS.length)];
      const delay = i * 60;
      const spike = 4 + Math.floor(Math.random()*2);
      let px=x, py=y, pr=rot;

      return {
        draw(ctx, elapsed) {
          if (elapsed < delay) return true;
          py += vy; px += vx; pr += vrot;
          if (py > vh+30) return false;

          const progress = elapsed/3000;
          const alpha = progress > 0.75 ? (1-progress)/0.25 : 1;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);
          ctx.rotate(pr);
          ctx.shadowColor = color;
          ctx.shadowBlur  = 10;

          // Stella a spike punte
          ctx.beginPath();
          for (let s = 0; s < spike*2; s++) {
            const ang = (s * Math.PI) / spike;
            const rad = s%2===0 ? size : size*0.42;
            s===0 ? ctx.moveTo(Math.cos(ang)*rad, Math.sin(ang)*rad)
                  : ctx.lineTo(Math.cos(ang)*rad, Math.sin(ang)*rad);
          }
          ctx.closePath();

          const grad = ctx.createRadialGradient(0,0,0,0,0,size);
          grad.addColorStop(0, '#fff');
          grad.addColorStop(0.3, color);
          grad.addColorStop(1, darkenColor(color, 30));
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.restore();
          return true;
        }
      };
    });
  }

  /* ── BUTTERFLIES ─────────────────────────────────────────── */
  function runButterfliesEffect(vw, vh) {
    const COUNT = 16;
    const COLORS = [
      ['#ff80ab','#f48fb1'],['#ce93d8','#ab47bc'],['#80cbc4','#26a69a'],
      ['#ffcc80','#ffa726'],['#90caf9','#42a5f5'],['#a5d6a7','#66bb6a'],
    ];

    return Array.from({length: COUNT}, (_, i) => {
      const [c1,c2] = COLORS[Math.floor(Math.random()*COLORS.length)];
      const fromLeft= Math.random()>0.5;
      const x  = fromLeft ? -60 : vw+60;
      const y  = vh*0.1 + Math.random()*vh*0.7;
      const vx = (fromLeft ? 1 : -1) * (1.2 + Math.random()*1.8);
      const vy = (Math.random()-0.5)*0.8;
      const sz = 20 + Math.random()*24;
      const wf = Math.random()*Math.PI*2; // wing phase
      const delay= i*120;
      let px=x, py=y, pw=wf;

      return {
        draw(ctx, elapsed) {
          if (elapsed < delay) return true;
          px += vx;
          py += vy + Math.sin(pw)*0.5;
          pw += 0.12;
          if (px < -80 || px > vw+80) return false;

          const progress = elapsed/3000;
          const alpha = progress > 0.8 ? (1-progress)/0.2 : 0.9;
          const wingOpen = Math.abs(Math.sin(pw)); // 0=chiuso, 1=aperto

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(px, py);

          // Ala sinistra
          ctx.save();
          ctx.scale(-wingOpen, 1);
          drawWing(ctx, sz, c1, c2);
          ctx.restore();

          // Ala destra
          ctx.save();
          ctx.scale(wingOpen, 1);
          drawWing(ctx, sz, c1, c2);
          ctx.restore();

          // Corpo
          ctx.beginPath();
          ctx.ellipse(0, 0, sz*0.07, sz*0.38, 0, 0, Math.PI*2);
          ctx.fillStyle = darkenColor(c1, 40);
          ctx.fill();

          ctx.restore();
          return true;
        }
      };
    });

    function drawWing(ctx, sz, c1, c2) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(sz*0.2, -sz*0.6, sz*0.9, -sz*0.5, sz*0.85, 0);
      ctx.bezierCurveTo(sz*0.8,  sz*0.4, sz*0.2,  sz*0.35, 0, 0);
      ctx.closePath();
      const g = ctx.createRadialGradient(sz*0.3, -sz*0.15, 0, sz*0.3, 0, sz*0.85);
      g.addColorStop(0, lightenColor(c1, 40));
      g.addColorStop(0.6, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.globalAlpha *= 0.85;
      ctx.fill();
    }
  }

  /* ── COLOR HELPERS ───────────────────────────────────────── */
  function lightenColor(hex, amt) {
    const c = parseInt(hex.replace('#',''), 16);
    const r = Math.min(255, (c>>16) + amt);
    const g = Math.min(255, ((c>>8)&0xff) + amt);
    const b = Math.min(255, (c&0xff) + amt);
    return `rgb(${r},${g},${b})`;
  }
  function darkenColor(hex, amt) {
    const c = parseInt(hex.replace('#',''), 16);
    const r = Math.max(0, (c>>16) - amt);
    const g = Math.max(0, ((c>>8)&0xff) - amt);
    const b = Math.max(0, (c&0xff) - amt);
    return `rgb(${r},${g},${b})`;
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
