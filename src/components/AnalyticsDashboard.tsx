import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Activity, Users, Eye, TrendingUp, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface TopPath {
  path: string;
  views: number;
}

interface StatsData {
  site_id: string;
  date: string;
  total_views: number;
  unique_users: number;
  top_paths: TopPath[];
}

interface AnalyticsDashboardProps {
  stats: StatsData | null;
}

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export const AnalyticsDashboard = ({ stats }: AnalyticsDashboardProps) => {
  const { toast } = useToast();

  const exportToCSV = () => {
    if (!stats) return;
    
    const csvData = [
      ['Metric', 'Value'],
      ['Site ID', stats.site_id],
      ['Date', stats.date],
      ['Total Views', stats.total_views.toString()],
      ['Unique Users', stats.unique_users.toString()],
      [''],
      ['Path', 'Views'],
      ...stats.top_paths.map(p => [p.path, p.views.toString()])
    ];
    
    const csv = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${stats.site_id}-${stats.date}.csv`;
    a.click();
    
    toast({
      title: "Export Complete",
      description: "Analytics data exported as CSV",
    });
  };

  const exportToJSON = () => {
    if (!stats) return;
    
    const json = JSON.stringify(stats, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics-${stats.site_id}-${stats.date}.json`;
    a.click();
    
    toast({
      title: "Export Complete",
      description: "Analytics data exported as JSON",
    });
  };
  if (!stats) {
    return (
      <Card className="col-span-full">
        <CardHeader>
          <CardTitle>Analytics Dashboard</CardTitle>
          <CardDescription>
            Load stats to view your analytics dashboard
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64 text-muted-foreground">
          <div className="text-center">
            <Activity className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p>No data available. Ingest events and fetch stats to see analytics.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const pieData = stats.top_paths.slice(0, 5).map((item) => ({
    name: item.path,
    value: item.views,
  }));

  return (
    <>
      <div className="flex justify-end gap-2 mb-4">
        <Button onClick={exportToCSV} variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
        <Button onClick={exportToJSON} variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export JSON
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_views.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {stats.date === 'all' ? 'All time' : `For ${stats.date}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.unique_users.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Tracked unique visitors
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Views per User</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.unique_users > 0 
                ? (stats.total_views / stats.unique_users).toFixed(2)
                : '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              Engagement metric
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Top Pages</CardTitle>
            <CardDescription>Most visited pages by view count</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.top_paths.slice(0, 10)}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="path" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                  className="text-xs fill-muted-foreground"
                />
                <YAxis className="fill-muted-foreground" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius)'
                  }}
                />
                <Bar dataKey="views" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Traffic Distribution</CardTitle>
            <CardDescription>View distribution across top 5 pages</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="hsl(var(--chart-1))"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 'var(--radius)'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top 10 Pages</CardTitle>
          <CardDescription>Detailed view of page performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.top_paths.slice(0, 10).map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{item.path}</p>
                    <p className="text-sm text-muted-foreground">
                      {((item.views / stats.total_views) * 100).toFixed(1)}% of total traffic
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-lg">{item.views.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">views</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
};
