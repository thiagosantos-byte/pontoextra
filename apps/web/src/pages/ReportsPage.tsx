import { useMemo } from 'react';
import { Activity, Download, FileSpreadsheet, FileText } from 'lucide-react';
import type { DashboardData } from '../types';
import { GlassCard, SectionHeading, SourceTag } from '../components/GlassCard';
import { LineChart } from '../components/LineChart';

export default function ReportsPage({ data }: { data: DashboardData }) {
  const rows = useMemo(() => data.devices.map((device) => ({
    id: device.id,
    name: device.name,
    status: device.status,
    waterLevel: device.waterLevel ?? '',
    rainfall24h: device.rainfall24h ?? '',
    rainfallSinceBoot: device.rainfallSinceBoot ?? '',
    battery: device.battery ?? '',
    lastSeen: device.lastSeen,
    source: device.source,
  })), [data.devices]);

  function exportCsv() {
    const headers = ['ID', 'Estacao', 'Status', 'Nivel_agua_m', 'Chuva_24h_mm', 'Chuva_desde_boot_mm', 'Bateria_pct', 'Ultimo_contato', 'Fonte'];
    const csvRows = [headers, ...rows.map((row) => [row.id, row.name, row.status, row.waterLevel, row.rainfall24h, row.rainfallSinceBoot, row.battery, row.lastSeen, row.source])];
    const csv = '\uFEFF' + csvRows.map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'vigia-dagua-estacoes.csv'; link.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="page-stack">
      <SectionHeading eyebrow="DADOS E TRANSPARÊNCIA" title="Análises e relatórios" description="Consulte a telemetria carregada e exporte uma visão tabular das estações." action={<SourceTag source={data.source}/>}/>
      <div className="report-kpi-grid">
        <GlassCard><span className="summary-label">Estações no conjunto</span><strong>{data.devices.length}</strong><small>Registros disponíveis</small></GlassCard>
        <GlassCard><span className="summary-label">Nível máximo</span><strong>{data.metrics.currentLevel === null ? '—' : `${data.metrics.currentLevel.toFixed(2)} m`}</strong><small>Entre leituras válidas</small></GlassCard>
        <GlassCard><span className="summary-label">Chuva máxima 24h</span><strong>{data.metrics.rainfall24h === null ? '—' : `${data.metrics.rainfall24h.toFixed(1)} mm`}</strong><small>Somente quando há janela válida de 24h</small></GlassCard>
        <GlassCard><span className="summary-label">Ocorrências</span><strong>{data.occurrences.length}</strong><small>Registros carregados</small></GlassCard>
      </div>
      <GlassCard className="report-chart-card"><div className="card-heading-row"><div><div className="eyebrow">SÉRIE TEMPORAL</div><h3>Variação demonstrativa do nível</h3><p className="muted small">Série ilustrativa de interface; não representa os pacotes reais recebidos via MQTT.</p></div><Activity size={19}/></div><LineChart/></GlassCard>
      <GlassCard className="report-table-card">
        <div className="card-heading-row"><div><h3>Exportação de estações</h3><p className="muted small">CSV com fonte e status para não confundir dados de demonstração e campo.</p></div><button className="primary-button" onClick={exportCsv}><Download size={16}/> Exportar CSV</button></div>
        <div className="table-wrap"><table><thead><tr><th>Estação</th><th>Status</th><th>Nível</th><th>Chuva 24h</th><th>Chuva desde boot</th><th>Bateria</th><th>Fonte</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.name}</strong><small>{row.id}</small></td><td><span className={`device-state ${row.status}`}>{row.status === 'online' ? 'Online' : row.status === 'warning' ? 'Atenção' : 'Offline'}</span></td><td className="mono-number">{row.waterLevel === '' ? '—' : `${Number(row.waterLevel).toFixed(2)} m`}</td><td className="mono-number">{row.rainfall24h === '' ? '—' : `${row.rainfall24h} mm`}</td><td className="mono-number">{row.rainfallSinceBoot === '' ? '—' : `${Number(row.rainfallSinceBoot).toFixed(1)} mm`}</td><td>{row.battery === '' ? '—' : `${row.battery}%`}</td><td><SourceTag source={row.source}/></td></tr>)}</tbody></table></div>
        <div className="report-footnote"><FileSpreadsheet size={15}/> Exportação CSV disponível nesta versão. Relatórios PDF serão adicionados após consolidar o modelo de dados e histórico.</div>
      </GlassCard>
      <div className="report-export-note"><FileText size={16}/> O CSV separa Chuva 24h de Chuva desde boot. O firmware atual publica somente o acumulado desde a inicialização; não há cálculo de janela móvel de 24 horas.</div>
    </div>
  );
}
