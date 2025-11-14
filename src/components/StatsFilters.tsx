import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

interface StatsFiltersProps {
  onStatsUpdate: (stats: any) => void;
}

export const StatsFilters = ({ onStatsUpdate }: StatsFiltersProps) => {
  const { toast } = useToast();
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [statsSiteId, setStatsSiteId] = useState("site-abc-123");
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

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
      
      if (dateRange?.from) {
        params.append("date", format(dateRange.from, "yyyy-MM-dd"));
      }

      const response = await fetch(`${SUPABASE_URL}/functions/v1/get-stats?${params.toString()}`);
      const data = await response.json();

      if (response.ok) {
        onStatsUpdate(data);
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
    <Card>
      <CardHeader>
        <CardTitle>Get Analytics Stats</CardTitle>
        <CardDescription>Retrieve aggregated analytics data for a site</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="stats_site_id">Site ID *</Label>
          <Input
            id="stats_site_id"
            value={statsSiteId}
            onChange={(e) => setStatsSiteId(e.target.value)}
            placeholder="site-abc-123"
          />
        </div>

        <div className="space-y-2">
          <Label>Date Range (Optional)</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !dateRange && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateRange?.from ? (
                  dateRange.to ? (
                    <>
                      {format(dateRange.from, "LLL dd, y")} -{" "}
                      {format(dateRange.to, "LLL dd, y")}
                    </>
                  ) : (
                    format(dateRange.from, "LLL dd, y")
                  )
                ) : (
                  <span>Pick a date range</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={dateRange?.from}
                selected={dateRange}
                onSelect={setDateRange}
                numberOfMonths={2}
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>

        <Button
          onClick={handleGetStats}
          disabled={isLoadingStats}
          className="w-full"
        >
          {isLoadingStats ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </>
          ) : (
            "Get Stats"
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
