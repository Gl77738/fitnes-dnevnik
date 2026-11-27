import { useEffect, useState } from 'react';
import { Icon } from './Icon';

interface Props {
  id: string;
  label: string;
  value: number | null;
  step: number;
  min?: number;
  decimals?: boolean;
  unit?: string;
  placeholder?: string;
  disabled?: boolean;
  onChange: (v: number | null) => void;
}

const fmt = (v: number | null) => (v === null ? '' : String(Math.round(v * 100) / 100).replace('.', ','));

/** Veliko številsko polje z gumboma − / +. */
export function NumberStepper({ id, label, value, step, min = 0, decimals, unit, placeholder, disabled, onChange }: Props) {
  const [text, setText] = useState(fmt(value));
  useEffect(() => {
    setText(fmt(value));
  }, [value]);

  const commit = (raw: string) => {
    const t = raw.replace(',', '.').trim();
    if (t === '') return onChange(null);
    const n = Number(t);
    if (Number.isFinite(n)) onChange(Math.max(min, decimals ? n : Math.round(n)));
    else setText(fmt(value));
  };
  const bump = (d: number) => onChange(Math.max(min, Math.round(((value ?? 0) + d) * 100) / 100));

  return (
    <div className="flex min-w-0 items-stretch rounded-xl bg-raised">
      <button
        type="button"
        className="flex min-h-[52px] w-11 shrink-0 items-center justify-center text-muted active:text-fg disabled:opacity-40"
        aria-label={`${label} −${String(step).replace('.', ',')}`}
        disabled={disabled}
        onClick={() => bump(-step)}
      >
        <Icon name="minus" size={18} />
      </button>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="flex min-w-0 flex-1 items-baseline justify-center">
        <input
          id={id}
          type="text"
          inputMode={decimals ? 'decimal' : 'numeric'}
          enterKeyHint="done"
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          onFocus={(e) => e.target.select()}
          className="num w-full min-w-0 bg-transparent text-center text-[28px] font-semibold leading-none text-fg outline-none placeholder:text-base placeholder:font-normal placeholder:text-muted disabled:opacity-60"
        />
        {unit && <span className="-ml-1 pr-1 text-xs text-muted">{unit}</span>}
      </div>
      <button
        type="button"
        className="flex min-h-[52px] w-11 shrink-0 items-center justify-center text-muted active:text-fg disabled:opacity-40"
        aria-label={`${label} +${String(step).replace('.', ',')}`}
        disabled={disabled}
        onClick={() => bump(step)}
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}
