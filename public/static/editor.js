/* ═══════════════════════════════════════════════════════════
   QR EXPERIENCE CREATOR — EDITOR (PARTE 1/2)
   Touch-first, drag & drop, transform handles
   ═══════════════════════════════════════════════════════════ */
(function() {
'use strict';

/* ══════════════════════════════════════════════════════════
   STATO GLOBALE
══════════════════════════════════════════════════════════ */
const STATE = {
  pages: [createPage(1)],
  currentPage: 0,
  selectedElement: null,
  isDragging: false,
  isResizing: false,
  isRotating: false,
  drag: { startX:0, startY:0, elStartX:0, elStartY:0 },
  resize: { startX:0, startY:0, startScale:1, handle:'br' },
  rotate: { centerX:0, centerY:0, startAngle:0, elStartAngle:0 },
  history: [],
  token: window.QR_TOKEN || '',
  qrId:  window.QR_ID   || '',
};

const CANVAS_W = 320;
const CANVAS_H = 568;

/* ══════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════ */
function uid() { return 'el-' + Date.now() + '-' + Math.random().toString(36).slice(2,6); }

function createPage(num) {
  return {
    id: 'page-' + num,
    background: { type: 'gradient', value: 'linear-gradient(135deg,#667eea,#764ba2)' },
    transitionEffect: 'slide',
    elements: [],
  };
}

function getPage() { return STATE.pages[STATE.currentPage]; }

function getElement(id) {
  return getPage().elements.find(e => e.id === id);
}

function saveHistory() {
  STATE.history.push(JSON.stringify(STATE.pages));
  if (STATE.history.length > 30) STATE.history.shift();
}

/* ══════════════════════════════════════════════════════════
   RENDER PRINCIPALE
══════════════════════════════════════════════════════════ */
function render() {
  renderLayout();
  renderPageTabs();
  renderCanvas();
}

function renderLayout() {
  if (document.getElementById('editor-layout')) return; // già renderizzato

  document.body.innerHTML = `
  <div id="editor-layout">

    <!-- TOP BAR -->
    <div id="top-bar">
      <div class="logo">✨ QR Creator</div>
      <div class="top-actions">
        <button class="btn-save" id="btn-save" onclick="window.EditorAPI.save()">
          <i class="fas fa-save"></i> Salva
        </button>
        <button class="btn-publish" id="btn-publish" onclick="window.EditorAPI.publish()">
          <i class="fas fa-rocket"></i> Genera
        </button>
      </div>
    </div>

    <!-- PAGE TABS -->
    <div id="page-tabs">
      <div id="tabs-list"></div>
      <button class="btn-add-page" id="btn-add-page" onclick="window.EditorAPI.addPage()" title="Aggiungi pagina">+</button>
    </div>

    <!-- MAIN -->
    <div id="main-area">

      <!-- CANVAS -->
      <div id="canvas-container">
        <div id="phone-frame-wrapper">
          <div id="phone-frame">
            <div id="phone-notch"></div>
            <div id="canvas">
              <div id="canvas-bg"></div>
              <div id="elements-layer"></div>
            </div>
          </div>
          <!-- Handles layer: FUORI dal phone-frame (overflow:visible) -->
          <div id="handles-layer"></div>
        </div>
      </div>

      <!-- TOOLBAR -->
      <div id="toolbar">
        <button class="tool-btn" onclick="window.EditorAPI.openBgPanel()" title="Sfondo">
          <i class="fas fa-paint-brush"></i><span>Sfondo</span>
        </button>
        <div class="tool-divider"></div>
        <button class="tool-btn" onclick="window.EditorAPI.addText()" title="Testo">
          <i class="fas fa-font"></i><span>Testo</span>
        </button>
        <button class="tool-btn" onclick="window.EditorAPI.triggerImageUpload()" title="Immagine">
          <i class="fas fa-image"></i><span>Foto</span>
        </button>
        <button class="tool-btn" onclick="window.EditorAPI.addButton()" title="Bottone">
          <i class="fas fa-hand-pointer"></i><span>Btn</span>
        </button>
        <button class="tool-btn" onclick="window.EditorAPI.openStickerPanel()" title="Sticker">
          <i class="fas fa-smile"></i><span>Sticker</span>
        </button>
        <div class="tool-divider"></div>
        <button class="tool-btn" onclick="window.EditorAPI.undo()" title="Annulla">
          <i class="fas fa-undo"></i><span>Annulla</span>
        </button>
        <button class="tool-btn" onclick="window.EditorAPI.preview()" title="Anteprima">
          <i class="fas fa-eye"></i><span>Preview</span>
        </button>
      </div>

    </div><!-- /main-area -->

    <!-- PROPERTIES PANEL -->
    <div id="props-panel">
      <div id="props-panel-drag-handle"></div>
      <div id="props-panel-content"></div>
    </div>

    <!-- TOAST -->
    <div id="toast"></div>

    <!-- MODAL -->
    <div id="modal-overlay" onclick="window.EditorAPI.closeModal()">
      <div id="modal-box" onclick="e=>e.stopPropagation()">
        <div id="modal-content"></div>
      </div>
    </div>

    <!-- PREVIEW MODAL -->
    <div id="preview-modal">
      <div id="preview-phone">
        <iframe id="preview-iframe" sandbox="allow-scripts allow-same-origin"></iframe>
      </div>
      <button class="preview-close-btn" onclick="window.EditorAPI.closePreview()">
        ✕ Chiudi anteprima
      </button>
    </div>

    <!-- PUBLISH OVERLAY -->
    <div id="publish-overlay">
      <div id="publish-content" style="text-align:center;padding:32px;max-width:360px;">
        <div style="font-size:80px;margin-bottom:16px;">🎉</div>
        <h2 style="color:white;font-size:24px;font-weight:700;margin-bottom:8px;">Esperienza Creata!</h2>
        <p style="color:#a0a0c0;margin-bottom:24px;" id="publish-subtitle">Il tuo QR punta ora a questa esperienza!</p>
        <div style="background:rgba(255,255,255,0.1);border-radius:16px;padding:16px;margin-bottom:20px;">
          <p style="color:#ccc;font-size:11px;margin-bottom:6px;">URL Esperienza:</p>
          <a id="publish-url" href="#" target="_blank" style="color:#a855f7;word-break:break-all;font-size:13px;font-weight:600;"></a>
        </div>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button onclick="window.EditorAPI.copyPublishUrl()" style="background:#a855f7;color:white;border:none;padding:12px 24px;border-radius:50px;font-size:14px;font-weight:700;cursor:pointer;">
            <i class="fas fa-copy"></i> Copia Link
          </button>
          <button onclick="window.EditorAPI.closePublish()" style="background:#333;color:#ccc;border:none;padding:12px 24px;border-radius:50px;font-size:14px;font-weight:600;cursor:pointer;">
            Continua a Editare
          </button>
        </div>
      </div>
    </div>

    <!-- Hidden input per upload immagini -->
    <input type="file" id="image-upload-input" accept="image/*" style="display:none">
  </div>
  `;

  // Chiudi props panel cliccando sul canvas
  document.getElementById('canvas').addEventListener('click', (e) => {
    if (e.target === document.getElementById('canvas') ||
        e.target === document.getElementById('canvas-bg') ||
        e.target === document.getElementById('elements-layer')) {
      deselect();
    }
  });

  // Upload immagine
  document.getElementById('image-upload-input').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      addElement('image', { src: ev.target.result, width: 160, height: 160 });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });

  // Drag handle props panel
  setupPropsPanelDrag();
}

/* ══════════════════════════════════════════════════════════
   PAGE TABS
══════════════════════════════════════════════════════════ */
function renderPageTabs() {
  const list = document.getElementById('tabs-list');
  if (!list) return;
  list.innerHTML = '';
  list.style.cssText = 'display:flex;gap:6px;align-items:center;';

  STATE.pages.forEach((page, i) => {
    const tab = document.createElement('button');
    tab.className = 'page-tab' + (i === STATE.currentPage ? ' active' : '');
    const icons = ['❶','❷','❸'];
    tab.textContent = icons[i] + ' Pag. ' + (i+1);
    tab.onclick = () => switchPage(i);
    list.appendChild(tab);
  });

  const addBtn = document.getElementById('btn-add-page');
  if (addBtn) addBtn.disabled = STATE.pages.length >= 3;
}

function switchPage(idx) {
  deselect();
  STATE.currentPage = idx;
  renderPageTabs();
  renderCanvas();
}

/* ══════════════════════════════════════════════════════════
   CANVAS
══════════════════════════════════════════════════════════ */
function renderCanvas() {
  const page = getPage();

  // Background
  const bgEl = document.getElementById('canvas-bg');
  if (bgEl) applyBackground(bgEl, page.background);

  // Elementi
  const layer = document.getElementById('elements-layer');
  if (!layer) return;
  layer.innerHTML = '';
  clearHandlesLayer();

  page.elements.forEach(el => {
    const node = buildEditorElement(el);
    layer.appendChild(node);
  });

  // Se c'era un elemento selezionato, ri-disegna gli handles
  if (STATE.selectedElement) {
    const el = getElement(STATE.selectedElement);
    if (el) requestAnimationFrame(() => addSelectionHandles(el));
  }
}

function applyBackground(el, bg) {
  if (!bg) { el.style.background = '#667eea'; return; }
  if (bg.type === 'color')    el.style.background = bg.value;
  if (bg.type === 'gradient') el.style.background = bg.value;
  if (bg.type === 'image') {
    el.style.backgroundImage = `url('${bg.value}')`;
    el.style.backgroundSize = 'cover';
    el.style.backgroundPosition = 'center';
  }
}

/* ══════════════════════════════════════════════════════════
   BUILD EDITOR ELEMENT
══════════════════════════════════════════════════════════ */
function buildEditorElement(el) {
  const wrapper = document.createElement('div');
  wrapper.className = 'canvas-element';   // mai più .selected qui
  wrapper.id = 'cel-' + el.id;
  wrapper.dataset.id = el.id;
  wrapper.style.cssText = `
    left: ${el.x}px;
    top:  ${el.y}px;
    transform: rotate(${el.rotation || 0}deg) scale(${el.scale || 1});
    transform-origin: center center;
    z-index: ${el.zIndex || 1};
  `;

  const inner = document.createElement('div');
  inner.className = 'element-content';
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
    inner.appendChild(t);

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
    `;
    inner.appendChild(img);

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
      pointer-events: none;
    `;
    inner.appendChild(btn);

  } else if (el.type === 'sticker') {
    const s = document.createElement('div');
    s.className = 'el-sticker';
    s.textContent = p.emoji || '❤️';
    s.style.fontSize = (p.size || 48) + 'px';
    inner.appendChild(s);
  }

  wrapper.appendChild(inner);

  // (handles gestiti separatamente in #handles-layer)

  // Touch/mouse events per drag
  setupDragEvents(wrapper, el.id);

  return wrapper;
}

/* ══════════════════════════════════════════════════════════
   HANDLES LAYER — posizionati in coordinate phone-frame
   fuori dal canvas (overflow:visible) → sempre visibili
══════════════════════════════════════════════════════════ */

function clearHandlesLayer() {
  const layer = document.getElementById('handles-layer');
  if (layer) layer.innerHTML = '';
}

function addSelectionHandles(el) {
  clearHandlesLayer();
  const layer = document.getElementById('handles-layer');
  if (!layer) return;

  const node = document.getElementById('cel-' + el.id);
  if (!node) return;

  // Calcola bounding box dell'elemento in coordinate phone-frame
  const frameRect  = document.getElementById('phone-frame').getBoundingClientRect();
  const nodeRect   = node.getBoundingClientRect();

  const x = nodeRect.left - frameRect.left;
  const y = nodeRect.top  - frameRect.top;
  const w = nodeRect.width;
  const h = nodeRect.height;
  const MARGIN = 8;   // gap tra elemento e rettangolo selezione

  // ── Rettangolo tratteggiato ───────────────────────────────
  const box = document.createElement('div');
  box.className = 'selection-box';
  box.id = 'selection-box';
  box.style.cssText = `
    left:   ${x - MARGIN}px;
    top:    ${y - MARGIN}px;
    width:  ${w + MARGIN*2}px;
    height: ${h + MARGIN*2}px;
  `;
  layer.appendChild(box);

  const HS = 14; // metà handle (28/2)
  const cx = x + w/2;    // centro X
  const cy = y + h/2;    // centro Y
  const lx = x - MARGIN; // bordo sinistro box
  const rx = x + w + MARGIN; // bordo destro box
  const ty = y - MARGIN; // bordo top box
  const by = y + h + MARGIN; // bordo bottom box

  // ── Badge tipo (sopra-sinistra) ───────────────────────────
  const typeIcons = { text:'✍ Testo', image:'🖼 Foto', button:'👆 Bottone', sticker:'😊 Sticker' };
  const badge = document.createElement('div');
  badge.className = 'el-type-badge';
  badge.textContent = typeIcons[el.type] || el.type;
  badge.style.cssText = `left:${lx}px; top:${ty - 22}px;`;
  layer.appendChild(badge);

  // ── Ruota (sopra centro) ──────────────────────────────────
  const rH = makeExtHandle('handle-rotate', '↻', 'rotate', el.id);
  rH.style.cssText = `left:${cx - HS}px; top:${ty - 44}px;`;
  layer.appendChild(rH);

  // ── Scala angoli ─────────────────────────────────────────
  const corners = [
    { cls:'handle-tl', symbol:'⤡', x: lx - HS, y: ty - HS, action:'scale-tl' },
    { cls:'handle-tr', symbol:'⤢', x: rx - HS, y: ty - HS, action:'scale-tr' },
    { cls:'handle-bl', symbol:'⤢', x: lx - HS, y: by - HS, action:'scale-bl' },
    { cls:'handle-br', symbol:'⤡', x: rx - HS, y: by - HS, action:'scale-br' },
  ];
  corners.forEach(({ cls, symbol, x: hx, y: hy, action }) => {
    const h = makeExtHandle(cls, symbol, action, el.id);
    h.style.cssText = `left:${hx}px; top:${hy}px;`;
    layer.appendChild(h);
  });

  // ── Action bar: elimina + props (sopra-destra) ────────────
  const bar = document.createElement('div');
  bar.className = 'handle-action-bar';
  // posiziona la barra: allineata al bordo destro del box, sopra
  bar.style.cssText = `right:${frameRect.width - rx + HS}px; top:${ty - 44}px;`;
  // Nota: usiamo right perché il layer è relativo al wrapper
  // Ricalcoliamo in termini di left
  const barLeft = rx - HS - 5 - 28 - 5 - 28; // 2 bottoni + gap
  bar.style.cssText = `left:${rx - HS*2 - 8}px; top:${ty - 44}px;`;

  const dH = makeExtHandle('handle-delete', '✕', 'delete', el.id);
  dH.style.position = 'static';
  const pH = makeExtHandle('handle-props', '⚙', 'props', el.id);
  pH.style.position = 'static';

  bar.appendChild(dH);
  bar.appendChild(pH);
  layer.appendChild(bar);
}

function makeExtHandle(className, text, action, elId) {
  const h = document.createElement('div');
  h.className = 'handle ' + className;
  h.textContent = text;
  h.dataset.action = action;
  h.dataset.elId = elId;

  const onStart = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (action === 'delete') { deleteElement(elId); return; }
    if (action === 'props')  { openPropsPanel(elId); return; }
    if (action === 'rotate') { startRotate(e, elId); return; }
    if (action.startsWith('scale')) { startScale(e, elId, action); return; }
  };

  h.addEventListener('mousedown',  onStart, { passive: false });
  h.addEventListener('touchstart', onStart, { passive: false });
  return h;
}

// Aggiorna posizione handles dopo drag/scale/rotate (senza ricostruirli)
function updateHandlesPosition(elId) {
  const el = getElement(elId);
  if (!el || STATE.selectedElement !== elId) return;
  // Ricostruisce gli handles con le nuove coordinate
  addSelectionHandles(el);
}

/* ══════════════════════════════════════════════════════════
   DRAG EVENTS (touch + mouse)
══════════════════════════════════════════════════════════ */
function setupDragEvents(wrapper, id) {
  let hasMoved = false;
  let startPt = null;

  const onStart = (e) => {
    // Ignora se è un handle
    if (e.target.closest('.handle') || e.target.closest('.handle-action-bar')) return;

    e.preventDefault();
    e.stopPropagation();
    hasMoved = false;
    startPt = getPoint(e);

    const el = getElement(id);
    if (!el) return;

    STATE.isDragging = true;
    STATE.drag.startX   = startPt.x;
    STATE.drag.startY   = startPt.y;
    STATE.drag.elStartX = el.x;
    STATE.drag.elStartY = el.y;
    STATE.drag.id = id;

    // Seleziona (mostra handles) ma NON apre il pannello
    selectElement(id);
    saveHistory();
  };

  const onMoveLocal = (e) => {
    if (!STATE.isDragging || STATE.drag.id !== id) return;
    if (!startPt) return;
    const pt = getPoint(e);
    if (Math.abs(pt.x - startPt.x) > 3 || Math.abs(pt.y - startPt.y) > 3) {
      hasMoved = true;
    }
  };

  wrapper.addEventListener('mousedown',  onStart, { passive: false });
  wrapper.addEventListener('touchstart', onStart, { passive: false });
  wrapper.addEventListener('mousemove',  onMoveLocal, { passive: true });
  wrapper.addEventListener('touchmove',  onMoveLocal, { passive: true });
}

/* ══════════════════════════════════════════════════════════
   GLOBAL MOVE/UP HANDLERS
══════════════════════════════════════════════════════════ */
function setupGlobalEvents() {
  const canvas = document.getElementById('canvas');

  const onMove = (e) => {
    if (!STATE.isDragging && !STATE.isResizing && !STATE.isRotating) return;
    e.preventDefault();
    const pt = getPoint(e);

    if (STATE.isDragging && STATE.drag.id) {
      const el = getElement(STATE.drag.id);
      if (!el) return;
      const dx = pt.x - STATE.drag.startX;
      const dy = pt.y - STATE.drag.startY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        el.x = clamp(STATE.drag.elStartX + dx, -50, CANVAS_W - 20);
        el.y = clamp(STATE.drag.elStartY + dy, -20, CANVAS_H - 20);
        const node = document.getElementById('cel-' + el.id);
        if (node) {
          node.style.left = el.x + 'px';
          node.style.top  = el.y + 'px';
        }
        updateHandlesPosition(STATE.drag.id);
      }
    }

    if (STATE.isResizing && STATE.resize.id) {
      const el = getElement(STATE.resize.id);
      if (!el) return;
      const cx = STATE.resize.centerX;
      const cy = STATE.resize.centerY;
      const dist = Math.hypot(pt.x - cx, pt.y - cy);
      const startDist = STATE.resize.startDist;
      const newScale = clamp(STATE.resize.startScale * (dist / startDist), 0.2, 5);
      el.scale = newScale;
      const node = document.getElementById('cel-' + el.id);
      if (node) {
        node.style.transform = `rotate(${el.rotation || 0}deg) scale(${newScale})`;
      }
      updateHandlesPosition(STATE.resize.id);
    }

    if (STATE.isRotating && STATE.rotate.id) {
      const el = getElement(STATE.rotate.id);
      if (!el) return;
      const cx = STATE.rotate.centerX;
      const cy = STATE.rotate.centerY;
      const angle = Math.atan2(pt.y - cy, pt.x - cx) * 180 / Math.PI;
      const delta = angle - STATE.rotate.startAngle;
      el.rotation = (STATE.rotate.elStartAngle + delta + 360) % 360;
      const node = document.getElementById('cel-' + el.id);
      if (node) {
        node.style.transform = `rotate(${el.rotation}deg) scale(${el.scale || 1})`;
      }
      updateHandlesPosition(STATE.rotate.id);
    }
  };

  const onEnd = () => {
    const activeId = STATE.drag.id || STATE.resize.id || STATE.rotate.id;
    STATE.isDragging  = false;
    STATE.isResizing  = false;
    STATE.isRotating  = false;
    STATE.drag.id     = null;
    STATE.resize.id   = null;
    STATE.rotate.id   = null;
    // Aggiorna handles finali dopo rilascio
    if (activeId) updateHandlesPosition(activeId);
  };

  document.addEventListener('mousemove', onMove, { passive: false });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('mouseup',   onEnd);
  document.addEventListener('touchend',  onEnd);
}

/* ══════════════════════════════════════════════════════════
   SCALE / ROTATE START
══════════════════════════════════════════════════════════ */
function startScale(e, id, handle) {
  e.preventDefault();
  const el = getElement(id);
  if (!el) return;

  const node = document.getElementById('cel-' + id);
  const rect = node.getBoundingClientRect();
  const canvas = document.getElementById('canvas').getBoundingClientRect();

  STATE.isResizing = true;
  STATE.resize.id = id;
  STATE.resize.centerX = rect.left + rect.width/2 - canvas.left;
  STATE.resize.centerY = rect.top  + rect.height/2 - canvas.top;

  const pt = getPoint(e);
  const adjustedPt = { x: pt.x - canvas.left, y: pt.y - canvas.top };
  STATE.resize.startDist  = Math.hypot(adjustedPt.x - STATE.resize.centerX, adjustedPt.y - STATE.resize.centerY) || 1;
  STATE.resize.startScale = el.scale || 1;
  saveHistory();
}

function startRotate(e, id) {
  e.preventDefault();
  const el = getElement(id);
  if (!el) return;

  const node = document.getElementById('cel-' + id);
  const rect = node.getBoundingClientRect();
  const canvas = document.getElementById('canvas').getBoundingClientRect();

  STATE.isRotating = true;
  STATE.rotate.id = id;
  STATE.rotate.centerX = rect.left + rect.width/2 - canvas.left;
  STATE.rotate.centerY = rect.top  + rect.height/2 - canvas.top;

  const pt = getPoint(e);
  const adjustedPt = { x: pt.x - canvas.left, y: pt.y - canvas.top };
  STATE.rotate.startAngle    = Math.atan2(adjustedPt.y - STATE.rotate.centerY, adjustedPt.x - STATE.rotate.centerX) * 180 / Math.PI;
  STATE.rotate.elStartAngle  = el.rotation || 0;
  saveHistory();
}

/* ══════════════════════════════════════════════════════════
   SELEZIONE ELEMENTO
══════════════════════════════════════════════════════════ */
function selectElement(id) {
  const wasAlreadySelected = STATE.selectedElement === id;
  STATE.selectedElement = id;

  // Rimuovi .selected da tutti
  document.querySelectorAll('.canvas-element').forEach(n => n.classList.remove('selected'));
  const node = document.getElementById('cel-' + id);
  if (node) node.classList.add('selected');

  // Disegna handles nel layer esterno
  const el = getElement(id);
  if (el) {
    // Piccolo delay per attendere il reflow del DOM dopo eventuali trasformazioni
    requestAnimationFrame(() => addSelectionHandles(el));
  }

  // Chiude il pannello se cambia elemento
  if (!wasAlreadySelected) closePropsPanel();
}

function deselect() {
  STATE.selectedElement = null;
  document.querySelectorAll('.canvas-element').forEach(n => n.classList.remove('selected'));
  clearHandlesLayer();
  closePropsPanel();
}

/* ══════════════════════════════════════════════════════════
   ADD ELEMENTS
══════════════════════════════════════════════════════════ */
function addElement(type, propsOverride = {}) {
  saveHistory();
  const page = getPage();
  const id = uid();

  const defaults = {
    text:    { text: 'Testo', fontSize: 24, color: '#ffffff', fontFamily: 'Poppins', bold: true, animation: 'fadeIn' },
    image:   { src: '', width: 160, height: 160, radius: 12, shadow: true, animation: 'fadeIn' },
    button:  { label: 'Clicca qui!', bgColor: 'rgba(255,255,255,0.25)', textColor: '#ffffff', borderColor: 'rgba(255,255,255,0.5)', fontSize: 15, pill: true, action: 'navigate', targetPage: 1, effect: 'hearts', sound: 'romantic', animation: 'fadeIn' },
    sticker: { emoji: '❤️', size: 56, animation: 'bounceIn' },
  };

  const el = {
    id,
    type,
    x: Math.floor(CANVAS_W/2 - 60),
    y: Math.floor(CANVAS_H/2 - 40),
    rotation: 0,
    scale: 1,
    zIndex: page.elements.length + 1,
    props: { ...defaults[type], ...propsOverride },
  };

  page.elements.push(el);

  const layer = document.getElementById('elements-layer');
  if (layer) {
    const node = buildEditorElement(el);
    layer.appendChild(node);
  }

  selectElement(id);
}

function deleteElement(id) {
  saveHistory();
  const page = getPage();
  page.elements = page.elements.filter(e => e.id !== id);
  deselect();
  renderCanvas();
  showToast('Elemento eliminato', 'success');
}

/* ══════════════════════════════════════════════════════════
   PROPS PANEL
══════════════════════════════════════════════════════════ */
function openPropsPanel(id) {
  const el = getElement(id);
  if (!el) return;

  const panel = document.getElementById('props-panel');
  const content = document.getElementById('props-panel-content');
  if (!panel || !content) return;

  content.innerHTML = buildPropsHTML(el);
  panel.classList.add('open');
  bindPropsEvents(el);
}

function closePropsPanel() {
  const panel = document.getElementById('props-panel');
  if (panel) panel.classList.remove('open');
}

function setupPropsPanelDrag() {
  const handle = document.getElementById('props-panel-drag-handle');
  if (!handle) return;
  let startY, startT;
  const panel = document.getElementById('props-panel');
  const onStart = (e) => {
    startY = getPoint(e).y;
    startT = panel.getBoundingClientRect().top;
  };
  handle.addEventListener('mousedown', onStart);
  handle.addEventListener('touchstart', onStart, { passive: true });
}

function buildPropsHTML(el) {
  const p = el.props;
  if (el.type === 'text')    return buildTextProps(el, p);
  if (el.type === 'image')   return buildImageProps(el, p);
  if (el.type === 'button')  return buildButtonProps(el, p);
  if (el.type === 'sticker') return buildStickerProps(el, p);
  return '';
}

/* ─── TEXT PROPS ─────────────────────────────────────────── */
function buildTextProps(el, p) {
  const fonts = ['Poppins','Dancing Script','Pacifico','Nunito','Fredoka One','Bubblegum Sans'];
  const colors = ['#ffffff','#ffcce7','#ffd700','#00e5ff','#ff6b6b','#69ff69','#000000','#ff8c00'];
  const anims = ['fadeIn','slideUp','bounce','zoomIn','typewriter','pulse','shake'];

  return `
  <div class="props-title"><i class="fas fa-font"></i> Modifica Testo</div>

  <div class="prop-group">
    <div class="prop-label">Testo</div>
    <textarea class="prop-input" id="prop-text" rows="2" style="resize:none">${escapeHtml(p.text || '')}</textarea>
  </div>

  <div class="prop-row">
    <div class="prop-group">
      <div class="prop-label">Dimensione</div>
      <input type="range" class="prop-input" id="prop-fontSize" min="10" max="72" value="${p.fontSize||22}" style="padding:8px 0">
    </div>
    <div class="prop-group">
      <div class="prop-label">Valore: <span id="prop-fontSize-val">${p.fontSize||22}</span>px</div>
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Colore Testo</div>
    <div class="color-presets">
      ${colors.map(c => `<div class="color-preset ${p.color===c?'active':''}" style="background:${c}" data-color="${c}" onclick="window.EditorAPI.setProp('color','${c}')"></div>`).join('')}
      <input type="color" id="prop-color-custom" value="${p.color||'#ffffff'}" style="width:24px;height:24px;border-radius:50%;border:2px solid #444;cursor:pointer;background:none;padding:0;">
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Font</div>
    <div class="font-presets">
      ${fonts.map(f => `<div class="font-preset ${p.fontFamily===f?'active':''}" style="font-family:'${f}'" onclick="window.EditorAPI.setProp('fontFamily','${f}')">${f.split(' ')[0]}</div>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Stile</div>
    <div style="display:flex;gap:8px;margin-top:6px">
      <button class="action-btn ${p.bold?'active':''}" id="prop-bold" onclick="window.EditorAPI.toggleProp('bold')" style="width:auto;flex:1;justify-content:center">
        <i class="fas fa-bold"></i> Grassetto
      </button>
      <button class="action-btn ${p.italic?'active':''}" id="prop-italic" onclick="window.EditorAPI.toggleProp('italic')" style="width:auto;flex:1;justify-content:center">
        <i class="fas fa-italic"></i> Corsivo
      </button>
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Animazione</div>
    <div class="anim-presets">
      ${anims.map(a => `<div class="anim-preset ${p.animation===a?'active':''}" onclick="window.EditorAPI.setProp('animation','${a}')">${animName(a)}</div>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <button class="action-btn danger" onclick="window.EditorAPI.deleteSelected()">
      <i class="fas fa-trash"></i> Elimina elemento
    </button>
  </div>
  `;
}

/* ─── IMAGE PROPS ────────────────────────────────────────── */
function buildImageProps(el, p) {
  const anims = ['fadeIn','slideUp','bounce','zoomIn','pulse'];

  return `
  <div class="props-title"><i class="fas fa-image"></i> Modifica Immagine</div>

  <div class="prop-group">
    <div class="prop-label">Sostituisci Immagine</div>
    <div class="upload-area" onclick="window.EditorAPI.changeImageEl('${el.id}')">
      <i class="fas fa-camera" style="font-size:20px;margin-bottom:4px;display:block"></i>
      Tocca per cambiare foto
    </div>
  </div>

  <div class="prop-row">
    <div class="prop-group">
      <div class="prop-label">Larghezza</div>
      <input type="range" class="prop-input" id="prop-width" min="40" max="280" value="${p.width||160}" style="padding:8px 0">
    </div>
    <div class="prop-group">
      <div class="prop-label">Altezza</div>
      <input type="range" class="prop-input" id="prop-height" min="40" max="280" value="${p.height||160}" style="padding:8px 0">
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Bordi arrotondati: <span id="prop-radius-val">${p.radius||8}</span>px</div>
    <input type="range" class="prop-input" id="prop-radius" min="0" max="100" value="${p.radius||8}" style="padding:8px 0">
  </div>

  <div class="prop-group">
    <div class="prop-label">Preset forma</div>
    <div style="display:flex;gap:8px;margin-top:6px">
      <button class="action-btn ${!p.rounded?'active':''}" onclick="window.EditorAPI.setProp('rounded',false);window.EditorAPI.refreshEl()" style="width:auto;flex:1;justify-content:center">
        <i class="fas fa-square"></i> Quadrata
      </button>
      <button class="action-btn ${p.rounded?'active':''}" onclick="window.EditorAPI.setProp('rounded',true);window.EditorAPI.refreshEl()" style="width:auto;flex:1;justify-content:center">
        <i class="fas fa-circle"></i> Cerchio
      </button>
    </div>
  </div>

  <div class="prop-group">
    <button class="action-btn ${p.shadow?'active':''}" id="prop-shadow" onclick="window.EditorAPI.toggleProp('shadow');window.EditorAPI.refreshEl()">
      <i class="fas fa-adjust"></i> Ombra
    </button>
  </div>

  <div class="prop-group">
    <div class="prop-label">Animazione</div>
    <div class="anim-presets">
      ${anims.map(a => `<div class="anim-preset ${p.animation===a?'active':''}" onclick="window.EditorAPI.setProp('animation','${a}')">${animName(a)}</div>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <button class="action-btn danger" onclick="window.EditorAPI.deleteSelected()">
      <i class="fas fa-trash"></i> Elimina elemento
    </button>
  </div>
  `;
}

/* ─── BUTTON PROPS ───────────────────────────────────────── */
function buildButtonProps(el, p) {
  const effects = [
    { id:'confetti', icon:'🎊', name:'Coriandoli' },
    { id:'hearts',   icon:'💕', name:'Cuori' },
    { id:'stars',    icon:'⭐', name:'Stelle' },
    { id:'fireworks',icon:'🎆', name:'Fuochi' },
    { id:'none',     icon:'—',  name:'Nessuno' },
  ];
  const sounds = [
    { id:'romantic', icon:'🎵', name:'Romantico' },
    { id:'festive',  icon:'🎉', name:'Festoso' },
    { id:'magic',    icon:'✨', name:'Magico' },
    { id:'message',  icon:'💌', name:'Messaggio' },
    { id:'none',     icon:'🔇', name:'Nessuno' },
  ];
  const numPages = STATE.pages.length;
  const bgColors = ['rgba(255,255,255,0.25)','rgba(168,85,247,0.7)','rgba(236,72,153,0.7)','rgba(239,68,68,0.7)','rgba(34,197,94,0.7)','rgba(0,0,0,0.5)'];

  return `
  <div class="props-title"><i class="fas fa-hand-pointer"></i> Modifica Bottone</div>

  <div class="prop-group">
    <div class="prop-label">Testo bottone</div>
    <input type="text" class="prop-input" id="prop-label" value="${escapeHtml(p.label||'Clicca qui!')}">
  </div>

  <div class="prop-group">
    <div class="prop-label">Colore sfondo</div>
    <div class="color-presets">
      ${bgColors.map(c => `<div class="color-preset ${p.bgColor===c?'active':''}" style="background:${c};border:1px solid #555" data-color="${c}" onclick="window.EditorAPI.setProp('bgColor','${c}');window.EditorAPI.refreshEl()"></div>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Azione al click</div>
    <select class="prop-input" id="prop-action" onchange="window.EditorAPI.setProp('action',this.value);window.EditorAPI.refreshPropsPanel()">
      <option value="navigate" ${p.action==='navigate'?'selected':''}>Naviga a pagina</option>
      <option value="link"     ${p.action==='link'?'selected':''}>Apri link</option>
    </select>
  </div>

  ${p.action === 'navigate' ? `
  <div class="prop-group">
    <div class="prop-label">Pagina destinazione</div>
    <select class="prop-input" id="prop-targetPage" onchange="window.EditorAPI.setProp('targetPage',parseInt(this.value))">
      ${Array.from({length:numPages},(_,i) => `<option value="${i+1}" ${p.targetPage===(i+1)?'selected':''}>Pagina ${i+1}</option>`).join('')}
    </select>
  </div>
  ` : `
  <div class="prop-group">
    <div class="prop-label">URL</div>
    <input type="url" class="prop-input" id="prop-url" placeholder="https://..." value="${escapeHtml(p.url||'')}">
  </div>
  `}

  <div class="prop-group">
    <div class="prop-label">Effetto al click</div>
    <div class="effect-presets">
      ${effects.map(ef => `
        <div class="effect-btn ${p.effect===ef.id?'active':''}" onclick="window.EditorAPI.setProp('effect','${ef.id}')">
          <div class="effect-icon">${ef.icon}</div>
          <span>${ef.name}</span>
        </div>
      `).join('')}
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Suono al click</div>
    <div class="effect-presets">
      ${sounds.map(s => `
        <div class="effect-btn ${p.sound===s.id?'active':''}" onclick="window.EditorAPI.setProp('sound','${s.id}');window.EditorAPI.previewSound('${s.id}')">
          <div class="effect-icon">${s.icon}</div>
          <span>${s.name}</span>
        </div>
      `).join('')}
    </div>
  </div>

  <div class="prop-group">
    <button class="action-btn danger" onclick="window.EditorAPI.deleteSelected()">
      <i class="fas fa-trash"></i> Elimina elemento
    </button>
  </div>
  `;
}

/* ─── STICKER PROPS ──────────────────────────────────────── */
function buildStickerProps(el, p) {
  const stickers = ['❤️','💕','💖','💗','💝','💘','😍','🥰','😘','💋','🌹','🌸','✨','⭐','🌟','💫','🎉','🎊','🎈','🎀','🦋','🌈','🔥','💯','🍀','🌺','🌙','☀️','🎵','🎶'];
  const sizes = [32, 48, 64, 80, 96];
  const anims = ['bounceIn','fadeIn','zoomIn','pulse'];

  return `
  <div class="props-title"><i class="fas fa-smile"></i> Modifica Sticker</div>

  <div class="prop-group">
    <div class="prop-label">Sticker</div>
    <div class="sticker-grid">
      ${stickers.map(s => `<div class="sticker-item ${p.emoji===s?'active':''}" onclick="window.EditorAPI.setProp('emoji','${s}');window.EditorAPI.refreshEl()">${s}</div>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Dimensione</div>
    <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
      ${sizes.map(sz => `<button class="action-btn ${p.size===sz?'active':''}" onclick="window.EditorAPI.setProp('size',${sz});window.EditorAPI.refreshEl()" style="width:auto;padding:6px 10px">${sz}px</button>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <div class="prop-label">Animazione</div>
    <div class="anim-presets">
      ${anims.map(a => `<div class="anim-preset ${p.animation===a?'active':''}" onclick="window.EditorAPI.setProp('animation','${a}')">${animName(a)}</div>`).join('')}
    </div>
  </div>

  <div class="prop-group">
    <button class="action-btn danger" onclick="window.EditorAPI.deleteSelected()">
      <i class="fas fa-trash"></i> Elimina elemento
    </button>
  </div>
  `;
}

/* ─── BACKGROUND PANEL ───────────────────────────────────── */
function buildBgPanelHTML() {
  const page = getPage();
  const bg = page.background;
  const gradients = [
    'linear-gradient(135deg,#667eea,#764ba2)',
    'linear-gradient(135deg,#f093fb,#f5576c)',
    'linear-gradient(135deg,#4facfe,#00f2fe)',
    'linear-gradient(135deg,#43e97b,#38f9d7)',
    'linear-gradient(135deg,#fa709a,#fee140)',
    'linear-gradient(135deg,#a18cd1,#fbc2eb)',
    'linear-gradient(135deg,#fd7043,#ff8a65)',
    'linear-gradient(135deg,#1a1a2e,#16213e)',
    'linear-gradient(135deg,#0f0c29,#302b63,#24243e)',
    'linear-gradient(135deg,#ff9a9e,#fad0c4)',
    'linear-gradient(135deg,#ffecd2,#fcb69f)',
    'linear-gradient(135deg,#a8edea,#fed6e3)',
  ];
  const solidColors = ['#1a1a2e','#000000','#ffffff','#ff6b9d','#667eea','#43e97b','#ffd700','#ff8c00'];

  return `
  <div class="props-title"><i class="fas fa-paint-brush"></i> Sfondo Pagina</div>

  <div class="bg-type-tabs">
    <div class="bg-type-tab ${bg.type==='gradient'?'active':''}" onclick="window.EditorAPI.setBgType('gradient')">Gradiente</div>
    <div class="bg-type-tab ${bg.type==='color'?'active':''}"    onclick="window.EditorAPI.setBgType('color')">Colore</div>
    <div class="bg-type-tab ${bg.type==='image'?'active':''}"    onclick="window.EditorAPI.setBgType('image')">Foto</div>
  </div>

  ${bg.type === 'gradient' ? `
  <div class="prop-label">Gradienti preset</div>
  <div class="gradient-presets">
    ${gradients.map(g => `<div class="gradient-preset ${bg.value===g?'active':''}" style="background:${g}" onclick="window.EditorAPI.setBg('gradient','${g}')"></div>`).join('')}
  </div>
  ` : ''}

  ${bg.type === 'color' ? `
  <div class="prop-label">Colori preset</div>
  <div class="color-presets" style="margin-top:8px">
    ${solidColors.map(c => `<div class="color-preset ${bg.value===c?'active':''}" style="background:${c};width:32px;height:32px" onclick="window.EditorAPI.setBg('color','${c}')"></div>`).join('')}
    <input type="color" id="bg-color-custom" value="${bg.type==='color'?bg.value:'#667eea'}" 
      onchange="window.EditorAPI.setBg('color',this.value)"
      style="width:32px;height:32px;border-radius:50%;border:2px solid #444;cursor:pointer;background:none;padding:0;">
  </div>
  ` : ''}

  ${bg.type === 'image' ? `
  <div class="prop-group">
    <div class="upload-area" onclick="window.EditorAPI.triggerBgUpload()">
      <i class="fas fa-camera" style="font-size:24px;margin-bottom:6px;display:block"></i>
      Tocca per caricare foto sfondo
    </div>
    ${bg.value ? `<div style="margin-top:8px;border-radius:12px;overflow:hidden;height:80px"><img src="${bg.value}" style="width:100%;height:100%;object-fit:cover"></div>` : ''}
  </div>
  ` : ''}

  <div class="prop-group" style="margin-top:12px">
    <div class="prop-label" style="margin-bottom:8px"><i class="fas fa-magic" style="margin-right:6px"></i>Effetto transizione pagina</div>
    <div class="transition-presets">
      ${[
        { id:'slide',       icon:'📱', label:'Solo slide' },
        { id:'hearts',      icon:'❤️',   label:'Cuori' },
        { id:'roses',       icon:'🌹',   label:'Rose' },
        { id:'kisses',      icon:'💋',   label:'Baci' },
        { id:'confetti',    icon:'🎊',   label:'Coriandoli' },
        { id:'stars',       icon:'⭐',   label:'Stelle' },
        { id:'fireworks',   icon:'🎆',   label:'Fuochi' },
        { id:'bubbles',     icon:'🫧',   label:'Bolle' },
        { id:'snow',        icon:'❄️',   label:'Neve' },
        { id:'butterflies', icon:'🦋',   label:'Farfalle' },
        { id:'celebration', icon:'🎉',   label:'Party' },
      ].map(fx => `
        <div class="transition-preset ${page.transitionEffect===fx.id?'active':''}" 
             onclick="window.EditorAPI.setTransitionEffect('${fx.id}')" 
             title="${fx.label}">
          <span style="font-size:20px">${fx.icon}</span>
          <span style="font-size:9px;margin-top:2px">${fx.label}</span>
        </div>
      `).join('')}
    </div>
  </div>
  `;
}

/* ═══════════════════════════════════════════════════════════
   BIND PROPS EVENTS (real-time update)
═══════════════════════════════════════════════════════════ */
function bindPropsEvents(el) {
  const p = el.props;

  // Testo
  const textArea = document.getElementById('prop-text');
  if (textArea) {
    textArea.addEventListener('input', () => {
      p.text = textArea.value;
      refreshEl();
    });
  }

  // Font size
  const fontSizeEl = document.getElementById('prop-fontSize');
  if (fontSizeEl) {
    fontSizeEl.addEventListener('input', () => {
      p.fontSize = parseInt(fontSizeEl.value);
      document.getElementById('prop-fontSize-val').textContent = p.fontSize;
      refreshEl();
    });
  }

  // Custom color
  const colorCustom = document.getElementById('prop-color-custom');
  if (colorCustom) {
    colorCustom.addEventListener('input', () => {
      p.color = colorCustom.value;
      refreshEl();
    });
  }

  // Image size
  const widthEl  = document.getElementById('prop-width');
  const heightEl = document.getElementById('prop-height');
  if (widthEl)  widthEl.addEventListener('input',  () => { p.width  = parseInt(widthEl.value);  refreshEl(); });
  if (heightEl) heightEl.addEventListener('input', () => { p.height = parseInt(heightEl.value); refreshEl(); });

  // Radius
  const radiusEl = document.getElementById('prop-radius');
  if (radiusEl) {
    radiusEl.addEventListener('input', () => {
      p.radius = parseInt(radiusEl.value);
      document.getElementById('prop-radius-val').textContent = p.radius;
      refreshEl();
    });
  }

  // Button label
  const labelEl = document.getElementById('prop-label');
  if (labelEl) {
    labelEl.addEventListener('input', () => {
      p.label = labelEl.value;
      refreshEl();
    });
  }

  // Button URL
  const urlEl = document.getElementById('prop-url');
  if (urlEl) urlEl.addEventListener('input', () => { p.url = urlEl.value; });
}

/* ══════════════════════════════════════════════════════════
   REFRESH ELEMENT (senza rifare tutto il canvas)
══════════════════════════════════════════════════════════ */
function refreshEl() {
  if (!STATE.selectedElement) return;
  const el = getElement(STATE.selectedElement);
  if (!el) return;
  const node = document.getElementById('cel-' + el.id);
  if (!node) return;

  const newNode = buildEditorElement(el);
  node.replaceWith(newNode);
  // Ri-disegna handles nel layer esterno
  requestAnimationFrame(() => addSelectionHandles(el));
}

/* ══════════════════════════════════════════════════════════
   BACKGROUND
══════════════════════════════════════════════════════════ */
function openBgPanel() {
  deselect();
  const content = document.getElementById('props-panel-content');
  const panel   = document.getElementById('props-panel');
  if (!content || !panel) return;
  content.innerHTML = buildBgPanelHTML();
  panel.classList.add('open');
}

function setBgType(type) {
  const page = getPage();
  page.background.type = type;
  if (type === 'gradient') page.background.value = 'linear-gradient(135deg,#667eea,#764ba2)';
  if (type === 'color')    page.background.value = '#1a1a2e';
  if (type === 'image')    page.background.value = '';
  applyBackground(document.getElementById('canvas-bg'), page.background);
  const content = document.getElementById('props-panel-content');
  if (content) content.innerHTML = buildBgPanelHTML();
}

function setBg(type, value) {
  const page = getPage();
  page.background = { type, value };
  applyBackground(document.getElementById('canvas-bg'), page.background);
  const content = document.getElementById('props-panel-content');
  if (content) content.innerHTML = buildBgPanelHTML();
}

/* ══════════════════════════════════════════════════════════
   STICKER PANEL
══════════════════════════════════════════════════════════ */
function openStickerPanel() {
  const stickers = ['❤️','💕','💖','💗','💝','💘','😍','🥰','😘','💋','🌹','🌸','✨','⭐','🌟','💫','🎉','🎊','🎈','🎀','🦋','🌈','🔥','💯','🍀','🌺','🌙','☀️','🎵','🎶','🐾','🌊','🍓','🧸','🎭','🎨','🎸','🌻','🦄','🌴','🍦','🎂'];
  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');
  overlay.classList.add('open');
  content.innerHTML = `
    <h3 style="color:white;font-weight:700;margin-bottom:12px;font-size:15px">Scegli Sticker</h3>
    <div class="sticker-grid" style="grid-template-columns:repeat(8,1fr)">
      ${stickers.map(s => `<div class="sticker-item" onclick="window.EditorAPI.addSticker('${s}')">${s}</div>`).join('')}
    </div>
  `;
}

/* ══════════════════════════════════════════════════════════
   SAVE / PUBLISH
══════════════════════════════════════════════════════════ */
async function save() {
  showToast('Salvataggio...', '');
  try {
    await fetch('/api/projects/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: STATE.token, projectData: { pages: STATE.pages } }),
    });
    showToast('✓ Salvato!', 'success');
  } catch(e) {
    showToast('Errore nel salvataggio', 'error');
  }
}

async function publish() {
  if (STATE.pages.every(p => p.elements.length === 0)) {
    showToast('Aggiungi almeno un elemento!', 'error');
    return;
  }

  const btn = document.getElementById('btn-publish');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Pubblicazione...'; }

  try {
    const res = await fetch('/api/projects/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: STATE.token, projectData: { pages: STATE.pages } }),
    });
    const data = await res.json();
    const viewUrl = window.location.origin + data.viewUrl;

    document.getElementById('publish-url').href = viewUrl;
    document.getElementById('publish-url').textContent = viewUrl;

    const overlay = document.getElementById('publish-overlay');
    overlay.classList.add('open');
    spawnCelebration();
  } catch(e) {
    showToast('Errore nella pubblicazione', 'error');
  }

  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-rocket"></i> Genera'; }
}

function spawnCelebration() {
  const emojis = ['🎉','💕','✨','🌟','🎊','💖','🌸','⭐'];
  for (let i = 0; i < 40; i++) {
    setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'particle';
      el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
      const x = Math.random() * window.innerWidth;
      const y = window.innerHeight;
      el.style.cssText = `
        left:${x}px; top:${y}px;
        font-size:${14+Math.random()*20}px;
        --tx:${(Math.random()-0.5)*200}px;
        --ty:${-200-Math.random()*400}px;
        animation-duration:${1+Math.random()*1.5}s;
      `;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3000);
    }, i * 60);
  }
}

let _publishUrl = '';
function copyPublishUrl() {
  const url = document.getElementById('publish-url')?.textContent || '';
  navigator.clipboard.writeText(url).then(() => showToast('✓ Link copiato!','success')).catch(() => {});
}

function closePublish() {
  document.getElementById('publish-overlay')?.classList.remove('open');
}

/* ══════════════════════════════════════════════════════════
   UTILS
══════════════════════════════════════════════════════════ */
function getPoint(e) {
  if (e.touches && e.touches.length > 0) {
    return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
  return { x: e.clientX, y: e.clientY };
}

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function animName(a) {
  const map = { fadeIn:'Fade', slideUp:'Slide', bounce:'Rimbalzo', zoomIn:'Zoom', typewriter:'Scrivi', pulse:'Pulse', shake:'Scuoti', bounceIn:'Rimbalzo' };
  return map[a] || a;
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'show ' + type;
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => t.classList.remove('show'), 2500);
}

function previewSound(soundName) {
  if (soundName === 'none') return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const sounds = {
      romantic:  [[523,659,784],[0,0.15,0.3]],
      festive:   [[784,988,1047],[0,0.1,0.2]],
      magic:     [[1047,1319,1568],[0,0.08,0.16]],
      message:   [[880,1109],[0,0.1]],
      pop:       [[1500,800],[0,0.05]],
    };
    const [freqs, times] = sounds[soundName] || [[880],[0]];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.25, ctx.currentTime + times[i]);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + times[i] + 0.3);
      osc.start(ctx.currentTime + times[i]);
      osc.stop(ctx.currentTime + times[i] + 0.4);
    });
  } catch(e) {}
}

/* ══════════════════════════════════════════════════════════
   PUBLIC API
══════════════════════════════════════════════════════════ */
window.EditorAPI = {
  save, publish,
  copyPublishUrl, closePublish,
  addPage: () => {
    if (STATE.pages.length >= 3) return;
    saveHistory();
    STATE.pages.push(createPage(STATE.pages.length + 1));
    renderPageTabs();
    showToast('Pagina aggiunta!', 'success');
  },
  addText: () => addElement('text'),
  addButton: () => addElement('button'),
  addSticker: (emoji) => {
    closeModal();
    addElement('sticker', { emoji });
  },
  triggerImageUpload: () => {
    document.getElementById('image-upload-input')?.click();
  },
  triggerBgUpload: () => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => setBg('image', ev.target.result);
      reader.readAsDataURL(file);
    };
    inp.click();
  },
  changeImageEl: (id) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const el = getElement(id);
        if (el) { el.props.src = ev.target.result; refreshEl(); }
      };
      reader.readAsDataURL(file);
    };
    inp.click();
  },
  openBgPanel,
  openStickerPanel,
  setBgType,
  setBg,
  setTransitionEffect: (fx) => {
    const page = getPage();
    page.transitionEffect = fx;
    openBgPanel(); // refresh pannello
  },
  setProp: (key, value) => {
    if (!STATE.selectedElement) return;
    const el = getElement(STATE.selectedElement);
    if (!el) return;
    el.props[key] = value;
    refreshEl();
    // Aggiorna UI props panel
    document.querySelectorAll('[onclick*="setProp"]').forEach(btn => {
      const match = btn.getAttribute('onclick').match(/setProp\('([^']+)','([^']+)'\)/);
      if (match && match[1] === key) {
        btn.classList.toggle('active', match[2] === String(value));
      }
    });
  },
  toggleProp: (key) => {
    if (!STATE.selectedElement) return;
    const el = getElement(STATE.selectedElement);
    if (!el) return;
    el.props[key] = !el.props[key];
    refreshEl();
  },
  refreshEl,
  refreshPropsPanel: () => {
    if (!STATE.selectedElement) return;
    const el = getElement(STATE.selectedElement);
    if (el) { openPropsPanel(el.id); }
  },
  deleteSelected: () => {
    if (STATE.selectedElement) deleteElement(STATE.selectedElement);
  },
  undo: () => {
    if (!STATE.history.length) { showToast('Niente da annullare',''); return; }
    STATE.pages = JSON.parse(STATE.history.pop());
    deselect();
    renderCanvas();
    renderPageTabs();
    showToast('Annullato','success');
  },
  previewSound,
  preview: () => {
    // Costruisce HTML inline del viewer e lo inietta nell'iframe
    const projectData = JSON.stringify({ pages: STATE.pages });
    const viewerCss   = '/static/viewer.css';
    const viewerJs    = '/static/viewer.js';
    const origin      = window.location.origin;

    const html = `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no">
<title>Preview</title>
<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Pacifico&family=Nunito:wght@400;700&family=Fredoka+One&family=Poppins:wght@300;400;600;700&family=Bubblegum+Sans&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${origin}${viewerCss}">
</head>
<body>
<div id="viewer-app"></div>
<script>window.PROJECT_DATA=${projectData};</script>
<script src="${origin}${viewerJs}"></script>
</body>
</html>`;

    const iframe = document.getElementById('preview-iframe');
    if (iframe) {
      iframe.srcdoc = html;
    }
    const modal = document.getElementById('preview-modal');
    if (modal) modal.classList.add('open');
  },
  closePreview: () => {
    const modal = document.getElementById('preview-modal');
    if (modal) {
      modal.classList.remove('open');
      // Reset iframe
      const iframe = document.getElementById('preview-iframe');
      if (iframe) iframe.srcdoc = '';
    }
  },
  closeModal,
};

function closeModal() {
  document.getElementById('modal-overlay')?.classList.remove('open');
}

/* ══════════════════════════════════════════════════════════
   CARICA DATI SALVATI
══════════════════════════════════════════════════════════ */
function loadSavedData() {
  if (window.SAVED_DATA && window.SAVED_DATA.pages) {
    STATE.pages = window.SAVED_DATA.pages;
  }
}

/* ══════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════ */
function init() {
  loadSavedData();
  render();
  setupGlobalEvents();
  showToast('Editor pronto! ✨', 'success');
}

init();

})();
