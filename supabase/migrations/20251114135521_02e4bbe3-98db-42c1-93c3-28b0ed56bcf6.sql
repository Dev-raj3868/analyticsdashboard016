-- Create events queue table for fast ingestion
CREATE TABLE IF NOT EXISTS public.events_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT NOT NULL,
  user_id TEXT,
  timestamp TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create processed events table with optimized indexing
CREATE TABLE IF NOT EXISTS public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  path TEXT NOT NULL,
  user_id TEXT,
  timestamp TIMESTAMPTZ NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_events_queue_status ON public.events_queue(status) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_events_site_date ON public.events(site_id, date);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON public.events(timestamp);
CREATE INDEX IF NOT EXISTS idx_events_path ON public.events(site_id, path);
CREATE INDEX IF NOT EXISTS idx_events_user ON public.events(user_id);

-- Enable Row Level Security (but allow public access for analytics)
ALTER TABLE public.events_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Create permissive policies for public analytics service
CREATE POLICY "Allow public insert to events_queue" 
  ON public.events_queue 
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "Allow service role to manage events_queue" 
  ON public.events_queue 
  FOR ALL 
  USING (true);

CREATE POLICY "Allow public read from events" 
  ON public.events 
  FOR SELECT 
  USING (true);

CREATE POLICY "Allow service role to manage events" 
  ON public.events 
  FOR ALL 
  USING (true);