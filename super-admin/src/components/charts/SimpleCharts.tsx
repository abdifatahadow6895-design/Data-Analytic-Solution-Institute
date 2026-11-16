/** Lightweight SVG charts — no chart library dependency. */

interface BarChartProps {
  labels: string[];
  values: number[];
  color?: string;
  secondaryColor?: string;
  height?: number;
  dark?: boolean;
}

export function BarChart({
  labels,
  values,
  color = '#8B5CF6',
  secondaryColor = '#3B82F6',
  height = 180,
  dark = false,
}: BarChartProps) {
  const max = Math.max(...values, 1);
  const barWidth = 28;
  const gap = 18;
  const width = labels.length * (barWidth + gap) + 20;
  const chartH = height - 36;
  const text = dark ? '#94A3B8' : '#64748B';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Bar chart">
      {values.map((value, i) => {
        const h = (value / max) * chartH;
        const x = 12 + i * (barWidth + gap);
        const y = chartH - h + 8;
        const fill = i % 2 === 0 ? color : secondaryColor;
        return (
          <g key={labels[i]}>
            <rect x={x} y={y} width={barWidth} height={h} rx={6} fill={fill} opacity={0.9} />
            <text
              x={x + barWidth / 2}
              y={height - 8}
              textAnchor="middle"
              fontSize="10"
              fill={text}
            >
              {labels[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface LineChartProps {
  labels: string[];
  values: number[];
  color?: string;
  height?: number;
  dark?: boolean;
}

export function LineChart({
  labels,
  values,
  color = '#A78BFA',
  height = 180,
  dark = false,
}: LineChartProps) {
  const max = Math.max(...values, 1);
  const pad = 16;
  const width = 420;
  const chartH = height - 40;
  const step = (width - pad * 2) / Math.max(values.length - 1, 1);
  const points = values.map((v, i) => {
    const x = pad + i * step;
    const y = pad + chartH - (v / max) * chartH;
    return `${x},${y}`;
  });
  const area = `${pad},${pad + chartH} ${points.join(' ')} ${pad + (values.length - 1) * step},${pad + chartH}`;
  const text = dark ? '#94A3B8' : '#64748B';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Line chart">
      <defs>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill="url(#lineFill)" />
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {values.map((v, i) => {
        const x = pad + i * step;
        const y = pad + chartH - (v / max) * chartH;
        return <circle key={labels[i]} cx={x} cy={y} r={3.5} fill={color} />;
      })}
      {labels.map((label, i) => (
        <text
          key={label}
          x={pad + i * step}
          y={height - 6}
          textAnchor="middle"
          fontSize="10"
          fill={text}
        >
          {label}
        </text>
      ))}
    </svg>
  );
}

interface DonutChartProps {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  dark?: boolean;
}

export function DonutChart({ segments, size = 160, dark = false }: DonutChartProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = 54;
  const c = 2 * Math.PI * r;
  let offset = 0;
  const text = dark ? '#E2E8F0' : '#0B1F4A';
  const muted = dark ? '#94A3B8' : '#64748B';

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <svg width={size} height={size} viewBox="0 0 140 140" role="img" aria-label="Donut chart">
        <g transform="translate(70,70)">
          {segments.map((seg) => {
            const len = (seg.value / total) * c;
            const el = (
              <circle
                key={seg.label}
                r={r}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90)"
              />
            );
            offset += len;
            return el;
          })}
          <text textAnchor="middle" dy="-2" fontSize="18" fontWeight="700" fill={text}>
            {total}
          </text>
          <text textAnchor="middle" dy="16" fontSize="10" fill={muted}>
            total
          </text>
        </g>
      </svg>
      <ul className="space-y-2 text-sm">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: seg.color }} />
            <span className={dark ? 'text-slate-300' : 'text-navy/70'}>
              {seg.label}{' '}
              <strong className={dark ? 'text-white' : 'text-navy'}>{seg.value}</strong>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ProgressRingProps {
  percent: number;
  size?: number;
  color?: string;
  track?: string;
  label?: string;
}

export function ProgressRing({
  percent,
  size = 72,
  color = '#1565C0',
  track = '#E2E8F0',
  label,
}: ProgressRingProps) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const filled = (clamped / 100) * c;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden>
        <circle cx="36" cy="36" r={r} fill="none" stroke={track} strokeWidth="7" />
        <circle
          cx="36"
          cy="36"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c - filled}`}
          transform="rotate(-90 36 36)"
        />
      </svg>
      <span className="absolute text-xs font-bold text-navy">{label ?? `${clamped}%`}</span>
    </div>
  );
}
