import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Loader2, PlayCircle } from "lucide-react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export const ProcessEvents = () => {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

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

  return (
    <Card>
      <CardHeader>
        <CardTitle>Process Events</CardTitle>
        <CardDescription>
          Manually trigger processing of queued events
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          onClick={handleProcessEvents}
          disabled={isProcessing}
          className="w-full"
          variant="secondary"
        >
          {isProcessing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <PlayCircle className="mr-2 h-4 w-4" />
              Process Events
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
