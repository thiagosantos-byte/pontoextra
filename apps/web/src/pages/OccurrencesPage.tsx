import { useMemo, useState } from 'react';
import { BellRing, CheckCircle2, Clock3, Filter, MapPin, TriangleAlert } from 'lucide-react';
import type { Occurrence } from '../types';
import { GlassCard, SectionHeading, SourceTag } from '../components/GlassCard';

const severityText = { attention: 'Atenção', warning: 'Alerta', critical: 'Crítico' };

export default function OccurrencesPage({ occurrences }: { occurrences: Occurrence[] }) {
  const [filter, setFilter] = useState('all');
  const filtered = useMemo(() => filter === 'all' ? occurrences : occurrences.filter((item) => item.status === filter), [filter, occurrences]);
  return (
    <div className="page-stack">
      <SectionHeading eyebrow="EVENTOS E ACOMPANHAMENTO" title="Central de ocorrências" description="Consulte, classifique e acompanhe os eventos identificados pela plataforma." action={<SourceTag source={occurrences.some((o) => o.source === 'REAL') ? 'MIXED' : 'DEMO'}/>}/>
      <div className="occurrence-summary-grid">
        <GlassCard><span className="summary-label">Abertas</span><strong>{occurrences.filter((o) => o.status === 'open').length}</strong><small>Exigem triagem</small></GlassCard>
        <GlassCard><span className="summary-label">Em análise</span><strong>{occurrences.filter((o) => o.status === 'investigating').length}</strong><small>Em acompanhamento</small></GlassCard>
        <GlassCard><span className="summary-label">Encerradas</span><strong>{occurrences.filter((o) => o.status === 'closed').length}</strong><small>Com histórico preservado</small></GlassCard>
      </div>
      <GlassCard className="occurrence-list-card">
        <div className="card-heading-row"><div><h3>Registro de eventos</h3><p className="muted small">Eventos demonstrativos carregados na fundação do projeto</p></div><div className="filter-control"><Filter size={15}/><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrar ocorrências"><option value="all">Todas</option><option value="open">Abertas</option><option value="investigating">Em análise</option><option value="closed">Encerradas</option></select></div></div>
        <div className="occurrence-list">
          {filtered.map((item) => (
            <article className="occurrence-row" key={item.id}>
              <div className={`occurrence-symbol ${item.severity}`}><TriangleAlert size={19}/></div>
              <div className="occurrence-main"><div className="occurrence-title-row"><h4>{item.title}</h4><SourceTag source={item.source}/></div><p>{item.description}</p><div className="occurrence-meta"><span><MapPin size={13}/>{item.stationId}</span><span><Clock3 size={13}/>{new Date(item.createdAt).toLocaleString('pt-BR')}</span><span>{severityText[item.severity]}</span></div></div>
              <div className={`occurrence-status ${item.status}`}>{item.status === 'open' ? <BellRing size={14}/> : item.status === 'investigating' ? <Clock3 size={14}/> : <CheckCircle2 size={14}/>} {item.status === 'open' ? 'Aberta' : item.status === 'investigating' ? 'Em análise' : 'Encerrada'}</div>
            </article>
          ))}
          {filtered.length === 0 && <div className="empty-state">Nenhuma ocorrência corresponde a esse filtro.</div>}
        </div>
      </GlassCard>
      <div className="inline-warning"><TriangleAlert size={16}/> Registros desta primeira versão são exemplos acadêmicos; não representam alertas oficiais nem eventos confirmados em campo.</div>
    </div>
  );
}
