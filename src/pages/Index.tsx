import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const Index = () => {
  const { toast } = useToast();
  const [isIngesting, setIsIngesting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  
  // Ingestion form state
  const [siteId, setSiteId] = useState("site-abc-123");
  const [eventType, setEventType] = useState("page_view");
  const [path, setPath] = useState("/pricing");
  const [userId, setUserId] = useState("user-xyz-789");
  
  // Stats state
  const [statsSiteId, setStatsSiteId] = useState("site-abc-123");
  const [statsDate, setStatsDate] = useState("");
  const [stats, setStats] = useState<any>(null);

  const handleIngestEvent = async () => {
    setIsIngesting(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/ingest-event`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          site_id: siteId,
          event_type: eventType,
          path: path,
          user_id: userId,
          timestamp: new Date().toISOString(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Event Ingested",
          description: `Event queued successfully in ${data.processing_time_ms}ms`,
        });
      } else {
        toast({
          title: "Ingestion Failed",
          description: data.error || "Failed to ingest event",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to ingestion API",
        variant: "destructive",
      });
    } finally {
      setIsIngesting(false);
    }
  };

  const handleProcessEvents = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/process-events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Processing Complete",
          description: `Processed ${data.processed_count} events successfully`,
        });
      } else {
        toast({
          title: "Processing Failed",
          description: data.error || "Failed to process events",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to processor API",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGetStats = async () => {
    if (!statsSiteId.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a site ID",
        variant: "destructive",
      });
      return;
    }

    setIsLoadingStats(true);
    try {
      const params = new URLSearchParams({
        site_id: statsSiteId,
      });
      
      if (statsDate) {
        params.append("date", statsDate);
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/get-stats?${params.toString()}`);
      const data = await response.json();

      if (response.ok) {
        setStats(data);
        toast({
          title: "Stats Retrieved",
          description: "Analytics data loaded successfully",
        });
      } else {
        toast({
          title: "Failed to Get Stats",
          description: data.error || "Failed to retrieve statistics",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to connect to stats API",
        variant: "destructive",
      });
    } finally {
      setIsLoadingStats(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Analytics Service</h1>
          <p className="text-muted-foreground">
            High-performance event ingestion and reporting system
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Ingestion Card */}
          <Card>
            <CardHeader>
              <CardTitle>1. Ingest Event</CardTitle>
              <CardDescription>
                Fast event ingestion endpoint (POST /event)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="siteId">Site ID</Label>
                <Input
                  id="siteId"
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  placeholder="site-abc-123"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventType">Event Type</Label>
                <Input
                  id="eventType"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  placeholder="page_view"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="path">Path</Label>
                <Input
                  id="path"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  placeholder="/pricing"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="userId">User ID (Optional)</Label>
                <Input
                  id="userId"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="user-xyz-789"
                />
              </div>
              <Button
                onClick={handleIngestEvent}
                disabled={isIngesting}
                className="w-full"
              >
                {isIngesting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Ingest Event
              </Button>
            </CardContent>
          </Card>

          {/* Processor Card */}
          <Card>
            <CardHeader>
              <CardTitle>2. Process Events</CardTitle>
              <CardDescription>
                Background processor to move events from queue to database
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Click the button below to process all pending events in the queue. 
                In production, this would run automatically as a background worker.
              </p>
              <Button
                onClick={handleProcessEvents}
                disabled={isProcessing}
                className="w-full"
                variant="secondary"
              >
                {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Process Events
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Stats Card */}
        <Card>
          <CardHeader>
            <CardTitle>3. Get Statistics</CardTitle>
            <CardDescription>
              Reporting API with aggregated analytics (GET /stats)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="statsSiteId">Site ID</Label>
                <Input
                  id="statsSiteId"
                  value={statsSiteId}
                  onChange={(e) => setStatsSiteId(e.target.value)}
                  placeholder="site-abc-123"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="statsDate">Date (Optional)</Label>
                <Input
                  id="statsDate"
                  type="date"
                  value={statsDate}
                  onChange={(e) => setStatsDate(e.target.value)}
                />
              </div>
            </div>
            <Button
              onClick={handleGetStats}
              disabled={isLoadingStats}
              className="w-full"
            >
              {isLoadingStats && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Get Statistics
            </Button>

            {stats && (
              <div className="mt-6 rounded-lg border bg-card p-4">
                <h3 className="font-semibold mb-4">Analytics Results</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Site ID:</span>
                    <span className="font-medium">{stats.site_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Date:</span>
                    <span className="font-medium">{stats.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Views:</span>
                    <span className="font-medium">{stats.total_views}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Unique Users:</span>
                    <span className="font-medium">{stats.unique_users}</span>
                  </div>
                  
                  {stats.top_paths && stats.top_paths.length > 0 && (
                    <div>
                      <p className="text-muted-foreground mb-2">Top Paths:</p>
                      <div className="space-y-2">
                        {stats.top_paths.map((item: any, index: number) => (
                          <div
                            key={index}
                            className="flex justify-between items-center p-2 rounded bg-muted/50"
                          >
                            <span className="text-sm font-mono">{item.path}</span>
                            <span className="font-medium">{item.views} views</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Index;
