import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import { Activity, CheckCircle, Clock } from "lucide-react";

interface Event {
  id: string;
  site_id: string;
  event_type: string;
  path: string;
  status?: string;
  timestamp: string;
  created_at: string;
}

export const EventStreamViewer = () => {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    // Subscribe to new events in events_queue
    const queueChannel = supabase
      .channel('events-queue-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'events_queue'
        },
        (payload) => {
          const newEvent = payload.new as Event;
          setEvents((prev) => [newEvent, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    // Subscribe to processed events
    const eventsChannel = supabase
      .channel('events-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'events'
        },
        (payload) => {
          const newEvent = payload.new as Event;
          setEvents((prev) => [{ ...newEvent, status: 'processed' }, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(queueChannel);
      supabase.removeChannel(eventsChannel);
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Real-Time Event Stream
        </CardTitle>
        <CardDescription>
          Live view of events being ingested and processed
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] w-full">
          {events.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <div className="text-center">
                <Activity className="mx-auto h-8 w-8 mb-2 opacity-50" />
                <p>Waiting for events...</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="flex items-start gap-3 p-3 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="mt-1">
                    {event.status === 'processed' ? (
                      <CheckCircle className="h-4 w-4 text-chart-2" />
                    ) : (
                      <Clock className="h-4 w-4 text-chart-3" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {event.event_type}
                      </Badge>
                      <Badge 
                        variant={event.status === 'processed' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {event.status || 'pending'}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium truncate">{event.path}</p>
                    <p className="text-xs text-muted-foreground">
                      Site: {event.site_id} • {new Date(event.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};