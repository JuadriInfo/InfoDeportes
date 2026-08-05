/**
 * Interruptor con estado explícito: verde + etiqueta "ON" cuando está activo,
 * gris + "OFF" cuando está apagado.
 */
export function OnOffSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <div className="mt-1 flex shrink-0 items-center gap-2">
      <span
        className={
          "text-[11px] font-black tracking-wider " +
          (checked ? "text-accent-brand" : "text-muted-foreground")
        }
      >
        {checked ? "ON" : "OFF"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={
          "relative h-6 w-11 shrink-0 rounded-full transition-colors " +
          (checked ? "bg-accent-brand" : "bg-muted")
        }
      >
        <span
          className={
            "absolute top-0.5 h-5 w-5 rounded-full bg-background shadow transition-transform " +
            (checked ? "translate-x-5" : "translate-x-0.5")
          }
        />
      </button>
    </div>
  );
}
