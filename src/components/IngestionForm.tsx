import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { z } from "zod";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const eventSchema = z.object({
  site_id: z.string().trim().min(1, "Site ID is required"),
  event_type: z.string().trim().min(1, "Event type is required"),
  path: z.string().trim().min(1, "Path is required"),
  user_id: z.string().optional(),
});

export const IngestionForm = () => {
  const { toast } = useToast();
  const [isIngesting, setIsIngesting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [siteId, setSiteId] = useState("site-abc-123");
  const [eventType, setEventType] = useState("page_view");
  const [path, setPath] = useState("/pricing");
  const [userId, setUserId] = useState("user-xyz-789");

  const handleIngestEvent = async () => {
    setErrors({});
    
    // Validate form data
    const result = eventSchema.safeParse({
      site_id: siteId,
      event_type: eventType,
      path: path,
      user_id: userId,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) {
          fieldErrors[err.path[0].toString()] = err.message;
        }
      });
      setErrors(fieldErrors);
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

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
          user_id: userId || undefined,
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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ingest Event</CardTitle>
        <CardDescription>Send a test analytics event to the ingestion API</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="site_id">Site ID *</Label>
          <Input
            id="site_id"
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            placeholder="site-abc-123"
            className={errors.site_id ? "border-destructive" : ""}
          />
          {errors.site_id && (
            <p className="text-sm text-destructive">{errors.site_id}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="event_type">Event Type *</Label>
          <Input
            id="event_type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            placeholder="page_view"
            className={errors.event_type ? "border-destructive" : ""}
          />
          {errors.event_type && (
            <p className="text-sm text-destructive">{errors.event_type}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="path">Path *</Label>
          <Input
            id="path"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="/pricing"
            className={errors.path ? "border-destructive" : ""}
          />
          {errors.path && (
            <p className="text-sm text-destructive">{errors.path}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="user_id">User ID (Optional)</Label>
          <Input
            id="user_id"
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
          {isIngesting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Ingesting...
            </>
          ) : (
            "Ingest Event"
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
