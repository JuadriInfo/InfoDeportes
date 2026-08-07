/** Hueco reservado para banner publicitario, integrado en el diseño. */
export function BannerSlot({ label = "Espacio publicitario" }: { label?: string }) {
  return (
    <div
      aria-label={label}
      className="mt-3 flex h-[50px] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-card/60"
    >
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </span>
    </div>
  );
}
