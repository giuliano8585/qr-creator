import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

app.use('/api/*', cors())

// ─── STATIC FILES ─────────────────────────────────────────────────────────────
app.use('/static/*', serveStatic({ root: './' }))

// ─── HOME ─────────────────────────────────────────────────────────────────────
app.get('/', (c) => {
  return c.html(getHomePage())
})

// ─── EDITOR (accesso tramite token QR) ────────────────────────────────────────
app.get('/editor/:token', async (c) => {
  const token = c.req.param('token')
  
  // In modalità dev senza DB, usa token demo
  let qr: any = null
  try {
    qr = await c.env.DB.prepare(
      'SELECT * FROM qr_codes WHERE token = ?'
    ).bind(token).first()
  } catch {
    // fallback dev mode
    qr = { id: 'dev-' + token, token, status: 'pending', project_data: null }
  }

  if (!qr) {
    return c.html(getErrorPage('QR Code non valido o già utilizzato.'))
  }

  return c.html(getEditorPage(token, qr.id, qr.project_data))
})

// ─── PREVIEW (anteprima temporanea dal data param) ────────────────────────────
app.get('/preview', (c) => {
  const dataParam = c.req.query('data')
  if (!dataParam) return c.html(getErrorPage('Nessun dato di anteprima.'))
  let projectDataJson = '{}'
  try {
    projectDataJson = decodeURIComponent(dataParam)
    JSON.parse(projectDataJson) // valida
  } catch {
    return c.html(getErrorPage('Dati non validi.'))
  }
  return c.html(getViewerPage(projectDataJson))
})

// ─── VIEWER PUBBLICO ──────────────────────────────────────────────────────────
app.get('/view/:id', async (c) => {
  const id = c.req.param('id')
  
  let qr: any = null
  try {
    qr = await c.env.DB.prepare(
      'SELECT * FROM qr_codes WHERE id = ? AND status = ?'
    ).bind(id, 'published').first()
  } catch {
    qr = null
  }

  if (!qr || !qr.project_data) {
    return c.html(getErrorPage('Esperienza non trovata o non ancora pubblicata.'))
  }

  return c.html(getViewerPage(qr.project_data))
})

// ─── ADMIN: genera QR ─────────────────────────────────────────────────────────
app.get('/admin', (c) => {
  return c.html(getAdminPage())
})

// ─── API: salva bozza progetto ────────────────────────────────────────────────
app.post('/api/projects/save', async (c) => {
  const { token, projectData } = await c.req.json()

  try {
    await c.env.DB.prepare(
      'UPDATE qr_codes SET project_data = ? WHERE token = ?'
    ).bind(JSON.stringify(projectData), token).run()
  } catch {
    // dev mode: ignora errore DB
  }

  return c.json({ success: true, message: 'Bozza salvata' })
})

// ─── API: pubblica progetto ───────────────────────────────────────────────────
app.post('/api/projects/publish', async (c) => {
  const { token, projectData } = await c.req.json()

  let qrId = 'dev-' + token

  try {
    const qr = await c.env.DB.prepare(
      'SELECT id FROM qr_codes WHERE token = ?'
    ).bind(token).first() as any

    if (qr) {
      qrId = qr.id
      await c.env.DB.prepare(
        `UPDATE qr_codes SET 
          project_data = ?, 
          status = 'published', 
          published_at = CURRENT_TIMESTAMP 
         WHERE token = ?`
      ).bind(JSON.stringify(projectData), token).run()
    }
  } catch {
    // dev mode
  }

  return c.json({ 
    success: true, 
    viewUrl: `/view/${qrId}`,
    qrId 
  })
})

// ─── API: genera nuovo QR (admin) ─────────────────────────────────────────────
app.post('/api/admin/generate-qr', async (c) => {
  const id = 'qr-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)
  const token = 'tok-' + Math.random().toString(36).slice(2, 16) + Math.random().toString(36).slice(2, 10)

  try {
    await c.env.DB.prepare(
      'INSERT INTO qr_codes (id, token, status) VALUES (?, ?, ?)'
    ).bind(id, token, 'pending').run()
  } catch {
    // dev mode
  }

  return c.json({ id, token, editorUrl: `/editor/${token}` })
})

// ─── API: lista QR (admin) ────────────────────────────────────────────────────
app.get('/api/admin/qr-list', async (c) => {
  try {
    const result = await c.env.DB.prepare(
      'SELECT id, token, status, created_at, published_at FROM qr_codes ORDER BY created_at DESC'
    ).all()
    return c.json({ qrCodes: result.results })
  } catch {
    return c.json({ qrCodes: [
      { id: 'qr-demo-001', token: 'demo-token-abc123', status: 'pending' },
      { id: 'qr-demo-002', token: 'demo-token-xyz789', status: 'pending' }
    ]})
  }
})

// ─────────────────────────────────────────────────────────────────────────────
// HTML PAGES
// ─────────────────────────────────────────────────────────────────────────────

function getHomePage(): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>QR Experience Creator</title>
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Dancing+Script:wght@700&family=Poppins:wght@300;400;600;700&display=swap');
  body { font-family: 'Poppins', sans-serif; }
  .gradient-bg { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
  .card-hover { transition: transform 0.3s, box-shadow 0.3s; }
  .card-hover:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(0,0,0,0.15); }
  .floating { animation: floating 3s ease-in-out infinite; }
  @keyframes floating { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
</style>
</head>
<body class="gradient-bg min-h-screen flex items-center justify-center p-4">
  <div class="max-w-lg w-full text-center">
    <div class="floating text-8xl mb-6">💝</div>
    <h1 class="text-4xl font-bold text-white mb-3" style="font-family:'Dancing Script',cursive">QR Experience Creator</h1>
    <p class="text-purple-200 text-lg mb-8">Crea esperienze magiche con un semplice QR Code</p>
    
    <div class="bg-white/20 backdrop-blur rounded-2xl p-6 mb-6 text-left">
      <h2 class="text-white font-semibold text-lg mb-4">Come funziona:</h2>
      <div class="space-y-3">
        <div class="flex items-center gap-3 text-purple-100">
          <div class="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center text-white font-bold text-sm">1</div>
          <span>Acquista il tuo QR Code personalizzato</span>
        </div>
        <div class="flex items-center gap-3 text-purple-100">
          <div class="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center text-white font-bold text-sm">2</div>
          <span>Scansiona il QR e accedi all'editor</span>
        </div>
        <div class="flex items-center gap-3 text-purple-100">
          <div class="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center text-white font-bold text-sm">3</div>
          <span>Crea fino a 3 pagine con animazioni e suoni</span>
        </div>
        <div class="flex items-center gap-3 text-purple-100">
          <div class="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center text-white font-bold text-sm">4</div>
          <span>Genera e condividi la tua esperienza!</span>
        </div>
      </div>
    </div>

    <div class="flex gap-3 justify-center flex-wrap">
      <a href="/editor/demo-token-abc123" class="bg-white text-purple-700 font-semibold px-6 py-3 rounded-full hover:bg-purple-50 transition card-hover inline-block">
        <i class="fas fa-pencil-alt mr-2"></i>Demo Editor
      </a>
      <a href="/admin" class="bg-purple-800 text-white font-semibold px-6 py-3 rounded-full hover:bg-purple-900 transition card-hover inline-block border border-purple-600">
        <i class="fas fa-cog mr-2"></i>Admin
      </a>
    </div>
  </div>
</body>
</html>`
}

function getErrorPage(msg: string): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Errore</title>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-900 min-h-screen flex items-center justify-center p-4">
  <div class="text-center text-white">
    <div class="text-6xl mb-4">😕</div>
    <h1 class="text-2xl font-bold mb-2">Ops!</h1>
    <p class="text-gray-400">${msg}</p>
    <a href="/" class="mt-4 inline-block bg-purple-600 text-white px-6 py-2 rounded-full hover:bg-purple-700 transition">Torna all'inizio</a>
  </div>
</body>
</html>`
}

function getEditorPage(token: string, qrId: string, savedData: string | null): string {
  const initialData = savedData ? savedData : 'null'
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>Editor — QR Experience</title>
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Pacifico&family=Nunito:wght@400;700&family=Fredoka+One&family=Poppins:wght@300;400;600;700&family=Bubblegum+Sans&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/editor.css">
</head>
<body>
  <div id="app" data-token="${token}" data-qrid="${qrId}" data-saved='${initialData}'></div>
  <script>
    window.QR_TOKEN = "${token}";
    window.QR_ID = "${qrId}";
    window.SAVED_DATA = ${initialData};
  </script>
  <script src="/static/editor.js"></script>
</body>
</html>`
}

function getViewerPage(projectDataJson: string): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>QR Experience</title>
<link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&family=Pacifico&family=Nunito:wght@400;700&family=Fredoka+One&family=Poppins:wght@300;400;600;700&family=Bubblegum+Sans&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/static/viewer.css">
<!-- Three.js per effetti 3D -->
<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
</head>
<body>
  <div id="viewer-app"></div>
  <script>
    window.PROJECT_DATA = ${projectDataJson};
  </script>
  <script src="/static/viewer.js"></script>
</body>
</html>`
}

function getAdminPage(): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Admin — QR Experience</title>
<script src="https://cdn.tailwindcss.com"></script>
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" rel="stylesheet">
</head>
<body class="bg-gray-900 min-h-screen p-6">
  <div class="max-w-4xl mx-auto">
    <h1 class="text-3xl font-bold text-white mb-2"><i class="fas fa-qrcode mr-3 text-purple-400"></i>Admin Panel</h1>
    <p class="text-gray-400 mb-8">Gestisci i QR Code venduti</p>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      <div class="bg-gray-800 rounded-2xl p-6">
        <h2 class="text-white font-semibold text-lg mb-4"><i class="fas fa-plus-circle mr-2 text-green-400"></i>Genera Nuovo QR</h2>
        <button onclick="generateQR()" class="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-xl transition">
          <i class="fas fa-magic mr-2"></i>Genera QR Code
        </button>
        <div id="new-qr-result" class="mt-4 hidden bg-gray-700 rounded-xl p-4">
          <p class="text-gray-300 text-sm mb-1">URL Editor:</p>
          <a id="new-qr-url" href="#" class="text-purple-400 break-all text-sm hover:underline" target="_blank"></a>
          <p class="text-gray-300 text-sm mt-3 mb-1">Token:</p>
          <code id="new-qr-token" class="text-green-400 text-xs break-all"></code>
        </div>
      </div>

      <div class="bg-gray-800 rounded-2xl p-6">
        <h2 class="text-white font-semibold text-lg mb-4"><i class="fas fa-test-tube mr-2 text-blue-400"></i>QR di Test</h2>
        <div class="space-y-3">
          <a href="/editor/demo-token-abc123" class="block bg-gray-700 hover:bg-gray-600 text-gray-200 p-3 rounded-xl transition text-sm">
            <i class="fas fa-link mr-2 text-purple-400"></i>/editor/demo-token-abc123
          </a>
          <a href="/editor/demo-token-xyz789" class="block bg-gray-700 hover:bg-gray-600 text-gray-200 p-3 rounded-xl transition text-sm">
            <i class="fas fa-link mr-2 text-purple-400"></i>/editor/demo-token-xyz789
          </a>
        </div>
      </div>
    </div>

    <div class="bg-gray-800 rounded-2xl p-6">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-white font-semibold text-lg"><i class="fas fa-list mr-2 text-yellow-400"></i>Tutti i QR Code</h2>
        <button onclick="loadQRList()" class="bg-gray-700 hover:bg-gray-600 text-gray-300 px-4 py-2 rounded-lg text-sm transition">
          <i class="fas fa-sync mr-1"></i>Aggiorna
        </button>
      </div>
      <div id="qr-list" class="space-y-2">
        <p class="text-gray-500 text-sm">Caricamento...</p>
      </div>
    </div>
  </div>

  <script>
    async function generateQR() {
      const btn = document.querySelector('button');
      btn.disabled = true;
      btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Generazione...';
      try {
        const res = await fetch('/api/admin/generate-qr', { method: 'POST' });
        const data = await res.json();
        const origin = window.location.origin;
        document.getElementById('new-qr-url').href = origin + data.editorUrl;
        document.getElementById('new-qr-url').textContent = origin + data.editorUrl;
        document.getElementById('new-qr-token').textContent = data.token;
        document.getElementById('new-qr-result').classList.remove('hidden');
        loadQRList();
      } catch(e) { alert('Errore: ' + e.message); }
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-magic mr-2"></i>Genera QR Code';
    }

    async function loadQRList() {
      try {
        const res = await fetch('/api/admin/qr-list');
        const data = await res.json();
        const container = document.getElementById('qr-list');
        if (!data.qrCodes.length) {
          container.innerHTML = '<p class="text-gray-500 text-sm">Nessun QR generato</p>';
          return;
        }
        container.innerHTML = data.qrCodes.map(qr => \`
          <div class="bg-gray-700 rounded-xl p-3 flex items-center justify-between">
            <div>
              <span class="text-xs px-2 py-0.5 rounded-full font-semibold mr-2 \${qr.status === 'published' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}">\${qr.status}</span>
              <span class="text-gray-300 text-sm">\${qr.id}</span>
            </div>
            <a href="/editor/\${qr.token}" class="text-purple-400 hover:text-purple-300 text-sm transition" target="_blank">
              <i class="fas fa-external-link-alt"></i>
            </a>
          </div>
        \`).join('');
      } catch(e) {
        document.getElementById('qr-list').innerHTML = '<p class="text-red-400 text-sm">Errore nel caricamento</p>';
      }
    }

    loadQRList();
  </script>
</body>
</html>`
}

export default app
