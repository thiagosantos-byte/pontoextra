import { useEffect, useMemo, useState } from 'react';
import { BatteryFull, Cable, CheckCircle2, ChevronRight, CircleAlert, Cpu, Download, Gauge, RadioTower, RefreshCw, Signal, SlidersHorizontal, TerminalSquare, WifiOff, Waves, TimerReset } from 'lucide-react';
import type { Device } from '../types';
import { loadTelemetryHistory, type TelemetryPoint } from '../api';
import { LineChart } from '../components/LineChart';
import { GlassCard, SectionHeading, SourceTag } from '../components/GlassCard';

const statusLabel = { online: 'Online', warning: 'Atenção', offline: 'Offline' };

export default function DevicesPage({ devices, mqttConnected }: { devices: Device[]; mqttConnected: boolean }) {
  const [selectedId, setSelectedId] = useState(devices[0]?.id ?? '');
  const [diagnostic, setDiagnostic] = useState(false);
  const [diagnosticResult, setDiagnosticResult] = useState('');
  const [interval, setInterval] = useState('10');
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState<TelemetryPoint[]>([]);
  const [historyState, setHistoryState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const selected = useMemo(() => devices.find((device) => device.id === selectedId) ?? devices[0], [devices, selectedId]);

  useEffect(() => {
    let active = true;
    setHistory([]);
    if (!selected || selected.source !== 'REAL') {
      setHistoryState('unavailable');
      return () => { active = false; };
    }
    setHistoryState('loading');
    loadTelemetryHistory(selected.id).then((items) => {
      if (!active) return;
      setHistory(items);
      setHistoryState(items.length ? 'ready' : 'unavailable');
    }).catch(() => {
      if (!active) return;
      setHistoryState('unavailable');
    });
    return () => { active = false; };
  }, [selected?.id, selected?.source, selected?.lastSeen]);

  if (!selected) return <GlassCard><p>Nenhum dispositivo disponível.</p></GlassCard>;
  const isReal = selected.source === 'REAL';

  const runDiagnostic = () => {
    setDiagnostic(true);
    setDiagnosticResult('');
    window.setTimeout(() => {
      setDiagnostic(false);
      setDiagnosticResult(selected.status === 'offline'
        ? 'Diagnóstico: sem comunicação recente. Verifique alimentação, sinal Wi-Fi, broker MQTT e o último pacote recebido.'
        : selected.status === 'warning'
          ? 'Diagnóstico: o dispositivo comunica, mas o sensor de nível não apresentou uma leitura válida. Verifique alimentação, cabeamento e ecos do ultrassônico.'
          : isReal
            ? 'Diagnóstico preliminar: telemetria REAL recebida via MQTT. Compare o nível e a distância com uma referência física antes de usar a informação operacionalmente.'
            : 'Diagnóstico demonstrativo concluído. Os dados exibidos não vieram de um ESP32 físico.');
    }, 1200);
  };

  const uptimeLabel = selected.uptimeSeconds === null
    ? 'N/D'
    : selected.uptimeSeconds >= 3600
      ? `${Math.floor(selected.uptimeSeconds / 3600)} h ${Math.floor((selected.uptimeSeconds % 3600) / 60)} min`
      : `${Math.floor(selected.uptimeSeconds / 60)} min`;

  return (
    <div className="page-stack">
      <SectionHeading eyebrow="GESTÃO DE HARDWARE · ESP32 / MQTT" title="Núcleo de dispositivos" description="Inspecione telemetria, sinal, firmware e saúde dos sensores. O gêmeo digital acompanha o estado recebido, sem fingir ser uma renderização física do circuito." action={<SourceTag source={devices.some((device) => device.source === 'REAL') ? devices.some((device) => device.source === 'DEMO') ? 'MIXED' : 'REAL' : 'DEMO'}/>}/>
      <div className="device-workspace">
        <GlassCard className="device-list-panel">
          <div className="card-heading-row"><div><h3>Estações cadastradas</h3><p className="muted small">{devices.length} dispositivos no ambiente</p></div><RadioTower size={19}/></div>
          <div className="device-selector-list">
            {devices.map((device) => (
              <button key={device.id} className={`device-selector ${selectedId === device.id ? 'selected' : ''}`} onClick={() => { setSelectedId(device.id); setSaved(false); setDiagnosticResult(''); }}>
                <div className={`device-avatar ${device.status}`}><Cpu size={19}/></div>
                <div className="device-selector-copy"><strong>{device.name}</strong><small>{device.id}</small><span className={`device-state ${device.status}`}>{statusLabel[device.status]} · {device.source}</span></div>
                <ChevronRight size={16}/>
              </button>
            ))}
          </div>
          <div className="device-add-hint"><CircleAlert size={16}/><span>O cadastro físico requer provisionamento de identidade, coordenadas validadas e credenciais MQTT individuais.</span></div>
        </GlassCard>

        <div className="device-detail-stack">
          <GlassCard className="device-hero-card">
            <div className="device-hero-top"><div><div className="eyebrow">IDENTIFICAÇÃO DO DISPOSITIVO</div><h3>{selected.name}</h3><p className="muted small">{selected.id} · {selected.location}</p></div><SourceTag source={selected.source}/></div>
            <div className="device-health-line"><div className={`device-large-status ${selected.status}`}><Cpu size={32}/><span className="status-pulse"/></div><div className="device-health-copy"><strong>{statusLabel[selected.status]}</strong><span>{selected.status === 'offline' ? 'Sem telemetria recente.' : selected.status === 'warning' ? 'Pacote recebido, mas o sensor de nível está sem leitura válida.' : isReal ? 'Telemetria de campo recebida via MQTT.' : 'Estação fictícia para validar os fluxos da interface.'}</span></div><button className="soft-button" onClick={runDiagnostic} disabled={diagnostic}>{diagnostic ? <RefreshCw size={16} className="spin"/> : <Gauge size={16}/>} {diagnostic ? 'Analisando' : 'Executar diagnóstico'}</button></div>

            <div className="device-twin-panel">
              <div className="device-twin-copy"><div className="eyebrow">GÊMEO DIGITAL DO NÓ</div><h4>ESP32 · estação hidrológica</h4><p>{isReal ? 'Indicadores do modelo vinculados ao último pacote recebido.' : 'Prévia de bancada conceitual, com telemetria fictícia.'}</p><div className="twin-legend"><span><i className={`twin-led ${selected.status}`}/> Estado do nó</span><span><i className={`twin-led ${mqttConnected && isReal ? 'online' : 'idle'}`}/> Broker MQTT</span></div></div>
              <div className={`esp32-twin-visual status-${selected.status}`} aria-label={`Gêmeo digital ilustrativo de uma estação ESP32 em estado ${statusLabel[selected.status]}`}>
                <div className="twin-glow"/>
                <div className="esp32-board">
                  <div className="board-antenna"><span/><span/><span/><span/><span/></div>
                  <div className="board-pin-row pins-left">{Array.from({ length: 8 }, (_, index) => <i key={index}/>)}</div>
                  <div className="board-pin-row pins-right">{Array.from({ length: 8 }, (_, index) => <i key={index}/>)}</div>
                  <div className="board-usb"/>
                  <div className="board-chip"><small>ESPRESSIF</small><strong>ESP32</strong><span>DUAL CORE</span></div>
                  <div className="board-component component-a"/><div className="board-component component-b"/><div className="board-component component-c"/>
                  <div className="board-led led-power"/><div className="board-led led-status"/><div className="board-sensor-port"><span/><span/><span/><span/></div>
                </div>
                <div className="twin-shadow"/>
                <div className="twin-caption"><span>ESP32 DEVKIT · MODELO VISUAL</span><span>{isReal ? 'TELEMETRIA REAL' : 'DEMONSTRAÇÃO'}</span></div>
              </div>
            </div>

            <div className="device-metric-grid">
              <div className="device-metric"><span><Waves size={15}/> Nível de água</span><strong>{selected.waterLevel === null ? '—' : `${selected.waterLevel.toFixed(2)} m`}</strong></div>
              <div className="device-metric"><span><Gauge size={15}/> Distância medida</span><strong>{selected.distanceToWater === null ? '—' : `${selected.distanceToWater.toFixed(2)} m`}</strong></div>
              <div className="device-metric"><span><Signal size={15}/> Sinal Wi-Fi</span><strong>{selected.rssi === null ? '—' : `${selected.rssi} dBm`}</strong></div>
              <div className="device-metric"><span><BatteryFull size={15}/> Bateria</span><strong>{selected.battery === null ? 'N/D' : `${selected.battery}%`}</strong></div>
              <div className="device-metric"><span><Waves size={15}/> Chuva desde boot</span><strong>{selected.rainfallSinceBoot === null ? '—' : `${selected.rainfallSinceBoot.toFixed(1)} mm`}</strong></div>
              <div className="device-metric"><span><TimerReset size={15}/> Uptime</span><strong>{uptimeLabel}</strong></div>
            </div>
            {diagnosticResult && <div className={selected.status === 'offline' || selected.status === 'warning' ? 'inline-warning' : 'inline-success'}>{diagnosticResult}</div>}
            <div className="device-meta-row"><span>Firmware <strong>{selected.firmware}</strong></span><span>Último pacote <strong>{new Date(selected.lastSeen).toLocaleString('pt-BR')}</strong></span><span>Broker <strong>{mqttConnected ? 'Conectado' : 'Desconectado'}</strong></span></div>
            {isReal && selected.battery === null && <div className="device-add-hint"><CircleAlert size={15}/> A bateria aparece como N/D porque o firmware de referência ainda não possui divisor de tensão/ADC configurado.</div>}
          </GlassCard>

          <GlassCard className="device-history-card">
            <div className="card-heading-row"><div><h3>Histórico de telemetria</h3><p className="muted small">{isReal ? 'Leituras armazenadas no PostgreSQL para esta estação.' : 'A série de demonstração não é apresentada como histórico físico.'}</p></div><span className="history-count">{isReal && historyState === 'ready' ? `${history.length} pontos` : isReal && historyState === 'loading' ? 'Consultando' : 'Sem histórico'}</span></div>
            {isReal && historyState === 'loading' ? <div className="history-placeholder">Consultando leituras registradas…</div> : isReal && history.length ? <LineChart values={history.slice().reverse().map((point) => point.water_level_m).filter((value): value is number => value !== null)} ariaLabel={`Histórico real de nível da água da estação ${selected.name}`}/> : <div className="history-placeholder">{isReal ? 'Nenhuma leitura persistida disponível. Verifique DATABASE_URL e aguarde a chegada de telemetria MQTT.' : 'Esta estação usa valores demonstrativos. O gráfico real aparecerá quando um ESP32 cadastrado enviar leituras e o PostgreSQL estiver configurado.'}</div>}
            {isReal && history.length > 0 && <div className="history-footnote">Última leitura registrada: {new Date(history[0].measured_at).toLocaleString('pt-BR')} · Firmware: {history[0].firmware ?? 'N/D'}</div>}
          </GlassCard>

          <div className="device-config-grid">
            <GlassCard className="config-panel">
              <div className="card-heading-row"><div><h3>Parâmetros de leitura</h3><p className="muted small">Pré-visualização local de configuração</p></div><SlidersHorizontal size={18}/></div>
              <label className="field-label" htmlFor="read-interval">Intervalo de leitura</label>
              <select id="read-interval" className="glass-select" value={interval} onChange={(event) => { setInterval(event.target.value); setSaved(false); }}>
                <option value="5">5 segundos</option><option value="10">10 segundos</option><option value="15">15 segundos</option><option value="30">30 segundos</option><option value="60">60 segundos</option>
              </select>
              <div className="config-info"><Cable size={15}/> O valor é apenas uma prévia. O envio ao hardware exige autorização de operador e confirmação do dispositivo.</div>
              <button className="primary-button full-width" onClick={() => setSaved(true)}><CheckCircle2 size={16}/> Salvar prévia</button>
              {saved && <div className="inline-success">Prévia salva localmente: leitura a cada {interval}s. Nenhum comando foi enviado ao ESP32.</div>}
            </GlassCard>
            <GlassCard className="config-panel">
              <div className="card-heading-row"><div><h3>Firmware e manutenção</h3><p className="muted small">Estado do ciclo de atualização</p></div><Download size={18}/></div>
              <div className="firmware-row"><span>Versão instalada</span><strong>{selected.firmware}</strong></div>
              <div className="firmware-row"><span>Canal</span><strong>Firmware de referência</strong></div>
              <div className="firmware-row"><span>OTA</span><span className="status-pill disabled">Não implementado</span></div>
              <button className="soft-button full-width" disabled title="OTA exige atualização assinada, rollback e validação de bancada."><Download size={16}/> Preparar atualização OTA</button>
            </GlassCard>
          </div>
          <GlassCard className="diagnostic-log-card">
            <div className="card-heading-row"><div><h3>Console de diagnóstico</h3><p className="muted small">Resumo do último pacote e da comunicação</p></div><TerminalSquare size={18}/></div>
            <div className="terminal-window">
              <div><span className="terminal-info">[NODE]</span> {selected.id} · origem={selected.source}</div>
              <div><span className="terminal-info">[FW]</span> {selected.firmware} · uptime={selected.uptimeSeconds === null ? 'N/D' : `${selected.uptimeSeconds}s`}</div>
              <div><span className={selected.status === 'offline' || selected.status === 'warning' ? 'terminal-error' : 'terminal-info'}>[{selected.status === 'offline' || selected.status === 'warning' ? 'WARN' : 'INFO'}]</span> {selected.notes}</div>
              <div><span className={mqttConnected && isReal ? 'terminal-info' : 'terminal-error'}>[MQTT]</span> {mqttConnected ? 'Broker conectado na API.' : 'Broker não conectado à API.'}</div>
            </div>
            <div className="terminal-footnote"><WifiOff size={14}/> O indicador MQTT mostra a conexão API ↔ broker; ele não substitui a confirmação de comunicação individual com o ESP32.</div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
