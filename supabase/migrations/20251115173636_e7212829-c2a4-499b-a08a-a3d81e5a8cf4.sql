-- Enable realtime for events_queue and events tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.events_queue;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;