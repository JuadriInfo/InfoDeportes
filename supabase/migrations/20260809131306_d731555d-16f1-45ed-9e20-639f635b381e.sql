ALTER TABLE public.feed_sources_status
  ADD COLUMN IF NOT EXISTS fail_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS next_retry_at timestamp with time zone;