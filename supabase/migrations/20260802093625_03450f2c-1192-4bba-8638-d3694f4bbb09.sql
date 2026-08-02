CREATE TABLE public.articles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source_id TEXT NOT NULL,
  source_name TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL UNIQUE,
  image TEXT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX articles_published_at_idx ON public.articles (published_at DESC);
CREATE INDEX articles_source_id_idx ON public.articles (source_id);

GRANT SELECT ON public.articles TO anon;
GRANT SELECT ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Articles are publicly readable" ON public.articles FOR SELECT USING (true);

CREATE TABLE public.feed_sources_status (
  source_id TEXT NOT NULL PRIMARY KEY,
  ok BOOLEAN NOT NULL DEFAULT false,
  count INTEGER NOT NULL DEFAULT 0,
  strategy TEXT,
  error TEXT,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.feed_sources_status TO anon;
GRANT SELECT ON public.feed_sources_status TO authenticated;
GRANT ALL ON public.feed_sources_status TO service_role;

ALTER TABLE public.feed_sources_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Feed status is publicly readable" ON public.feed_sources_status FOR SELECT USING (true);