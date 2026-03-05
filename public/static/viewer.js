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

  // ─── TRANSITION EFFECTS 3D (Three.js WebGL) ───────────────
  function launchTransitionEffect(fx) {
    if (!fx || fx === 'slide' || fx === 'none') return;
    if (typeof THREE === 'undefined') return; // Three.js non caricato

    const DURATION = 3000;

    // Canvas WebGL overlay a schermo intero
    const canvas = document.createElement('canvas');
    canvas.style.cssText = [
      'position:fixed','inset:0','width:100%','height:100%',
      'pointer-events:none','z-index:99999','display:block'
    ].join(';');
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    // ── Three.js scene setup ──────────────────────────────────
    const renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: true, premultipliedAlpha: false
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.width, canvas.height);
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, canvas.width / canvas.height, 0.1, 200);
    camera.position.set(0, 0, 14);

    // Luce ambientale + direzionale per illuminazione 3D
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(5, 10, 8);
    scene.add(dirLight);
    const backLight = new THREE.DirectionalLight(0xffeedd, 0.4);
    backLight.position.set(-4, -3, -6);
    scene.add(backLight);

    // Costruisce le particelle 3D in base all'effetto
    const particles = buildEffect3D(fx, scene);

    const startTime = performance.now();
    let rafId;

    function animate(now) {
      const elapsed = now - startTime;
      const t = elapsed / DURATION;          // 0→1

      // Fade-out globale nell'ultimo 25%
      const globalOpacity = t > 0.75 ? (1 - t) / 0.25 : 1;
      renderer.domElement.style.opacity = globalOpacity;

      // Aggiorna ogni particella
      for (const p of particles) p.update(elapsed, t);

      renderer.render(scene, camera);

      if (elapsed < DURATION + 400) {
        rafId = requestAnimationFrame(animate);
      } else {
        cleanup();
      }
    }

    function cleanup() {
      cancelAnimationFrame(rafId);
      renderer.dispose();
      // Dispose geometrie e materiali
      scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
          else obj.material.dispose();
        }
      });
      canvas.remove();
    }

    rafId = requestAnimationFrame(animate);
    setTimeout(cleanup, DURATION + 500);
  }

  // ══════════════════════════════════════════════════════════
  //  BUILDER EFFETTI 3D
  // ══════════════════════════════════════════════════════════
  function buildEffect3D(fx, scene) {
    switch (fx) {
      case 'hearts':
      case 'kisses':
      case 'roses':     return makeHearts3D(scene, fx);
      case 'bubbles':   return makeBubbles3D(scene);
      case 'confetti':
      case 'celebration': return makeConfetti3D(scene);
      case 'fireworks': return makeFireworks3D(scene);
      case 'snow':      return makeSnow3D(scene);
      case 'stars':     return makeStars3D(scene);
      case 'butterflies': return makeButterflies3D(scene);
      default:          return makeConfetti3D(scene);
    }
  }

  /* ═══════════════════════════════════════════════════════════
     ❤️  CUORI 3D — geometria volumetrica con Lathe + cuore
  ═══════════════════════════════════════════════════════════ */
  function makeHearts3D(scene, fx) {
    const PALETTES = {
      hearts: [0xff2d55, 0xff6b8a, 0xe91e63, 0xff80ab, 0xc0392b, 0xff4081, 0xf06292, 0xff8a80],
      kisses: [0xad1457, 0xe91e63, 0xf06292, 0xf48fb1, 0xff80ab, 0xce93d8, 0xff4081],
      roses:  [0xe53935, 0xc62828, 0xff7043, 0xef5350, 0xe91e63, 0xff80ab, 0xffa000],
    };
    const colors = PALETTES[fx] || PALETTES.hearts;
    const COUNT  = 28;
    const vw = window.innerWidth, vh = window.innerHeight;
    const aspect = vw / vh;

    // Geometria cuore tramite Shape
    function makeHeartGeometry(size) {
      const shape = new THREE.Shape();
      const s = size;
      shape.moveTo(0, -s * 0.9);
      shape.bezierCurveTo(-s * 1.3, -s * 0.9, -s * 1.8,  s * 0.3, 0,  s * 1.0);
      shape.bezierCurveTo( s * 1.8,  s * 0.3,  s * 1.3, -s * 0.9, 0, -s * 0.9);
      const extrudeSettings = {
        depth: s * 0.55,
        bevelEnabled: true,
        bevelThickness: s * 0.18,
        bevelSize: s * 0.14,
        bevelSegments: 6,
      };
      return new THREE.ExtrudeGeometry(shape, extrudeSettings);
    }

    const particles = [];
    for (let i = 0; i < COUNT; i++) {
      const size  = 0.18 + Math.random() * 0.32;
      const color = colors[Math.floor(Math.random() * colors.length)];

      const mat = new THREE.MeshPhongMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.15,
        shininess: 120,
        specular: 0xffffff,
        transparent: true,
        opacity: 1,
      });

      const geo  = makeHeartGeometry(size);
      const mesh = new THREE.Mesh(geo, mat);

      // Centra la geometria
      geo.computeBoundingBox();
      const box = geo.boundingBox;
      const cx  = (box.max.x + box.min.x) / 2;
      const cy  = (box.max.y + box.min.y) / 2;
      const cz  = (box.max.z + box.min.z) / 2;
      mesh.position.set(-cx, -cy, -cz); // centra il mesh interno

      // Pivot group per posizionamento
      const group = new THREE.Group();
      group.add(mesh);

      // Posizione iniziale: sopra lo schermo
      const xRange = 14 * aspect;
      group.position.set(
        (Math.random() - 0.5) * xRange,
        9 + Math.random() * 8,   // sopra la telecamera
        (Math.random() - 0.5) * 4
      );
      group.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      const vy      = -(1.8 + Math.random() * 2.4);   // velocità caduta
      const vx      = (Math.random() - 0.5) * 0.6;
      const wobbleF = Math.random() * Math.PI * 2;
      const rotV    = new THREE.Vector3(
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.04,
        (Math.random() - 0.5) * 0.05,
      );
      const delay = i * 60;

      scene.add(group);

      particles.push({
        update(elapsed) {
          if (elapsed < delay) { group.visible = false; return; }
          group.visible = true;
          const dt = (elapsed - delay) / 1000;
          group.position.y += vy * 0.016;
          group.position.x += vx * 0.016 + Math.sin(wobbleF + elapsed * 0.002) * 0.015;
          group.rotation.x += rotV.x;
          group.rotation.y += rotV.y;
          group.rotation.z += rotV.z;
          // Fade alpha controllato dall'opacità renderer
          mat.opacity = Math.min(1, (elapsed - delay) / 300);
        }
      });
    }
    return particles;
  }

  /* ═══════════════════════════════════════════════════════════
     🫧  BOLLE 3D — sfere con shader trasparente + riflesso
  ═══════════════════════════════════════════════════════════ */
  function makeBubbles3D(scene) {
    const COUNT  = 20;
    const aspect = window.innerWidth / window.innerHeight;
    const particles = [];

    for (let i = 0; i < COUNT; i++) {
      const r = 0.25 + Math.random() * 0.65;

      // Materiale bolla: trasparente con fresnell simulato
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0xaaddff,
        transparent: true,
        opacity: 0.18,
        roughness: 0.0,
        metalness: 0.0,
        reflectivity: 1.0,
        transmission: 0.92,
        thickness: r * 0.5,
        ior: 1.33,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        side: THREE.FrontSide,
      });

      const geo   = new THREE.SphereGeometry(r, 32, 32);
      const mesh  = new THREE.Mesh(geo, mat);

      // Piccola sfera interna per riflesso luce (specchio)
      const innerMat = new THREE.MeshPhongMaterial({
        color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6,
        transparent: true, opacity: 0.5, shininess: 300,
      });
      const innerGeo  = new THREE.SphereGeometry(r * 0.22, 12, 12);
      const innerMesh = new THREE.Mesh(innerGeo, innerMat);
      innerMesh.position.set(-r * 0.35, r * 0.38, r * 0.55);

      const group = new THREE.Group();
      group.add(mesh);
      group.add(innerMesh);

      const xRange = 14 * aspect;
      group.position.set(
        (Math.random() - 0.5) * xRange,
        -10 - Math.random() * 6,  // parte sotto
        (Math.random() - 0.5) * 3
      );

      const vy     =  1.0 + Math.random() * 1.6;    // sale verso su
      const vx     = (Math.random() - 0.5) * 0.4;
      const wobble =  Math.random() * Math.PI * 2;
      const rotS   = (Math.random() - 0.5) * 0.012;
      const delay  = i * 100;

      scene.add(group);

      particles.push({
        update(elapsed) {
          if (elapsed < delay) { group.visible = false; return; }
          group.visible = true;
          group.position.y += vy * 0.016;
          group.position.x += vx * 0.016 + Math.sin(wobble + elapsed * 0.0015) * 0.012;
          group.rotation.y += rotS;
          mat.opacity = Math.min(0.22, ((elapsed - delay) / 500) * 0.22);
        }
      });
    }
    return particles;
  }

  /* ═══════════════════════════════════════════════════════════
     🎊  CORIANDOLI 3D — box sottili che ruotano mentre cadono
  ═══════════════════════════════════════════════════════════ */
  function makeConfetti3D(scene) {
    const COUNT  = 70;
    const COLORS = [0xff2d55, 0xff9500, 0xffcc00, 0x34c759, 0x007aff,
                    0xaf52de, 0xff3b30, 0x5ac8fa, 0xff6b9d, 0x00c7be];
    const aspect = window.innerWidth / window.innerHeight;
    const particles = [];

    for (let i = 0; i < COUNT; i++) {
      const isStrip = Math.random() < 0.3;
      const w  = isStrip ? 0.08 + Math.random() * 0.06 : 0.12 + Math.random() * 0.14;
      const h  = isStrip ? 0.5  + Math.random() * 0.4  : w * (0.4 + Math.random() * 0.6);
      const d  = 0.015 + Math.random() * 0.02;
      const col = COLORS[Math.floor(Math.random() * COLORS.length)];

      const mat = new THREE.MeshPhongMaterial({
        color: col, shininess: 80, transparent: true, opacity: 1,
        side: THREE.DoubleSide,
      });
      const geo   = new THREE.BoxGeometry(w, h, d);
      const mesh  = new THREE.Mesh(geo, mat);

      const xRange = 14 * aspect;
      mesh.position.set(
        (Math.random() - 0.5) * xRange,
        9 + Math.random() * 10,
        (Math.random() - 0.5) * 5
      );
      mesh.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      const vy   = -(1.5 + Math.random() * 3.0);
      const vx   = (Math.random() - 0.5) * 0.8;
      const rotV = new THREE.Vector3(
        (Math.random() - 0.5) * 0.06,
        (Math.random() - 0.5) * 0.06,
        (Math.random() - 0.5) * 0.10,
      );
      const delay = i * 28;

      scene.add(mesh);

      particles.push({
        update(elapsed) {
          if (elapsed < delay) { mesh.visible = false; return; }
          mesh.visible = true;
          mesh.position.y += vy * 0.016;
          mesh.position.x += (vx + Math.sin(elapsed * 0.003 + mesh.position.x) * 0.018) * 0.016 * 60;
          mesh.rotation.x  += rotV.x;
          mesh.rotation.y  += rotV.y;
          mesh.rotation.z  += rotV.z;
          mat.opacity = Math.min(1, (elapsed - delay) / 200);
        }
      });
    }
    return particles;
  }

  /* ═══════════════════════════════════════════════════════════
     🎆  FUOCHI D'ARTIFICIO 3D — razzi + esplosioni sfere
  ═══════════════════════════════════════════════════════════ */
  function makeFireworks3D(scene) {
    const COLORS   = [0xff2d55, 0xff9500, 0xffcc00, 0x34c759,
                      0x007aff, 0xaf52de, 0x5ac8fa, 0xffffff];
    const aspect   = window.innerWidth / window.innerHeight;
    const rockets  = [];
    const sparks   = [];
    const launchTimes = [100, 350, 600, 900, 1200, 1450, 1700, 1950];

    launchTimes.forEach(t => {
      const col  = COLORS[Math.floor(Math.random() * COLORS.length)];
      const xr   = 14 * aspect;
      rockets.push({
        x: (Math.random() - 0.5) * xr * 0.8,
        y: -8,
        ty: 1 + Math.random() * 5,
        color: col,
        speed: 0.18 + Math.random() * 0.12,
        exploded: false,
        launchAt: t,
        trail: [],
        mesh: null,
      });
    });

    // Crea mesh razzo
    rockets.forEach(r => {
      const mat  = new THREE.MeshPhongMaterial({ color: r.color, emissive: r.color, emissiveIntensity: 0.9 });
      const geo  = new THREE.SphereGeometry(0.09, 8, 8);
      r.mesh = new THREE.Mesh(geo, mat);
      r.mesh.position.set(r.x, r.y, 0);
      scene.add(r.mesh);
    });

    function doExplode(r) {
      r.exploded = true;
      r.mesh.visible = false;
      const count = 55 + Math.floor(Math.random() * 35);
      for (let i = 0; i < count; i++) {
        const angle  = (i / count) * Math.PI * 2;
        const elev   = (Math.random() - 0.5) * Math.PI;
        const speed  = 0.06 + Math.random() * 0.10;
        const size   = 0.05 + Math.random() * 0.07;
        const mat    = new THREE.MeshPhongMaterial({
          color: r.color, emissive: r.color,
          emissiveIntensity: 1.0, transparent: true, opacity: 1,
        });
        const geo  = new THREE.SphereGeometry(size, 6, 6);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(r.x, r.ty, 0);
        scene.add(mesh);
        sparks.push({
          mesh, mat,
          vx: Math.cos(angle) * Math.cos(elev) * speed,
          vy: Math.sin(elev) * speed + 0.04,
          vz: Math.sin(angle) * Math.cos(elev) * speed * 0.4,
          gravity: -0.0018,
          life: 1.0,
          decay: 0.012 + Math.random() * 0.010,
          born: performance.now(),
        });
      }
    }

    const particles = [{
      update(elapsed) {
        rockets.forEach(r => {
          if (elapsed < r.launchAt || r.exploded) return;
          r.y += r.speed;
          r.mesh.position.y = r.y;
          if (r.y >= r.ty) doExplode(r);
        });

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.mesh.position.x += s.vx;
          s.mesh.position.y += s.vy;
          s.mesh.position.z += s.vz;
          s.vy += s.gravity;
          s.vx *= 0.97;
          s.vy *= 0.97;
          s.life -= s.decay;
          s.mat.opacity = Math.max(0, s.life);
          if (s.life <= 0) {
            scene.remove(s.mesh);
            s.mesh.geometry.dispose();
            s.mat.dispose();
            sparks.splice(i, 1);
          }
        }
      }
    }];
    return particles;
  }

  /* ═══════════════════════════════════════════════════════════
     ❄️  NEVE 3D — sfere ghiaccio con riflesso
  ═══════════════════════════════════════════════════════════ */
  function makeSnow3D(scene) {
    const COUNT  = 50;
    const aspect = window.innerWidth / window.innerHeight;
    const particles = [];

    for (let i = 0; i < COUNT; i++) {
      const r   = 0.06 + Math.random() * 0.18;
      const mat = new THREE.MeshPhongMaterial({
        color: 0xddeeff, emissive: 0x88aacc, emissiveIntensity: 0.3,
        transparent: true, opacity: 0, shininess: 200, specular: 0xffffff,
      });
      const geo  = new THREE.SphereGeometry(r, 10, 10);
      const mesh = new THREE.Mesh(geo, mat);

      const xRange = 14 * aspect;
      mesh.position.set(
        (Math.random() - 0.5) * xRange,
        9 + Math.random() * 8,
        (Math.random() - 0.5) * 4
      );

      const vy    = -(0.6 + Math.random() * 1.4);
      const vx    = (Math.random() - 0.5) * 0.25;
      const wobble= Math.random() * Math.PI * 2;
      const delay = i * 45;
      scene.add(mesh);

      particles.push({
        update(elapsed) {
          if (elapsed < delay) { mesh.visible = false; return; }
          mesh.visible = true;
          mesh.position.y += vy * 0.016;
          mesh.position.x += vx * 0.016 + Math.sin(wobble + elapsed * 0.0012) * 0.008;
          mat.opacity = Math.min(0.85, (elapsed - delay) / 400 * 0.85);
        }
      });
    }
    return particles;
  }

  /* ═══════════════════════════════════════════════════════════
     ⭐  STELLE 3D — geometria star con glow emissivo
  ═══════════════════════════════════════════════════════════ */
  function makeStars3D(scene) {
    const COUNT  = 28;
    const COLORS = [0xffcc00, 0xffd700, 0xfff176, 0xffee58, 0xffe082, 0xffffff];
    const aspect = window.innerWidth / window.innerHeight;
    const particles = [];

    function makeStarGeo(outerR, innerR, points, depth) {
      const shape = new THREE.Shape();
      for (let i = 0; i < points * 2; i++) {
        const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        i === 0
          ? shape.moveTo(Math.cos(angle) * r, Math.sin(angle) * r)
          : shape.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      shape.closePath();
      return new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: outerR * 0.05, bevelSegments: 3,
      });
    }

    for (let i = 0; i < COUNT; i++) {
      const size  = 0.12 + Math.random() * 0.22;
      const col   = COLORS[Math.floor(Math.random() * COLORS.length)];
      const mat   = new THREE.MeshPhongMaterial({
        color: col, emissive: col, emissiveIntensity: 0.4,
        shininess: 150, specular: 0xffffff, transparent: true, opacity: 1,
      });
      const geo  = makeStarGeo(size, size * 0.42, 5, size * 0.3);
      geo.computeBoundingBox();
      const box  = geo.boundingBox;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        -(box.max.x + box.min.x) / 2,
        -(box.max.y + box.min.y) / 2,
        -(box.max.z + box.min.z) / 2
      );
      const group = new THREE.Group();
      group.add(mesh);

      const xRange = 14 * aspect;
      group.position.set(
        (Math.random() - 0.5) * xRange,
        9 + Math.random() * 8,
        (Math.random() - 0.5) * 4
      );
      group.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      const vy   = -(1.2 + Math.random() * 2.0);
      const vx   = (Math.random() - 0.5) * 0.5;
      const rotV = new THREE.Vector3(
        (Math.random() - 0.5) * 0.045,
        (Math.random() - 0.5) * 0.045,
        (Math.random() - 0.5) * 0.06
      );
      const delay = i * 65;
      scene.add(group);

      particles.push({
        update(elapsed) {
          if (elapsed < delay) { group.visible = false; return; }
          group.visible = true;
          group.position.y += vy * 0.016;
          group.position.x += vx * 0.016;
          group.rotation.x += rotV.x;
          group.rotation.y += rotV.y;
          group.rotation.z += rotV.z;
          mat.emissiveIntensity = 0.4 + Math.sin(elapsed * 0.006) * 0.25;
          mat.opacity = Math.min(1, (elapsed - delay) / 250);
        }
      });
    }
    return particles;
  }

  /* ═══════════════════════════════════════════════════════════
     🦋  FARFALLE 3D — due piani che aprono/chiudono le ali
  ═══════════════════════════════════════════════════════════ */
  function makeButterflies3D(scene) {
    const COUNT  = 14;
    const PAIRS  = [
      [0xff80ab, 0xf48fb1], [0xce93d8, 0xab47bc],
      [0x80cbc4, 0x26a69a], [0xffcc80, 0xffa726],
      [0x90caf9, 0x42a5f5], [0xa5d6a7, 0x66bb6a],
    ];
    const aspect = window.innerWidth / window.innerHeight;
    const particles = [];

    for (let i = 0; i < COUNT; i++) {
      const [c1, c2] = PAIRS[Math.floor(Math.random() * PAIRS.length)];

      // Ala sinistra e destra — piani con forma custom
      function makeWing(side) {
        const shape = new THREE.Shape();
        const s = side === 'L' ? -1 : 1;
        shape.moveTo(0, 0);
        shape.bezierCurveTo(s*0.3, 0.5, s*0.9, 0.4, s*0.85, 0);
        shape.bezierCurveTo(s*0.8, -0.35, s*0.3, -0.3, 0, 0);
        const geo = new THREE.ShapeGeometry(shape, 12);
        const mat = new THREE.MeshPhongMaterial({
          color: c1, emissive: c1, emissiveIntensity: 0.2,
          transparent: true, opacity: 0.85, side: THREE.DoubleSide, shininess: 60,
        });
        return { geo, mat, mesh: new THREE.Mesh(geo, mat) };
      }

      const wL = makeWing('L');
      const wR = makeWing('R');
      // Nervatura centrale (corpo)
      const bodyMat = new THREE.MeshPhongMaterial({ color: c2, shininess: 80 });
      const bodyGeo = new THREE.CylinderGeometry(0.025, 0.015, 0.7, 8);
      const body    = new THREE.Mesh(bodyGeo, bodyMat);
      body.rotation.z = Math.PI / 2;

      const group = new THREE.Group();
      group.add(wL.mesh, wR.mesh, body);

      const xRange  = 14 * aspect;
      const fromLeft= Math.random() > 0.5;
      group.position.set(
        fromLeft ? -xRange / 2 - 2 : xRange / 2 + 2,
        (Math.random() - 0.3) * 8,
        (Math.random() - 0.5) * 3
      );
      group.rotation.set(
        (Math.random() - 0.5) * 0.4,
        fromLeft ? 0 : Math.PI,
        (Math.random() - 0.5) * 0.3
      );

      const vx    = (fromLeft ? 1 : -1) * (0.8 + Math.random() * 1.2);
      const vy    = (Math.random() - 0.5) * 0.5;
      const wobble= Math.random() * Math.PI * 2;
      const delay = i * 130;

      scene.add(group);

      particles.push({
        update(elapsed) {
          if (elapsed < delay) { group.visible = false; return; }
          group.visible = true;
          group.position.x += vx * 0.016;
          group.position.y += vy * 0.016 + Math.sin(wobble + elapsed * 0.004) * 0.012;
          // Apertura/chiusura ali (scaleX da 0 a 1)
          const wingOpen = Math.abs(Math.sin(elapsed * 0.007 + wobble));
          wL.mesh.scale.x = -wingOpen;
          wR.mesh.scale.x =  wingOpen;
          wL.mat.opacity = wR.mat.opacity = Math.min(0.88, (elapsed - delay) / 400 * 0.88);
        }
      });
    }
    return particles;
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
