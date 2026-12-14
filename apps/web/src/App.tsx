import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, BarChart3, BellRing, ChevronDown, Cpu, FlaskConical, LayoutDashboard, Map, Moon, ShieldCheck, Sun, Droplets, Menu, X } from 'lucide-react';
import type { DashboardData } from './types';
import { demoDashboard, loadDashboard, loadDevices, loadHealth, loadOccurrences } from './api';
import DashboardPage from './pages/DashboardPage';
import MapPage from './pages/MapPage';
import DevicesPage from './pages/DevicesPage';
import SimulationPage from './pages/SimulationPage';
import OccurrencesPage from './pages/OccurrencesPage';
import ReportsPage from './pages/ReportsPage';
import NaiaAssistant from './components/NaiaAssistant';

const navigation = [
  { id: 'dashboard', label: 'Central', icon: LayoutDashboard },
  { id: 'map', label: 'Mapa', icon: Map },
  { id: 'devices', label: 'Dispositivos', icon: Cpu },
  { id: 'simulation', label: 'Simulação', icon: FlaskConical },
  { id: 'occurrences', label: 'Ocorrências', icon: BellRing },
  { id: 'reports', label: 'Relatórios', icon: BarChart3 },
];

const pageTitles: Record<string, string> = {
  dashboard: 'Central de operações', map: 'Mapa operacional', devices: 'Núcleo de dispositivos', simulation: 'Laboratório de simulação', occurrences: 'Central de ocorrências', reports: 'Análises e relatórios',
};

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => localStorage.getItem('vigia-theme') === 'dark' ? 'dark' : 'light');
  const [role, setRole] = useState<'visitante' | 'operador' | 'administrador'>(() => (localStorage.getItem('vigia-role') as 'visitante' | 'operador' | 'administrador') ?? 'visitante');
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [data, setData] = useState<DashboardData>(demoDashboard);
  const [connection, setConnection] = useState<'connected' | 'disconnected' | 'demo'>('demo');
  const [aiMode, setAiMode] = useState<'provider' | 'demo'>('demo');

  const refresh = useCallback(async () => {
    const [dashboard, devices, occurrences, health] = await Promise.all([loadDashboard(), loadDevices(), loadOccurrences(), loadHealth().catch(() => null)]);
    setData({ ...dashboard, devices, occurrences });
    setConnection(health?.mqtt === 'connected' ? 'connected' : health ? 'disconnected' : 'demo');
    setAiMode(health?.aiMode === 'provider' ? 'provider' : 'demo');
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(() => void refresh(), 15000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('vigia-theme', theme);
  }, [theme]);
  useEffect(() => { localStorage.setItem('vigia-role', role); }, [role]);

  const currentNav = useMemo(() => navigation.find((item) => item.id === page) ?? navigation[0], [page]);
  const navigate = (nextPage: string) => { setPage(nextPage); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div className="app-shell" data-theme={theme}>
      <div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="ambient ambient-three"/>
      <header className="topbar glass-surface">
        <button className="brand-lockup" onClick={() => navigate('dashboard')} aria-label="Ir para a central de operações">
          <span className="brand-mark"><Droplets size={23}/></span>
          <span className="brand-copy"><strong>VIGIA D’ÁGUA</strong><small>MONITORAMENTO INTELIGENTE</small></span>
        </button>
        <nav className={`main-navigation ${menuOpen ? 'open' : ''}`} aria-label="Navegação principal">
          {navigation.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => navigate(id)}><Icon size={16}/><span>{label}</span></button>)}
        </nav>
        <div className="topbar-actions">
          <div className="connection-pill"><i className={connection === 'connected' ? 'connected' : connection === 'disconnected' ? 'disconnected' : 'demo'}/><span>{connection === 'connected' ? 'MQTT conectado' : connection === 'disconnected' ? 'MQTT desconectado' : 'API em demonstração'}</span></div>
          <div className="profile-menu-wrap">
            <button className="profile-trigger" onClick={() => setProfileOpen((v) => !v)}><span className="profile-avatar"><ShieldCheck size={16}/></span><span className="profile-label">{role === 'visitante' ? 'Visitante' : role === 'operador' ? 'Operador' : 'Administrador'}</span><ChevronDown size={14}/></button>
            {profileOpen && <div className="profile-popover"><div className="popover-eyebrow">PERFIL DE DEMONSTRAÇÃO</div>{(['visitante', 'operador', 'administrador'] as const).map((value) => <button key={value} onClick={() => { setRole(value); setProfileOpen(false); }} className={role === value ? 'chosen' : ''}><span>{value === 'visitante' ? 'Visitante' : value === 'operador' ? 'Operador' : 'Administrador'}</span>{role === value && <Activity size={14}/>}</button>)}<small>Perfis demonstrativos, sem autenticação de produção.</small></div>}
          </div>
          <button className="theme-toggle" onClick={() => setTheme((old) => old === 'light' ? 'dark' : 'light')} aria-label={theme === 'light' ? 'Ativar modo escuro' : 'Ativar modo claro'}>{theme === 'light' ? <Moon size={17}/> : <Sun size={17}/>}</button>
          <button className="mobile-menu-button" onClick={() => setMenuOpen((v) => !v)} aria-label="Abrir menu">{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
        </div>
      </header>

      <main className="main-content">
        <div className="mobile-page-context"><span>{currentNav.label}</span><small>VIGIA D’ÁGUA</small></div>
        {page === 'dashboard' && <DashboardPage data={data} onNavigate={navigate}/>}
        {page === 'map' && <MapPage devices={data.devices}/>}
        {page === 'devices' && <DevicesPage devices={data.devices} mqttConnected={connection === 'connected'}/>}
        {page === 'simulation' && <SimulationPage/>}
        {page === 'occurrences' && <OccurrencesPage occurrences={data.occurrences}/>}
        {page === 'reports' && <ReportsPage data={data}/>}
      </main>
      <footer className="app-footer"><span><Droplets size={14}/> VIGIA D’ÁGUA <i/> Protótipo acadêmico · telemetria com origem identificada</span><span>Space Grotesk · Manrope · IBM Plex Mono</span></footer>
      <NaiaAssistant data={data} page={pageTitles[page] ?? page} aiMode={aiMode}/>
    </div>
  );
}
