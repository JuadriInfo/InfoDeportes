import { useState } from "react";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { recordSubmission } from "@/lib/submissions.functions";
import {
  CUSTOM_WARNING,
  makeCustom,
  type CustomSource,
} from "@/lib/custom-sources";


export function CustomSourcesPanel({
  items,
  setItems,
  selectedIds,
  onToggle,
  kind,
}: {
  items: CustomSource[];
  setItems: (list: CustomSource[]) => void;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  kind: "news" | "podcast";
}) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomSource | null>(null);

  const label = kind === "news" ? "periódico" : "podcast";
  const report = useServerFn(recordSubmission);

  const add = () => {
    const created = makeCustom(url, name);
    if (!created) {
      setError("Escribe una dirección válida (por ejemplo: https://medio.com/rss).");
      return;
    }
    if (items.some((i) => i.id === created.id)) {
      setError("Esa fuente ya está en tu lista.");
      return;
    }
    setItems([...items, created]);
    onToggle(created.id);
    // Aviso anónimo: sólo la dirección del feed, para saber qué medios se piden
    // más y poder incorporarlos oficialmente. No se envía ningún dato personal.
    void report({ data: { kind, url: created.url, name: created.name } }).catch(() => {});
    setUrl("");
    setName("");
    setError(null);
  };


  const remove = (item: CustomSource) => {
    setItems(items.filter((i) => i.id !== item.id));
    if (selectedIds.has(item.id)) onToggle(item.id);
    setPendingDelete(null);
  };

  return (
    <div className="space-y-3 border-t border-border p-4">
      <div className="space-y-2">
        <Input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={`Dirección del ${label} o de su RSS`}
          aria-label={`Dirección del ${label}`}
          inputMode="url"
          className="h-11 rounded-2xl border-border bg-background text-sm"
        />
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nombre (opcional)"
          aria-label="Nombre de la fuente"
          className="h-11 rounded-2xl border-border bg-background text-sm"
        />
        <Button onClick={add} className="h-11 w-full rounded-2xl text-sm font-bold">
          <Plus className="mr-1.5 h-4 w-4" />
          Añadir fuente
        </Button>
        {error && <p className="text-[11px] font-semibold text-destructive">{error}</p>}
      </div>

      <p className="flex gap-2 rounded-2xl bg-muted/60 p-3 text-[11px] leading-relaxed text-muted-foreground">
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>{CUSTOM_WARNING}</span>
      </p>

      {items.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">
          Todavía no has añadido ninguna fuente. Se guardarán solo en este dispositivo.
        </p>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-border">
          {items.map((item, i) => (
            <li
              key={item.id}
              className={
                "flex items-center gap-3 px-3 py-3 " +
                (i > 0 ? "border-t border-border" : "")
              }
            >
              <Checkbox
                id={`custom-${item.id}`}
                checked={selectedIds.has(item.id)}
                onCheckedChange={() => onToggle(item.id)}
              />
              <label
                htmlFor={`custom-${item.id}`}
                className="min-w-0 flex-1 cursor-pointer"
              >
                <span className="block truncate text-sm font-medium">{item.name}</span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {item.url}
                </span>
              </label>
              <button
                onClick={() => setPendingDelete(item)}
                aria-label={`Borrar ${item.name}`}
                className="shrink-0 rounded-full border border-border p-2 text-muted-foreground hover:border-destructive/50 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-5">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-background p-5">
            <h4 className="text-base font-bold">Borrar fuente</h4>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              A continuación vas a borrar la fuente «{pendingDelete.name}» (
              {pendingDelete.url}). ¿Estás seguro? ¿Deseas continuar?
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                variant="outline"
                onClick={() => setPendingDelete(null)}
                className="h-11 flex-1 rounded-2xl text-sm font-bold"
              >
                No, cancelar
              </Button>
              <Button
                onClick={() => remove(pendingDelete)}
                className="h-11 flex-1 rounded-2xl bg-destructive text-sm font-bold text-destructive-foreground hover:opacity-90"
              >
                Sí, borrar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
