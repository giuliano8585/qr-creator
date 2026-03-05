-- QR Experience Creator - Schema iniziale

CREATE TABLE IF NOT EXISTS qr_codes (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  project_data TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  published_at DATETIME
);

CREATE INDEX IF NOT EXISTS idx_qr_token ON qr_codes(token);
CREATE INDEX IF NOT EXISTS idx_qr_status ON qr_codes(status);

-- Inserisce alcuni QR di test
INSERT OR IGNORE INTO qr_codes (id, token, status) VALUES 
  ('qr-demo-001', 'demo-token-abc123', 'pending'),
  ('qr-demo-002', 'demo-token-xyz789', 'pending'),
  ('qr-demo-003', 'demo-token-test456', 'pending');
