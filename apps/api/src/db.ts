import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config({ path: '../../.env' });

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, max: 8, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000 })
  : null;

export function databaseConfigured() { return Boolean(pool); }

export async function initializeDatabase() {
  if (!pool) return;
  await pool.query(`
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
  `);
}

export async function loadPersistedDevices() {
  if (!pool) return [];
  const result = await pool.query(`
    SELECT d.*, t.water_level_m, t.rainfall_24h_mm, t.rainfall_since_boot_mm, t.distance_m, t.battery_pct, t.rssi_dbm, t.raw_payload
    FROM devices d
    LEFT JOIN LATERAL (
      SELECT water_level_m, rainfall_24h_mm, rainfall_since_boot_mm, distance_m, battery_pct, rssi_dbm, raw_payload
      FROM telemetry_readings WHERE device_id = d.id ORDER BY measured_at DESC LIMIT 1
    ) t ON true
    WHERE d.source = 'REAL'
  `);
  return result.rows.map((row) => ({
    id: String(row.id), name: String(row.name), location: row.location ?? 'Localização não cadastrada',
    lat: row.latitude === null ? null : Number(row.latitude), lng: row.longitude === null ? null : Number(row.longitude),
    status: row.status as 'online' | 'warning' | 'offline',
    waterLevel: row.water_level_m === null ? null : Number(row.water_level_m),
    distanceToWater: row.distance_m === null ? null : Number(row.distance_m),
    rainfall24h: row.rainfall_24h_mm === null ? null : Number(row.rainfall_24h_mm),
    rainfallSinceBoot: row.rainfall_since_boot_mm === null ? null : Number(row.rainfall_since_boot_mm),
    rainTipsSinceBoot: typeof row.raw_payload?.rainTipsSinceBoot === 'number' ? row.raw_payload.rainTipsSinceBoot : null,
    uptimeSeconds: typeof row.raw_payload?.uptimeSeconds === 'number' ? row.raw_payload.uptimeSeconds : null,
    battery: row.battery_pct === null ? null : Number(row.battery_pct),
    rssi: row.rssi_dbm === null ? null : Number(row.rssi_dbm),
    firmware: row.firmware ?? 'desconhecido', lastSeen: row.last_seen?.toISOString?.() ?? new Date().toISOString(),
    source: 'REAL' as const, notes: 'Dispositivo recuperado do PostgreSQL. Coordenadas devem ser cadastradas após validação.',
  }));
}

export async function persistTelemetry(input: {
  id: string; status: 'online' | 'warning'; waterLevel: number | null; rainfall24h: number | null; rainfallSinceBoot: number | null;
  distance: number | null; battery: number | null; rssi: number | null; firmware: string; payload: Record<string, unknown>;
}) {
  if (!pool) return;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      INSERT INTO devices (id, name, status, firmware, source, last_seen, updated_at)
      VALUES ($1, $2, $3, $4, 'REAL', NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, firmware = EXCLUDED.firmware, source = 'REAL', last_seen = NOW(), updated_at = NOW()
    `, [input.id, `Dispositivo ${input.id}`, input.status, input.firmware]);
    await client.query(`
      INSERT INTO telemetry_readings
      (device_id, water_level_m, rainfall_24h_mm, rainfall_since_boot_mm, distance_m, battery_pct, rssi_dbm, firmware, source, raw_payload)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'REAL',$9::jsonb)
    `, [input.id, input.waterLevel, input.rainfall24h, input.rainfallSinceBoot, input.distance, input.battery, input.rssi, input.firmware, JSON.stringify(input.payload)]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function loadTelemetryHistory(deviceId: string, limit = 100) {
  if (!pool) return [];
  const result = await pool.query(`
    SELECT measured_at, water_level_m, rainfall_24h_mm, rainfall_since_boot_mm, battery_pct, rssi_dbm, firmware, source
    FROM telemetry_readings WHERE device_id = $1 ORDER BY measured_at DESC LIMIT $2
  `, [deviceId, Math.min(Math.max(limit, 1), 500)]);
  return result.rows;
}
