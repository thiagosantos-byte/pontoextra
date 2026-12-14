interface LineChartProps {
  compact?: boolean;
  values?: number[];
  emptyLabel?: string;
  ariaLabel?: string;
}

export function LineChart({ compact = false, values: suppliedValues, emptyLabel = 'Ainda não há leituras históricas para este dispositivo.', ariaLabel }: LineChartProps) {
  const demoValues = [0.48, 0.52, 0.49, 0.61, 0.74, 0.69, 0.82, 0.91, 0.88, 1.02, 1.12, 1.08, 1.24];
  const values = suppliedValues ?? demoValues;
  const validValues = values.filter((value) => Number.isFinite(value));
  if (suppliedValues && validValues.length === 0) {
    return <div className={`line-chart chart-empty ${compact ? 'compact-chart' : ''}`} role="status">{emptyLabel}</div>;
  }
  const minValue = Math.min(...validValues);
  const maxValue = Math.max(...validValues);
  const padding = Math.max((maxValue - minValue) * 0.18, 0.08);
  const min = Math.max(0, minValue - padding);
  const max = maxValue + padding || min + 1;
  const width = 640;
  const height = compact ? 116 : 190;
  const points = validValues.map((value, i) => `${(validValues.length === 1 ? width : (i / (validValues.length - 1)) * width)},${height - ((value - min) / (max - min)) * (height - 14)}`).join(' ');
  const area = `0,${height} ${points} ${width},${height}`;
  const lastY = height - ((validValues.at(-1)! - min) / (max - min)) * (height - 14);
  return (
    <div className={`line-chart ${compact ? 'compact-chart' : ''}`}>
      <svg viewBox={`0 0 ${width} ${height + 12}`} preserveAspectRatio="none" role="img" aria-label={ariaLabel ?? (suppliedValues ? 'Histórico real de nível da água' : 'Gráfico demonstrativo de tendência de nível da água')}>
        <defs>
          <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#20c7df" stopOpacity=".32"/><stop offset="100%" stopColor="#20c7df" stopOpacity="0"/></linearGradient>
          <linearGradient id="chartStroke" x1="0" x2="1"><stop offset="0%" stopColor="#3aaed0"/><stop offset="100%" stopColor="#26d4df"/></linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((y) => <line key={y} x1="0" x2={width} y1={height * y} y2={height * y} className="chart-grid"/>)}
        <polygon points={area} fill="url(#chartFill)"/>
        <polyline points={points} fill="none" stroke="url(#chartStroke)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        <circle cx={width} cy={lastY} r="5" fill="#fff" stroke="#10bcd5" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
      </svg>
      {!compact && <div className="chart-axis"><span>{suppliedValues ? 'Mais antigo' : '08h'}</span><span>{suppliedValues ? 'Histórico de telemetria' : '10h'}</span><span>{suppliedValues ? 'Mais recente' : '12h'}</span>{!suppliedValues && <><span>14h</span><span>16h</span><span>18h</span><span>Agora</span></>}</div>}
    </div>
  );
}
