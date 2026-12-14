import { Activity, ArrowUpRight, CloudRain, Droplets, Map, RadioTower, ShieldCheck, TriangleAlert, Waves, WifiOff } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { DashboardData } from '../types';
import { GlassCard, SectionHeading, SourceTag } from '../components/GlassCard';
import { LineChart } from '../components/LineChart';

const hourLabels = ['08:12', '09:04', '10:17', '11:26', '12:40', '13:20', '14:05'];

export default function DashboardPage({ data, onNavigate }: { data: DashboardData; onNavigate: (page: string) => void }) {
  const { metrics } = data;
  const cards = [
    { label: 'Maior nível registrado', value: metrics.currentLevel === null ? '—' : `${metrics.currentLevel.toFixed(2)} m`, detail: metrics.currentLevel === null ? 'Aguardando leitura válida' : 'Entre as estações da origem ativa', icon: Droplets, tone: 'cyan' },
    { label: 'Chuva acumulada · 24h', value: metrics.rainfall24h === null ? '—' : `${metrics.rainfall24h.toFixed(1)} mm`, detail: metrics.rainfall24h === null ? 'Sem janela de 24h disponível' : data.source === 'DEMO' ? 'Valor sintético para demonstração' : 'Maior janela de 24h recebida', icon: CloudRain, tone: 'blue' },
    { label: 'Estações online', value: `${metrics.activeStations}`, detail: `${metrics.warningStations} em atenção · ${metrics.offlineStations} offline`, icon: RadioTower, tone: 'green' },
    { label: 'Ocorrências abertas', value: `${metrics.openOccurrences}`, detail: 'Registros no ambiente demonstrativo', icon: TriangleAlert, tone: 'amber' },
  ];
  return (
    <div className="page-stack">
      <SectionHeading eyebrow="VISÃO GERAL · SALVADOR / BA" title="Central de operações" description="Acompanhe estações, indicadores e ocorrências em um único ambiente." action={<SourceTag source={data.source}/>}/>
      <div className="metric-grid">
        {cards.map(({ label, value, detail, icon: Icon, tone }) => (
          <GlassCard className="metric-card" key={label}>
            <div className={`metric-icon ${tone}`}><Icon size={21}/></div>
            <span className="metric-label">{label}</span>
            <strong className="metric-value">{value}</strong>
            <span className="metric-detail">{detail}</span>
            <div className={`metric-glow ${tone}`}/>
          </GlassCard>
        ))}
      </div>

      <div className="dashboard-main-grid">
        <GlassCard className="overview-map-card">
          <div className="card-heading-row">
            <div><div className="eyebrow">GEOPROCESSAMENTO</div><h3>Estações monitoradas</h3><p className="muted small">Vista de demonstração da região de Salvador</p></div>
            <button className="text-action" onClick={() => onNavigate('map')}>Abrir mapa <ArrowUpRight size={16}/></button>
          </div>
          <div className="mini-map-art" role="img" aria-label="Representação visual ilustrativa das estações">
            <div className="map-grid-lines"/>
            <svg className="map-river" viewBox="0 0 700 340" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 230 C90 170 110 250 205 195 S340 80 410 130 S540 250 710 130"/><path d="M-20 278 C100 220 145 290 230 225 S370 125 438 160 S565 278 720 175"/></svg>
            <div className="mini-map-label label-north">SALVADOR · BA</div>
            {data.devices.map((device, index) => <button key={device.id} className={`mini-map-pin pin-${device.status}`} style={{ left: `${18 + (index * 19) % 72}%`, top: `${25 + (index * 17) % 54}%` }} title={device.name} onClick={() => onNavigate('map')}><span/></button>)}
            <div className="mini-map-legend"><span><i className="legend-dot green"/> Online</span><span><i className="legend-dot amber"/> Atenção</span><span><i className="legend-dot grey"/> Offline</span></div>
            <div className="mini-map-caption">{data.source === 'DEMO' ? 'PONTOS FICTÍCIOS · NÃO REPRESENTAM ESTAÇÕES REAIS' : 'VISUALIZAÇÃO DE DADOS MISTOS · CONFIRA A ORIGEM'}</div>
          </div>
        </GlassCard>
        <GlassCard className="alerts-card">
          <div className="card-heading-row"><div><div className="eyebrow">ACOMPANHAMENTO</div><h3>Ocorrências recentes</h3></div><button className="icon-button" onClick={() => onNavigate('occurrences')}><ArrowUpRight size={17}/></button></div>
          <div className="alert-list">
            {data.occurrences.slice(0, 4).map((occurrence) => (
              <div className="alert-list-item" key={occurrence.id}>
                <span className={`alert-mark ${occurrence.severity}`}><TriangleAlert size={16}/></span>
                <div className="alert-content"><strong>{occurrence.title}</strong><span>{occurrence.stationId}</span><small>{new Date(occurrence.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} · {occurrence.source}</small></div>
                <span className={`tiny-status ${occurrence.status}`}>{occurrence.status === 'open' ? 'Aberta' : occurrence.status === 'investigating' ? 'Análise' : 'Encerrada'}</span>
              </div>
            ))}
          </div>
          <button className="wide-soft-button" onClick={() => onNavigate('occurrences')}>Ver central de ocorrências <ArrowUpRight size={16}/></button>
        </GlassCard>
      </div>

      <div className="dashboard-bottom-grid">
        <GlassCard className="chart-card">
          <div className="card-heading-row"><div><div className="eyebrow">TELEMETRIA · DEMONSTRAÇÃO</div><h3>Tendência do nível da água</h3><p className="muted small">Série ilustrativa para validar a visualização</p></div><span className="chart-period">Últimas 10h</span></div>
          {data.source === 'DEMO' ? <><div className="chart-summary"><strong>1,24 m</strong><span><Activity size={14}/> série de exemplo</span></div><LineChart/><div className="chart-source-note"><i className="live-dot"/> {hourLabels[0]} — {hourLabels.at(-1)} · dados demonstrativos</div></> : <div className="history-unavailable"><Activity size={22}/><strong>Histórico por estação na área Dispositivos</strong><span>A curva real é exibida na tela Dispositivos, vinculada à estação selecionada e às leituras persistidas no PostgreSQL.</span></div>}
        </GlassCard>
        <GlassCard className="health-card">
          <div className="card-heading-row"><div><div className="eyebrow">SAÚDE DA REDE</div><h3>Disponibilidade</h3></div><ShieldCheck size={20}/></div>
          <div className="health-ring-wrap"><div className="health-ring" style={{ '--ring-progress': `${metrics.uptime}%` } as CSSProperties}><strong>{metrics.uptime}%</strong><span>online</span></div></div>
          <div className="health-breakdown"><div><span className="status-dot online"/> Operacionais <strong>{metrics.activeStations}</strong></div><div><span className="status-dot warning"/> Atenção <strong>{metrics.warningStations}</strong></div><div><span className="status-dot offline"/> Sem comunicação <strong>{metrics.offlineStations}</strong></div></div>
          <p className="muted micro-note">Indicador calculado sobre a origem ativa: estações reais quando disponíveis; caso contrário, cenário demonstrativo.</p>
        </GlassCard>
        <GlassCard className="quick-actions-card">
          <div className="eyebrow">ACESSO RÁPIDO</div><h3>Explore a plataforma</h3>
          <button className="quick-action" onClick={() => onNavigate('devices')}><span className="quick-action-icon"><RadioTower size={18}/></span><span><strong>Núcleo de dispositivos</strong><small>Diagnóstico e telemetria</small></span><ArrowUpRight size={16}/></button>
          <button className="quick-action" onClick={() => onNavigate('simulation')}><span className="quick-action-icon"><Waves size={18}/></span><span><strong>Laboratório de simulação</strong><small>Teste cenários controlados</small></span><ArrowUpRight size={16}/></button>
          <button className="quick-action" onClick={() => onNavigate('reports')}><span className="quick-action-icon"><Map size={18}/></span><span><strong>Análises e relatórios</strong><small>Consulte e exporte dados</small></span><ArrowUpRight size={16}/></button>
          <div className="offline-note"><WifiOff size={15}/> Monitoramento local preservado quando configurado no gateway.</div>
        </GlassCard>
      </div>
      <div className="dashboard-footer-note"><span>Atualizado {new Date(data.updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span><span>·</span><span>Ambiente de demonstração acadêmica</span></div>
    </div>
  );
}
