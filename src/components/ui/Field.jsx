import { cn } from "@/lib/utils";

export const inputCls =
  "w-full rounded-2xl border border-line bg-card px-4 py-3 text-sm text-fg placeholder:text-muted/70 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15";

export function Field({ label, error, hint, children, className }) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-sm font-semibold">{label}</span>}
      {children}
      {hint && !error && <span className="mt-1.5 block text-xs text-muted">{hint}</span>}
      {error && <span role="alert" className="mt-1.5 block text-xs font-medium text-rose">{error}</span>}
    </label>
  );
}

/** Single or multi select chips – works with react-hook-form's <Controller />. */
export function ChipGroup({ options, value, onChange, multiple = false, className }) {
  const isOn = (v) => (multiple ? value?.includes(v) : value === v);
  const toggle = (v) => {
    if (!multiple) return onChange(v);
    const cur = value ?? [];
    onChange(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  };
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role={multiple ? "group" : "radiogroup"}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => toggle(o.value)} aria-pressed={isOn(o.value)}
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-medium transition",
            isOn(o.value) ? "border-accent bg-accent text-accent-ink" : "border-line bg-card text-fg hover:border-accent/60",
          )}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-card2 border border-line")}>
      <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
    </button>
  );
}
