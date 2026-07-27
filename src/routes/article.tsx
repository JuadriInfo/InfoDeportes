import { createFileRoute, Link } from "@tanstack/react-router";
import React from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ArrowLeft, ExternalLink, Share2 } from "lucide-react";
import { getReadable } from "@/lib/feeds.functions";
import { findSource } from "@/lib/news";

const searchSchema = z.object({
  url: z.string().url(),
  sourceId: z.string().optional(),
});

export const Route = createFileRoute("/article")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Leer noticia — InfoFiltro" },
      { name: "description", content: "Lectura íntegra del artículo, sin distracciones." },
      { property: "og:title", content: "Leer noticia — InfoFiltro" },
      { property: "og:description", content: "Lectura íntegra del artículo, sin distracciones." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArticlePage,
});

function ArticlePage() {
  const { url, sourceId } = Route.useSearch();
  const src = sourceId ? findSource(sourceId) : undefined;
  const fetchFn = useServerFn(getReadable);
  const q = useQuery({
    queryKey: ["readable", url],
    queryFn: () => fetchFn({ data: { url } }),
    staleTime: 30 * 60_000,
    refetchOnWindowFocus: false,
  });

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ url, title: document.title });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-4 pb-24 pt-4">
        <header className="mb-4 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-accent-brand/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver
          </Link>
          <div className="flex items-center gap-2">
            <button
              onClick={share}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-accent-brand/40"
            >
              <Share2 className="h-3.5 w-3.5" /> Compartir
            </button>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-accent-brand/40"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Original
            </a>
          </div>
        </header>

        {src && (
          <div className="mb-3 inline-flex rounded-md bg-accent-brand/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-brand">
            {src.name}
          </div>
        )}

        {q.isLoading && (
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-4 w-full animate-pulse rounded bg-muted" />
            ))}
          </div>
        )}
        {q.isError || (q.data && q.data.error) ? (
          <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
            No se pudo cargar el texto íntegro.{" "}
            <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent-brand underline">
              Abrir original
            </a>
            .
          </div>
        ) : null}
        {q.data && q.data.markdown && (
          <article className="prose-reader">
            {renderMarkdown(q.data.markdown)}
          </article>
        )}
      </div>
    </div>
  );
}

// Very small markdown renderer — enough for jina reader output.
function renderMarkdown(md: string) {
  const lines = md.split("\n");
  const nodes: React.ReactElement[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) {
      nodes.push(
        <p key={nodes.length} className="mb-4 leading-relaxed text-foreground/90">
          {inline(para.join(" "))}
        </p>,
      );
      para = [];
    }
  };
  lines.forEach((raw) => {
    const line = raw.trim();
    if (!line) { flush(); return; }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      flush();
      const level = h[1].length;
      const text = h[2];
      const cls =
        level <= 2
          ? "mb-3 mt-6 text-2xl font-black tracking-tight"
          : level === 3
          ? "mb-2 mt-5 text-xl font-bold"
          : "mb-2 mt-4 text-base font-semibold";
      nodes.push(<div key={nodes.length} className={cls}>{inline(text)}</div>);
      return;
    }
    const img = line.match(/^!\[[^\]]*\]\(([^)\s]+)/);
    if (img) {
      flush();
      nodes.push(
        <img
          key={nodes.length}
          src={img[1]}
          alt=""
          loading="lazy"
          className="my-4 w-full rounded-xl border border-border"
          referrerPolicy="no-referrer"
        />,
      );
      return;
    }
    if (/^[-*]\s+/.test(line)) {
      flush();
      nodes.push(
        <ul key={nodes.length} className="mb-4 list-disc pl-6 text-foreground/90">
          <li>{inline(line.replace(/^[-*]\s+/, ""))}</li>
        </ul>,
      );
      return;
    }
    if (/^>\s?/.test(line)) {
      flush();
      nodes.push(
        <blockquote key={nodes.length} className="mb-4 border-l-4 border-accent-brand pl-4 text-muted-foreground italic">
          {inline(line.replace(/^>\s?/, ""))}
        </blockquote>,
      );
      return;
    }
    para.push(line);
  });
  flush();
  return nodes;
}

function inline(text: string): (string | React.ReactElement)[] {
  // Links [text](url)
  const parts: (string | React.ReactElement)[] = [];
  const regex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push(
      <a key={k++} href={m[2]} target="_blank" rel="noopener noreferrer" className="text-accent-brand underline">
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}
