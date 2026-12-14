import type { HTMLAttributes, ReactNode } from 'react';

export function GlassCard({ children, className = '', ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLDivElement>) {
  return <section className={`glass-card ${className}`} {...rest}>{children}</section>;
}

export function SectionHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

export function SourceTag({ source = 'DEMO' }: { source?: string }) {
  const isReal = source === 'REAL';
  const isMixed = source === 'MIXED';
  return <span className={`source-tag ${isReal ? 'source-real' : isMixed ? 'source-mixed' : 'source-demo'}`}>{isReal ? 'DADO REAL' : isMixed ? 'MISTO' : 'DEMONSTRAÇÃO'}</span>;
}
