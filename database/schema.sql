-- Esquema inicial do VIGIA D’ÁGUA. Revisar índices/retencao antes de produção.
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  status TEXT NOT NULL CHECK (status IN ('online','warning','offline')),
  firmware TEXT,
  source TEXT NOT NULL DEFAULT 'REAL' CHECK (source IN ('DEMO','REAL')),
  last_seen TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS telemetry_readings (
  id BIGSERIAL PRIMARY KEY,
  device_id TEXT NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  measured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  water_level_m DOUBLE PRECISION,
  rainfall_24h_mm DOUBLE PRECISION,
  rainfall_since_boot_mm DOUBLE PRECISION,
  distance_m DOUBLE PRECISION,
  battery_pct DOUBLE PRECISION,
  rssi_dbm INTEGER,
  firmware TEXT,
  source TEXT NOT NULL DEFAULT 'REAL' CHECK (source IN ('DEMO','REAL')),
  raw_payload JSONB
);
CREATE INDEX IF NOT EXISTS idx_telemetry_device_time ON telemetry_readings(device_id, measured_at DESC);

CREATE TABLE IF NOT EXISTS occurrences (
  id TEXT PRIMARY KEY,
  device_id TEXT REFERENCES devices(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('attention','warning','critical')),
  status TEXT NOT NULL CHECK (status IN ('open','investigating','closed')),
  source TEXT NOT NULL DEFAULT 'REAL' CHECK (source IN ('DEMO','REAL')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_occurrences_status_created ON occurrences(status, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_events (
  id BIGSERIAL PRIMARY KEY,
  actor_id TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  source TEXT NOT NULL DEFAULT 'REAL',
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
