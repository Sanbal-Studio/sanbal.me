CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY,
  app TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  email TEXT,
  device TEXT,
  screenshot TEXT,
  notice TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  status TEXT NOT NULL DEFAULT 'open',
  notified_at INTEGER
);
CREATE INDEX IF NOT EXISTS inquiry_expiry ON inquiries(created_at);
CREATE INDEX IF NOT EXISTS inquiry_pending ON inquiries(created_at) WHERE notified_at IS NULL;
