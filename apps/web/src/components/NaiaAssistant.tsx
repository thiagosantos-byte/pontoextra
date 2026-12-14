import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowUp, Bot, Check, ChevronDown, LoaderCircle, Sparkles, X } from 'lucide-react';
import { askNaia } from '../api';
import type { DashboardData } from '../types';

type Message = { id: number; role: 'user' | 'assistant'; text: string; evidence?: string };

export default function NaiaAssistant({ data, page, aiMode }: { data: DashboardData; page: string; aiMode: 'provider' | 'demo' }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, role: 'assistant', text: 'Olá! Eu sou a NÁIA. Posso ajudar a interpretar as estações, a telemetria MQTT, os indicadores e os ensaios do laboratório. Sempre vou diferenciar demonstração de dado real.' },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, loading, open]);

  async function sendMessage(text = input) {
    const clean = text.trim();
    if (!clean || loading) return;
    setMessages((current) => [...current, { id: Date.now(), role: 'user', text: clean }]);
    setInput('');
    setLoading(true);
    try {
      const result = await askNaia(clean, { page, metrics: data.metrics, deviceCount: data.devices.length, source: data.source });
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', text: result.response, evidence: result.evidence }]);
    } catch {
      setMessages((current) => [...current, { id: Date.now() + 1, role: 'assistant', text: 'Não consegui consultar a API agora. Posso orientar sobre os módulos disponíveis, mas esta resposta local não consulta telemetria em tempo real. Confira se o serviço da API está iniciado.' }]);
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent) { event.preventDefault(); void sendMessage(); }

  return (
    <>
      {!open && <button className="naia-launcher" onClick={() => setOpen(true)} aria-label="Abrir assistente NÁIA"><span className="naia-launcher-glow"/><img src="/naia-dolphin.png" alt="Mascote golfinho da NÁIA"/><span className="naia-launcher-label"><strong>NÁIA</strong><small>Assistente AI</small></span><span className="naia-launcher-status"/></button>}
      {open && <aside className={`naia-panel ${expanded ? 'expanded' : ''}`} aria-label="Assistente NÁIA">
        <header className="naia-header">
          <div className="naia-avatar-wrap"><img src="/naia-dolphin.png" alt="Golfinho mascote da NÁIA"/></div>
          <div className="naia-title"><strong>NÁIA</strong><span><i/> Assistente ambiental · {aiMode === 'provider' ? 'provedor configurado' : 'modo demonstração'}</span></div>
          <div className="naia-header-actions"><button className="icon-button" onClick={() => setExpanded((v) => !v)} title={expanded ? 'Reduzir janela' : 'Expandir janela'}><ChevronDown size={17}/></button><button className="icon-button" onClick={() => setOpen(false)} title="Fechar assistente"><X size={17}/></button></div>
        </header>
        <div className="naia-context-strip"><Sparkles size={14}/> Contexto atual: {page === 'dashboard' ? 'Central de operações' : page === 'map' ? 'Mapa operacional' : page === 'devices' ? 'Núcleo de dispositivos' : page === 'simulation' ? 'Laboratório de simulação' : page}</div>
        <div className="naia-messages" ref={scrollRef}>
          {messages.map((message) => <div className={`naia-message ${message.role}`} key={message.id}>{message.role === 'assistant' && <span className="message-avatar"><Bot size={15}/></span>}<div className="message-bubble">{message.text}{message.evidence && <small className="message-evidence">{message.evidence}</small>}</div></div>)}
          {loading && <div className="naia-message assistant"><span className="message-avatar"><Bot size={15}/></span><div className="message-bubble typing"><LoaderCircle size={15} className="spin"/> Analisando contexto…</div></div>}
        </div>
        {messages.length < 4 && <div className="naia-prompts"><button onClick={() => void sendMessage('Como estão os sensores?')}>Como estão os sensores?</button><button onClick={() => void sendMessage('Como funciona o laboratório?')}>Explicar simulação</button></div>}
        <form className="naia-input-wrap" onSubmit={submit}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Pergunte à NÁIA…" aria-label="Mensagem para NÁIA"/><button type="submit" disabled={!input.trim() || loading} aria-label="Enviar mensagem"><ArrowUp size={18}/></button></form>
        <footer className="naia-footer"><span><Check size={12}/> Respostas limitadas aos dados disponíveis</span><span>Protótipo</span></footer>
      </aside>}
    </>
  );
}
