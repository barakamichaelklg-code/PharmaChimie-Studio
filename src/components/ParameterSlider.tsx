import { useId } from 'react';

interface ParameterSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  decimals?: number;
  onChange: (value: number) => void;
  helperText?: string;
}

export function ParameterSlider({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  decimals = 2,
  onChange,
  helperText,
}: ParameterSliderProps) {
  const id = useId();
  const formattedValue = value.toFixed(decimals).replace('.', ',');

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-[#C5D6CF]">
          {label}
        </label>
        <span className="text-xs font-mono tabular-nums font-semibold text-[#F1F7F4] shrink-0">
          {formattedValue}
          {unit ? <span className="text-[#8FA89F] font-normal ml-1">{unit}</span> : null}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="lab-slider w-full block"
      />
      {helperText ? (
        <p className="text-[11px] text-[#7A948B] leading-tight">{helperText}</p>
      ) : null}
    </div>
  );
}
