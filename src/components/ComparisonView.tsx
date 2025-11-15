import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { CalendarIcon, Loader2, ArrowUpDown } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { DateRange } from "react-day-picker";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

interface ComparisonData {
  period1: any;
  period2: any;
}

export const ComparisonView = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [siteId, setSiteId] = useState("site-abc-123");
  const [period1, setPeriod1] = useState<DateRange | undefined>();
  const [period2, setPeriod2] = useState<DateRange | undefined>();
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);

  const handleCompare = async () => {
    if (!siteId.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a site ID",
        variant: "destructive",
      });
      return;
    }

    if (!period1?.from || !period2?.from) {
      toast({
        title: "Validation Error",
        description: "Please select both date ranges",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const params1 = new URLSearchParams({
        site_id: siteId,
        date: format(period1.from, "yyyy-MM-dd"),
      });

      const params2 = new URLSearchParams({
        site_id: siteId,
        date: format(period2.from, "yyyy-MM-dd"),
      });

      const [response1, response2] = await Promise.all([
        fetch(`${SUPABASE_URL}/functions/v1/get-stats?${params1.toString()}`),
        fetch(`${SUPABASE_URL}/functions/v1/get-stats?${params2.toString()}`)
      ]);

      const [data1, data2] = await Promise.all([
        response1.json(),
        response2.json()
      ]);

      if (response1.ok && response2.ok) {
        setComparisonData({ period1: data1, period2: data2 });
        toast({
          title: "Comparison Complete",
          description: "Successfully compared two date ranges",
        });
      } else {
        toast({
          title: "Failed to Compare",
          description: "Failed to retrieve comparison data",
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
      setIsLoading(false);
    }
  };

  const calculateChange = (current: number, previous: number) => {
    if (previous === 0) return "N/A";
    const change = ((current - previous) / previous) * 100;
    return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ArrowUpDown className="h-5 w-5" />
          Period Comparison
        </CardTitle>
        <CardDescription>
          Compare analytics between two different date ranges
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="comparison_site_id">Site ID</Label>
          <Input
            id="comparison_site_id"
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            placeholder="site-abc-123"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Period 1</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !period1 && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {period1?.from ? format(period1.from, "LLL dd, y") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={period1?.from}
                  onSelect={(date) => setPeriod1(date ? { from: date, to: date } : undefined)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>Period 2</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !period2 && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {period2?.from ? format(period2.from, "LLL dd, y") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={period2?.from}
                  onSelect={(date) => setPeriod2(date ? { from: date, to: date } : undefined)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <Button onClick={handleCompare} disabled={isLoading} className="w-full">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Comparing...
            </>
          ) : (
            "Compare Periods"
          )}
        </Button>

        {comparisonData && (
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Period 1</CardTitle>
                  <CardDescription className="text-xs">
                    {comparisonData.period1.date}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <p className="text-2xl font-bold">{comparisonData.period1.total_views.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Total Views</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{comparisonData.period1.unique_users.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Unique Users</p>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Period 2</CardTitle>
                  <CardDescription className="text-xs">
                    {comparisonData.period2.date}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <p className="text-2xl font-bold">{comparisonData.period2.total_views.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">
                      Total Views ({calculateChange(comparisonData.period2.total_views, comparisonData.period1.total_views)})
                    </p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{comparisonData.period2.unique_users.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">
                      Unique Users ({calculateChange(comparisonData.period2.unique_users, comparisonData.period1.unique_users)})
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};