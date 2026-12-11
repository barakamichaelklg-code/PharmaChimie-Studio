interface RadialKpiCardProps {
  label: string;
  value: string;
  unit?: string;
  subtitle?: string;
  progressPct: number;
  highlight?: boolean;
  ringColor?: string;
  valueClassName?: string;
  testId?: string;
}

export function RadialKpiCard({
  label,
  value,
  unit,
  subtitle,
  progressPct,
  highlight = false,
  ringColor = '#2DD4BF',
  valueClassName = 'text-[#F1F7F4]',
  testId,
}: RadialKpiCardProps) {
  const clamped = Math.max(4, Math.min(100, progressPct));
  const radius = 17;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped / 100);

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4 flex items-center justify-between gap-2 sm:gap-3 backdrop-blur-[2px] transition-colors ${
        highlight
          ? 'bg-[#132A22]/95 border-[#235C48]'
          : 'bg-[#111C18]/92 border-[#1F322B]'
      }`}
    >
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-[#8FA89F] leading-tight line-clamp-2">{label}</div>
        <div className="mt-1 flex items-baseline flex-wrap gap-x-1">
          <span
            data-testid={testId}
            className={`text-lg sm:text-2xl font-mono font-bold tabular-nums leading-tight ${valueClassName}`}
          >
            {value}
          </span>
          {unit && (
            <span className="text-[11px] sm:text-xs font-mono text-[#6E877E]">{unit}</span>
          )}
        </div>
        {subtitle && (
          <div className="text-[11px] text-[#8FA89F] mt-1 leading-tight line-clamp-2">{subtitle}</div>
        )}
      </div>

      {/* Circular Donut Progress Ring */}
      <div className="relative w-10 h-10 sm:w-11 sm:h-11 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 44 44" className="w-10 h-10 sm:w-11 sm:h-11 -rotate-90" aria-hidden="true">
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={highlight ? '#1F4739' : '#1E332B'}
            strokeWidth="4.5"
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-300"
          />
        </svg>
        <span className="absolute text-[9px] font-mono font-semibold tabular-nums text-[#DCE9E3]">
          {Math.round(clamped)}%
        </span>
      </div>
    </div>
  );
}
