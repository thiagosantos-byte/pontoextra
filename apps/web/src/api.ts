import type { DashboardData, Device, Occurrence } from './types';

const API_URL = import.meta.env.VITE_API_URL ?? '/api';

export const demoDevices: Device[] = [
  { id: 'EST-DEMO-001', name: 'Estação Orla Norte', location: 'Salvador · ponto demonstrativo', lat: -12.964, lng: -38.505, status: 'online', waterLevel: 1.24, distanceToWater: 1.26, rainfall24h: 18, rainfallSinceBoot: null, rainTipsSinceBoot: null, battery: 96, rssi: -58, uptimeSeconds: null, firmware: '0.1.0-demo', lastSeen: new Date().toISOString(), source: 'DEMO', notes: 'Coordenada e telemetria ilustrativas; não representam sensor implantado.' },
  { id: 'EST-DEMO-002', name: 'Estação Vale Central', location: 'Salvador · ponto demonstrativo', lat: -12.978, lng: -38.493, status: 'warning', waterLevel: 1.61, distanceToWater: 0.89, rainfall24h: 34, rainfallSinceBoot: null, rainTipsSinceBoot: null, battery: 83, rssi: -71, uptimeSeconds: null, firmware: '0.1.0-demo', lastSeen: new Date(Date.now() - 120000).toISOString(), source: 'DEMO', notes: 'Coordenada e telemetria ilustrativas; não representam sensor implantado.' },
  { id: 'EST-DEMO-003', name: 'Estação Parque Leste', location: 'Salvador · ponto demonstrativo', lat: -12.951, lng: -38.478, status: 'offline', waterLevel: null, distanceToWater: null, rainfall24h: null, rainfallSinceBoot: null, rainTipsSinceBoot: null, battery: null, rssi: null, uptimeSeconds: null, firmware: '0.1.0-demo', lastSeen: new Date(Date.now() - 3600000).toISOString(), source: 'DEMO', notes: 'Estação fictícia para demonstrar estado offline.' },
  { id: 'EST-DEMO-004', name: 'Estação Baía Sul', location: 'Salvador · ponto demonstrativo', lat: -12.992, lng: -38.512, status: 'online', waterLevel: 0.86, distanceToWater: 1.64, rainfall24h: 11, rainfallSinceBoot: null, rainTipsSinceBoot: null, battery: 91, rssi: -63, uptimeSeconds: null, firmware: '0.1.0-demo', lastSeen: new Date().toISOString(), source: 'DEMO', notes: 'Coordenada e telemetria ilustrativas; não representam sensor implantado.' },
];

export const demoOccurrences: Occurrence[] = [
  { id: 'OC-DEMO-001', title: 'Elevação simulada do nível', stationId: 'EST-DEMO-002', severity: 'attention', status: 'open', createdAt: new Date(Date.now() - 18 * 60000).toISOString(), source: 'DEMO', description: 'Cenário demonstrativo: tendência de elevação configurada no laboratório.' },
  { id: 'OC-DEMO-002', title: 'Estação sem comunicação', stationId: 'EST-DEMO-003', severity: 'warning', status: 'investigating', createdAt: new Date(Date.now() - 54 * 60000).toISOString(), source: 'DEMO', description: 'Estação fictícia marcada como offline para validar o fluxo de diagnóstico.' },
];

export const demoDashboard: DashboardData = {
  source: 'DEMO',
  metrics: { currentLevel: 1.61, rainfall24h: 34, activeStations: 2, warningStations: 1, offlineStations: 1, openOccurrences: 2, uptime: 50 },
  devices: demoDevices,
  occurrences: demoOccurrences,
  updatedAt: new Date().toISOString(),
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? `API ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function loadDashboard(): Promise<DashboardData> {
  try { return await request<DashboardData>('/dashboard'); }
  catch { return demoDashboard; }
}

export async function loadDevices(): Promise<Device[]> {
  try { const result = await request<{ data: Device[] }>('/devices'); return result.data; }
  catch { return demoDevices; }
}

export async function loadOccurrences(): Promise<Occurrence[]> {
  try { const result = await request<{ data: Occurrence[] }>('/occurrences'); return result.data; }
  catch { return demoOccurrences; }
}


export interface TelemetryPoint {
  measured_at: string;
  water_level_m: number | null;
  rainfall_24h_mm: number | null;
  rainfall_since_boot_mm: number | null;
  battery_pct: number | null;
  rssi_dbm: number | null;
  firmware: string | null;
  source: string;
}

export async function loadTelemetryHistory(deviceId: string): Promise<TelemetryPoint[]> {
  const result = await request<{ data: TelemetryPoint[]; source: string }>(`/telemetry/${encodeURIComponent(deviceId)}?limit=120`);
  return result.data;
}

export type SimulationScenario = 'rain-rise' | 'sensor-failure' | 'network-loss' | 'recovery';
export interface SimulationResult {
  active: boolean;
  scenario: SimulationScenario;
  intensity: number;
  waterLevel: number | null;
  rainfall: number | null;
  state: 'rising' | 'sensor-failure' | 'network-loss' | 'recovered';
  message: string;
  updatedAt: string;
}

export function calculateLocalSimulation(scenario: SimulationScenario, intensity: number): SimulationResult {
  const bounded = Math.max(0, Math.min(100, intensity));
  const common = { active: true, scenario, intensity: bounded, updatedAt: new Date().toISOString() };
  switch (scenario) {
    case 'rain-rise':
      return { ...common, state: 'rising', waterLevel: Number((0.35 + bounded / 100 * 2.4).toFixed(2)), rainfall: Number((bounded * 1.25).toFixed(1)), message: 'A precipitação sintética foi aplicada e o nível de água subiu de forma proporcional. Nenhum ESP32 recebeu comandos.' };
    case 'sensor-failure':
      return { ...common, state: 'sensor-failure', waterLevel: null, rainfall: null, message: 'Falha sintética: a estação continua no cenário, mas a leitura do sensor foi marcada como indisponível.' };
    case 'network-loss':
      return { ...common, state: 'network-loss', waterLevel: null, rainfall: null, message: 'Perda de comunicação simulada entre estação e gateway. A telemetria foi interrompida apenas neste laboratório.' };
    case 'recovery':
      return { ...common, state: 'recovered', waterLevel: Number((0.55 + bounded / 100 * 0.45).toFixed(2)), rainfall: null, message: 'Reconexão sintética concluída. A estação voltou a comunicar; a leitura exibida é ilustrativa.' };
  }
}

export async function runSimulation(input: { scenario: SimulationScenario; intensity: number; enabled: boolean }) {
  return request<{ source: string; simulation: SimulationResult; message: string }>('/simulation', {
    method: 'POST', body: JSON.stringify(input),
  });
}

export async function askNaia(message: string, context?: Record<string, unknown>) {
  return request<{ assistant: string; mode: string; response: string; evidence: string; source: string; generatedAt: string }>('/assistant', {
    method: 'POST', body: JSON.stringify({ message, context }),
  });
}

export async function loadHealth() {
  return request<{ status: string; mqtt: string; hardwareCommandsEnabled: boolean; aiMode: string; database: string; uptimeSeconds: number }>('/health');
}
