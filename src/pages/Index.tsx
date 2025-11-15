import { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { IngestionForm } from "@/components/IngestionForm";
import { StatsFilters } from "@/components/StatsFilters";
import { ProcessEvents } from "@/components/ProcessEvents";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";
import { EventStreamViewer } from "@/components/EventStreamViewer";
import { TimeSeriesChart } from "@/components/TimeSeriesChart";
import { ComparisonView } from "@/components/ComparisonView";
import { Chatbot } from "@/components/Chatbot";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Index = () => {
  const [stats, setStats] = useState<any>(null);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <div className="flex-1 container mx-auto px-4 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="realtime">Real-Time</TabsTrigger>
            <TabsTrigger value="comparison">Compare</TabsTrigger>
            <TabsTrigger value="assistant">Assistant</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <IngestionForm />
              <ProcessEvents />
              <StatsFilters onStatsUpdate={setStats} />
            </div>

            <AnalyticsDashboard stats={stats} />
            
            {stats?.time_series && (
              <TimeSeriesChart 
                data={stats.time_series} 
                granularity="daily"
              />
            )}
          </TabsContent>

          <TabsContent value="realtime">
            <EventStreamViewer />
          </TabsContent>

          <TabsContent value="comparison">
            <ComparisonView />
          </TabsContent>

          <TabsContent value="assistant">
            <Chatbot />
          </TabsContent>
        </Tabs>
      </div>

      <Footer />
    </div>
  );
};

export default Index;
