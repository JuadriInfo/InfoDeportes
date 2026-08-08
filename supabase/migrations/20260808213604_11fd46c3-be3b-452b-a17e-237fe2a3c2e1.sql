CREATE TABLE public.podcast_episodes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  podcast_id text NOT NULL,
  episode_key text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  audio text NOT NULL,
  image text,
  duration text,
  published_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX podcast_episodes_podcast_idx ON public.podcast_episodes (podcast_id, published_at DESC);

GRANT SELECT ON public.podcast_episodes TO anon;
GRANT SELECT ON public.podcast_episodes TO authenticated;
GRANT ALL ON public.podcast_episodes TO service_role;

ALTER TABLE public.podcast_episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Podcast episodes are publicly readable"
ON public.podcast_episodes FOR SELECT USING (true);

CREATE TRIGGER update_podcast_episodes_updated_at
BEFORE UPDATE ON public.podcast_episodes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();