export type DeviceStatus = 'online' | 'warning' | 'offline';
export type DataSource = 'DEMO' | 'REAL' | 'MIXED';

export interface Device {
  id: string;
  name: string;
  location: string;
  lat: number | null;
  lng: number | null;
  status: DeviceStatus;
  waterLevel: number | null;
  distanceToWater: number | null;
  rainfall24h: number | null;
  rainfallSinceBoot: number | null;
  rainTipsSinceBoot: number | null;
  battery: number | null;
  rssi: number | null;
  uptimeSeconds: number | null;
  firmware: string;
  lastSeen: string;
  source: 'DEMO' | 'REAL';
  notes: string;
}

export interface Occurrence {
  id: string;
  title: string;
  stationId: string;
  severity: 'attention' | 'warning' | 'critical';
  status: 'open' | 'investigating' | 'closed';
  createdAt: string;
  source: 'DEMO' | 'REAL';
  description: string;
}

export interface DashboardData {
  source: DataSource;
  metrics: {
    currentLevel: number | null;
    rainfall24h: number | null;
    activeStations: number;
    warningStations: number;
    offlineStations: number;
    openOccurrences: number;
    uptime: number;
  };
  devices: Device[];
  occurrences: Occurrence[];
  updatedAt: string;
}
