import { useState } from "react";
import { IngestionForm } from "@/components/IngestionForm";
import { StatsFilters } from "@/components/StatsFilters";
import { ProcessEvents } from "@/components/ProcessEvents";
import { AnalyticsDashboard } from "@/components/AnalyticsDashboard";

const Index = () => {
  const [stats, setStats] = useState<any>(null);

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-2">
            Analytics Service Dashboard
          </h1>
          <p className="text-muted-foreground text-lg">
            High-performance event ingestion and analytics reporting
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <IngestionForm />
          <ProcessEvents />
          <StatsFilters onStatsUpdate={setStats} />
        </div>

        <div className="space-y-6">
          <AnalyticsDashboard stats={stats} />
        </div>
      </div>
    </div>
  );
};

export default Index;
