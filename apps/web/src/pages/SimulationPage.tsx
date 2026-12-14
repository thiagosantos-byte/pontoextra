import { useState } from 'react';
import { Activity, CloudRain, Cpu, Play, RotateCcw, ShieldAlert, Waves, WifiOff, RadioTower, ScanLine } from 'lucide-react';
import { calculateLocalSimulation, runSimulation, type SimulationResult, type SimulationScenario } from '../api';
import { GlassCard, SectionHeading, SourceTag } from '../components/GlassCard';
import { Esp32Board3D } from '../components/Esp32Board3D';

const scenarios: Array<{ id: SimulationScenario; name: string; description: string; icon: typeof CloudRain }> = [
  { id: 'rain-rise', name: 'Chuva intensa e elevação', description: 'Eleva gradualmente a precipitação e o nível de água.', icon: CloudRain },
  { id: 'sensor-failure', name: 'Falha de sensor', description: 'Interrompe a leitura do sensor sem apagar o último contato.', icon: ShieldAlert },
  { id: 'network-loss', name: 'Perda de comunicação', description: 'Simula a estação sem contato com o gateway MQTT.', icon: WifiOff },
  { id: 'recovery', name: 'Recuperação da estação', description: 'Demonstra o retorno da comunicação e das leituras.', icon: Activity },
];

export default function SimulationPage() {
  const [scenario, setScenario] = useState<SimulationScenario>('rain-rise');
  const [intensity, setIntensity] = useState(55);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [error, setError] = useState('');

  async function startSimulation() {
    setRunning(true);
    setError('');
    try {
      const response = await runSimulation({ scenario, intensity, enabled: true });
      setResult(response.simulation);
    } catch {
      setResult(calculateLocalSimulation(scenario, intensity));
      setError('API indisponível: resultado calculado localmente nesta tela. Nenhum dispositivo foi alterado.');
    } finally {
      setRunning(false);
    }
  }

  const selected = scenarios.find((item) => item.id === scenario)!;
  const waterHeight = result?.waterLevel === null || result?.waterLevel === undefined
    ? scenario === 'rain-rise' ? 22 + intensity * 0.48 : 28
    : Math.max(26, Math.min(88, 28 + result.waterLevel * 22));
  const scenarioState = result?.state ?? 'preview';
  const boardStatus = scenario === 'sensor-failure' ? 'warning' : scenario === 'network-loss' ? 'offline' : 'online';
  const processLevel = result && result.waterLevel === null ? 18 : waterHeight;
  const processState = scenario === 'sensor-failure' ? 'SENSOR SEM LEITURA' : scenario === 'network-loss' ? 'DADOS SEM SINCRONIA' : scenario === 'recovery' ? 'LINK RESTABELECIDO' : 'MONITORAMENTO ATIVO';

  return (
    <div className="page-stack">
      <SectionHeading eyebrow="AMBIENTE CONTROLADO · GÊMEO DIGITAL" title="Laboratório de simulação" description="Teste chuva, nível, falhas e recuperação em uma cena tridimensional isolada. Os cenários usam dados sintéticos e não alteram ESP32 físicos." action={<SourceTag source="DEMO"/>}/>
      <div className="simulation-grid">
        <GlassCard className="simulation-controls">
          <div className="card-heading-row"><div><h3>Configurar cenário</h3><p className="muted small">Escolha a condição que deseja ensaiar</p></div><Waves size={20}/></div>
          <div className="scenario-options">
            {scenarios.map(({ id, name, description, icon: Icon }) => (
              <button key={id} className={`scenario-option ${scenario === id ? 'selected' : ''}`} onClick={() => { setScenario(id); setResult(null); setError(''); }} aria-pressed={scenario === id}>
                <span className="scenario-icon"><Icon size={19}/></span><span className="scenario-copy"><strong>{name}</strong><small>{description}</small></span><span className="scenario-radio"/>
              </button>
            ))}
          </div>
          <div className="intensity-field"><div className="card-heading-row"><label htmlFor="intensity">Intensidade do cenário</label><strong className="mono-number">{intensity}%</strong></div><input id="intensity" type="range" min="0" max="100" value={intensity} onChange={(event) => { setIntensity(Number(event.target.value)); setResult(null); }}/><div className="range-labels"><span>Suave</span><span>Moderada</span><span>Elevada</span></div><p className="intensity-help">A intensidade altera diretamente apenas a chuva/elevação e os parâmetros ilustrativos do cenário.</p></div>
          <button className="primary-button full-width" onClick={startSimulation} disabled={running}>{running ? <span className="spinner"/> : <Play size={17}/>} {running ? 'Executando cenário…' : 'Executar simulação'}</button>
          <button className="text-action reset-action" onClick={() => { setIntensity(55); setScenario('rain-rise'); setResult(null); setError(''); }}><RotateCcw size={15}/> Restaurar parâmetros</button>
        </GlassCard>

        <div className="simulation-results-stack">
          <GlassCard className="simulation-visual-card">
            <div className="simulation-visual-heading"><div><div className="eyebrow">GÊMEO DIGITAL · VISUALIZAÇÃO 3D</div><h3>{selected.name}</h3><p className="muted small">Placa ESP32 em perspectiva 3D, fluxo de telemetria e nível hidrológico do cenário.</p></div><span className={`scenario-state state-${scenarioState}`}>{result ? scenarioState === 'rising' ? 'NÍVEL SUBINDO' : scenarioState === 'sensor-failure' ? 'FALHA DE SENSOR' : scenarioState === 'network-loss' ? 'SEM COMUNICAÇÃO' : 'RECUPERADA' : 'PRÉVIA DO CENÁRIO'}</span></div>
            <div className={`simulation-lab-scene scenario-${scenario} state-${scenarioState}`}>
              <div className="lab-scene-topline">
                <span><i className="lab-live-dot"/> BANCADA VIRTUAL ISOLADA</span>
                <span>GÊMEO DIGITAL · ESP32 DEVKIT</span>
              </div>
              <div className="lab-scene-content">
                <section className="lab-device-area" aria-label="Modelo tridimensional do ESP32">
                  <div className="lab-circuit-grid"/>
                  <div className="lab-orbit lab-orbit-one"/>
                  <div className="lab-orbit lab-orbit-two"/>
                  <div className="lab-device-ident">
                    <span className="lab-chip-label"><Cpu size={12}/> MICROCONTROLADOR</span>
                    <strong>ESP32 <small>WROOM</small></strong>
                  </div>
                  <Esp32Board3D status={boardStatus} sourceLabel="VIGIA D’ÁGUA · MODELO 3D" />
                  <div className="lab-device-foot">
                    <span><i className="lab-mini-led power"/> POWER</span>
                    <span><i className={`lab-mini-led ${boardStatus}`}/> STATUS</span>
                    <span><RadioTower size={12}/> 2.4 GHz</span>
                  </div>
                  <div className="lab-data-stream"><span/><span/><span/><span/><span/><b>FLUXO DE TELEMETRIA</b></div>
                </section>

                <section className="lab-process-area" aria-label="Processo hidrológico da simulação">
                  <div className="lab-process-heading">
                    <span className="lab-process-kicker"><Waves size={13}/> PROCESSO HIDROLÓGICO</span>
                    <strong>{processState}</strong>
                  </div>
                  <div className={`lab-water-instrument ${result && result.waterLevel === null ? 'reading-unavailable' : ''}`}>
                    <div className="lab-water-scale"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
                    <div className="lab-water-track">
                      <div className="lab-water-fill" style={{ height: `${processLevel}%` }}>
                        <i className="lab-water-wave wave-top"/><i className="lab-water-wave wave-bottom"/>
                      </div>
                      <div className="lab-water-marker" style={{ bottom: `${processLevel}%` }}/>
                    </div>
                    <div className="lab-water-current">{result ? result.waterLevel === null ? 'N/D' : `${result.waterLevel.toFixed(2)} m` : 'PRÉVIA'}</div>
                  </div>
                  <div className="lab-process-stats">
                    <div><span><CloudRain size={13}/> CHUVA</span><strong>{result ? result.rainfall === null ? '—' : `${result.rainfall.toFixed(1)} mm` : `${intensity}%`}</strong></div>
                    <div><span><Activity size={13}/> NÍVEL</span><strong>{result ? result.waterLevel === null ? 'N/D' : `${result.waterLevel.toFixed(2)} m` : 'Aguardando'}</strong></div>
                  </div>
                  <div className="lab-connection-flow">
                    <span className="flow-node">SENSOR</span><i className="flow-line"/><span className={`flow-node ${scenario === 'network-loss' ? 'flow-node-offline' : ''}`}>ESP32</span><i className={`flow-line ${scenario === 'network-loss' ? 'flow-line-broken' : ''}`}/><span className={`flow-node ${scenario === 'network-loss' ? 'flow-node-offline' : ''}`}>MQTT</span>
                  </div>
                  {scenario === 'sensor-failure' && <div className="lab-state-message warning"><ShieldAlert size={15}/><span><strong>Entrada do sensor indisponível</strong><small>O microcontrolador permanece ligado.</small></span></div>}
                  {scenario === 'network-loss' && <div className="lab-state-message offline"><WifiOff size={15}/><span><strong>Comunicação interrompida</strong><small>O enlace MQTT está inativo no ensaio.</small></span></div>}
                  {scenario === 'recovery' && <div className="lab-state-message recovered"><Activity size={15}/><span><strong>Conexão recuperada</strong><small>O fluxo de dados foi restabelecido.</small></span></div>}
                </section>
              </div>
              <div className="lab-scene-footer"><span><ScanLine size={12}/> CENA 3D CONCEITUAL · NÃO REPRESENTA HARDWARE FÍSICO CONECTADO</span><span className="lab-scene-footer-state">{result ? 'CENÁRIO EXECUTADO' : 'AGUARDANDO EXECUÇÃO'}</span></div>
            </div>
            <div className="simulation-reading-grid">
              <div><span>Nível calculado</span><strong>{result ? result.waterLevel === null ? 'Sem leitura' : `${result.waterLevel.toFixed(2)} m` : 'Aguardando execução'}</strong></div>
              <div><span>Chuva calculada</span><strong>{result ? result.rainfall === null ? 'Não aplicável' : `${result.rainfall.toFixed(1)} mm` : '—'}</strong></div>
              <div><span>Estado do sensor</span><strong>{scenario === 'sensor-failure' ? 'Falha de entrada' : scenario === 'network-loss' ? 'Sem comunicação' : scenario === 'recovery' ? 'Recuperado' : 'Operacional'}</strong></div>
              <div><span>Destino dos dados</span><strong>Laboratório isolado</strong></div>
            </div>
          </GlassCard>
          <GlassCard className="simulation-output-card">
            <div className="card-heading-row"><div><h3>Resultado do laboratório</h3><p className="muted small">Retorno da execução atual</p></div><SourceTag source="DEMO"/></div>
            {result ? <><div className={`simulation-result-banner result-${result.state}`}><Activity size={19}/><div><strong>{result.state === 'rising' ? 'Elevação calculada' : result.state === 'sensor-failure' ? 'Falha detectada no ensaio' : result.state === 'network-loss' ? 'Comunicação interrompida no ensaio' : 'Estação recuperada no ensaio'}</strong><span>{result.message}</span></div></div><div className="simulation-outcome"><span>Intensidade aplicada</span><strong>{intensity}%</strong><span>Execução {new Date(result.updatedAt).toLocaleTimeString('pt-BR')}</span></div></> : <div className="empty-simulation"><div className="empty-orb"><Waves size={25}/></div><strong>Nenhum cenário executado</strong><span>Selecione uma condição e execute para gerar os resultados.</span></div>}
            {error && <div className="inline-warning">{error}</div>}
          </GlassCard>
        </div>
      </div>
      <div className="simulation-safety"><ShieldAlert size={17}/><span>Isolamento de segurança: o laboratório trabalha com dados sintéticos, não escreve na telemetria REAL e não publica comandos MQTT para ESP32 físicos.</span></div>
    </div>
  );
}
